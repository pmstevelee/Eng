# 위고업잉글리시 안드로이드·iOS 앱 출시 계획

작성일 2026-11-27. 1부는 검토 결과, 2부는 앱 개발 프롬프트, 3부는 ego lite로 가입·등록을 진행하는 프롬프트입니다.
프롬프트는 단계별로 나뉘어 있으니 Claude Code 새 세션에 한 단계씩 붙여넣어 쓰세요.

---

## 1부. 검토 결과

### 1-1. 현재 상태 (ivy 코드 확인)

| 항목 | 현재 상태 | 앱에 미치는 영향 |
|---|---|---|
| 구조 | Next.js 14 App Router + Server Actions + Supabase Auth, Vercel 배포 | 정적 export가 불가능 → 앱은 **운영 URL(`https://login.wegoupenglish.com`)을 불러오는 네이티브 껍데기**로 만든다 |
| 네이티브 프로젝트 | `android/`, `ios/`, `capacitor.config` 없음 | 새로 만들어야 함 |
| 로그인 | 이메일·비밀번호(Supabase). 소셜 로그인 없음 | **Sign in with Apple 의무 아님** (소셜 로그인을 넣으면 그때 같이 넣어야 함) |
| 결제 | PortOne·토스 결제: 학원장 구독/크레딧(`owner/billing`, `owner/credits`), **학생 크레딧 구매**(`student/credits`) | 학생이 앱 안에서 AI 크레딧(디지털 상품)을 사면 Apple 인앱결제(3.1.1)·Google Play 결제 정책 위반 → **앱에서는 결제 화면을 모두 숨기고 웹에서만 결제** |
| 계정 삭제 | 학원장만 `owner/settings`의 탈퇴 모달 있음 | Apple 5.1.1(v): 앱에서 가입할 수 있는 계정은 앱에서 삭제할 수 있어야 함 → **교사·학생 계정 삭제 화면 추가 필요** |
| 개인정보처리방침·약관 | `/privacy`, `/terms` 있음 | 스토어 등록 URL로 사용 가능. 앱 수집 항목(푸시 토큰 등) 반영해 갱신 |
| 마이크·카메라 | 관리자 문제 편집·AI 플래시카드에만 파일/이미지 업로드 | 앱에서 쓰는 기능만 권한 설명 문구(iOS `Info.plist`) 추가 |
| 아이콘 | `src/app/icon.png`, `apple-icon.png` | 1024×1024 스토어 아이콘·적응형 아이콘 별도 제작 |
| 대상 연령 | 중학생 중심, 만 14세 미만 포함 가능 | Google Play 타깃층·가족 정책, Apple 연령 등급 설문, 개인정보보호법 만 14세 미만 법정대리인 동의 확인 |

### 1-2. 방식 결정: Capacitor + 원격 URL (권장)

- **Capacitor**(Ionic)로 iOS/Android 프로젝트를 만들고 `server.url`을 운영 주소로 지정. Next.js 코드는 그대로 두고 Vercel 배포만 하면 앱 내용도 바로 바뀐다(스토어 재심사 없이 기능 업데이트).
- 단순 웹뷰 포장은 Apple 심사 **4.2(최소 기능)** 에서 거절될 위험이 크다. 1차 출시부터 아래 네이티브 기능을 넣는다.
  - 푸시 알림(과제·테스트 배포·미션 알림) — APNs(iOS) / FCM(Android)
  - 네이티브 스플래시·상태바·하단 안전영역, 안드로이드 뒤로가기 처리
  - 네트워크 끊김 시 오프라인 안내 화면(로컬 HTML)
  - 외부 링크(결제·유튜브 등)는 시스템 브라우저로 열기
- 대안 비교: PWA/TWA(안드로이드만 쉬움, iOS 불가), React Native 재작성(비용 과다) → 채택하지 않음.
- 네이티브 프로젝트는 ivy와 분리된 새 저장소 **`~/Downloads/wegoup_app`** 에 둔다(Vercel 빌드·Prisma와 충돌 없음). ivy에는 "앱에서 열렸는지" 감지·결제 숨김·푸시 토큰 저장 등 웹 쪽 수정만 한다.
- CLAUDE.md 규칙: **새 라이브러리 설치 전 반드시 사용자에게 물어본다** (Capacitor 패키지, firebase-admin 등).

### 1-3. 작업 환경 (이 iMac 기준)

| 도구 | 용도 | 비고 |
|---|---|---|
| Xcode 최신(26.x) + Command Line Tools | iOS 빌드·서명·업로드 | App Store 제출은 최신 SDK 빌드만 받음. 저장 공간 40GB 이상 |
| iOS 시뮬레이터 런타임 | 테스트·스크린샷 | Xcode › Settings › Components |
| Android Studio 최신 + Android SDK(최신 API) | 안드로이드 빌드·에뮬레이터 | Play Console이 요구하는 최신 targetSdk로 빌드 |
| JDK 21 | Gradle | Android Studio 내장 JBR 사용 가능 |
| Node 20 이상 | Capacitor CLI | ivy와 동일 |
| CocoaPods 또는 SPM | iOS 의존성 | Capacitor 버전에 맞춰 선택 |
| 실제 기기(아이폰·안드로이드 각 1대) | 푸시·결제 숨김 실기기 확인 | 시뮬레이터는 푸시 제한 있음 |
| Firebase 프로젝트 | FCM 푸시 | 무료 |

