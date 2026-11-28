# 스토어 스크린샷 촬영 계획

작성일 2026-11-29. **아직 촬영 전** — 심사용 데모 학원·계정(`../review-notes.md` "제출 전 준비")이 먼저 있어야 한다.
결제·구독·크레딧·가격 화면은 찍지 않는다. 실제 학생 이름·이메일이 보이면 안 된다(데모 학원만).

## 기기와 크기

| 스토어 | 기기 | 크기(px) | 폴더 | 비고 |
|---|---|---|---|---|
| Apple 6.9인치 | iPhone 17 Pro Max 시뮬레이터 (iOS 26.3) | 1320×2868 | `ios-6.9/` | 기기 기본 해상도 그대로 |
| Apple iPad 13인치 | iPad Pro 13-inch (M5) 시뮬레이터 | 2064×2752 | `ipad-13/` | 앱이 iPad를 지원하는 한 필수 |
| Google 휴대전화 | Pixel_9a 에뮬레이터 | **1080×1920** | `android-phone/` | 기본 1080×2424는 긴 변이 짧은 변의 2배를 넘어 Play가 거부 → 촬영 중에만 `adb shell wm size 1080x1920` |

- 개수: Apple 기기별 3~10장, Google 2~8장. 앱 포지셔닝(단어·기초 문법 학습 관리)에 맞춰 단어 → 문법 → 관리 순서
- RAM 8GB라 iOS 시뮬레이터와 Android 에뮬레이터를 동시에 켜지 않는다 (`progress.md`)
- 상태 표시줄 정리(iOS): `xcrun simctl status_bar booted override --time 9:41 --batteryState charged --batteryLevel 100 --cellularBars 4 --wifiBars 3`
- 상태 표시줄 정리(Android): `adb shell settings put global sysui_demo_allowed 1` 후 demo mode `clock -e hhmm 0941`

## 촬영 목록

| # | 파일 이름 | 계정 | 화면 | 확인할 것 |
|---|---|---|---|---|
| 1 | `01-word-flashcard.png` | 학생 | `/student/words/[setId]` 플래시카드 | AI 플래시카드(크레딧) 화면은 제외 |
| 2 | `02-word-review.png` | 학생 | `/student/words/review` 오늘 복습할 단어 또는 단어 시험 결과 | 복습 단어가 몇 개 있게 미리 학습 |
| 3 | `03-grammar-map.png` | 학생 | `/student/grammar/map` 문법 지도 | 학습한 포인트·다음 포인트가 구분되게 |
| 4 | `04-grammar-lecture.png` | 학생 | `/student/grammar/[code]` 개념 정리·예문 | 예문 강조가 보이는 위치까지 스크롤 |
| 5 | `05-student-home.png` | 학생 | `/student` 오늘의 미션 | 크레딧 충전 배너 없음 |
| 6 | `06-teacher-words.png` | 교사 | `/teacher/words` 단어 시험 출제·결과 | 데모 반·데모 학생만 |
| (선택) | `07-level-test.png` | 학생 | 레벨 테스트 문제 1개 | 앱 설명상 보조 기능이라 마지막에 |

## 촬영 방법

로그인은 사용자가 직접 한다 (비밀번호를 Claude가 입력하지 않음). 로그인해 두면 Claude가 화면 이동·촬영을 할 수 있다.

```bash
# iOS
xcrun simctl io booted screenshot ios-6.9/01-word-flashcard.png
# Android
adb shell wm size 1080x1920
adb exec-out screencap -p > android-phone/01-word-flashcard.png
adb shell wm size reset
```

촬영 후 크기 검사:
```bash
python3 -c "import sys;from PIL import Image;[print(p, Image.open(p).size) for p in sys.argv[1:]]" */*.png
```

## 문구 넣은 버전 (선택)

스토어 첫 2~3장은 위에 짧은 설명(예: "내 레벨을 찾는 적응형 테스트")을 얹은 버전이 전환율이 높다. 원본 촬영이 끝나면 `../graphics/feature-graphic.html`과 같은 방식(HTML → Chrome headless)으로 같은 크기에 맞춰 만든다. 그라디언트·큰 그림자 금지.
