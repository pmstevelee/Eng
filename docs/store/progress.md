# 스토어 등록 진행 기록

## 2026-11-27 — 1단계 D-U-N-S 조회
- ego lite 작업 공간 "store duns-lookup 2026-11-27"(id 22)에서 Apple D-U-N-S 조회 양식에 YnG Creative 정보 입력, 보안문자·Continue는 사용자가 진행
- 결과: YnG Creative D-U-N-S 번호 없음 (사용자 확인)
- 확인 사항: Apple은 개인사업자를 개인(Individual)으로만 가입 받음 ("If you are a sole proprietor/single-person business, you must join as an individual", developer.apple.com/help/account/membership/program-enrollment/). 개인 가입은 D-U-N-S 불필요, 판매자 이름은 본인 법적 이름(Apple 계정 이름 그대로 써야 승인 지연 없음)
- D-U-N-S는 Google Play 조직 계정에만 의미 있음

## 2026-11-27 — D-U-N-S 신청
- Apple D-U-N-S 조회 → "not found" → 신청 화면에서 사용자 승인 후 동의·Submit (ego lite 작업 공간 id 4)
- 결과 화면: "Your information is being processed." D&B 확인 메일 대기 (help@wegoupenglish.com)
- 예상 1~2주. D&B가 사업자등록증 등 확인 서류를 요청할 수 있음. 개인사업자라 발급 거절 시 Google Play 개인 계정으로 전환

## 2026-11-27 — Apple 멤버십 확인
- 이미 Apple Developer Program 가입되어 있음 (이번 세션에서 가입한 것 아님): 등록 유형 개인, 팀 ID D44CVLNFAH, 갱신일 2027-10-24, 연회비 C$119
- 프로그램 라이선스 계약 2026-11-14 수락됨
- 멤버십 주소가 캐나다(Nova Scotia)로 되어 있음 → 현재 주소와 다르면 Apple에 변경 요청 필요한지 사용자 확인
- 3부 2단계(Apple 가입)는 건너뛰고 4단계(번들 ID·APNs 키·App Store Connect 앱 생성)는 앱 개발 후 진행

## 2026-11-27 — Google Play 계정 확인
- 기존 Play Console 개발자 계정 "와이앤지크리에이티브"(ID 5375255584332847276) 있음 → **2025-08-09 미사용으로 해지됨** (경고 2025-06-02, 기한 2025-08-01). 등록비 환불 없음, 새 계정 필요
- 같은 Google 계정으로 /console/signup 접속 시 해지된 계정의 정책 센터로만 이동 → 새 계정 가입 화면이 열리지 않음
- 새 계정은 다른 Google 계정(회사용 권장)으로 만들어야 할 가능성 높음. 조직 계정은 D-U-N-S 발급 후 가능

## 2026-11-27 — 두 번째 Google 계정 확인
- 사용자가 다른 Google 계정으로 로그인 → 이 계정에 **활성 Play Console 개인 계정 "이선용"**(계정 ID 7512508052769644321) 있음. 새 가입·등록비 불필요
- 계정 정책 상태: 문제 없음. 기존 앱 "휴대폰매미"(com.yng.memiapp, 비공개 테스트)에 앱 단위 정책 문제 1건
- 조치 필요: **판매자 상태 선언 2027년 2월까지** (안 하면 개발자 프로필·앱 삭제)
- 개인 계정이라 프로덕션 출시 전 비공개 테스트(테스터 12명·14일) 필요할 수 있음
- 결정(2026-11-27): **D-U-N-S 발급을 기다려 조직 계정(YnG Creative)을 새로 만든다.** 개인 계정 "이선용"은 위고업잉글리시에 쓰지 않음 (판매자 상태 선언은 기존 앱 유지를 위해 별도로 2027-02까지 필요)

## 2026-11-28 — 앱 프로젝트 생성·실행 확인 (2부 프롬프트 A·B)
- 개발 환경: Node 22(~/.local/node22), Android cmdline-tools, iOS 26.3 시뮬레이터 설치. 설정은 ~/.zshrc
- 앱 프로젝트 `/Volumes/SANDISK SSD/Downloads/wegoup_app` (Capacitor 8.6.3, com.wegoupenglish.app, 원격 URL login.wegoupenglish.com), 첫 커밋 80ae512 (GitHub 원격 없음)
- iOS 시뮬레이터(iPhone 17 Pro)·Android 에뮬레이터(Pixel 9a)에서 로그인 화면 표시 확인
- 주의: 내장 디스크 여유 약 5GB뿐 — 빌드 전 확인. RAM 8GB라 iOS 시뮬레이터와 Android 에뮬레이터 동시 실행 금지(에뮬레이터는 `-memory 2048`)
- 주의: SSD가 exFAT라 `cap run android`는 '._' 파일 때문에 실패 → `npm run android:dev` 사용(빌드 결과물은 ~/Library/Caches/wegoup_app-android-build)
- 남은 일: 1024px 원본 로고로 아이콘 교체, 프롬프트 C(ivy 앱 대응: 결제 숨김·교사/학생 탈퇴·safe-area)