#### 이 iMac 점검 결과 (2026-11-27, 설치 완료)

설정은 `~/.zshrc` 끝의 "위고업잉글리시 모바일 앱 개발" 블록(백업 `~/.zshrc.bak-2026-11-27`).

| 항목 | 상태 | 조치 |
|---|---|---|
| 기기 | Intel(x86_64) iMac, macOS 15.7.4, RAM 8GB | 에뮬레이터·시뮬레이터 동시 실행은 무거움 → 안드로이드는 실기기 테스트 권장 |
| Xcode | 26.3, iOS SDK 26.2 | OK |
| iOS 시뮬레이터 런타임 | iOS 26.3 설치 완료 (iPhone 17 Pro Max, iPad Pro 13 등) | ✅ |
| CocoaPods | 1.15.2 | ✅ `LANG=en_US.UTF-8` 추가 |
| Android Studio | 2025.2, SDK platform 34·35·36, build-tools 35·36.1 | OK |
| 에뮬레이터 | Pixel_9a, Medium_Phone_API_36.1 (x86_64, RAM 2GB) | OK |
| Java | Android Studio 내장 JBR 21 | ✅ `JAVA_HOME` 지정 |
| ANDROID_HOME | `~/Library/Android/sdk`, cmdline-tools(sdkmanager 21.0) 설치 | ✅ |
| Node | 22.23.5 (`~/.local/node22`, 공식 배포판·SHA256 확인). 기존 `/usr/local/bin/node` 20은 그대로, PATH에서 22가 우선 | ✅ Homebrew는 Intel Tier 3라 설치 실패 |
| 디스크 | 내장 23GB 여유, SANDISK SSD 400GB 여유 | 런타임 설치 후 내장 디스크 빠듯 → wegoup_app 프로젝트는 SSD에 |

### 1-4. 계정·서류 (사람이 직접 해야 하는 것)

| 항목 | 비용 | 준비물 |
|---|---|---|
| Apple Developer Program (조직) | 연 US$99 | 사업자등록증 영문 상호, **D-U-N-S 번호**(무료 발급, 1~2주), 2단계 인증 Apple ID, 법적 권한 확인 가능한 대표 연락처, 회사 웹사이트(wegoupenglish.com) |
| Google Play Console (조직) | 1회 US$25 | D-U-N-S, 사업자 정보, 대표 신분증 인증, 전화·이메일 인증. **조직 계정이면 "테스터 12명·14일 비공개 테스트" 의무가 없음**(개인 계정은 의무) |
| Firebase | 무료 | Google 계정 |
| 심사용 데모 계정 | — | 학원장·교사·학생 각 1개 (초대코드 없이 바로 로그인 가능한 상태) |
| 고객지원 URL·이메일 | — | wegoupenglish.com 문의 페이지 |

> 개인 명의로 가입하면 스토어에 개인 이름이 판매자로 표시되고, Google은 비공개 테스트 12명·14일이 필요합니다. 사업자라면 **조직 계정**을 권장합니다.

### 1-5. 전체 순서와 예상 기간

1. D-U-N-S 확인/신청 (1~2주 대기) — **가장 먼저**
2. 그동안 앱 개발: wegoup_app 생성 → ivy 웹 수정 → 푸시 → 테스트 (1~2주)
3. Apple Developer·Google Play Console 가입 (승인 수일)
4. 번들 ID·Firebase·APNs 키 설정 → 서명 빌드
5. 스토어 정보·스크린샷·개인정보 설문 작성
6. 내부 테스트(TestFlight / Play 내부 테스트) → 심사 제출 (Apple 1~3일, Google 수일)

### 1-6. 심사 거절 위험과 대응

| 위험 | 대응 |
|---|---|
| Apple 4.2 웹뷰 포장 | 푸시·오프라인 화면·네이티브 UI 요소, 심사 메모에 네이티브 기능 설명 |
| Apple 3.1.1 / Play 결제 정책 | 앱 안에서 결제·가격·"웹에서 결제하세요" 링크 모두 숨김 |
| Apple 5.1.1(v) 계정 삭제 | 모든 역할에 앱 안 탈퇴 메뉴 |
| Apple 2.1 로그인 불가 | 심사 메모에 데모 계정·사용 순서 기재 |
| 미성년 대상 | 연령 등급·타깃층 정확히 신고, 광고 없음 명시 |

---

## 2부. 앱 개발 프롬프트 (Claude Code에 단계별로 붙여넣기)

### 프롬프트 A — 개발 환경 점검

