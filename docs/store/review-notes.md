# 심사 메모 (App Review Notes · Google Play 앱 액세스)

작성일 2026-11-29. Apple "App Review Information › Notes"(4000자)와 Google "앱 액세스 › 안내"에 그대로 붙여 넣는다.

## 제출 전 준비 (한국어 메모)

- **데모 계정이 아직 없다.** 심사 전용 학원 1개("WegoUp Demo Academy" 등)에 학원장·교사·학생 계정을 만들고, 반 1개·학생 1명 배정, 학생에게 단어 세트·단어 시험 1개와 문법 과제 1개(필요하면 레벨 테스트 1개)를 배포해 둔다. 학생은 단어 몇 개를 학습해 "오늘 복습할 단어"와 오답 노트에 내용이 있게 한다
- 데모 학원은 구독이 만료되지 않게 관리자(SUPER_ADMIN)에서 기간을 넉넉히 잡는다 (만료 시 로그인 후 막히면 2.1 거절)
- 아이디는 정해지면 아래 `[아이디]` 자리에 넣는다. **비밀번호는 문서에 쓰지 않는다** — 제출 화면에서 직접 입력
- 푸시 알림은 Firebase·APNs 설정(`docs/push-notifications.md` "처음 한 번 준비")과 ivy 배포가 끝나야 실제로 동작한다. 그 전에는 메모의 푸시 설명이 사실과 달라지므로 설정을 먼저 끝낸다
- 메모의 오프라인 설명은 현재 구현(시작·페이지 로드 실패 시 앱에 내장된 `offline.html`과 다시 시도 버튼) 범위만 적었다

## Apple — Notes (영문, 붙여넣기용)

```
WegoUp English is an app for studying and managing English vocabulary and basic grammar step by step. It is used with Korean private English academies (hagwons): students learn words and grammar every day, and teachers assign word tests and grammar work and track progress. Academies subscribe to the service as organizations; teachers and students receive accounts from their academy through an invite code. Students without an invite code can also create a basic account in the app. Sign-in uses email and password only (no third-party or social login).

DEMO ACCOUNTS (all in the same demo academy)
1) Student  – ID: [아이디]  / Password: [제출 시 입력]
2) Teacher  – ID: [아이디]  / Password: [제출 시 입력]
3) Academy owner – ID: [아이디]  / Password: [제출 시 입력]

SUGGESTED STEPS
Student (main audience)
 1. Sign in with the Student account. Allow notifications when asked.
 2. Home: today's mission (words and grammar to study today) and learning progress.
 3. Words: open a word set and study it with flashcards, recall and spelling practice, then take the word test. "Today's review" brings back words at spaced intervals.
 4. Grammar: open the grammar map, choose a point and read the lesson, examples and check questions. Wrong answers are collected in the wrong-answer notes for review.
 5. Tests (optional): a short adaptive level test that finds the student's level so word sets and grammar start at the right point.
 6. Settings > "계정 탈퇴" (Delete account): account deletion is available here (it requires the password and permanently deletes all data, so please do not complete it on the demo account).

Teacher
 1. Sign in with the Teacher account.
 2. Words: create or open a word set and assign a word test to the class.
 3. Grammar: assign a grammar point to the class.
 4. Students > select the demo student: word test results, grammar progress and learning activity.
 5. Assigning a word test or grammar work sends a push notification to the demo student on the device where the student account is signed in.

Academy owner
 1. Sign in with the Owner account to see the academy dashboard and analytics.

NATIVE FEATURES
- Push notifications (APNs via Firebase Cloud Messaging): students are notified when a teacher assigns a word test, grammar assignment or test, and receive a daily mission reminder if the academy enables it. Tapping a notification opens the related screen.
- Offline handling: if the device has no connection or a page fails to load, the app shows a bundled native offline screen with a retry button instead of a browser error.
- Native splash screen, safe-area layout for the notch and home indicator, and links outside our domain open in the system browser.

PAYMENTS
The app does not offer any purchases, subscriptions, prices or payment links. Academy subscriptions are sold directly to academies as organizations outside the app (Guideline 3.1.3(c), enterprise/education services). Payment-related pages of the website are hidden in the app; if opened directly, the app shows only a notice with no link or call to action. Academy owner sign-up (which includes plan selection) is also not available in the app; academies are onboarded outside the app, and in the app new users can only join with an invitation code (teachers, students) or as students without a code.

ACCOUNT DELETION
All roles (student, teacher, owner) can delete their account in Settings. Deletion removes the account and all related data, including push tokens.

CONTACT
help@wegoupenglish.com / +82 2-6492-6363
```

## Google Play — 앱 액세스 (영문)

"모든 기능 또는 일부 기능이 제한됨" 선택 → 안내 추가 3건 (역할별). 각 항목:

| 이름 | 사용자 이름 | 비밀번호 | 기타 안내 |
|---|---|---|---|
| Student | [아이디] | [제출 시 입력] | Sign in → Home (today's mission) → Words (flashcards, word test, today's review) → Grammar (grammar map, lesson, check questions). No invite code or 2-step verification needed. |
| Teacher | [아이디] | [제출 시 입력] | Sign in → Words (assign a word test) → Grammar (assign a grammar point) → Students → select the demo student. Assigning sends a push notification to the student account. |
| Academy owner | [아이디] | [제출 시 입력] | Sign in → academy dashboard and analytics. No purchases are available in the app. |

## 확인 필요 (제출 전)

- **학생 AI 기능 결제 위험**: 위고업잉글리시 학원 학생은 웹에서 AI 크레딧을 사서 앱의 AI 플래시카드 등에 쓸 수 있다. 앱 안 결제 화면은 숨겼지만, 개인(소비자)이 웹에서 산 디지털 기능을 앱에서 쓰는 것은 3.1.3(c)(기관 판매) 범위 밖이고 3.1.3(b)는 같은 상품의 인앱결제를 요구한다. 심사에서 지적되면 ① 앱에서 학생 AI 크레딧 기능을 숨기거나 ② 해당 기능을 무료 범위로 바꾸는 방안 중 결정 필요. 데모 학생 계정은 AI 크레딧 기능이 없는 학원 소속으로 만드는 것을 권장
- 데모 학생 계정에서 랭킹·공지 화면에 실제 학생 이름이 보이지 않게 데모 학원은 분리
