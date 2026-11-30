/**
 * 모바일 앱(Capacitor WebView) 감지 — 서버·미들웨어·클라이언트 공용 (Node/Edge/브라우저 API 의존 없음)
 *
 * 앱(wegoup_app)은 User-Agent 끝에 `WegoupApp/1.0.0 (ios)` 또는 `WegoupApp/1.0.0 (android)`를 붙인다.
 * 서버 컴포넌트에서는 `isAppShell()`(`@/lib/app-shell-server`), 클라이언트에서는 `useIsAppShell()`.
 * `<html data-app-shell>` 속성은 루트 레이아웃의 인라인 스크립트가 붙인다 → CSS로 결제 링크 숨김·safe-area 적용.
 */

export const APP_SHELL_UA_MARKER = 'WegoupApp/'

/**
 * 푸시를 지원하는 앱 빌드 표시 — Firebase 설정(google-services.json / GoogleService-Info.plist)이 들어간 빌드만 붙인다.
 * 이 표시가 없는 예전 빌드에서 register()를 부르면 Android가 Firebase 미초기화로 죽을 수 있어 웹이 푸시를 건드리지 않는다.
 */
export const APP_PUSH_UA_MARKER = 'WegoupPush/'

export function supportsAppPush(userAgent: string | null | undefined): boolean {
  return isAppShellUserAgent(userAgent) && !!userAgent && userAgent.includes(APP_PUSH_UA_MARKER)
}

export type AppShellPlatform = 'ios' | 'android'

export function isAppShellUserAgent(userAgent: string | null | undefined): boolean {
  return !!userAgent && userAgent.includes(APP_SHELL_UA_MARKER)
}

export function getAppShellPlatform(userAgent: string | null | undefined): AppShellPlatform | null {
  if (!isAppShellUserAgent(userAgent)) return null
  const match = /WegoupApp\/[^\s]*\s*\((ios|android)\)/i.exec(userAgent ?? '')
  return match ? (match[1].toLowerCase() as AppShellPlatform) : null
}

/**
 * 앱에서 열면 안 되는 결제·구독·크레딧 구매 경로 (Apple 3.1.1 / Google Play 결제 정책).
 * 학원장 가입(`/register/owner`)도 포함 — 마지막 단계가 요금제(월 가격)·무료 체험 선택이라 앱 밖 구독 판매가 된다.
 * 앱 안 결제 UI를 모두 숨기고, 직접 URL로 들어오면 미들웨어가 안내 페이지를 보여준다.
 * globals.css 의 `html[data-app-shell] a[href^=...]` 목록과 함께 고칠 것.
 */
export const APP_BLOCKED_PAYMENT_PREFIXES = [
  '/owner/billing',
  '/owner/credits',
  '/owner/settings/subscription',
  '/student/credits',
  '/register/owner',
] as const

export function isAppBlockedPaymentPath(pathname: string): boolean {
  return APP_BLOCKED_PAYMENT_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  )
}

/** 앱에서 결제 경로로 들어왔을 때 보여줄 안내 페이지 */
export const APP_PAYMENT_NOTICE_PATH = '/app-payment-notice'