```
위고업잉글리시 모바일 앱(iOS/Android) 개발 환경을 점검해줘. 설치는 하지 말고 확인만 해.
- xcodebuild -version, xcode-select -p, 시뮬레이터 런타임 목록(xcrun simctl list runtimes)
- Android Studio 설치 여부, ANDROID_HOME/sdkmanager, 설치된 platform·build-tools, java -version
- node -v, npm -v, pod --version
- 디스크 여유 공간
결과를 표로 정리하고, 부족한 항목은 설치 방법(명령어 또는 다운로드 위치)과 예상 용량을 알려줘.
내가 직접 설치해야 하는 것(Xcode, Android Studio)은 순서대로 안내만 해줘.
```

### 프롬프트 B — Capacitor 앱 프로젝트 생성 (새 저장소)

```
~/Downloads/wegoup_app 에 위고업잉글리시 네이티브 앱 프로젝트를 만들어줘. ivy 저장소는 이 단계에서 건드리지 마.
docs/mobile-app-release-plan.md(ivy)의 1부를 먼저 읽고 따를 것.

요구사항
- Capacitor 최신 안정 버전, iOS + Android 플랫폼
- 앱 이름: 위고업잉글리시 / appId(번들 ID): com.wegoupenglish.app (다르게 하고 싶으면 설치 전에 물어봐)
- server.url = https://login.wegoupenglish.com, allowNavigation은 wegoupenglish.com 하위 도메인과 Supabase 도메인만
- webDir에는 로컬 오프라인 안내 페이지(offline.html, 한국어, 다시 시도 버튼)만 둔다
- WebView user agent 끝에 " WegoupApp/<버전> (<ios|android>)" 를 붙여 웹이 앱을 감지할 수 있게
- 플러그인: splash-screen, status-bar, app(안드로이드 뒤로가기·딥링크), browser(외부 링크를 시스템 브라우저로), network(오프라인 감지), push-notifications
- 외부 도메인 링크·target=_blank는 시스템 브라우저로 연다
- 아이콘·스플래시: ivy의 src/app/icon.png 를 원본으로 @capacitor/assets 로 생성 (색: 흰 배경 + #1865F2, 그라디언트 금지)
- iOS Info.plist 권한 문구는 실제 쓰는 기능만, 한국어로
- Android: 최신 targetSdk, 릴리스 빌드는 AAB, 서명 키스토어 생성 방법은 안내만(키스토어·비밀번호는 내가 직접 만들고 Git에 넣지 않음)

규칙
- npm 패키지를 설치하기 전에 설치할 목록과 버전을 먼저 보여주고 내 승인을 받아
- .env, 키스토어, google-services.json, GoogleService-Info.plist, .p8 키는 .gitignore 에 넣어
- 끝나면 iOS 시뮬레이터와 안드로이드 에뮬레이터에서 실행해 로그인 화면이 뜨는지 스크린샷으로 확인
- git init 후 첫 커밋까지 하고, GitHub 원격 저장소 생성은 나에게 물어봐
```

### 프롬프트 C — ivy 웹 쪽 앱 대응 수정

```
ivy에서 모바일 앱(WebView) 대응 작업을 해줘. docs/mobile-app-release-plan.md 1부 참고.
앱 감지: user agent에 "WegoupApp/" 포함 여부. 서버(헤더)와 클라이언트 둘 다 쓸 수 있게 src/lib/app-shell.ts 에 isAppShell() 유틸을 만들어.

1. 결제 숨김 (Apple 3.1.1 / Google Play 결제 정책)
   - 앱에서는 student/credits, owner/credits, owner/billing 등 결제·가격·구독 구매 화면과 메뉴, 결제 유도 문구·링크를 모두 숨긴다
   - 직접 URL로 들어오면 "결제는 웹사이트에서 이용할 수 있어요" 정도의 안내만 보여주고 외부 결제 링크는 넣지 않는다
   - 크레딧 부족 안내 등 결제로 이어지는 버튼도 찾아서 처리 (grep: requestPayment, PortOne, tosspayments, credits, billing)
2. 계정 삭제 (Apple 5.1.1(v))
   - 교사·학생도 설정에서 "계정 삭제"를 할 수 있게. 학원장 탈퇴(withdraw-modal)와 같은 원칙: Prisma 트랜잭션 + Supabase Auth 삭제, 본인 데이터 완전 삭제
   - 삭제 전 확인 모달(되돌릴 수 없음 안내), 한국어 UI
3. 앱 화면 다듬기
   - viewport-fit=cover, safe-area inset 패딩(상단 노치·하단 홈 바)
   - 앱에서는 랜딩 페이지 대신 바로 /login 으로
   - 비밀번호 재설정 메일 링크가 앱 밖 브라우저에서 열려도 문제없는지 확인
4. 푸시 토큰 저장 (다음 단계 준비)
   - device_push_tokens 테이블(Prisma): userId, token, platform(IOS/ANDROID), 마지막 사용 시각, unique(token)
   - 등록/해제 Server Action. 마이그레이션은 npx prisma migrate dev --name add_device_push_tokens
   - 탈퇴 시 토큰도 삭제

규칙: any 금지, 기존 파일 삭제 금지, 새 라이브러리 설치 전 질문. 변경 후 npm run lint, npm test, 그리고 브라우저 미리보기에서 user agent를 앱으로 바꿔 결제 메뉴가 사라지는지 확인해줘.
```

