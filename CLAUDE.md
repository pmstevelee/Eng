# EduLevel LMS - 프로젝트 규칙

## 기술 스택 (절대 변경 금지)
- Next.js 14 (App Router) + TypeScript
- Tailwind CSS + shadcn/ui
- Supabase (PostgreSQL) + Supabase Auth
- Prisma ORM
- Vercel 배포
- OpenAI API (기본 gpt-4o-mini — 모델명은 `src/lib/openai/models.ts`의 `AI_MODEL`/`AI_CONTENT_MODEL` 사용, 하드코딩 금지)

## 코드 규칙
- 모든 컴포넌트는 TypeScript (.tsx)
- Server Components 우선 사용, 클라이언트 필요 시만 "use client"
- Server Actions 사용 (API Routes는 외부 연동만)
- 한국어 UI (에러 메시지, 라벨, 버튼 모두 한국어)
- shadcn/ui 컴포넌트 우선 사용
- 파일명: kebab-case (예: student-list.tsx)
- 함수명: camelCase
- 타입명: PascalCase

## 폴더 구조
- src/app/(auth)/ : 로그인 관련
- src/app/(dashboard)/owner/ : 학원장 페이지
- src/app/(dashboard)/teacher/ : 교사 페이지
- src/app/(dashboard)/student/ : 학생 페이지
- src/components/ui/ : shadcn/ui
- src/components/shared/ : 공통 컴포넌트
- src/lib/ : 유틸리티, Supabase, Prisma 클라이언트
- src/types/ : TypeScript 타입
- src/hooks/ : 커스텀 훅

## DB
- Prisma 스키마: prisma/schema.prisma
- 마이그레이션: npx prisma migrate dev --name 설명
- Supabase RLS 정책 적용됨

## 사용자 역할 (4개만, 학부모 없음)
- SUPER_ADMIN: 전체 관리
- ACADEMY_OWNER: 학원 관리
- TEACHER: 테스트/학생 관리
- STUDENT: 테스트 응시/학습

## 절대 하지 말 것
- 새로운 드라이버리를 설치하기 전에 반드시 물어볼 것
- 기존 파일을 삭제하지 말 것 (수정만)
- .env 파일을 Git에 커밋하지 말 것
- any 타입 사용 금지

## 랜딩페이지 작업 규칙
- 랜딩페이지 관련 작업은 `~/Downloads/wegoup_website` 레포에서 진행
- GitHub 저장소: https://github.com/pmstevelee/wegoup_website
- 랜딩페이지 작업 완료 후 반드시 해당 레포에 push
- 로컬 경로: `~/Downloads/wegoup_website`
- ivy의 `src/app/(landing)/` 및 `src/components/landing/` 변경 시 wegoup_website에도 동기화
- 로그인/무료체험 버튼 링크: `https://login.wegoupenglish.com`
- 내부 앱 링크(`/register/owner`, `/login`)는 모두 `https://login.wegoupenglish.com` 으로 처리

## UI/UX 디자인 시스템
### 디자인 철학
- Khan Academy 스타일: 깔끔하고 신뢰감 있는 교육 플랫폼
- 플랫 디자인, 최소한의 그림자 (shadow-sm까지만)
- 넉넉한 여백, 콘텐츠 중심 레이아웃
- 모바일 우선 반응형

