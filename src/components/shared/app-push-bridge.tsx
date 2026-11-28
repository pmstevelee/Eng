'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supportsAppPush } from '@/lib/app-shell'
import { registerPushToken } from '@/lib/push/token-actions'

/**
 * 모바일 앱(wegoup_app, Capacitor WebView) 푸시 연결 — 로그인 후 대시보드에서만 마운트된다.
 *
 * 1. 알림 권한 확인 → 처음이면 요청 → 허용되면 register()
 * 2. 'registration' 이벤트의 FCM 토큰을 Server Action(registerPushToken)으로 등록 (iOS도 FCM 토큰: 앱 AppDelegate가 변환)
 * 3. 알림 탭('pushNotificationActionPerformed') → data.link(내부 경로)로 이동
 *    앱이 꺼진 상태에서 탭한 경우에도 플러그인이 이벤트를 보관했다가 리스너가 붙을 때 전달한다
 *
 * ivy에는 @capacitor/* 패키지를 설치하지 않는다 — 앱이 페이지에 넣어 주는 window.Capacitor 브리지를 직접 쓴다.
 * 로그아웃 시 토큰 해제는 signOut()이 쿠키로 처리한다.
 */

type PermissionState = 'prompt' | 'prompt-with-rationale' | 'granted' | 'denied'
type ListenerHandle = { remove: () => Promise<void> }
type PushData = Record<string, unknown> | undefined

type PushNotificationsPlugin = {
  checkPermissions: () => Promise<{ receive: PermissionState }>
  requestPermissions: () => Promise<{ receive: PermissionState }>
  register: () => Promise<void>
  addListener: {
    (event: 'registration', cb: (token: { value: string }) => void): Promise<ListenerHandle>
    (event: 'registrationError', cb: (err: { error: string }) => void): Promise<ListenerHandle>
    (event: 'pushNotificationReceived', cb: (n: { data?: PushData }) => void): Promise<ListenerHandle>
    (
      event: 'pushNotificationActionPerformed',
      cb: (action: { notification: { data?: PushData } }) => void,
    ): Promise<ListenerHandle>
  }
}

type CapacitorBridge = {
  isNativePlatform?: () => boolean
  Plugins?: { PushNotifications?: PushNotificationsPlugin }
}

function getPushPlugin(): PushNotificationsPlugin | null {
  if (typeof window === 'undefined' || !supportsAppPush(navigator.userAgent)) return null
  const cap = (window as unknown as { Capacitor?: CapacitorBridge }).Capacitor
  if (!cap?.isNativePlatform?.()) return null
  return cap.Plugins?.PushNotifications ?? null
}

function internalLink(data: PushData): string | null {
  const link = data?.link
  return typeof link === 'string' && link.startsWith('/') && !link.startsWith('//') ? link : null
}

export function AppPushBridge({ userId }: { userId: string }) {
  const router = useRouter()

  useEffect(() => {
    const push = getPushPlugin()
    if (!push) return

    let cancelled = false
    const handles: Promise<ListenerHandle>[] = []

    handles.push(
      push.addListener('registration', ({ value }) => {
        if (cancelled || !value) return
        // 같은 계정·같은 토큰은 탭(세션)당 한 번만 등록
        const key = `push-registered:${userId}:${value.slice(-16)}`
        if (sessionStorage.getItem(key)) return
        void registerPushToken(value).then((res) => {
          if (!res.error) sessionStorage.setItem(key, '1')
          else console.warn('[push] 토큰 등록 실패:', res.error)
        })
      }),
      push.addListener('registrationError', ({ error }) => {
        console.warn('[push] 기기 등록 실패:', error)
      }),
      push.addListener('pushNotificationActionPerformed', ({ notification }) => {
        const link = internalLink(notification?.data)
        if (link) router.push(link)
      }),
      push.addListener('pushNotificationReceived', () => {
        // 앱을 보고 있을 때 도착 — 알림 종 숫자 등 서버 데이터 갱신
        router.refresh()
      }),
    )

    void (async () => {
      try {
        let { receive } = await push.checkPermissions()
        if (receive === 'prompt' || receive === 'prompt-with-rationale') {
          ;({ receive } = await push.requestPermissions())
        }
        if (!cancelled && receive === 'granted') await push.register()
      } catch (err) {
        console.warn('[push] 권한 요청 실패:', err)
      }
    })()

    return () => {
      cancelled = true
      handles.forEach((h) => void h.then((l) => l.remove()).catch(() => undefined))
    }
  }, [userId, router])

  return null
}
