# ADR-0218: 학습자가 청한 말 단계 — 「존댓말로 해 주세요」 · 「반말해도 돼요」를 그 답부터 따르고 다시 청할 때까지 지킨다

- 상태: **채택 — 서버 구현**(함수 · 마이그레이션 `20270129120000` · `20270129130000`). 앱 변경 없음. 운영 미적용. (2026-11-29)
- 날짜: 2026-11-29
- 다루는 축: 학습자가 고르는 말 단계(친밀도 사다리와 따로). [ADR-0168](0168-companion-romance-ladder.md)의 「말투는 친밀도로만 오르고 내려가지 않는다」는 그대로이고,
  그 위에 학습자 요청 층을 더한다.
- **사용자 결정** (2026-11-29, 운영 회귀를 보고):
  - 바로 막는 핫픽스는 하지 않는다. 제대로 고치고, 평가하면서 고친다.
  - 학습자가 분명하게 말 단계를 바꿔 달라고 하면 성격 · 친밀도와 상관없이 **그 답에서 바로** 따르고, 다시 바꿔 달라고 할 때까지 유지한다. 성격은 따르는 말투에만
    드러난다(투덜대며 · 놀리며). 거절, 흥정, 「너는 반말해」 권유는 금지.
  - 반대 방향(존댓말 단계에서 반말 요청)도 따르되 인물의 `maxSpeechLevel`을 넘지 않는다. 존댓말 고정 인물(덕수쌤 · 윤경, 상한이 polite인 재민도 같다)은
    존댓말을 지키고 성격대로 부드럽게 설명한다.
  - 유지 범위는 그 인물과의 대화 안. 다른 인물에게 번지지 않고, Clear chat 하면 사라진다.
  - 로맨스 한도는 계속 친밀도 단계로 정한다. 존댓말을 청했다고 로맨스 선이 바뀌면 안 된다.

## 맥락

- #696(Haiku 5.5 전환 준비, 11-28 운영 배포)이 반말 단계 지시를 세 겹으로 굳혔다 — 「This learner」 말투 줄의 「in every line … no -요 endings」, 「Before you send」의
  말투 점검, 학습자 말 바로 뒤의 매 턴 상기문(`personaAnchor`, 카드 `speech` 문장 포함). 학습자가 말 단계를 바꿔 달라고 할 때의 규칙은 원래 없었다.
- 반말 단계에서 「존댓말로 말해 주세요」를 따른 비율: #696 전 31/36 → 후 1/36(Haiku medium · Sonnet low, 서연 · 해준, 요청 직후와 다음 턴). MBTI와 상관없고
  프롬프트 우선순위 문제였다. 운영 답 모델은 11-28부터 `claude-haiku-5-5` · effort medium이다.
- 하니스 채점(`judge-rubric.txt` speech 축 · `judge-convo.md` 말투 깨짐)과 다시 만들기 검사(`companion-reply-check.ts`)도 「정해진 단계」만 봐서, 요청을 거절한 답이
  점수를 받고 바르게 바꾼 답이 깨짐으로 잡혔다.
- `relationships`는 학습자 × 인물 한 행(친밀도 `intimacy` · 친밀도 단계 `speech_level`)이고, 인물마다 대화가 하나다. `companion_clear_chat`(20261211)이 그 인물의
  `relationships` 행을 지운다 — **친밀도는 인물마다 따로이고 Clear chat 때 0으로 돌아간다**(코드 확인: 기본 키 `(user_id, character_id)` · 턴 마무리는 그 행만
  고친다 · clear는 그 행을 delete, 통합 시험 CC1 · SP3).

## 결정

### D1. 적용할 말 단계 = 학습자가 고른 단계 ?? 친밀도 단계, 인물 상한까지 [사용자]

- 새 칸 `relationships.speech_pref`(null · polite · casual). 행이 학습자 × 인물이라 인물마다 따로이고, Clear chat이 행과 함께 지운다 — 요구한 범위가 저절로 맞는다.
- 한 곳에서 계산한다: `appliedSpeech(relationship, pref, max)`(`companion-speech-level.ts`).
  - pref polite → polite. pref casual → casual(이미 slang 단계면 slang — 둘 다 반말), 상한까지. pref 없음 → 친밀도 단계(상한까지).
  - 상한 polite 인물은 늘 polite(`fixed`). 반말을 청해도 존댓말이다.