### 핵심 색상 (반드시 준수)
- 주요 액션/링크: primary-700 (#1865F2)
- 성공/정답: accent-green (#1FAF54)
- 경고/배지: accent-gold (#FFB100)
- 에러/오답: accent-red (#D92916)
- AI/분석: accent-purple (#7854F7)
- 사이드바: primary-900 (#0C2340)
- 본문: gray-900 (#21242C)
- 페이지 배경: gray-50 (#F7F8F9)

### 영역 색상 (5영역)
- Grammar: #1865F2 (블루)
- Vocabulary: #7854F7 (퍼플)
- Reading: #0FBFAD (틸)
- Writing: #E35C20 (오렌지)
- Listening: #E91E8A (핑크)

### 컴포넌트 원칙
- 버튼 최소 높이 44px (터치 타겟)
- Input 최소 높이 44px
- 카드: rounded-xl border border-gray-200 (그림자 거의 없음)
- 테이블 헤더: bg-gray-50 text-gray-500 text-sm uppercase
- 배지: rounded-full, 상태별 색상 (green/gold/red/blue)
- 빈 상태: 중앙 아이콘 + 설명 + 액션 버튼

### 금지 사항
- 그라디언트 사용 금지
- 과도한 그림자 금지 (shadow-lg 이상)
- 밝은 배경에 밝은 텍스트 금지
- 네온/형광 색상 금지
- 둥근 모서리 과도하게 크게 금지 (rounded-2xl까지만)

## 로고 정책
- 이미지 로고 사용 안 함
- 사이드바: 학원 business_name 텍스트 (bold, white)
- 로그인/가입: "EduLevel" 텍스트 로고
- 관리자: "EduLevel Admin"

## 구독 모델
- 선불 구독제 (월/연), 14일 무료 체험
- 학원장: 직접 가입 + 학원 생성 + 초대코드 발급
- 교사/학생: 초대코드로 가입
- 결제: 수동 입금 확인 (관리자)

## 데이터 삭제
- 탈퇴 시 모든 데이터 완전 삭제
- Prisma 트랜잭션 + Supabase Auth 삭제

## 레벨 시스템 (10단계, 적응형)
- Level 1 (Pre-A1) ~ Level 10 (C1+)
- 점수 기반: 0~10 = Lv1, 11~20 = Lv2, 21~30 = Lv3, ..., 91~100 = Lv10
- 레벨 상수: `src/lib/constants/levels.ts`의 `LEVELS`, `LEVEL_UP_THRESHOLDS`, `LEVEL_COLORS` 사용
- 레벨 표시: `getLevelInfo(level)`, `LEVEL_COLORS[level]` 사용
- 점수→레벨 변환: `scoreToLevel(score)` 함수 사용
- 레벨업 기준: `LEVEL_UP_THRESHOLDS[].requiredAvg` (최근 3회 평균)
- CEFR 목록: `CEFR_LEVEL_LIST` (Pre-A1, A1 하, A1 상, A2 하, A2 상, B1 하, B1 상, B2 하, B2 상, C1+)
- 기존 5단계에서 하드코딩된 1~5 범위는 모두 1~10으로 변경됨
- DB 마이그레이션 스크립트: `scripts/migrate-levels.ts`

## 레벨 승급 시스템
- 레벨은 레벨 테스트(적응형 배치 시험)로만 직접 결정
- 승급 조건 3가지 모두 충족 필요:
  1. 레벨 테스트: 5영역 중 3개 이상 목표 레벨 도달
  2. 단원 테스트: 현재 레벨 단원 70% 이수 + 평균 60점
  3. 학습 활동: 30일 내 문제 50개 또는 미션 20일 완료
- 연습/학습공간은 레벨에 직접 영향 없음 (활동량만 카운트)
- 교사가 수동으로 레벨 조정 가능 (기록 남음): `overrideStudentLevel()` in teacher students actions
- `level_assessments` 테이블: 레벨 평가 공식 이력 (assessmentType: PLACEMENT/PERIODIC/PROMOTION/TEACHER_OVERRIDE)
- `level_promotion_status` 테이블: 승급 진행 상태 (조건별 met 여부 + detail JSON)
- 승급 판정 엔진: `src/lib/assessment/promotion-engine.ts` (`checkPromotionStatus`, `getPromotionProgress`)
- 학생 홈(`/student`)에서 승급 진행 카드 표시 (promotionProgress via getStudentDashboardData)
- 교사 학생상세(`/teacher/students/[id]`)에 "레벨 관리" 탭: 레벨 조회/이력/수동조정/테스트배포
- 학원장 분석(`/owner/analytics`)에 승급 대기 학생 목록 표시
- 학원 설정(`/owner/settings/notifications`)에서 정기 레벨 테스트 주기 설정 (settingsJson.notifications.levelTestPeriod)

## 문제 뱅크 구조
- 공용 문제: `academyId = null` (모든 학원 사용 가능, isVerified=true)
- 학원 전용: `academyId = 특정 ID` (해당 학원만 사용)
- 문제 검색: `WHERE (academyId IS NULL OR academyId = 현재학원) AND isActive = true`
- AI 유사문제는 공용 풀에 비동기 공유 (`source: AI_SHARED`, `share-to-pool.ts`)
- 레벨 테스트: `question_usage_log`로 학원별 1년 중복 방지 (`usage-tracker.ts`)
- 연습/학습공간: 중복 허용
- 통계 캐시: `question_bank_stats` 테이블 (도메인×난이도별 집계, `updateQuestionBankStatsForDomain()`)
- 캐시 레이어: `src/lib/questions/cached-queries.ts` (`unstable_cache`, tag: `question-bank`)
- 캐시 무효화: `revalidateTag('question-bank')` 문제 추가/수정/삭제 시
- 적응형 테스트 최적화: `getAdaptivePoolMeta()`(`src/lib/questions/cached-queries.ts`, 5분 캐시, id/난이도/qualityScore만)로 영역별 문제 풀 메타데이터를 로드 → `pickAdaptiveQuestion()`(`src/lib/assessment/adaptive-selection.ts`)이 메모리에서 즉시 선정 → 선택된 1건만 본문(contentJson) DB 조회
- 적응형 문제 선정 규칙(`pickAdaptiveQuestion`): 목표 난이도 정확 일치 → ±1 → ±2 순으로 후보 탐색, 품질 상위 30%(최소 3개) 그룹에서 무작위 추첨(같은 문제 반복 배치 방지)
- 적응형 중복 방지 3단계(`AdaptiveExclusions`): ① 세션 내 출제분(절대 제외) ② 학생 최근 6개월 풀이 이력(우선 제외, 풀 소진 시 완화) ③ 학원 최근 1년 레벨테스트 사용 이력(`question_usage_log`, 선호도만 하향)
- 적응형 테스트 완료 시 `recordLevelTestUsage()` + `updateQuestionQuality()` 호출로 사용 이력·품질점수 갱신 (`src/app/(dashboard)/student/tests/[sessionId]/adaptive-actions.ts`의 `recordAdaptiveUsage()`)
- 관리자 대시보드: `/admin/question-bank` (히트맵, AI 자동 생성, 품질 관리)
- 출처(source): SYSTEM / AI_GENERATED / AI_SHARED / TEACHER_CREATED

## 문법학습관리 — 관리자 콘텐츠 제작 (모든 학원·학생 공용 문법 강의)
- 목적: 본사 관리자가 만든 문법 커리큘럼·강의를 모든 학원 학생에게 제공. 관리자 화면 `/admin/grammar`
- 콘텐츠의 기준은 **관리자 원고**(`GrammarSourceScript`). AI는 원고를 바탕으로 포인트 개념 정리(요약·규칙·예문·흔한 오류)와 강의 스크립트를 만든다. 원고와 다른 설명을 하지 않는다
  - 원고는 대분류·중분류·포인트 어디에나 붙는다. 포인트에 쓰는 원고 = 포인트 + 중분류 + 대분류 원고(`isActive`만), `getScriptsForPoint()` / `getScriptsForCategory()` (`src/lib/grammar/source-scripts.ts`)
  - 원고는 덮어쓰지 않고 보완 원고를 새 행으로 쌓는다(지속 업데이트). 빼려면 `isActive=false`
  - AI 프롬프트에 넣을 때는 `formatScriptsForPrompt()`(포인트 → 중분류 → 대분류, 글자 수 상한)
- **보완 요청 루프**(`GrammarContentGap`): AI가 원고에서 설명·예외·예문이 부족한 부분을 찾으면 OPEN 요청으로 남기고, 관리자가 "보완 원고 쓰기"로 답하면 RESOLVED → AI 초안을 다시 만든다
  - 중분류 "원고 AI 분석"(origin ANALYZE)과 포인트 "AI 초안 생성"(origin DRAFT) 두 곳에서 생긴다. 재실행 시 같은 origin의 OPEN 요청만 교체
  - 강의 스크립트 생성(2-5)도 같은 원고·같은 보완 요청 구조를 쓴다 (별도 원고 저장소를 만들지 말 것)
- 학생이 이해하기 쉬운 설명 기준(`EASY_EXPLANATION_RULES`, `src/lib/openai/grammar-point-draft.ts`) — 강의 스크립트 프롬프트도 이 기준을 그대로 쓴다
  - 대상 한국 중학생, 설명은 한국어·교과서 용어, 한 문장에 한 가지, "언제 쓰는지 → 만드는 법 → 주의할 점" 순서
  - 예문은 **여러 개(포인트당 6~10개)**, 긍정·부정·의문문, 여러 주어·시제를 섞고 강조(highlight) 포함. 레벨 범위 어휘만
  - "반드시/항상"은 예외가 없을 때만, 해석은 번역투 줄이기
- 관리자가 쉽게 만들 수 있게: 목록·분류 화면에 제작 순서 안내(`WorkflowGuide`), AI 결과는 폼에 채우고 저장은 관리자가(포인트 편집), 일괄 생성은 초안(DRAFT) 포인트만·포인트 하나씩 호출(서버 시간 제한 회피)
- AI 모델: 관리자 콘텐츠 생성은 `AI_CONTENT_MODEL`(env `OPENAI_CONTENT_MODEL`, 없으면 `OPENAI_MODEL`, 없으면 gpt-4o-mini). gpt-5·o 계열은 `completionParams()` 필수, 400/404면 `AI_FALLBACK_MODEL`로 재시도
- 공개 조건: 검수 완료 문항(본사 공용·isVerified·isActive) 22개 이상 (`MIN_PUBLISH_QUESTIONS`)
- AI 강의 영상: 장면 배경 그림은 OpenAI 이미지 API(`AI_IMAGE_MODEL`, env `OPENAI_IMAGE_MODEL`, 기본 gpt-image-1-mini) → `SceneBase.image`(path·prompt·strength), 그림 변경은 `lecture-image-actions.ts`만, 장면 저장은 `carryOverImages`로 서버 값 유지
  - 화면은 Canvas 렌더러(`renderFrame`) 하나를 미리보기·브라우저 MP4·Remotion이 함께 쓴다. Remotion 컴포지션 `src/components/grammar/video/remotion/`, 진입점 `remotion/index.ts`(상대 경로만 — '@/' 금지)
  - Remotion MP4는 관리자 PC에서 `npm run lecture:render -- <스크립트 id|포인트 코드>` (out/lectures). Vercel에서 렌더하지 않는다

## 강의 영상 파이프라인 (파일 기반, 관리자 PC 전용)
- `npm run script|voice|preview|render|all` — 강의 타이틀 → `lectures/{slug}/` (script.json, audio/, narration.wav, timeline.json, qa-report.md, output.mp4, subtitles.srt, thumbnail.png, youtube.md). 사용법 `lectures/README.md`
- 기존 관리자 화면 AI 강의 제작(장면 8종, DB `GrammarLectureScript`)과 별개. 완성 mp4는 YouTube 업로드 후 포인트 "강의" 탭에 등록
- 대본 형식·검증 `src/lib/lecture-pipeline/types.ts`, 발음 사전 `lectures/pronunciation-dict.json`(+`normalize.ts`), 한국어 속 영어 자동 분리 `mixed.ts`, 쉼·자막·챕터 `timing.ts`, Whisper 비교 `qa.ts`
- TTS 추상화 `scripts/lecture/tts.ts` (`LECTURE_TTS_PROVIDER`, 기본 ElevenLabs `eleven_v4` + with-timestamps), 오디오 후처리 `audio.ts`(ffmpeg는 시스템 → Remotion 내장 순, 내장판엔 s16le 출력 없음 → wav 파이프)
- 대본 AI 모델 `LECTURE_SCRIPT_MODEL`(없으면 `AI_CONTENT_MODEL`). gpt-4o-mini는 문법 오류가 잦아 gpt-4.1 사용. gpt-5 계열은 `completionParams`의 reasoning_effort와 맞지 않아 기본 모델로 떨어짐
- Remotion 컴포지션 `src/components/lecture-video/`(슬라이드 10종, 절대 시간 기준 — Sequence 안 씀), 진입점 `remotion/lecture-pipeline.ts`, 글꼴 `public/fonts/pretendard`
- 출력은 반드시 **1440p(2560×1440)**: 레이아웃은 1920×1080 그대로 두고 `renderMedia`의 `scale: 4/3` + `jpegQuality: 100` (`scripts/lecture/steps/render.ts`). 1080p 업로드는 YouTube 재압축으로 글자가 흐려짐
- 1440p 캡처는 가끔 빈 화면 프레임이 1~2장 끼어듦(깜박임) → 30초 조각 렌더(음성 없이) + `scripts/lecture/frame-check.ts` 검사·재렌더 → concat(-c copy) + narration.wav → 완성본 재검사. 이 검사를 빼지 말 것
- 일상회화 패턴 파트: 슬라이드 `pattern`(빈칸 `~`) → `dialogue`(A 남/B 여 원어민) → `repeat`(0.85배 → 1.0배, 대기 = 길이×1.5+1초). 원어민 세그먼트(type pattern/dialogue/repeat)는 AI가 아니라 `repairPatternSegments()`(`src/lib/lecture-pipeline/patterns.ts`)가 화면 데이터로 만든다. `--patterns N`
- 숏폼(`npm run shorts`/`shorts:render`): 패턴 1개 = 1편, 대본은 같은 LectureScript 형식(`format: "shorts"`, `tempo` = 한국어 1.1배·대기 ×1.2)이라 `runVoiceFor()`를 그대로 쓴다. 1080×1920, 안전영역 `SHORTS_SAFE`(아래 20%·오른쪽 버튼 줄 글 금지). 출력 `lectures/{slug}/shorts/`
  - 숏폼 한국어 보이스는 `LECTURE_SHORTS_KO_VOICE_ID`(2026-11-17부터 sooyoung, 사용자 클론 보이스) — 본 강의는 `LECTURE_KO_VOICE_ID`(sunyong) 그대로. `createTtsProvider({ koVoiceId })`로 숏폼에서만 바꾼다
- 학생 무료 가입 안내 `FREE_SIGNUP`(`src/lib/lecture-pipeline/types.ts`): 유튜브 본편·숏폼 설명, 인스타·쓰레드 캡션, 블로그 마지막 줄에 자동으로 들어감. **영상(본편·숏폼 화면·내레이션)과 카드뉴스 이미지에는 넣지 않는다**(2026-11-18 사용자 지시). 흐름 = wegoupenglish.com → 무료로 시작하기 → 학생 가입 "초대 코드가 없어요" 체크 → 위고업잉글리시 코드 "이 코드 사용" (AI 기능 제외 무료). 카카오 채널·티스토리 등 손으로 쓰는 글에도 넣을 것
- 카드뉴스(`npm run cardnews`/`cardnews:render`): `cardnews/cardnews.json` → Remotion still 1080×1350, 한 장 5줄·40px 이상(`cardTextBlocks`/`cardLines`로 검사)
- eleven_v4는 `voice_settings.speed`를 무시한다 → 속도를 정한 세그먼트만 음성 단계에서 ffmpeg atempo로 바꾼다(`provider.appliesSpeed`). 기존 강의 음성 캐시 키는 바뀌지 않게 유지할 것
- 네이버 블로그(`npm run blog`/`blog:publish`): `lectures/{slug}/blog/` (keywords.md · blog-post.md · blog-meta.json · publish-log.md · images/ · screenshots/). 원고 형식·검사 `src/lib/lecture-pipeline/blog.ts`, AI `scripts/lecture/ai-blog.ts`(유튜브 설명·카드뉴스 캡션 한국어 문장 재사용 금지)
  - 등록은 ego lite(`ego-browser nodejs`, 작업 공간은 실행마다 "naver blog {slug} {시각}")로 **임시저장(저장 버튼)까지만**. 태그·카테고리는 상단 "발행" 버튼이 여는 설정 창에서만 입력 가능 → 창만 열고 Esc로 닫는다. 창 안 최종 발행(`confirm_btn`)은 절대 누르지 않는다(2026-11-02 사용자 승인 범위). 요소를 못 찾으면 추측 클릭 없이 멈춤
  - 네이버 아이디·비밀번호는 코드·.env에 넣지 않는다 (사용자가 ego lite에서 직접 로그인)

## 모바일 앱 (iOS/Android, Capacitor)
- 앱 프로젝트는 별도 레포 `/Volumes/SANDISK SSD/Downloads/wegoup_app` (원격 URL login.wegoupenglish.com을 여는 WebView). 스토어 진행 기록 `docs/store/progress.md`, 계획 `docs/mobile-app-release-plan.md`
- 앱 감지: User-Agent의 `WegoupApp/` — `src/lib/app-shell.ts`(공용), 서버 `isAppShell()`(`app-shell-server.ts`), 클라이언트 `useIsAppShell()`, CSS `html[data-app-shell]`(루트 레이아웃 인라인 스크립트)
- **앱 안에는 결제·구독·크레딧 구매 UI를 두지 않는다**(Apple 3.1.1 / Google Play 결제 정책): 경로 `APP_BLOCKED_PAYMENT_PREFIXES`(학원장 가입 `/register/owner` 포함 — 요금제 선택 단계) → 미들웨어가 `/app-payment-notice`로 rewrite, 해당 경로 링크는 globals.css가 숨김. 새 결제 경로·버튼을 만들면 목록에 추가하거나 `app-hide` 클래스를 붙일 것. 안내 문구에 외부 결제 링크·웹 주소 링크·"웹에서 이용하세요" 유도 문구 금지
- safe-area: `--app-safe-top/bottom`(앱에서만 값이 생김). 화면 높이를 100dvh로 잡는 고정 레이아웃은 이 변수를 빼서 계산
- 푸시 토큰 `device_push_tokens`(`DevicePushToken`, 사용자 삭제 시 Cascade), 등록/해제 `src/lib/push/token-actions.ts`
- 푸시는 iOS·Android 모두 **FCM**(iOS는 앱 AppDelegate가 APNs→FCM 토큰 변환). 발송 `src/lib/push/send.ts` `sendPushToUsers()`(라이브러리 없이 `fcm.ts`, 만료 토큰 자동 삭제, `PUSH_MODE=live`일 때만 실제 발송). 학생 배정 알림은 `notifyStudentsOfAssignment()`, 학원 설정 `settingsJson.push`(`src/lib/push/settings.ts`, 알림톡 설정과 별개). 앱 연결 `AppPushBridge`(UA `WegoupPush/` 있는 빌드만), 로그아웃 시 쿠키로 토큰 삭제. 상세·실기기 테스트 `docs/push-notifications.md`
- 이 SSD는 exFAT라 `node_modules/.bin`이 비어 있다 → `node node_modules/<pkg>/...`로 실행 (dev 서버는 launch.json "Next.js Dev Server (node)")
