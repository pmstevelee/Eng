# 앱 푸시 알림 (wegoup_app + ivy)

## 구조 한눈에
- **iOS·Android 모두 FCM으로 통일.** iOS 앱은 APNs 토큰을 Firebase Messaging SDK로 FCM 토큰으로 바꿔 넘긴다(`wegoup_app/ios/App/App/AppDelegate.swift`). APNs 키(.p8)는 Firebase 콘솔에만 올린다.
  - 이유: 서버 발송 경로·인증 정보·만료 토큰 처리가 하나로 끝난다. APNs 직접 발송이면 서버가 HTTP/2 APNs와 FCM 두 경로, .p8 키·Key ID·Team ID까지 따로 들고 있어야 한다.
- 서버 발송: `src/lib/push/fcm.ts` — 라이브러리 없이 서비스 계정 JWT(Node crypto) + FCM HTTP v1 `fetch`
- 사용자별 발송·만료 토큰 정리: `src/lib/push/send.ts` `sendPushToUsers()` — FCM이 `UNREGISTERED`/잘못된 토큰이라고 답하면 `device_push_tokens`에서 바로 삭제, 성공하면 `lastUsedAt` 갱신
- 앱 ↔ 웹 연결: `src/components/shared/app-push-bridge.tsx` (대시보드 레이아웃에 마운트 = 로그인 후)
  1. 알림 권한 확인 → 처음이면 요청 → 허용 시 `register()`
  2. 받은 토큰을 Server Action `registerPushToken()`으로 등록 (+ httpOnly 쿠키 `wegoup-push-token`)
  3. 알림 탭 → `data.link`(내부 경로)로 `router.push`
- 로그아웃: `signOut()`이 쿠키의 토큰으로 `device_push_tokens` 행을 지운다 → 그 기기엔 알림이 가지 않음
- 앱 User-Agent에 `WegoupPush/1`이 있는 빌드만 브리지가 동작(`supportsAppPush`). Firebase 파일 없이 만든 예전 빌드는 건드리지 않는다

## 알림 종류
| 종류 | 언제 | 대상 | 탭하면 | 학원 설정 |
|---|---|---|---|---|
| 테스트 배포 | 교사·학원장 테스트 배포/학생 추가, 교사 레벨 테스트 배포 | 새로 배정된 학생 | `/student/tests` (레벨 테스트는 해당 세션) | `push.testAssigned` (기본 켬) |
| 단어 시험 배포 | 교사·학원장 단어 시험 출제, 세트 만들기·일차별 자동 생성에서 함께 출제 (반·개인, `notifyStudentsOfWordTests`) | 배정 학생 | `/student/words/test/{id}` (여러 개면 `/student/words`) | 〃 |
| 문법 과제 | 반·개인 문법 포인트 배정 | 배정 학생 | `/student/grammar` | 〃 |
| 오늘의 미션 리마인더 | 매시 정각 cron, 학원이 고른 시각(16~21시 KST) | 앱 토큰 있는 재원 학생 중 오늘 미션 미완료 | `/student/daily-mission` | `push.dailyMissionReminder` (기본 끔), `push.dailyMissionHour` |

- 설정 화면: 학원장 `/owner/settings/notifications` 아래 "앱 푸시 알림 (학생 앱)" — `settingsJson.push`. 학부모 알림톡(출결 설정)·학원장 알림(`settingsJson.notifications`)과 키가 다르고 크레딧을 쓰지 않는다
- 리마인더 cron: `/api/cron/push-reminders` (`vercel.json` `0 * * * *`, `CRON_SECRET`). `?hour=18`로 시각 지정 수동 실행 가능

## 환경변수 (`.env.example`)
- `PUSH_MODE=live` 일 때만 실제 발송. 비우면 콘솔 로그만(`[push:log] …`)
- `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` — 서비스 계정 JSON에서 복사 (Vercel)
- 또는 로컬에서 `FIREBASE_SERVICE_ACCOUNT_PATH` (JSON 파일 경로, 레포 밖)

## 처음 한 번 준비 (사용자 / 3부 ego lite)
> 2026-11-29: 1·2 완료 — Firebase 프로젝트 `wegoup-english`(Analytics·Gemini 끔), 두 설정 파일을 앱 레포에 넣고 plist는 pbxproj Resources에 등록. 3·4는 사용자(비밀 키) — `docs/store/release-build-guide.md` "푸시 마무리"
1. Firebase 프로젝트 생성 → Android 앱 추가(패키지 `com.wegoupenglish.app`) → `google-services.json` 을 `wegoup_app/android/app/` 에 둔다
2. iOS 앱 추가(번들 ID `com.wegoupenglish.app`) → `GoogleService-Info.plist` 를 Xcode에서 `App/App` 그룹으로 끌어다 놓기 (Copy items 체크, Target "App" 체크). 파일만 폴더에 넣으면 번들에 안 들어간다
3. Apple Developer → Keys → APNs 키(.p8) 발급 → Firebase 콘솔 > 프로젝트 설정 > 클라우드 메시징 > Apple 앱 구성에 업로드 (Key ID, 팀 ID `D44CVLNFAH`). 키 하나로 개발·운영 모두 된다
4. Firebase 콘솔 > 프로젝트 설정 > 서비스 계정 > 새 비공개 키 생성 → JSON 값을 ivy `.env.local`(로컬)·Vercel 환경변수(운영)에 넣고 `PUSH_MODE=live`
5. ivy 배포 (앱은 운영 주소 login.wegoupenglish.com을 열므로 웹 변경은 배포돼야 앱에 보인다). 학원장 설정에서 푸시 항목을 저장

