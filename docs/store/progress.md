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

## 2026-11-29 — 릴리스 빌드 준비 (2부 프롬프트 F)
- 앱 레포: Android 릴리스 서명 설정(`android/keystore.properties` + 비밀번호는 터미널 입력), `npm run android:release`(→ `release/*.aab`), iOS Info.plist `ITSAppUsesNonExemptEncryption=false`
- 단계·사용자 작업 표시: `release-build-guide.md`
- 막힌 것: Firebase 설정 파일 2개 없음(Android 빌드 스크립트가 멈춤), App Store Connect 앱 레코드 미생성, Play 조직 계정 미생성(내부 테스트 트랙은 계정 후), 내장 디스크 여유 3.9GB
- Firebase 준비 (같은 날): 프로젝트 `wegoup-english`(개인 Google 계정, Spark, Analytics·Gemini·개발자 프로그램 끔), Android·iOS 앱 등록(com.wegoupenglish.app), `google-services.json`·`GoogleService-Info.plist` 앱 레포에 배치(커밋 제외), plist Xcode Resources 등록. Android debug·iOS 시뮬레이터 빌드로 확인
- 남은 일(사용자): APNs .p8 발급·Firebase 업로드, 서비스 계정 키 → Vercel 환경변수·PUSH_MODE=live, 내장 디스크 5GB 이상 확보 후 Archive
- 주의: Firebase SPM 때문에 `npm run run:ios`(DerivedData가 exFAT SSD의 ios/DerivedData)는 '._' 파일로 실패 → Xcode에서 실행(기본 DerivedData = 내장 디스크)

## 2026-11-30 — APNs 키 발급·Firebase 업로드
- Apple Developer(팀 D44CVLNFAH) Keys에서 **"WegoUp APNs Key"** 생성 — Key ID `2DK2D525WJ`, APNs만, Environment **Sandbox & Production**, Team Scoped (All Topics). 환경·범위는 이후 변경 불가
- .p8 파일은 한 번만 받을 수 있음 → `~/Documents/wegoup-keys/AuthKey_2DK2D525WJ.p8`(레포 밖, 권한 600)에 저장. **별도 백업 필요**(사용자)
- Firebase `wegoup-english` → 클라우드 메시징 → iOS 앱(com.wegoupenglish.app)에 **개발·프로덕션 APNs 인증 키 둘 다 업로드** (같은 키, 팀 ID 자동 감지)
- FCM 발신자 ID 23597076359 (FCM API V1 사용 설정됨)
- 다음 할 일: Firebase 서비스 계정 키 → Vercel 환경변수 + `PUSH_MODE=live` (`docs/push-notifications.md` "처음 한 번 준비") → ivy 배포 → 실기기 테스트(시뮬레이터는 원격 푸시 제한 있음) / App Store Connect 앱 레코드 생성

## 2026-11-30 — Firebase 서비스 계정 키·Vercel 환경변수 (푸시 서버 연결)
- Firebase `wegoup-english` → 서비스 계정 `firebase-adminsdk-fbsvc@wegoup-english.iam.gserviceaccount.com`에 새 비공개 키 생성 (key id `97858e56c2…`)
  - ego lite 다운로드 대기가 시간 초과 → 파일은 ego lite 임시 이름으로 남아 사용자가 옮김. 다음에 키 파일을 받을 때는 ego lite 다운로드 폴더를 먼저 확인할 것
  - 파일: `~/Documents/wegoup-keys/wegoup-english-firebase-adminsdk-97858e56c2.json`(레포 밖, 권한 600). `58b8f4f1-…`는 .p8 복사본(지워도 됨)
