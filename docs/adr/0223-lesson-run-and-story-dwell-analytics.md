# ADR-0223 — 레슨 실행 · 이야기 체류 · 막간 인물 · UI 언어를 분석 이벤트에

- 상태: **제안 — 앱 구현, PR(초안) · 머지 전.** 화면 컴포넌트는 고치지 않았다(결선 · 계약 · 분석 모듈만).
- 날짜: 2026-12-09.
- 다루는 축: 학습 · 이야기 분석 이벤트에 덧싣는 속성, PostHog 사람 속성.
- 이어받는 결정: [ADR-0029](0029-product-analytics-posthog.md)(PostHog 제품 분석 — 속성은 문자열 · 불리언, 수는 10진 문자열, 대사는 싣지 않음),
  [ADR-0088](0088-interlude-story-unit.md)(막간 이야기와 `episode_story_*`), [ADR-0110](0110-app-version-in-analytics.md)(식별의 `$set`).

## 맥락

- 같은 문항을 두 번째 만나는 것을 지금은 이벤트 시각 순서로 짐작한다. 오답 뒤 정답 공개 · 정답 보기 힌트가 생긴 뒤로는, 다시 풀어 맞힌 것이
  「배워서」인지 「방금 본 정답을 기억해서」인지 가를 수 없다. 레슨 한 번의 시작 · 문항 · 끝을 묶는 열쇠도 없다.
- 막간 · 표지 이야기의 건너뜀 · 나감이 이야기 길이와 머문 시간에 따라 어떻게 다른지 모른다.
- 문자 · 전화 막간에 나온 인물과 그 뒤 그 인물과의 채팅 시작을 이을 열쇠가 없다(이벤트의 `form`만 있음).
- 사용자 분석을 학습자 UI 언어별로 나눌 수 없다 — 언어가 사람 속성에 없다.

## 결정

**D1. 레슨 실행 속성 — `lessonRunId` · `runNumber` · `answerSeenBefore`.**

- `episode_lesson_started`가 실행을 연다: `lessonRunId`는 열 때마다 새로 만드는 무작위 문자열, `runNumber`는 이 기기에서 그 유닛(`episodeId:unitKey`)을
  연 번호(10진 문자열, 첫 실행 `"1"`). 같은 유닛의 `episode_item_answered` · `episode_lesson_finished`가 같은 두 값을 받는다. 끝 이벤트가 실행을 닫는다.
- `episode_item_answered.answerSeenBefore`(불리언): 이 기기에서 이 문항의 정답이 전에 화면에 나온 적이 있는가. 앞선 판정이 맞힘이거나 오답(정답이
  공개됨)이었거나 정답 보기 힌트(`hintUsed: "show"`)를 썼으면 그 뒤로 참이다. 건너뜀은 정답을 보이지 않으므로 세지 않는다. 같은 `itemId`가 판마다
  다른 문제일 수 있어 열쇠에 `contentVersion`을 넣는다.
- 자리: `lib/learning-run-events.ts`의 sink 감싸개(`withLearningRunProperties`). 이벤트를 만드는 결선 · 화면은 그대로 두고, 진입점 조립
  (`productEventSinks`)의 가장 바깥에서 앞선 이벤트를 기억해 붙인다. PostHog · Airbridge가 같은 이벤트를 받는다.
- 기기에 남기는 것: 유닛별 실행 수(`libitum.analytics.lesson-runs`), 정답을 본 문항 열쇠(`libitum.analytics.answers-seen`, 최근 4,000개).
  답 글자 · 대사는 남기지 않는다. 저장소가 없으면 이번 실행 메모리로만 센다.

**D2. 막간 이벤트의 `characterId`.** `episode_story_*` 중 문자 · 전화 막간의 상대가 메신저 인물이면 그 인물 id(메신저 `characterId`와 같은 값)를 싣는다.
콘텐츠의 상대는 표시 이름이라 인물 이름 그대로이거나 성을 뺀 이름이면 같은 인물로 본다(ex. 「도윤」 → `doyun`). 가게 · 단역이면 키가 없다
(`app/catalog-story.ts`의 `catalogStoryCharacterIdOf`).

**D3. 이야기 결정 이벤트의 `cutCount` · `elapsedSeconds`.** 대상은 `episode_prologue_completed` · `episode_intro_skipped` · `episode_intro_exited` ·
`episode_story_completed` · `episode_story_skipped` · `episode_story_exited`.

- `cutCount`: 그 이야기의 컷 수(문자 · 전화도 컷으로 정규화한 수). 결선(`catalog-cover-wiring` · `catalog-story-wiring`)이 콘텐츠에서 센다.
- `elapsedSeconds`: 이야기가 선(`episode_intro_viewed` · `episode_story_viewed`) 뒤 지난 초(정수). D1과 같은 감싸개가 붙인다. 시작 이벤트를 못 봤으면 키가 없다.

**D4. PostHog 사람 속성 `uiLanguage`.** 식별(`identify`)의 `$set`에 저장된 UI 언어를 싣는다(저장값이 없으면 `en`). 식별은 세션을 저장할 때마다
불리므로 설정에서 언어를 바꾸면 다음 식별에 반영된다. 버전을 모르는 호스트(`$set`을 보내지 않는 경로, ADR-0110)는 그대로다.

## 버린 대안

- **어느 컷에서 나갔나(`cutIndex`)를 싣는다.** 지금 컷 번호는 화면(컷 · 메신저 · 통화 · 표지 화면)만 알아서 화면 콜백 넷의 모양을 바꿔야 한다. 이번에는
  화면을 고치지 않는다 — `cutCount`와 `elapsedSeconds`로 「긴 이야기에서 일찍 나갔나」까지는 본다. 필요하면 화면 쪽 변경과 함께 따로 연다.
- **각 이벤트 생성 함수에 실행 값을 인자로 넘긴다.** 레슨 시작 · 끝 · 문항 결선 셋을 모두 고쳐야 하고, 실행 상태가 결선 여러 곳에 흩어진다. 감싸개 한 곳이 짧다.
- **설정에서 언어를 바꾸는 순간 따로 `$set`을 보낸다.** 식별 밖에서 사람 속성을 쓰는 경로가 하나 더 생긴다. 다음 식별까지의 지연은 분석에 지장이 없다.

## 결과

- 문항 정답률을 첫 실행 · 재실행, 정답을 본 적 있음 · 없음으로 나눠 볼 수 있고, 레슨 한 번을 `lessonRunId`로 묶어 그 안의 문항 흐름을 본다.
- 이야기 건너뜀 · 나감을 이야기 길이 · 머문 시간과 함께 보고, 막간 인물 → 그 인물 채팅 시작을 잇는다.
- 사용자 지표를 `uiLanguage`로 나눈다.
- GitHub wiki 이벤트 사전(저장소 밖)의 해당 이벤트 속성 줄은 머지할 때 같이 고친다(ADR-0029).