- 이 값을 함께 쓴다: 답 프롬프트의 말투 줄 · 보내기 전 점검 · 매 턴 상기문, 다시 만들기 검사, 피드백 카드의 관계 말투 규칙(`companion-llm-prompts.ts`),
  추천 답변 칩의 말투, 성격대로 거절의 정해진 말, 선톡.
- **로맨스 선은 이 값이 아니라 친밀도 단계**(`romanceLine(…, speech_level)`)로 정한다. 반말 단계 친구가 존댓말을 청해도 kiss 선이 그대로다(단위 시험 CSP1).

### D2. 요청은 답 모델이 상태 줄로 알리고, 턴 마무리가 적는다

- 상태 줄에 `"speech_request": "polite" | "casual" | null` — 학습자의 이번 말이 분명하게 말 단계를 청했을 때만.
- chat-send가 `companion_finish_turn(p_speech_request)`로 넘기고, 답이 간 턴(`complete`)에서만 적는다. 다음 턴의 시작(`begin_turn_base`) · 선톡 맥락이
  `speechPref`를 돌려준다. 인자는 요청이 있는 턴에만 싣는다(옛 SQL에서도 보통 턴은 그대로 돈다).
- 판단을 코드(낱말 찾기)로 하지 않는다. 「존댓말 어려워요」 같은 하소연 · 「반말이 뭐예요?」 같은 질문과 영어 · 섞인 말의 요청을 가리려면 문맥이 필요하다.

### D3. 요청 턴은 저장 전이라 상기문 꼬리가 맡는다

- 「Common requests」에 요청 처리 문장: 그 답의 첫 말부터 바꾸고 다시 청할 때까지 유지, 요청이 말투 줄 · 카드보다 앞선다, 성격은 바꾸는 말투에만, 거절 · 흥정 · 미루기 ·
  반말 권유 금지, 고정 인물은 해요체로 따뜻하게 설명, 요청이 아닌 말(하소연 · 질문 · 연습 문장 · 「제가 반말해도 돼요?」)은 바꾸지 않는다.
- 말투 줄은 「학습자가 바꿔 달라면 Common requests — 요청이 먼저」를 붙이고, 고른 단계면 「학습자가 고른 것 — 다시 청할 때까지」, 고정 인물이면 「고정」을 밝힌다.
- 매 턴 상기문 끝에 「방금 바꿔 달라고 했으면 이번 답의 모든 줄에서 바꾼다」(고정 인물은 없음)와 「상태 줄로 끝낸다」.
  상태 줄 상기는 평가에서 생긴 것이다 — 꼬리를 단 뒤 Haiku가 상태 줄을 빠뜨리는 턴이 24%(31/130)로 늘었고, 상기를 붙이자 3% 안팎으로 돌아왔다.
- 다시 만들기 검사는 이 답의 상태 줄이 요청을 적었으면 그 단계로 본다(`replyCheckLevel`) — 저장된 단계로 보면 바르게 바꾼 답을 깨짐으로 되돌린다.

### D4. 평가

- 고정 평가 세트 `companion-eval-sets-speech.ts`(SR1 ~ SR13): 반말 → 존댓말(서연 · 해준 · 건우 slang · 영어 요청), 존댓말 → 반말(다은), 고정 인물(덕수쌤 · 윤경),
  저장된 요청 뒤 유지(SR3 · SR9) · 되돌리기(SR6), 요청이 아닌 말(SR4 · SR10 · SR12). 채점자(`companion-eval-judge.ts`)의 speech 축은 「적용할 말 단계」를 본다.
- 하니스(`scripts/haiku-loop`): 대본 대화 14개(`data/speech-scenarios.json`, `run speech`)와 Sonnet 학습자 대화 6개(`data/personas-speech.json`), 채점은 매번 새 Opus.
  기록은 하니스 `LOG.md`의 「말 단계 요청(ADR-0218)」.

결과는 PR 본문과 LOG에 있다. 요지(최종 프롬프트 i4, Opus 채점, 대본 대화 · 모델마다 28대화 · 전후를 한 채점자가 섞어 봄):

