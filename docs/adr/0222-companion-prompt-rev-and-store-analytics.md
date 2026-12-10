# ADR-0222 — 캐릭터 메시지의 답 프롬프트 리비전 · 구독 이벤트를 PostHog로

- 상태: **채택 — 서버 구현, PR(머지 전) · 함수 미배포 · 앱 변경 없음 · 마이그레이션 없음.**
- 날짜: 2026-12-09.
- 다루는 축: 캐릭터 메시지 `meta`에 남기는 분석용 값, RevenueCat 웹훅이 PostHog로 보내는 서버 이벤트.
- 이어받는 결정: [ADR-0029](0029-product-analytics-posthog.md)(PostHog 제품 분석 — 로그인 사용자의 `distinct_id`는 Supabase 사용자 ID),
  [ADR-0144](0144-subscriptions-revenuecat.md)(RevenueCat 웹훅 → `companion_apply_store_event`).
  가드레일 리비전(`_shared/guardrail-rev.ts`, `moderation_events.rev`)과 같은 해시를 쓴다.

## 맥락

- 캐릭터 메시지 `meta`에는 `model`은 있지만 **어느 판의 프롬프트로 답했는지**는 없다. 프롬프트는 PR 머지 → 함수 배포로 바뀌는데, 배포 시각은
  기록이 없어 「프롬프트를 고친 뒤 대화가 어떻게 달라졌나」를 보려면 배포 시각을 짐작해 잘라야 했다. 머지와 운영 배포가 어긋난 적도 있다
  (머지된 로맨스 사다리가 나흘 동안 운영에 없었다 — 운영 `chat-send`가 머지 22분 전 판이었다, [ADR-0168](0168-companion-romance-ladder.md)).
- 검사 판정은 이미 `moderation_events.rev`(검사 지시문 + 답 프롬프트 대표 셋의 해시)로 전후를 나눈다. 캐릭터 메시지 쪽에만 같은 값이 없다.
- 구독의 시작 · 갱신 · 해지 · 만료는 앱이 모른다. 갱신 · 만료는 앱이 꺼져 있을 때 나고, 해지는 스토어 설정 화면에서 한다. 그래서 PostHog에는
  「티켓 소진 → 요금제 보기」까지만 있고 그 뒤 구매 · 해지가 사람 단위로 이어지지 않는다. 지금 결제 전환은 Supabase 기간 합 ÷ PostHog 기간 합이다.

## 결정

**D1. 캐릭터 메시지 `meta.promptRev` — 그 메시지를 만든 답 프롬프트의 리비전(8자리 16진수).**

- 값: `fnv1a(그 턴의 고정부(companionSystemPrompt(...).stable) + 학습자 칸 틀)`. 고정부는 인물 카드와 공통 규칙이고, 학습자 칸 틀은 값을 비운
  대표 입력 하나로 만든 `dynamic`이다(`_shared/prompt-rev.ts`).
- **학습자마다 달라지는 값은 넣지 않는다** — 기억, 요약, 배운 표현, 이번 턴 지시, 학습자 언어. 넣으면 같은 판이 턴마다 다른 값이 되어 묶이지 않고,
  대화 내용이 해시 입력으로 들어간다.
- 싣는 자리: 모델이 쓴 캐릭터 메시지 전부 — 채팅 답(`chat-send` 정상 · 거절 다시 쓰기), 첫 인사(`companion-greet`, 모델이 만든 인사만. 정해진 인사 ·
  해금 인사는 모델 글이 아니라 싣지 않음), 선톡(`companion-proactive`), 스토리 반응(`_shared/companion-reaction-make.ts`).
- 인물마다 고정부가 달라 값도 인물마다 다르다. 「같은 판인가」는 `(인물, promptRev)`로 본다.
- **잡지 못하는 것**: 노드마다 다른 이번 턴 지시(인사 · 선톡 · 반응 지시문)의 문구만 바뀐 변경. 그 문구는 학습자 값과 섞여 만들어져서 넣지 않았다.
  그 경우는 `model`과 함께 PR 머지 시각으로 본다.
- DB는 그대로다 — `meta`가 jsonb라 마이그레이션이 없다.

**D2. `meta.arm` 이름을 예약한다 — 지금은 싣지 않는다.** 모델 · 프롬프트를 사용자마다 나눠 비교하게 되면 그 사용자가 받은 갈래 이름을 이 칸에 싣는다.
배정 방법(PostHog 플래그 등)과 값의 형식은 그때 정한다. 값이 없을 때 `null`을 싣지 않고 칸을 빼는 것은 `meta`의 다른 선택 칸(`learning` · `playground`)과 같다.