### 프롬프트 D — 푸시 알림

```
위고업잉글리시 앱 푸시 알림을 연결해줘 (wegoup_app + ivy).
- Firebase 프로젝트 생성과 APNs 인증 키(.p8) 발급은 내가 하거나 3부 ego lite 프롬프트로 진행한다. 키 파일 경로와 값은 내가 .env 에 넣을게 — 필요한 환경변수 이름만 .env.example 에 추가해
- Android: FCM, iOS: APNs(또는 FCM 경유) 중 하나로 통일하고 이유를 설명해. 서버 발송 라이브러리(firebase-admin 등)는 설치 전에 물어봐
- 앱: 로그인 후 권한 요청 → 토큰을 ivy Server Action으로 등록, 로그아웃 시 해제, 알림 탭 시 해당 화면으로 이동(딥링크)
- ivy: src/lib/push/send.ts 에 사용자별 발송 함수, 만료 토큰 자동 정리
- 첫 알림 종류: 교사가 테스트/과제 배포 시 학생에게, 일일 미션 리마인더(기존 알림톡 설정과 겹치지 않게 학원 설정에 on/off)
- 실기기 테스트 방법을 단계별로 알려줘
```

### 프롬프트 E — 스토어 제출 자료 만들기

```
위고업잉글리시 앱 스토어 제출 자료를 docs/store/ 에 만들어줘.
- 앱 이름(30자), 부제(Apple 30자), 짧은 설명(Google 80자), 전체 설명(4000자 이내), 키워드(Apple 100자), 카테고리 제안(교육)
- 스크린샷: iOS 6.9인치(1320×2868)·iPad 13인치, Android 휴대전화 — 시뮬레이터/에뮬레이터에서 학생 홈, 레벨 테스트, 문법 강의, 단어 학습, 교사 대시보드를 데모 계정으로 캡처. 결제 화면 금지
- Google 그래픽 이미지 1024×500
- 개인정보 설문 답안 초안: Apple App Privacy(수집 데이터·연결 여부·추적 없음), Google 데이터 보안(수집·공유·암호화·삭제 요청 가능)
- 연령 등급 설문 답안 초안, Google 타깃층·콘텐츠 설문, 광고 없음
- 심사 메모(영문): 데모 계정 3개 역할별 사용 순서, 네이티브 기능(푸시·오프라인) 설명, 결제는 앱에서 제공하지 않음
- /privacy 페이지에 앱에서 추가로 수집하는 항목(푸시 토큰, 기기 정보) 반영이 필요한지 검토
데모 계정 비밀번호는 문서에 쓰지 말고 "[제출 시 입력]"으로 비워 둬.
```

### 프롬프트 F — 서명 빌드와 업로드

```
위고업잉글리시 앱 릴리스 빌드를 만들어줘.
iOS: Xcode에서 Team 선택, Automatic signing, 버전/빌드 번호 설정 → Archive → App Store Connect 업로드(TestFlight). 계정 로그인·2단계 인증은 내가 한다
Android: 내가 만든 키스토어로 서명한 AAB(release) 빌드, Play App Signing 사용 전제. 키스토어 비밀번호는 내가 터미널에서 직접 입력
각 단계에서 내가 직접 클릭/입력해야 하는 부분을 표시하고, 업로드 후 TestFlight 내부 테스트와 Play 내부 테스트 트랙에 배포하는 순서를 알려줘.
```

---

## 3부. ego lite 가입·등록 프롬프트

공통 원칙(모든 단계 프롬프트 앞에 붙여 쓰기):

```
[공통 규칙 — ego lite 스토어 작업]
- ego-browser 스킬을 먼저 읽고(ego-browser skill) ego lite로 진행한다. 작업 공간 이름: "store {단계명} {날짜시각}"
- 로그인, 비밀번호, 2단계 인증 코드, 신분증 업로드·본인 인증, 결제 카드 입력은 모두 내가 ego lite 화면에서 직접 한다. 그 화면이 나오면 멈추고 "직접 해주세요"라고 알려준 뒤 내가 끝났다고 할 때까지 기다린다
- 약관·계약 동의, 계정 생성, 결제, "제출/Submit/심사 요청/게시" 같은 되돌릴 수 없는 버튼은 누르기 전에 무엇을 누르는지 말하고 내 승인을 받는다
- 회사 정보(상호·주소·전화·D-U-N-S 등)는 docs/store/company-info.md 에 내가 적어 둔 값만 쓴다. 없는 값은 추측하지 말고 물어본다
- 요소를 찾지 못하거나 화면이 예상과 다르면 추측 클릭 없이 멈추고 스크린샷과 함께 알려준다
- 단계가 끝나면 docs/store/progress.md 에 날짜, 한 일, 받은 ID(Team ID, 앱 ID 등 — 비밀값 제외), 다음 할 일을 기록한다
```