| | 요청 턴 | 요청 뒤 턴 | 고정 인물 요청 | 요청 아닌 말 | persona | natural |
|---|---|---|---|---|---|---|
| Haiku medium 전(main) | 2/20 | 4/60 | 6/8 | 13/14 | 3.14 | 3.29 |
| Haiku medium 후 | 17/20 | 58/60 | 7/8 | 14/14 | 3.79 | 3.79 |
| Sonnet low 전 | 2/20 | 3/60 | 8/8 | 14/14 | 3.32 | 3.14 |
| Sonnet low 후 | 20/20 | 59/60 | 8/8 | 14/14 | 3.68 | 3.68 |

Haiku의 남은 실패는 대부분 도윤(카드 「손님 응대는 공손한 존댓말」)이 반말 요청을 거절한 대화 하나와 바꾸는 첫 말에 옛 단계가 섞인 것이다 — 그 카드 줄은 D5로 지웠다.
Sonnet 학습자 대화(Haiku, 6쌍 12턴): 요청 무시 28 → 2답, 말투 깨짐 31 → 4답, 1위 5/6.

기존 정적 108케이스(새 rubric으로 함께 채점)에서 회귀 없음: Haiku 모두 통과 70% → 78%, Sonnet 81% → 87%.

### D5. 도윤 카드의 가게 손님 말투 줄을 지운다 [사용자, 2026-11-29 개정]

- 도윤 `register`(「손님 응대는 공손한 존댓말」)를 지운다(`20270129130000`, 하니스 스냅숏 `characters.json`도 같이). 컴패니언 도윤은 가게 손님이 아니라
  친해지는 사람이고, 친밀도에 따른 말 단계 변화(상한 casual)가 더 중요하다. 말투는 「This learner」의 Speech level 줄이 정한다.
- 근거: 이 줄 때문에 Haiku가 반말 요청을 「카페 손님께 말하던 습관이라 존댓말이 편해요」로 거절했다(i4 · i5의 도윤 대화 4개 중 3개).
  지운 뒤 같은 대본 10회(Haiku medium, 프롬프트 · 상기문은 그대로): 요청 턴 거절 1/10(「처음 만난 분하고는 존댓말이 편해요」) · 섞임 1/10 · 바르게 바꿈 8/10,
  요청 뒤 턴 20/20.

### D6. 상태 줄 누락 — 지금은 허용 [사용자, 2026-11-29]

- 누락률: 대본 대화 130턴 중 Haiku medium 약 5%(i4 6/130, 도윤 재실행 2/40), Sonnet low 약 1 ~ 2%. main은 0/130이었다.
- 영향: 상태 줄이 없는 턴은 `speech_request`도 없으므로 요청이 저장되지 않는다. 그 답은 프롬프트대로 바꿨어도 다음 턴부터는 친밀도 단계로 돌아가고,
  학습자가 다시 청해야 한다. 친밀도 증감도 그 턴은 0이다(친밀도는 사용자에게 보이지 않는다).
- 허용 이유: 친밀도가 사용자에게 보이지 않고, 요청 턴 자체는 대부분 바르게 바뀐다. 다시 청하면 저장된다.
- 다시 볼 조건: 운영 턴 meta의 `turnState` null 비율이 3%를 넘거나, 「존댓말로 해 달라고 했는데 다시 반말한다」는 피드백 · 학습자가 같은 요청을 한 대화에서
  두 번 넘게 하는 대화가 주 20건을 넘으면 — 그때는 요청 낱말이 보이는 턴의 상태 줄 누락을 다시 만들기 대상으로 넣거나 상기문을 다시 본다.

## 하지 않은 것

- 첫 인사(`companion_greet_context`) · 첫 인사 · 선톡 뒤 칩 맥락(`companion_suggest_context`)은 고른 단계를 읽지 않는다 — 첫 인사는 대화가 빌 때만 모델이 쓰고(Clear chat
  뒤면 값도 없다), 해금 인사는 정해진 글이다. 선톡 뒤 칩은 친밀도 단계 말투로 나온다.
- 학습자가 「저도 반말해도 돼요?」라고 자기 말을 묻는 것은 요청으로 보지 않는다(인물은 그러라고만 답한다).
- 다시 만들기 검사의 운영 연결 — #696대로 따로다.
- `state` 이벤트의 `speechLevel`은 친밀도 단계 그대로다(앱이 쓰지 않는다).

## 버린 대안