## 실기기 테스트 (단계별)

### iOS (실제 iPhone 필요 — 시뮬레이터는 FCM 푸시 수신 불가)
1. `cd wegoup_app && npm run sync` → `npm run ios` (Xcode 열림). 처음 열면 Swift Package(firebase-ios-sdk)를 내려받느라 몇 분 걸림
2. Xcode > App 타깃 > Signing & Capabilities: Team 선택, "Push Notifications"·"Background Modes(Remote notifications)"가 보이는지 확인 (entitlements·Info.plist에 이미 들어 있음)
3. iPhone을 USB로 연결 → 상단 기기 선택 → ▶ Run. (처음이면 iPhone 설정 > 개인정보 보호 및 보안 > 개발자 모드 켜기)
4. 앱에서 **학생 계정**으로 로그인 → 알림 허용 팝업 → "허용"
5. 확인: Xcode 콘솔에 `[push]` 오류가 없는지, Supabase `device_push_tokens`에 platform IOS 행이 생겼는지
6. 테스트 알림:
   - Firebase 콘솔 > Messaging > 새 캠페인 > "테스트 메시지 전송"에 토큰을 넣어 보내 기본 수신 확인
   - 실제 흐름: 웹(PC)에서 같은 학원 **교사**로 그 학생에게 테스트 배포 → iPhone 알림 수신
7. 알림 상태별로 확인: ① 앱 화면을 보고 있을 때(배너 표시) ② 홈 화면으로 나갔을 때 ③ 앱을 완전히 종료했을 때 → 각각 탭해서 `/student/tests`로 이동하는지
8. 리마인더: 학원장 설정에서 "오늘의 미션 리마인더" 켜고 시각 저장 →
   ```bash
   curl -H "Authorization: Bearer $CRON_SECRET" "https://login.wegoupenglish.com/api/cron/push-reminders?hour=18"
   ```
   (hour = 저장한 시각) → 응답의 `students`·`summary.sent` 확인, 탭하면 `/student/daily-mission`
9. 로그아웃 → `device_push_tokens`에서 그 행이 사라졌는지, 다시 배포해도 알림이 오지 않는지
10. TestFlight로 올릴 때는 Archive 시 aps-environment가 production으로 바뀐다(자동 서명). 같은 .p8 키로 동작

### Android (실기기 또는 Google Play 서비스가 있는 에뮬레이터)
1. `google-services.json` 이 `android/app/`에 있는지 확인 (없으면 빌드는 되지만 푸시가 안 되고 앱이 죽을 수 있음)
2. 휴대폰 개발자 옵션 > USB 디버깅 켜고 연결 → `npm run sync` → `npm run android:dev`
3. 학생 로그인 → Android 13 이상이면 알림 권한 팝업 → 허용 → `device_push_tokens`에 ANDROID 행 확인
4. iOS 6~9번과 같은 순서로 확인. Android는 앱을 보고 있을 때 시스템 배너가 뜨지 않는다(화면 데이터만 새로고침). 백그라운드·종료 상태에서 알림 탭 이동을 꼭 확인
5. 알림이 안 오면: 설정 > 앱 > 위고업잉글리시 > 알림 허용 여부, 배터리 최적화 해제 후 다시

### 서버 로그로 확인
- Vercel 로그에서 `[push]` 검색: `FCM 인증 실패`(서비스 계정 값 오류), `FCM 발송 실패 (403)`(프로젝트 ID 불일치·API 미사용), `PUSH_MODE=live 이지만 FIREBASE_* 환경변수가 없습니다`
- 정상 발송도 로그에 남는다: `[push] assignment "새 단어 시험이…" 발송 완료 — 대상 1명, 기기 1개: 성공 1, 실패 0, 만료 삭제 0 (350ms)`. 앱 기기가 없으면 `건너뜀 — … 앱 기기 등록 없음`, 학원 설정이 꺼져 있으면 `배포 알림 건너뜀`. 로그 시각과 배포 시각을 비교해 지연이 서버인지 기기인지 구분
- `PUSH_MODE`를 비워 두면 `[push:log]`만 찍히고 발송하지 않는다 (개발·스테이징용)

## 알려진 한계
- 리마인더 cron이 같은 시간에 두 번 실행되면 두 번 갈 수 있다(별도 발송 기록 없음). Vercel Cron은 보통 한 번만 실행
- 테스트 배포 푸시는 Server Action 안에서 기다렸다 보낸다(학생 수 많으면 배포 응답이 1~2초 늦어질 수 있음, 실패해도 배포는 성공)
- Android 알림 아이콘은 앱 아이콘을 그대로 쓴다(단색 아이콘 미지정 — 일부 기기에서 흰 사각형으로 보일 수 있음)