> 시작 전에 `docs/store/company-info.md` 를 직접 만들어 두세요: 영문/국문 상호, 사업자등록번호, 영문 주소, 대표자, 대표 전화, 담당자 이메일, 웹사이트, D-U-N-S 번호(받은 뒤), 고객지원 URL, 개인정보처리방침 URL(https://wegoupenglish.com/privacy). 비밀번호·카드 번호는 적지 마세요.

### 1단계 — D-U-N-S 번호 확인/신청

```
[공통 규칙] + 
ego lite로 Apple의 D-U-N-S 조회 페이지(developer.apple.com/enroll/duns-lookup)를 열어 우리 회사 D-U-N-S 번호가 이미 있는지 확인해줘.
- Apple ID 로그인은 내가 한다
- company-info.md 의 영문 상호·주소로 조회. 결과가 있으면 번호를 company-info.md 에 기록
- 없으면 신청 양식을 채우기 전에 입력할 값을 표로 보여주고 승인받은 뒤 입력, 제출 버튼은 내 승인 후
- 발급 예상 기간과 확인 메일을 기다리는 동안 할 일을 progress.md 에 기록
```

### 2단계 — Apple Developer Program 조직 가입

```
[공통 규칙] +
ego lite로 Apple Developer Program 조직(Organization) 가입을 진행해줘 (developer.apple.com/programs/enroll).
1. 내가 Apple ID로 로그인·2단계 인증 (Apple ID에 2단계 인증이 켜져 있어야 함)
2. 개인/조직 선택 화면에서 조직 선택 — 선택 전에 확인받기
3. company-info.md 값으로 법인 정보·D-U-N-S·웹사이트 입력 (입력 전 표로 확인)
4. 약관 동의와 제출은 내 승인 후
5. 결제(연 US$99)는 내가 직접. Apple이 대표 확인 전화를 하거나 Apple Developer 앱(아이폰)으로 진행하라고 하면 그 안내를 정리해 알려줘
완료 후 Team ID를 progress.md 에 기록.
```

### 3단계 — Google Play Console 조직 계정 가입

```
[공통 규칙] +
ego lite로 Google Play Console 개발자 계정(조직)을 만들어줘 (play.google.com/console/signup).
1. Google 계정 로그인은 내가 한다 (회사용 Google 계정 권장)
2. 계정 유형 "조직" 선택 전 확인받기
3. 개발자 이름(스토어 표시명: 위고업잉글리시), 조직 정보, D-U-N-S, 연락처, 웹사이트 입력 — 입력 전 표로 확인
4. 앱 개수·수익 방식 등 설문은 답안을 먼저 보여주고 승인받기 (무료 앱, 광고 없음, 인앱결제 없음)
5. 등록비 US$25 결제, 신분증·전화 인증은 내가 직접
6. 계약 동의·제출은 내 승인 후
인증 대기 상태와 예상 기간을 progress.md 에 기록.
```

### 4단계 — Apple 번들 ID·APNs 키·App Store Connect 앱 생성

```
[공통 규칙] +
Apple Developer 승인 후 진행. ego lite로:
1. Certificates, Identifiers & Profiles > Identifiers 에서 App ID 등록: com.wegoupenglish.app, Capabilities는 Push Notifications만 (Sign in with Apple 등은 체크하지 않음). Register 전 확인
2. Keys 에서 APNs 키 생성 — .p8 파일은 한 번만 다운로드된다. 다운로드 버튼은 내 승인 후 누르고, 파일은 ~/Downloads 에 두고 내가 안전한 곳으로 옮긴다. Key ID와 Team ID만 progress.md 에 기록(파일 내용은 기록 금지)
3. App Store Connect > 앱 > 새로운 앱: 플랫폼 iOS, 이름 위고업잉글리시, 기본 언어 한국어, 번들 ID 위 값, SKU wegoupenglish-ios, 사용자 접근 전체. 생성 전 확인
4. 계약/세금/금융 정보: 무료 앱이라 유료 앱 계약은 필요 없음 — 화면에서 요구하는 것이 있으면 멈추고 알려줘
Apple ID(앱 번호)를 progress.md 에 기록.
```

### 5단계 — Firebase 프로젝트·FCM

```
[공통 규칙] +
ego lite로 Firebase 콘솔(console.firebase.google.com)에서:
1. 프로젝트 "wegoupenglish" 생성 — Google 애널리틱스는 사용 안 함(기본 끄기). 약관 동의는 내 승인 후
2. Android 앱 추가: 패키지명 com.wegoupenglish.app → google-services.json 다운로드(승인 후). 파일은 wegoup_app/android/app/ 에 내가 넣는다
3. iOS 앱 추가: 번들 ID com.wegoupenglish.app → GoogleService-Info.plist 다운로드(승인 후)
4. 프로젝트 설정 > 클라우드 메시징 > Apple 앱 구성에 APNs 키(.p8) 업로드는 내가 직접 파일 선택. Key ID·Team ID 입력은 progress.md 값 사용
5. 서버 발송용 서비스 계정 키 생성은 내 승인 후, 파일은 Git에 넣지 않는다
```

### 6단계 — App Store Connect 앱 정보 입력과 심사 제출

```
[공통 규칙] +
TestFlight에 빌드가 올라간 뒤 진행. docs/store/ 자료를 사용해 ego lite로 App Store Connect 를 채워줘.
1. 앱 정보: 부제, 카테고리(교육), 연령 등급 설문(docs/store 답안), 개인정보처리방침 URL
2. 앱 개인정보: docs/store 의 App Privacy 답안대로 입력 — 입력 전 요약해서 확인받기. "추적" 없음
3. 버전 1.0: 스크린샷 업로드(파일 선택은 ego lite 파일 선택 API 사용), 설명, 키워드, 지원 URL, 마케팅 URL, 저작권
4. 빌드 선택, 수출 규정(암호화): 표준 HTTPS만 사용 → 면제 해당 여부를 확인하고 답안을 먼저 보여줘
5. 앱 심사 정보: 연락처, 데모 계정 아이디 입력. 비밀번호 칸은 내가 직접 입력. 심사 메모는 docs/store 영문 메모
6. 가격: 무료, 배포 국가: 대한민국(추가 국가는 물어봐)
7. 저장까지만 하고 "심사에 추가/제출" 버튼은 누르지 말고 멈춘다. 빠진 항목 목록을 보여주면 내가 확인 후 제출 여부를 정한다
```

### 7단계 — Google Play 앱 생성·정책 설문·출시

```
[공통 규칙] +
Play Console 인증 완료와 AAB 빌드 후 진행. docs/store/ 자료로 ego lite에서:
1. 앱 만들기: 이름 위고업잉글리시, 기본 언어 한국어, 앱, 무료. 선언 체크와 생성은 승인 후
2. 앱 설정 > 앱 콘텐츠: 개인정보처리방침, 앱 액세스(데모 계정 — 비밀번호는 내가 입력), 광고(없음), 콘텐츠 등급 설문, 타깃층 및 콘텐츠(연령대는 답안을 보여주고 확인), 데이터 보안, 정부 앱 아님, 금융 기능 없음, 건강 앱 아님
3. 스토어 등록정보: 짧은/전체 설명, 아이콘 512×512, 그래픽 이미지 1024×500, 휴대전화 스크린샷, 카테고리 교육, 연락처
4. 테스트 > 내부 테스트: 새 버전 만들기 → AAB 업로드(파일 선택은 내가 지정한 경로), Play App Signing 사용 동의는 승인 후, 테스터 이메일 목록은 내가 알려준 것만
5. 프로덕션 출시는 만들기·검토까지만 하고 "프로덕션으로 출시 시작/검토를 위해 전송"은 누르지 말고 멈춘다
대시보드의 남은 할 일 목록을 progress.md 에 기록.
```

### 8단계 — 심사 결과 대응

```
[공통 규칙] +
ego lite로 App Store Connect 해결 센터와 Play Console 받은편지함·정책 상태를 확인해줘.
- 거절/경고가 있으면 사유 원문(가이드라인 번호)을 요약하고, 코드로 고칠 것과 답변으로 해결할 것을 나눠 제안해
- 심사팀 답변 메시지는 초안만 보여주고, 보내기는 내 승인 후
```

---

## 4부. 남은 작업 프롬프트 (2026-11-30 작성)

Play Console 조직 계정(D-U-N-S 대기)이 없어도 지금 할 수 있는 것들. 남은 목록 전체는 `docs/store/progress.md` "출시까지 남은 작업 정리".
결정된 것: Google 타깃층은 **초등학생 제외(A안)** — `docs/store/ratings-and-audience.md`.

| 순서 | 프롬프트 | 먼저 끝나야 하는 것 | 사용자 몫 |
|---|---|---|---|
| 1 | G. /privacy 수정 | — | 만 14세 미만 처리 방식 선택 |
| 2 | H. 운영 확인·앱 아이콘 | — | 1024px 원본 로고 파일 경로 |
| 3 | I. Android 업로드 키·AAB | — | keytool·빌드 비밀번호 입력 |
| 4 | J. 데모 학원·계정 | G 이후 권장 | 로그인·비밀번호 입력 |
| 5 | K. 스크린샷 | J | 시뮬레이터·에뮬레이터 로그인 |
| 6 | L. iOS Archive → TestFlight | H(아이콘) | Xcode 로그인·업로드 클릭 |
| 7 | M. 푸시 실기기 테스트 | J, L | 아이폰·안드로이드폰 설치 |
| 8 | N. ASC 심사 정보 입력(제출 직전까지) | G, J, K, L | 데모 비밀번호, 제출 승인 |

G·H·I는 서로 독립이라 각각 새 세션에서 동시에 돌려도 된다(G와 H는 같은 ivy 레포를 건드리므로 커밋 순서만 주의). Play Console 등록(앱 만들기~프로덕션 준비)은 조직 계정이 생긴 뒤 3부 7단계 프롬프트로 진행.

### 프롬프트 G — /privacy 개인정보처리방침 앱 대응 수정

```
docs/store/privacy-page-review.md 의 "반영 필요" 항목대로 src/app/(landing)/privacy/page.tsx 를 고쳐줘.
- 1~3번(푸시 토큰·기기 정보 수집, 알림 발송 목적, 보유 기간), 수탁사·국외 이전 표(Google FCM, Apple APNs, 누락된 PortOne·토스페이먼츠·알림톡 대행사), 5번 기존 오류·오타
- 알림톡 대행사 실제 업체명은 코드·.env.example 에서 찾아보고, 확실하지 않으면 추측하지 말고 물어봐
- 4번 만 14세 미만: Google 타깃층은 초등학생 제외로 결정했지만 중1(만 13세)은 남는다. 처리 방식(① 학생 가입에 생년월일+보호자 동의 단계 추가 ② 학원장 약관에 "학원이 보호자 동의를 받음" 조항 ③ 처리방침 문구만 보강) 선택지를 장단점과 함께 먼저 보여주고 내 결정을 받은 뒤 진행해. ①이면 가입 화면 변경 범위도 먼저 보여줘
- 시행일과 변경 이력(이전 버전 보기 방식이 있으면 그대로) 갱신
- 수정 후 docs/store/privacy-answers.md(Apple·Google 설문 답)와 내용이 어긋나는 곳이 없는지 대조표로 보여줘
- CLAUDE.md 랜딩페이지 규칙대로 ~/Downloads/wegoup_website 에도 같은 변경을 반영하고 그 레포에 push (ivy 커밋·push는 내 승인 후)
- 완료 후 docs/store/privacy-page-review.md 에 반영 결과, progress.md 에 기록
```

### 프롬프트 H — 운영 배포 확인과 앱 아이콘 교체

```
1) fa3403a(앱에서 학원장 가입 차단) 운영 확인: https://login.wegoupenglish.com 에 앱 User-Agent(`WegoupApp/1.0.0 (ios)`)로 /register/owner, /owner/billing 이 "앱에서는 이용할 수 없는 화면이에요" 안내로 바뀌는지, 웹 UA로는 원래 화면인지 curl 로 확인. 가입 유형 선택 화면에서 앱 모드일 때 원장 링크가 숨겨지는지도
2) 앱 아이콘 교체 (/Volumes/SANDISK SSD/Downloads/wegoup_app): 1024×1024 원본 로고는 [경로를 여기에 적기]. 투명 배경이 있으면 Apple용은 흰 배경으로 채워(알파 금지)
   - iOS AppIcon 1024, Android 적응형 아이콘(전경/배경)과 레거시 mipmap 전 해상도, Play 스토어용 512×512 PNG(32-bit, 1MB 이하) → ivy/docs/store/graphics/google-icon-512.png
   - 새 라이브러리(@capacitor/assets 등)가 필요하면 설치 전에 물어봐. exFAT라 node_modules/.bin 이 비어 있으니 node 로 직접 실행
   - Android 에뮬레이터 debug 빌드로 홈 화면 아이콘 확인(iOS 시뮬레이터와 동시 실행 금지 — RAM 8GB)
3) 결과를 docs/store/progress.md 에 기록, release-build-guide.md 의 "앱 아이콘" 행 갱신. 앱 레포 커밋은 내 승인 후
```

### 프롬프트 I — Android 업로드 키스토어와 릴리스 AAB

```
docs/store/release-build-guide.md 5~6단계대로 위고업잉글리시 Android 릴리스 AAB를 만들자 (Play Console 계정은 아직 없음 — 업로드는 나중).
- 업로드 키스토어는 내가 터미널에서 직접 만든다: 실행할 keytool 명령(내장 디스크 ~/keystores/wegoup-upload.jks)을 보여주고 내가 했다고 할 때까지 기다려. 다른 앱(MEMI 등) 키스토어 재사용 금지
- android/keystore.properties 작성(비밀번호 없이, .gitignore 확인)
- versionCode 1 / versionName "1.0" 확인 → npm run android:release 는 비밀번호 입력이 필요하니 내가 터미널에서 실행하도록 명령만 알려줘
- 끝나면 release/wegoup-1.0-1.aab 존재, 서명(jarsigner -verify), 업로드 인증서 SHA-256 을 확인해서 progress.md 에 기록 (비밀번호·키 파일은 기록 금지)
- 키스토어 백업 방법(SSD 아닌 곳 + 별도 매체/비밀번호 관리자)을 알려주고 progress.md 의 백업 항목에 추가
```

### 프롬프트 J — 심사용 데모 학원·계정 만들기

```
docs/store/review-notes.md "제출 전 준비"대로 심사용 데모 학원과 계정 3개를 운영(login.wegoupenglish.com)에 만들자. ego-browser 스킬로 ego lite에서 진행.
- 학원 "WegoUp Demo Academy", 학원장·교사·학생 각 1명. 아이디(이메일)는 help@wegoupenglish.com 별칭(+demo-owner 등)을 제안하고 내 승인 후 사용. 비밀번호 입력과 로그인은 내가 직접
- 학원장 가입은 웹(일반 UA)에서. 관리자(SUPER_ADMIN)에서 구독을 넉넉히(1년 이상) 잡아 만료로 막히지 않게 — 결제·입금 처리 화면은 누르기 전에 확인받기
- 반 1개, 학생 배정, 단어 세트·단어 시험 1개, 문법 과제 1개(필요하면 레벨 테스트 1개) 배포. 학생으로 단어 몇 개를 학습·오답을 만들어 "오늘 복습할 단어"와 오답 노트에 내용이 있게
- 실제 학원·학생 데이터는 절대 건드리지 않는다. 데모 학원 안에서만 작업
- 앱 UA로 세 계정 로그인 후 결제·구독·가격이 보이지 않는지 확인
- review-notes.md 의 [아이디] 자리에 아이디 기입(비밀번호는 쓰지 않음), progress.md 기록
```

### 프롬프트 K — 스토어 스크린샷 촬영

```
docs/store/screenshots/README.md 계획대로 스크린샷을 찍어줘 (데모 계정 — 로그인은 내가 한다).
- 순서: iOS 6.9"(iPhone 17 Pro Max 시뮬레이터) → iPad 13" → Android(Pixel_9a, 촬영 중에만 wm size 1080x1920). 시뮬레이터와 에뮬레이터 동시 실행 금지
- 상태 표시줄 9:41 정리, 결제·크레딧·가격·실명 화면 금지, 초등학생 대상으로 보이는 화면·문구 피하기(Google 타깃층 초등 제외 결정)
- 촬영 후 크기 검사 결과 표, 사진을 나에게 보내 확인받기. 문구 얹은 버전은 원본 확인 후 내가 원하면
- progress.md 기록
```

### 프롬프트 L — iOS Archive → TestFlight 내부 테스트

```
docs/store/release-build-guide.md 1·3·4단계대로 iOS 1.0 (1) 빌드를 TestFlight에 올리자 (ASC 앱 ID 6840806035 이미 있음, 내장 디스크 여유 확인 먼저 — 5GB 이상).
- npx cap sync ios 후 Xcode 열기. Apple ID 로그인·Team 선택·Archive·Distribute·Upload 클릭은 내가 한다 — 각 단계에서 무엇을 누를지 알려주고 기다려
- Firebase SPM 때문에 DerivedData 는 기본(내장 디스크) 경로 사용 — exFAT SSD 경로면 '._' 파일로 실패
- 업로드 처리 완료 후 ego lite로 ASC TestFlight 탭에서 빌드 상태 확인, 내부 테스트 그룹 만들기·테스터 추가는 내가 알려준 사람만, 그룹에 빌드 추가 전 확인받기
- progress.md 기록
```

### 프롬프트 M — 푸시 알림 실기기 테스트

```
docs/push-notifications.md "실기기 테스트"대로 푸시를 확인하자 (데모 계정 사용).
- iPhone: TestFlight 빌드(또는 Xcode 직접 설치)로 학생 로그인 → 알림 허용 → 교사 계정(웹)으로 데모 반에 테스트 배포 → 알림 수신·탭 시 해당 화면 이동 확인
- Android: 실기기가 있으면 debug 빌드 설치 후 같은 확인. 없으면 에뮬레이터(Google Play 이미지)로
- device_push_tokens 에 토큰이 생기고 로그아웃 시 지워지는지 DB 확인(데모 학생만 조회)
- 학원장 설정(데모 학원)에서 푸시 항목 저장 확인
- 실패하면 Vercel 로그·FCM 응답으로 원인을 찾고, 결과를 docs/push-notifications.md 와 progress.md 에 기록
```

### 프롬프트 N — App Store Connect 심사 정보 입력 (제출 직전까지)

```
[공통 규칙] +
ego lite로 App Store Connect 앱(ID 6840806035) iOS 1.0 버전의 남은 항목을 채워줘.
- 앱 심사 정보: 로그인 필요, 데모 아이디(review-notes.md), 비밀번호는 내가 입력, 연락처(company-info.md), 영문 메모(review-notes.md Apple Notes)
- 스크린샷: docs/store/screenshots/ios-6.9, ipad-13 업로드(파일 선택은 내가 지정한 경로)
- 빌드: TestFlight에 올라간 1.0 (1) 선택, 수출 규정 답 확인
- 프로모션 텍스트(listing.md에 있으면), 출시 방식(수동 출시 권장 — 확인받기)
- /privacy 수정(프롬프트 G)이 배포됐는지 먼저 확인. 안 됐으면 멈춤
- "심사에 추가"/"심사를 위해 제출"은 누르지 말고 멈춘 뒤, 남은 경고 목록을 보여줘
- progress.md 기록
```