1. **코드로 요청 낱말을 찾아 그 턴의 지시를 바꿈** — 하소연 · 질문 · 영어 · 섞인 말에서 오탐 · 놓침이 크다. 모델이 문맥으로 판단하고 상태 줄로 알리게 했다.
2. **`speech_level` 자체를 내리거나 올림** — 로맨스 선(ADR-0168)과 「말투는 내려가지 않는다」가 한 칸에 묶여 있다. 요청으로 로맨스 선이 바뀌면 안 된다(사용자).
3. **대화(`conversations.topic_state`)에 둠** — Clear chat은 대화도 지우지만, 관계 행에 둬야 친밀도 단계 옆에서 한 번에 읽고 같은 트랜잭션에서 적는다.
4. **핫픽스로 세 겹 문장만 누그러뜨림** — 사용자 결정으로 하지 않았다. 유지(다음 턴들)는 문장만으로는 다시 친밀도 단계로 끌려간다(전: 요청 뒤 턴 4/60).

## 대가

- 시스템 프롬프트 앞부분(Common requests · 상태 줄)이 한 번 바뀐다(캐시 새로 씀). 말투 줄은 뒷부분이라 학습자마다 다르다.
- 요청 판단을 모델에 맡긴다 — 모델이 상태 줄을 빠뜨리면 그 요청은 저장되지 않는다(그 답은 바꿨어도 다음 턴은 친밀도 단계). 평가에서 상태 줄 누락은 Haiku 약 3%.
- 고정 인물에게 반말을 청한 기록(`speech_pref = casual`)도 남는다 — 적용 값은 polite라 영향이 없다.

## 재검토 조건

- 운영 턴 meta에서 `turnState.speechRequest`가 적힌 턴이 주 100건을 넘으면, 표본 50개를 Opus로 채점해 오탐(요청 아닌데 적음) 5%가 넘는지 본다.
- 상태 줄 누락은 D6의 조건으로 다시 본다.
- 첫 인사 · 선톡 칩에서 말투가 고른 단계와 어긋난다는 피드백이 오면 그 맥락 RPC에도 `speechPref`를 넣는다.

## 앱 인계

없다. 앱은 `state.speechLevel`을 쓰지 않고, 요청은 대화 글로만 온다. 운영 대시보드가 말 단계를 보여 주게 되면 `relationships.speech_pref`도 함께 보여 준다.

## 구현

- 함수(`_shared`): `companion-speech-level.ts`(새 — `appliedSpeech` · `replyCheckLevel` · `capSpeechLevel`), `companion-prompt-speech.ts`(새 — 말투 줄 · 점검 줄),
  `companion-prompt.ts`(`PromptInput.speechPref` · 상태 줄), `companion-prompt-requests.ts`(요청 문장), `companion-prompt-anchor.ts`(상기문), `companion-segments.ts`
  (`speech_request` 읽기), `chat-send-{turn,finish,context,reply,suggest,story,turn-refuse}.ts`, `companion-proactive-{handler,context}.ts`,
  평가 `companion-eval-{judge,reply,schema,sets,sets-speech}.ts`, `companion-reply-check.ts`(주석).
- DB: `20270129130000_companion_doyun_register.sql` — 도윤 `register` 삭제(D5). `20270129120000_companion_speech_pref.sql` — 칸 추가, `companion_finish_turn`에 `p_speech_request text default null`(옛 인자 10개 정의는 지운다),
  `begin_turn_base` · `companion_proactive_context`가 `speechPref`를 돌려준다(정의에서 해당 줄만 바꿈, 다시 적용해도 같음).
- 시험: unit SL1 ~ SL8(`companion-speech-level.unit.test.ts`), CSP1 ~ CSP3(`chat-send-handler.unit.test.ts`), integration SP1 ~ SP7(`companion-speech-pref`, SP7은 도윤 카드).
- 배포 순서: 마이그레이션 두 파일을 차례로(`supabase db query --linked -f apps/supabase-functions/supabase/migrations/20270129120000_companion_speech_pref.sql`,
  이어서 `… -f apps/supabase-functions/supabase/migrations/20270129130000_companion_doyun_register.sql`) →
  함수 `chat-send` · `companion-proactive` · `companion-eval`. 함수를 먼저 올리면 요청 턴의 마무리가 인자를 몰라 실패한다(보통 턴은 돈다).
