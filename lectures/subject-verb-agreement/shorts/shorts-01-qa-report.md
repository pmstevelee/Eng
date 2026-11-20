# 발음 검수 리포트 — 주어와 동사의 수 일치 숏폼 1 — Is there a ~ around here?

- 음성: elevenlabs · eleven_v4 · 한국어 보이스 `uh4MGhvG6EBoZhAQEoDT` · 영어 보이스 `XrExE9yKIg1WjnnlVkGX`
- 길이: 0:48 · 음량: -21.0 → **-16.0 LUFS** (목표 -16)
- 이번 실행에서 만든 음성 글자 수: 412자
- 검수: 16개 중 **16개 합격**, 0개 확인 필요

> 오류율은 Whisper 받아쓰기와 원문의 차이예요. 한국어는 글자, 영어는 단어 기준으로 셉니다.
> Whisper도 틀릴 수 있으니 ❌는 **직접 들어 보고** 이상할 때만 다시 만드세요.
> 다시 만들기: `npm run shorts:render -- subject-verb-agreement --only 1 --regen-failed` 또는 `--regen 세그먼트id,세그먼트id`
> 음성 파일 위치: `audio/clean/세그먼트id.wav`

## 전체 세그먼트

| 세그먼트 | 시간 | 언어 | 원문 | 받아쓰기(Whisper) | 오류율 | 결과 |
|---|---|---|---|---|---|---|
| `s1-1` | 0:00 | 🇰🇷 | '이 근처에 ~ 있어요?' 영어로 바로 말할 수 있나요?<br>(읽기: 이 근처에 있어요? 영어로 바로 말할 수 있나요?) | 이 근처에 있어요. 영어로 바로 말할 수 있나요? | 0% (글자, 기준 15%) | ✅ |
| `s2-1` | 0:04 | 🇰🇷 | 오늘은 '이 근처에 ~ 있어요?' 패턴 배워요.<br>(읽기: 오늘은 이 근처에 있어요? 패턴 배워요.) | 오늘은 이 근처에 있어요? 패턴 배워요 | 0% (글자, 기준 15%) | ✅ |
| `s2-2` | 0:07 | 🇺🇸 | Is there a … around here?<br>(읽기: Is there a, around here?) | Is there a... around here? | 0% (단어, 기준 20%) | ✅ |
| `s2-3` | 0:09 | 🇰🇷 | 근처에 무언가 하나 있는지 물을 때 써요. | 근처에 무언가 하나 있는지 물을 뗐어요. | 13% (글자, 기준 15%) | ✅ |
| `s2-3b` | 0:13 | 🇰🇷 | 찾는 게 여러 개면 be동사가 바뀌어요. 이렇게요.<br>(읽기: 찾는 게 여러 개면 비동사가 바뀌어요. 이렇게요.) | 찾는 게 여러 개면 비동사가 바뀌어요. 이렇게요. | 0% (글자, 기준 15%) | ✅ |
| `s2-3c` | 0:17 | 🇺🇸 | Are there any good restaurants around here? | Are there any good restaurants around here? | 0% (단어, 기준 20%) | ✅ |
| `s3-1` | 0:19 | 🇰🇷 | 예문 세 개, 바로 들어갑니다! | 예문 3개 바로 들어갑니다. | 9% (글자, 기준 15%) | ✅ |
| `s3-2` | 0:22 | 🇺🇸 | Is there a bathroom around here? | Is there a bathroom around here? | 0% (단어, 기준 20%) | ✅ |
| `s3-3` | 0:24 | 🇰🇷 | 이 근처에 화장실 있어요? | 이 근처에 화장실 있어요? | 0% (글자, 기준 15%) | ✅ |
| `s3-4` | 0:26 | 🇺🇸 | Is there a convenience store around here? | Is there a convenience store around here? | 0% (단어, 기준 20%) | ✅ |
| `s3-5` | 0:29 | 🇰🇷 | 이 근처에 편의점 있어요? | 이 근처에 편의점 있어요? | 0% (글자, 기준 15%) | ✅ |
| `s3-6` | 0:31 | 🇺🇸 | Is there a bank around here? | Is there a bank around here? | 0% (단어, 기준 20%) | ✅ |
| `s3-7` | 0:33 | 🇰🇷 | 이 근처에 은행 있어요? | 이 근처에 은행 있어요? | 0% (글자, 기준 15%) | ✅ |
| `s4-1` | 0:35 | 🇰🇷 | 이제 따라 해 보세요! | 이제 따라해 보세요. | 0% (글자, 기준 15%) | ✅ |
| `s4-2` | 0:37 | 🇺🇸🎤1 | Is there a bathroom around here? | Is there a bathroom around here? | 0% (단어, 기준 20%) | ✅ |
| `s5-1` | 0:41 | 🇰🇷 | 이 패턴, 입에 익혀 두면 정말 편해요. 더 자세한 설명은 위고업잉글리시에서! | 이 패턴 입에 익혀두면 정말 편해요 더 자세한 설명은 위고업 잉글리쉬 에서 | 3% (글자, 기준 15%) | ✅ |