**D3. RevenueCat 웹훅이 구독 이벤트를 PostHog로 보낸다(`_shared/store-event-analytics.ts`).**

- DB 반영(`companion_apply_store_event`)이 끝난 뒤, DB가 고른 사용자 uuid(`userId`)를 `distinct_id`로 PostHog capture 한 번. 앱의 로그인 사용자 이벤트와
  같은 사람으로 이어진다(ADR-0029).
- 이벤트: `subscription_started`(INITIAL_PURCHASE) · `subscription_renewed`(RENEWAL) · `subscription_uncancelled` · `subscription_cancelled` ·
  `subscription_billing_issue` · `subscription_expired` · `subscription_product_changed` · `subscription_refunded`(고객 지원 환불).
  엽전 팩(NON_RENEWING_PURCHASE)은 앱이 결제 성공 자리에서 이미 보내므로 보내지 않는다.
- **DB가 실제로 상태를 바꾼 결과만 보낸다** — `activated` · `uncancelled` · `cancelled` · `revoked` · `billing_issue` · `expired` · `product_change_recorded`.
  `duplicate`(재전송) · `stale`(늦게 온 옛 이벤트) · `unknown_*`은 보내지 않는다. 같은 구독이 두 번 시작한 것처럼 세지 않게.
- 속성(문자열만, 앱 분석 계약과 같음): `source: "revenuecat"` · `revenuecatType` · `environment`(`production` | `sandbox`) · `productId` · `newProductId` ·
  `store` · `periodType`. 시각은 RevenueCat 이벤트 시각. 가격 · 거래 id · 개인정보는 싣지 않는다.
- 운영 프로젝트는 지금 샌드박스 이벤트도 받는다(ADR-0144 ⚠). 그래서 `environment`를 싣고, 읽는 쪽이 `production`만 거른다.
- **PostHog 실패는 응답을 바꾸지 않는다** — 200 그대로, 기록에 `analytics: "failed"`. 500을 돌려주면 RevenueCat이 다시 보내도 DB가 `duplicate`로 걸러
  이벤트는 끝내 빠지고, DB 반영만 쓸데없이 다시 돈다.
- 키: 새 Edge Function 비밀 `POSTHOG_PROJECT_API_KEY`(앱과 같은 프로젝트 키). 없으면 보내지 않고 DB 반영만 한다. 주소는 앱과 같은
  `https://us.i.posthog.com`.

## 버린 대안

- **답 프롬프트 전체(학습자 칸 포함)를 해시한다.** 턴마다 값이 달라 판을 묶을 수 없고, 대화 내용이 해시 입력이 된다.
- **배포 때 커밋 해시를 환경 값으로 넣는다.** 배포 절차에 손이 하나 더 늘고, 프롬프트와 상관없는 변경에도 값이 바뀐다. 해시는 프롬프트가 같으면 같다.
- **LLM 관측 도구(프롬프트 관리 · 트레이스)를 붙인다.** 대화 본문이 외부로 나가 개인정보 처리 · 스토어 데이터 안전 항목을 함께 고쳐야 하고, 프롬프트 정본이
  코드 밖으로 나간다. 나중에 붙이더라도 `promptRev`가 판을 가르는 열쇠로 그대로 쓰인다.
- **구매 완료를 앱에서 보낸다(`plan_purchased`).** 첫 구매는 잡지만 갱신 · 해지 · 만료는 앱이 모른다. 앱 변경 없이 웹훅 한 곳에서 전부 잡는 쪽을 골랐다.

## 결과

- 프롬프트를 바꾼 PR 전후의 대화 길이 · 다시 오는 비율 · 검사 차단을 `(인물, promptRev)`로 바로 나눌 수 있다.
- PostHog에서 「티켓 소진 → 요금제 보기 → `subscription_started`」와 해지 · 만료까지 사람 단위 퍼널이 된다.
- 배포(사람): ① `supabase secrets set POSTHOG_PROJECT_API_KEY=<앱과 같은 프로젝트 키>`(운영 · 개발 각각), ② `chat-send` · `companion-greet` ·
  `companion-proactive` · `companion-story-reactions` · `revenuecat-webhook` 배포. 비밀이 없어도 배포는 안전하다(D3 — 보내지 않을 뿐).
- 확인: 배포 뒤 첫 캐릭터 메시지 `meta.promptRev`가 8자리인지 본다. 구독 이벤트는 개발 프로젝트에서 샌드박스 구매 한 번 → 함수 기록 `analytics: "sent"`와
  PostHog Live events의 `subscription_started`(`environment: sandbox`)를 본다.