## 2026-11-28 — ivy 앱 대응 (2부 프롬프트 C)
- 결제 숨김: 앱(User-Agent `WegoupApp/`)에서 /owner/billing·/owner/credits·/owner/settings/subscription·/student/credits → 안내 페이지(/app-payment-notice), 해당 링크(메뉴·충전 배너·업그레이드 버튼) CSS로 숨김
- 계정 삭제: 교사·학생 설정에 이미 "탈퇴"(비밀번호 확인 + DB 삭제 + Supabase Auth 삭제) 있음 → Apple 5.1.1(v) 충족, 추가 작업 없음
- 앱 화면: viewport-fit=cover + safe-area 여백, 앱 도메인 비로그인 / → /login 은 기존 미들웨어가 처리
- 비밀번호 재설정 메일 링크: 기기 브라우저에서 열려 웹에서 재설정 → 앱에서 새 비밀번호로 로그인 (앱 안으로 돌아오는 딥링크는 아직 없음)
- 푸시 토큰 테이블 마이그레이션 `20261128000000_add_device_push_tokens` 추가 — 다음 Vercel 배포 때 `prisma migrate deploy`로 적용됨
- 2026-11-28 배포 완료(main 93c3c09, 미push 커밋 8개 포함). 운영에서 안내 페이지·앱 감지 스크립트·viewport-fit 확인
- 남은 확인: 실제 로그인 상태로 앱에서 결제 메뉴가 사라지는지 (시뮬레이터에서 로그인 필요)

## 2026-11-29 — 푸시 알림 연결 (2부 프롬프트 D, 코드만)
- 방식: iOS·Android 모두 FCM (iOS는 Firebase Messaging SDK로 APNs→FCM 토큰). 서버는 라이브러리 없이 FCM HTTP v1 (`src/lib/push/fcm.ts`)
- 앱(wegoup_app): AppDelegate Firebase 연결, firebase-ios-sdk(FirebaseMessaging) Swift Package, App.entitlements(aps-environment), Background Modes, Android POST_NOTIFICATIONS, UA에 `WegoupPush/1`
- ivy: 권한 요청·토큰 등록·딥링크 브리지, 로그아웃 시 토큰 삭제, 테스트·단어 시험·문법 과제 배포 알림, 오늘의 미션 리마인더(cron `/api/cron/push-reminders`, 학원 설정 on/off)
- 남은 일: Firebase 프로젝트·google-services.json·GoogleService-Info.plist·APNs 키 업로드·서비스 계정 환경변수(`docs/push-notifications.md` "처음 한 번 준비") → ivy 배포 → 실기기 테스트

## 다음 할 일
- D&B 확인 메일(help@wegoupenglish.com) 확인 → 번호 받으면 company-info.md 에 기록
- 번호 발급 후: 새 Google 계정(회사용)으로 Play Console 조직 계정 가입 (3부 3단계, US$25)
- 발급 거절 시: 개인 계정 "이선용" 사용으로 전환
- 기다리는 동안: 앱 개발(2부 프롬프트 D 푸시부터 — A·B·C 완료, C는 배포 후 앱에서 확인 필요)
- Apple 멤버십 주소(캐나다) 변경 필요 여부 확인

## 2026-11-29 — 스토어 제출 자료 (2부 프롬프트 E, 일부)
- 작성: `listing.md`(포지셔닝 "단어·기초 문법을 체계적으로 공부하고 관리하는 앱", 이름·부제·설명·키워드·카테고리), `privacy-answers.md`(Apple App Privacy·Google 데이터 보안), `ratings-and-audience.md`(연령 등급·타깃층·광고 없음), `review-notes.md`(영문 심사 메모·앱 액세스), `privacy-page-review.md`(/privacy 반영 필요 사항), `graphics/google-feature-graphic-1024x500.png`
- 스크린샷은 데모 학원·계정이 없어 촬영 전 → `screenshots/README.md`
- 남은 일: 데모 학원·계정 3개 생성 → 스크린샷 촬영 / /privacy 수정(푸시 토큰·FCM·계정 삭제 안내·오타) / 만 14세 미만 동의·Google 타깃층 결정 / 학생 AI 크레딧 기능 앱 노출 여부 결정