- 로컬 `.env.local`: `FIREBASE_SERVICE_ACCOUNT_PATH`만 추가 (`PUSH_MODE` 없음 → 로컬은 발송 없이 로그)
- Vercel `ivy` Production 환경변수(사용자 입력): `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `PUSH_MODE=live` → 사용자가 9a670c6 재배포, Ready 확인
- 확인: 키로 OAuth 토큰 발급 200, FCM v1 `validate_only`(가짜 토큰) → 400 INVALID_ARGUMENT = 인증·API 정상, 실제 발송 없음
- 다음 할 일: 실기기 테스트(`docs/push-notifications.md` "실기기 테스트" — iPhone은 Xcode로 설치, 학생 로그인 → 교사로 테스트 배포) / 학원장 설정에서 푸시 항목 저장 / App Store Connect 앱 레코드 생성

## 2026-11-30 — App ID 등록, ASC 앱 레코드는 계약 때문에 멈춤
- Apple Developer Identifiers에 App ID 등록: Description "WegoUp English", **com.wegoupenglish.app (Explicit)**, Capabilities = Push Notifications (+ Apple 기본값 In-App Purchase, 끌 수 없음)
- App Store Connect "신규 앱" → **"계약 업데이트: 유료 응용 프로그램 계약에 업데이트가 필요합니다"** 창이 떠서 멈춤 (앱 목록 배너: Account Holder가 비즈니스 메뉴에서 Paid Applications Schedule(DPLA Schedule 2) 최신판 검토·수락 필요, 그 전에는 새 앱 제출·기존 앱 업데이트 불가)
- 사용자가 ASC 비즈니스에서 유료 앱 계약 새 버전 동의 → 상태 "사용자 정보 대기 중"(은행 계좌·세금 양식 미입력, 무료 앱 계약은 활성화됨). 이 상태로 신규 앱 생성 가능했음
- **App Store Connect 앱 생성 완료**: 위고업잉글리시 / iOS / 한국어 / com.wegoupenglish.app / SKU `wegoupenglish-ios` / 전체 액세스 → **Apple ID(앱 ID) 6840806035**, "iOS 1.0 제출 준비 중"
- 참고: ASC 계약 주소가 캐나다(Bedford, NS)로 되어 있음. 은행·세금(미국 세금 설문지, 캐나다 GST/HST 506)은 유료 판매·정산 때만 필요
- 다음 할 일: 앱 정보 입력(부제·설명·키워드·지원 URL·개인정보처리방침 URL — listing.md), 앱 개인정보(privacy-answers.md), 연령 등급(새 질문 포함), 스크린샷(데모 계정 필요), 내장 디스크 확보 후 Archive → TestFlight 업로드

## 2026-11-30 — ASC 앱 정보 입력 (앱 ID 6840806035)
- 앱 정보: 부제 "영단어·기초 문법 체계적 학습 관리", 기본 카테고리 교육(보조 없음) — 저장 후 새로고침으로 확인
- iOS 1.0 버전: 설명(listing.md 전체 설명 952자), 키워드 81자, 지원·마케팅 URL https://wegoupenglish.com, 저작권 "© 2026 YnG Creative" — 저장 확인
- 개인정보 처리방침 URL https://wegoupenglish.com/privacy 저장 (privacy-page-review.md의 /privacy 수정은 아직 → 심사 제출 전 반영)
- 손대지 않은 것: 콘텐츠 권한(제3자 콘텐츠 여부 — 사용자 판단), 프로모션 텍스트, 앱 개인정보 설문("시작하기" + 게시), 연령 등급, 앱 심사 정보(데모 계정·연락처·메모), 스크린샷, 빌드, 출시 방식
- 다음 할 일: 앱 개인정보 설문(privacy-answers.md) → 연령 등급(ratings-and-audience.md) → 데모 계정·스크린샷 → 빌드 업로드

## 2026-11-30 — ASC 앱 개인정보 설문 게시
- privacy-answers.md 그대로 입력: 데이터 수집 예, 유형 8개(이름·이메일·전화번호·기타 사용자 콘텐츠·사용자 ID·기기 ID·제품 상호 작용·기타 데이터 유형), 모두 목적 "앱 기능"만 / 사용자 신원에 연결됨 / 추적 안 함
- 사용자 승인 후 **게시** → "선용 이 님이 게시함", 제품 페이지 미리보기 "사용자에게 연결된 데이터: 연락처 정보·식별자·기타 데이터·사용 데이터·사용자 콘텐츠"
- 기능이 바뀌면(분석·크래시 SDK 추가, AI 파일 저장 등) 설문 편집 후 다시 게시
- 다음 할 일: 연령 등급(ratings-and-audience.md, 새 질문 포함) / 콘텐츠 권한 / 데모 계정·스크린샷·심사 정보 / /privacy 페이지 수정

## 2026-11-30 — ASC 연령 등급
- 7단계 설문 모두 "아니요/없음" (ratings-and-audience.md): 앱 내 제어·나이 확인·제한 없는 웹·UGC·소셜 미디어·메시지·**위치 공유**·광고 없음, **데이팅·관계 아니요**, 의료·건강·성적·폭력·도박·경연·루트박스 없음
- 계산 등급 **4+**, 재정의 "해당 없음"(어린이용 아님), 연령 적합성 URL 비움 → 저장 확인. 172개 국가 4+ (대한민국 "전체", 브라질 00+ 등 지역 표기)
- 남은 확인: 학생 랭킹 화면이 다른 학생 이름을 보여 주는지(UGC 판단엔 영향 없음)
- 다음 할 일: 콘텐츠 권한(사용자 판단) / 데모 계정·스크린샷·앱 심사 정보 / /privacy 수정 / 빌드 업로드

## 2026-11-30 — ASC 콘텐츠 권한
- 사용자 판단(타사 저작물 없음) → "아니요, 이 앱은 타사 콘텐츠를 포함, 표시 또는 이용하지 않습니다" 저장 확인. 사용권 계약은 Apple 표준 EULA 유지
- 다음 할 일: 데모 학원·계정 3개 → 스크린샷·앱 심사 정보(review-notes.md) / /privacy 수정(privacy-page-review.md) / 내장 디스크 확보 후 Archive → TestFlight

## 2026-11-30 — 앱(WebView)에서 결제 UI 점검 (학원장 계정, UA `WegoupApp/1.0.0 (ios)`로 운영 화면 확인)
- 통과: 앱 인식(data-app-shell) 정상. 대시보드·설정·교사·학생·출결 설정·분석에 충전/구독/업그레이드 버튼·링크 안 보임(CSS 숨김). /owner/credits·/owner/settings/subscription·/owner/billing(·plans·checkout) 직접 접근 → "앱에서는 이용할 수 없는 화면이에요" 안내
- **문제(심사 거절 위험 높음)**: 학원장 가입 `/register/owner`가 앱에서 열림 → 4단계 "요금제 선택"에 월 가격·"14일 무료 체험 시작" 표시. review-notes.md의 "no prices or subscriptions in the app"와 어긋남 → 앱에서 학원장 가입 숨김/차단 필요
- 낮은 위험: 안내 페이지 문구 "컴퓨터의 웹 브라우저에서 이용해 주세요"(외부 구매 유도로 읽힐 수 있음), 버튼 없는 크레딧·구독 문구(대시보드 "크레딧이 없습니다", 출결 설정 "건당 15크레딧", 알림 설정 "구독 만료 임박 알림")
- 같은 날 수정(코드, 미배포·미커밋): `/register/owner`를 `APP_BLOCKED_PAYMENT_PREFIXES`에 추가(앱에서 열면 안내 페이지) + globals.css 링크 숨김 + 가입 유형 선택에서 앱은 "학원관계자 → 선생님"만 표시. 안내 페이지 문구 "이 기능은 앱에서 제공하지 않아요."로 변경(웹 이용 유도 문구 제거, 아이콘 Globe→Info). review-notes.md 영문 메모에 학원장 가입 앱 미제공 문장 추가
  - 확인: tsc 통과, 로컬 curl 앱 UA `/register/owner` → 안내 / 웹 UA → 가입 화면, 가입 유형 화면 앱 모드에서 원장 링크 숨김·웹 모드 그대로
  - 남은 일: 배포 후 운영에서 같은 확인. 버튼 없는 크레딧·구독 문구(대시보드·출결 설정·알림 설정)는 그대로 둠

## 2026-11-30 — 출시까지 남은 작업 정리 (Play Console 등록 요청은 선행 조건 미충족으로 보류)
- Play Console 앱 만들기·앱 콘텐츠·스토어 등록정보·내부 테스트·프로덕션 준비(요청 1~5단계)는 **시작하지 않음**: 조직 계정 없음(D-U-N-S 대기), AAB 없음(키스토어 미생성)
- 확인한 상태: main = origin/main(fa3403a 학원장 가입 앱 차단 push됨, 운영 확인은 아직), 내장 디스크 여유 20GB(Archive 가능), 업로드 키스토어·`android/keystore.properties` 없음, 스크린샷 폴더 3개 모두 비어 있음

### 막혀 있는 것 (외부 대기)
- [ ] D&B 메일 → D-U-N-S 번호 → company-info.md 기록 → 새 Google 계정으로 Play Console **조직 계정** 가입(US$25)·본인/조직 인증. 거절 시 개인 계정 "이선용"으로 전환(개인 계정은 비공개 테스트 12명·14일 필요할 수 있음)

### 사용자 결정
- [x] Google 타깃층 연령대 → **A안: 초등학생 제외**(13~15·16~17·18+), 2026-11-30 사용자 결정. 만 14세 미만(중1) 법정대리인 동의는 별도로 남음
- [ ] 만 14세 미만 가입 시 법정대리인 동의 절차 도입 여부(현재 학생 가입에 없음)
- [ ] 학생 AI 크레딧 기능 앱 노출 여부 / 버튼 없는 크레딧·구독 문구 유지 여부

### 코드·문서 (Claude가 할 수 있음)
- [ ] /privacy 수정(privacy-page-review.md: 푸시 토큰·FCM/APNs 수탁·국외 이전·탈퇴 안내·오타) → wegoup_website 동기화·push
- [ ] fa3403a 운영 배포 확인(앱 UA로 `/register/owner` → 안내 페이지)
- [ ] 1024px 원본 로고로 앱 아이콘 교체(현재 512px 확대본) + Play 아이콘 512×512 PNG

### 공통 준비 (사용자 + Claude)
- [ ] 심사용 데모 학원·학원장/교사/학생 계정, 반·배포 데이터(review-notes.md "제출 전 준비"), 구독 기간 넉넉히
- [ ] 스크린샷 촬영: iOS 6.9"(1320×2868)·iPad 13"(2064×2752)·Android(1080×1920) — screenshots/README.md
- [ ] review-notes.md 데모 아이디 채우기(비밀번호는 제출 화면에서 직접)
- [ ] 푸시 실기기 테스트(docs/push-notifications.md), 학원장 설정에서 푸시 항목 저장

### iOS
- [ ] Xcode 서명(팀 D44CVLNFAH) → Archive → App Store Connect 업로드 → TestFlight 내부 테스트
- [ ] ASC 앱 심사 정보(데모 계정·연락처·메모), 스크린샷, 빌드 선택, 출시 방식 → 심사 제출(사용자 승인)

### Android (조직 계정 생성 후)
- [ ] 업로드 키스토어 생성(👤 `keytool`, 내장 디스크 + 백업) + `keystore.properties` → `npm run android:release` → `release/wegoup-1.0-1.aab`
- [ ] Play Console: 앱 만들기 → 앱 콘텐츠(개인정보처리방침·앱 액세스·광고·콘텐츠 등급·타깃층·데이터 보안·정부/금융/건강 아님) → 스토어 등록정보(listing.md, 아이콘, graphics/google-feature-graphic-1024x500.png, 스크린샷, 교육, 연락처)
- [ ] 내부 테스트: AAB 업로드·Play App Signing·테스터 목록 → 앱 서명 키 SHA-256을 Firebase에 등록
- [ ] 프로덕션 버전 만들기·검토까지 → "검토를 위해 전송"은 사용자 승인

### 출시 후·기한
- [ ] 개인 계정 "이선용" 판매자 상태 선언 2027-02까지(기존 앱 유지용)
- [ ] .p8·서비스 계정 키·업로드 키스토어 별도 백업
- [ ] Apple 멤버십·ASC 계약 주소(캐나다) 변경 여부

## 2026-12-02 — 스토어 등록 가능 여부 점검
- App Store: 계정·ASC 앱 레코드(6840806035)·앱 정보·개인정보 설문·연령 등급·콘텐츠 권한 완료. **심사 제출은 불가** — 빌드 없음(Archive·TestFlight 전), 스크린샷 0장, 심사 정보(데모 계정 [아이디] 비어 있음), /privacy 미수정(푸시·FCM 언급 0건), 아이콘 512 확대본
- Google Play: **등록 불가** — 위고업용 개발자 계정 없음(D-U-N-S 여전히 신청 중), 키스토어·AAB 없음
- 운영 확인: fa3403a 반영됨 — 앱 UA `/register/owner` → 안내 페이지, 웹 UA → 가입 화면 그대로
- 실기기 테스트 한 번도 안 함: 푸시는 서버 인증(validate_only)까지만 확인, 실제 기기 수신·알림 탭 이동·로그아웃 토큰 삭제 미확인 → 제출 전 TestFlight 빌드로 iPhone 실기기 테스트 필수

## 2026-12-02 — iOS 1.0 (1) Archive → App Store Connect 업로드
- 앱 레포: `ios/App/App.xcodeproj` Debug·Release에 `DEVELOPMENT_TEAM = D44CVLNFAH` 추가(미커밋), `cap sync ios`
- Xcode 계정 로그인(사용자). 첫 Archive는 "팀에 등록된 기기 없음"으로 실패 → iPhone 15 Pro(iOS 27.0.1, UDID 00008130-001871C93A78001C) 연결·개발자 모드 켬 → 기기 빌드(`-allowProvisioningDeviceRegistration`)로 팀에 등록, 개발 프로파일 생성
- 첫 업로드는 디스크 부족(165MB)으로 아이콘이 빠져 검증 실패. 원인: iPhone 연결 시 Xcode가 받은 `iOS DeviceSupport/iPhone16,1 27.0.1` **10GB**. 사용자 승인 후 그 폴더·DerivedData(wegoup-release, App-…, ModuleCache) 삭제 → 여유 9.5GB
  - **다음부터: iPhone 연결 후 DeviceSupport가 10GB 생기니 빌드 전 디스크 확인. Archive는 최소 10GB 여유**
- 재Archive(`~/Library/Developer/Xcode/Archives/wegoup/wegoup-1.0-1.xcarchive`, CLI `xcodebuild archive` + `-exportArchive` destination upload, 자동 서명) → **업로드 성공**, ASC 처리 중. 배포 인증서는 클라우드 관리(키체인에 없음)
- 경고: iOS 26.2 SDK 빌드 — **2027년 4월부터 Xcode 27(iOS 27 SDK) 필수**. 그 전에 Xcode 업데이트(디스크 여유 필요)
- 다음 할 일: 처리 완료 후 TestFlight 내부 테스트 그룹·테스터 추가 → iPhone에 TestFlight로 설치 → 실기기 테스트(푸시 등). 다시 올릴 때는 빌드 번호 2
- TestFlight(ego lite 작업 공간 18): 빌드 1.0 (1) 처리 완료(바이너리 "검증됨", 90일 후 만료). 인타이틀먼트 `aps-environment: production` 확인
- 내부 그룹 **"내부팀"** 생성(자동 배포 활성화 — 이후 업로드되는 빌드 자동 배포, 나중에 변경 불가), 테스터 = 계정 소유자 본인 1명만. 그룹이 빌드 1에 연결됨
- 참고: 빌드 메타데이터 "현지화: 영어"(Info.plist CFBundleDevelopmentRegion) — 스토어 표시 언어와는 별개, 필요하면 다음 빌드에서 ko로
- 다음 할 일: iPhone에 TestFlight 앱 설치 → 초대 메일 수락 → 설치 → 실기기 테스트(데모 계정 필요 — 프롬프트 J 먼저 또는 기존 테스트 계정)

## 2026-12-03 — iOS TestFlight 푸시 실기기 테스트
- 원인 1: 운영 DB에 `20261128000000_add_device_push_tokens` 미적용 → 토큰 저장 실패. Vercel 빌드 명령(vercel.json)에는 `prisma migrate deploy`가 없으므로 마이그레이션은 수동 적용 필요 → `migrate deploy`로 적용 완료
- 재로그인 후 iOS FCM 토큰 등록 확인 (학생 계정)
- Firebase 콘솔 APNs 인증 키: 개발·프로덕션 모두 등록 (키 2DK2D525WJ, 팀 D44CVLNFAH) — 정상
- FCM 직접 발송(앱 홈 화면 상태) → 수신 성공 ✅
- 남은 확인: 교사 배포 알림 수신(홈 화면·앱 종료 상태), 알림 탭 시 이동, 앱 열린 상태 배너, 미션 리마인더, 로그아웃 후 차단
- 원인 2: 단어 시험 배정 5개 경로 중 교사 "시험 출제" 1곳만 푸시 호출 → 학원장 단어 시험 출제·세트+시험 만들기·일차별 자동 생성, 교사 세트+시험 만들기·일차별 자동 생성에 `notifyStudentsOfWordTests()` 추가 (여러 개면 1번만 발송, `/student/words`로 이동)
- 수정 배포(960eb82) 후 학원장 단어 시험 배정 → 알림 센터 수신 확인 ✅ (새벽 시간대라 수면 집중 모드로 배너 없이 알림 센터에만 표시된 것으로 보임)
- 발송 로그 추가: 성공·건너뜀도 Vercel 로그 `[push]`에 남김 (배포 시각 vs 발송 시각 비교용)
