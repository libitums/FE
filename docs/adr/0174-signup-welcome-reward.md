# ADR-0174 — 가입 보상: 새 계정에 엽전 100을 한 번 · 손님 지도 카드 · 보상 모달 · 칩으로 날기

- 상태: **채택 — 앱 · 서버 파일 구현, 서버 마이그레이션 운영 적용됨**(2026-11-29 운영 SELECT: `signup_reward` 100 · `signup_reward_since` 2026-11-21). **2026-11-29 끄기 결정** — 아래 개정.
- 날짜: 2026-11-21. **개정 2026-11-29(사용자 결정 「튜토리얼 클리어하면 100 주는 것 제거」)** — 손님 지도 카드 · 보상 모달 · 엽전 날기를
  앱에서 걷어내고, 서버 설정 `signup_reward`는 다음 빌드 출시 때 0으로 끈다(코디네이터). 아래 「개정 — 가입 보상 끄기」가 D4 · D5 · D6 · D7을 대신한다.
- **사용자 결정**
  - 시안 확정(2026-11-21) — 캔버스 [WYayACLFZcHN1MjCib8AZP](https://claude.ai/artifact/WYayACLFZcHN1MjCib8AZP)의 Main(손님 카드) · Reward(보상 모달) · Wallet(칩으로 날기).
  - 「새 그림을 그리지 않는다」 — 손으로 그린 CSS/SVG 주머니가 어색했다. 앱에 있는 그림만: 상점의 `coin-pouch.webp` · `big-pouch.webp`, `coinIcon` · `coinTextColor`.
  - 보상 100 · 계정당 1회 · 서버가 지급하고 서버가 중복을 막음 · 기존 회원은 받지 않음(신규 가입 또는 손님 → 계정 전환만).
- **사용자 결정(2026-11-21, 「추천으로 진행」)** — 처음부터 로그인한 새 가입자도 받는다(D3) · **새 계정은 가입 보상 100만, 엽전 출시 보너스는 기존 회원만**(D8) · 개인정보 처리방침에 해시 보관 문구(D9).
- 그 밖에 기본값으로 정한 것 — 「⟨기본값⟩」 표시(재가입을 못 막는 범위 · 순서 · 카드 닫기 없음).
- 이어받는 결정: [ADR-0111](0111-guest-entry-without-account.md)(손님 · 설정의 Sign in이 손님 기록을 넘겨받음) · [ADR-0166](0166-guest-messenger-same-list.md)(로그인 화면은 연 자리로 돌아옴) · [ADR-0116](0116-yeopjeon-reward.md) · [ADR-0140](0140-yeopjeon-launch.md)(서버 지갑 · 출시 모달 · 엽전 날기) · [ADR-0029](0029-product-analytics-posthog.md)(이벤트).

## 맥락

1. 손님(ADR-0111)은 진행이 기기에만 있고 서버 지갑이 없다. 계정을 만들 이유가 화면에 없었다 — 설정 › Sign in, 메신저 · 티켓의 로그인 권유(ADR-0166)뿐.
2. 엽전은 서버 지갑(`companion.credit_wallets` · 원장 `credit_ledger`, ADR-0116 · 0140)이고, 한 번 지급은 `companion.grant_once(user, amount, reason, ref)`가
   원장의 `(reason, ref_id)` 유일 색인으로 지킨다.
3. 서버는 「손님이었다가 가입」과 「처음부터 가입」을 구분할 수 없다 — 손님은 Supabase 익명 계정이 아니라 기기 표식(`libitum.auth.guest`)이라 서버에 흔적이 없다.
   둘 다 서버에서는 「방금 만든 계정」이다.
4. 탈퇴(`delete-account`)는 `auth.users`를 지우고 원장 · 지갑은 cascade로 사라진다 — 원장만으로는 「탈퇴 뒤 같은 사람의 재가입」을 알 수 없다.

## 결정

### D1. 서버 — `public.companion_claim_signup_reward()` (`20261222120000_signup_welcome_reward.sql`)
- 설정 `companion.settings.signup_reward`(기본 100, 0이면 끔) · `signup_reward_since`(**마이그레이션을 적용한 시각**).
- 로그인 필수(없으면 28000), `authenticated`만 실행. 반환 `{ granted, reason, wallet }`. 판정 순서:
  1. 원장에 `signup` · ref = 사용자 id가 있으면 `already_claimed`(멱등 — 다시 불러도 0).
  2. 설정 0 → `disabled`. 익명 사용자(`is_anonymous`) → `anonymous`.
  3. `auth.users.created_at < signup_reward_since` → `existing_account` — **기존 회원은 받지 않는다.**
  4. 이 계정의 신원 키 해시 중 하나라도 `companion.signup_reward_keys`에 있으면 `identity_used`(D2).
  5. 아니면 `grant_once(uid, 100, 'signup', uid)` → grant 버킷 + 원장 한 행, 신원 키 해시 저장 → `granted`.
- 같은 신원의 두 계정이 동시에 부르는 경합은 트랜잭션 advisory lock으로 줄 세운다.

### D2. 재가입 막기 — 신원 키의 솔트 해시를 탈퇴 뒤에도 남긴다
- 신원 키: `auth.identities`의 `provider:provider_id`(Google · Apple 등 — 이메일 · 전화 제공자는 provider_id가 사용자 id라 뺀다) · `email:` + 소문자 이메일 ·
  `phone:` + 숫자만 남긴 전화. 해시 = sha256(솔트 | 키) 16진. 솔트는 마이그레이션이 무작위로 만든 한 행(`companion.signup_reward_salt`)이고 앱 역할은 읽지 못한다.
- `companion.signup_reward_keys(key_hash, claimed_at)`에는 사용자 FK가 없다 — 탈퇴해도 남아, 같은 Google · Apple 계정 · 같은 이메일 · 같은 전화로 새로 만든 계정은
  `identity_used`. 원문(이메일 · sub)은 저장하지 않는다. RLS 켬 · 정책 없음 · 앱 역할 권한 없음(service_role만 읽기 · 지우기).
- ⟨기본값⟩ **못 막는 것**: 다른 Google · Apple 계정 · 다른 이메일 · 다른 전화로 만든 새 계정. 같은 기기의 반복을 막으려면 기기 식별(iOS DeviceCheck 2비트 ·
  App Attest · Android Play Integrity)이 필요한데 앱이 지금 서버에 어떤 기기 식별도 보내지 않고, 그 자체가 새 개인정보 처리다 — 이번에는 두지 않는다.
  대가는 크지 않다: 보상은 현금이 아닌 grant 엽전 100(메시지 약 33통)이고, 새 계정마다 새 Google · Apple 계정이 든다. 남용이 보이면(원장 `signup` 대비
  같은 날 같은 IP 대역 · 대화량) 기기 확인을 더하거나 `signup_reward`를 0으로 끈다.
- 「Apple 숨긴 이메일」은 앱마다 같은 Apple ID에 같은 중계 주소 · 같은 sub라 막힌다.

### D3. 누가 받나 — 처음부터 로그인으로 가입한 새 계정도 받는다 (2026-11-21 사용자 결정)
- 서버 조건이 「도입 뒤 만든 계정」 하나이므로, 손님에서 왔든 처음부터 가입했든 받는다(서버가 둘을 구분할 수 없다 — 맥락 3). 앱도 같게: B(모달) · C(날기)는
  지급 응답이 `granted > 0`이면 어느 경로든 보인다. 다른 점은 모달 보조문 하나 — 이 실행에서 손님이었다가 계정이 됐으면 「Your guest progress is saved to your
  account.」, 아니면 「Use Yeopjeon to chat with the friends you meet.」.
- 손님이 **이미 있던 계정**으로 로그인하면 서버가 `existing_account`라 모달이 없다(카드의 「100 free」는 새 계정 기준의 권유다).

### D4. A — 손님 카드(시안 Main)
- 손님이고 지도 루트가 한가할 때만(말풍선 · 첫 유닛 안내 · 엽전 · 업데이트 · Letters 모달 · 티켓 대화상자 · 설문 · 연속 학습 축하 · 더보기 메뉴가 없을 때) 바텀 내비 위
  12에 선다. 셸 기준 절대 배치(`bottom` = 바 68 + 12 + 바 밑 시스템 바 몫), z = floating(20) — 바 위, 대화상자 아래.
- 면은 상점의 황동 면 값(#FFF4E0 · 테두리 #F3DDB3), coin-pouch 그림이 3초마다 한 번 통 튄다(움직임 줄이기면 멈춤). 「Get 100 Yeopjeon free」 · 「Sign up — your
  progress comes with you.」 · 알약 「Sign up」(brand-primary-pressed 면 — 흰 작은 글 대비 5.5 : 1).
- 카드 전체가 단추 하나(`flatten={false}` — Android TalkBack)로 「Get 100 Yeopjeon free. Sign up — your progress comes with you.」라고 낭독된다(보조문이 이미 「Sign up」으로 시작해 끝말을 되풀이하지 않는다). 주머니 반복 튀기는 「가끔 튄다」는 시안대로 끝없이 돌고 움직임 줄이기에서만 멈춘다(장식 · 3초 중 1초 남짓만 움직임 — 접근성 점검 Minor 5는 받아들이지 않음, 재검토 조건과 함께 둠). 알약은 높이 대신 최소 높이라 큰 글자에서 글이 잘리지 않는다. 큰 글자(배율 2 이상)에서 카드가 위로 자라 지도 맨 아래를 덮을 수 있다 — 대가 절. 누르면 `wiring.onSignIn()` — 설정의 Sign in과 같은 `guest-login`이 지금 탭(여정) 스택에 서고, 성공하면 손님 기록을 넘겨받은 뒤
  (ADR-0111 D6) 연 자리 = 지도로 돌아온다(ADR-0166).
- **닫기(X)는 두지 않는다.** ① 손님에게 계정을 권하는 지도 위 유일한 자리이고 지도가 한가할 때만 선다. ② 지도 아래 여백(342)이 카드 몫(68 + 12 + 108 = 188)보다 커
  맨 아래 유닛도 카드 위로 올라온다(unit SR-U8이 지킨다) — 지도 여백은 바꾸지 않았다. ③ 닫으면 다시 띄울 규칙과 기록이 필요하고 확정 시안에 X가 없다. ④ 터치를
  막는 겹침이 아니다. 재검토: 노출 대비 탭 비율이 아주 낮거나 「거슬린다」 피드백이 오면 「세션 동안 접기」를 더한다.
- 튜토리얼 전 새 손님은 첫 유닛 안내가 지도를 덮어 그동안 카드가 서지 않는다(안내를 넘기거나 첫 유닛을 마친 뒤 선다).

### D5. B — 보상 모달(시안 Reward) · 순서
- 로그인 계정은 지도가 한가할 때 **이 기기에서 한 번** 지급을 묻는다(기기 기록 `libitum.signup-reward.<uid>` = `{ amount, shown }` — 이미 물었으면 다시 묻지 않음).
  `granted > 0`이면 모달 대기로 적고, 아니면 끝난 것으로 적는다. 묻기가 실패하면(오프라인 · RPC 미적용) 이번 실행에서는 다시 묻지 않는다.
- 모달은 **튜토리얼(u00)을 끝낸 뒤에만** 선다(엽전 출시 모달과 같은 조건) — 그 전에는 첫 유닛 안내가 지도를 덮고, 안내가 뜨기 전 한 그림에 모달이 먼저 걸리면 안내 강조가 모달 위로 올라왔다(시뮬레이터 확인 2026-11-21). 튜토리얼 전에 가입한 계정은 지급은 바로 받고(서버) 모달은 튜토리얼 뒤 지도에서 본다.
- 모달은 엽전 출시 모달과 같은 틀(막 · 흰 상자 · 위 알약 「WELCOME GIFT」 · 제목 「You're signed up!」 · Got it)이다. big-pouch가 튀어 나타나고 엽전 아이콘 여섯이 위로
  톡 튀며 `+0 → +100`이 오른다(12걸음 · 0.9초 뒤 시작). 금액 줄은 「+100 Yeopjeon」 한 줄로 낭독된다. 시스템 뒤로 = Got it.
- ⟨기본값⟩ **순서: 가입 보상이 엽전 출시(ADR-0140)보다 먼저.** 로그인 계정의 첫 지급 물음이 끝날 때까지, 그리고 가입 모달 · 날기가 끝날 때까지 출시 지급 · 모달을 미룬다.
  물음이 실패하면 막지 않는다 — 이 마이그레이션을 아직 적용하지 않은 서버에서도 출시 모달이 그대로 선다. 업데이트 안내 · Letters 추천도 가입 모달 뒤.
- ~~출시 보너스는 그대로 둔다~~ ⟨2026-11-21 사용자 결정으로 바뀜 — D8⟩ 새 계정은 출시 보너스를 받지 않는다.

### D8. 엽전 출시 보너스는 기존 회원만 — 새 계정은 가입 보상 100만 (2026-11-21 사용자 결정)
- 서버: 같은 마이그레이션의 `companion_claim_coins()`가 **가입 보상과 같은 기준 시각** `signup_reward_since` 뒤에 만든 계정에는 `launch_bonus`를 주지 않는다.
  기준 시각은 `companion.settings` 한 칸을 두 함수가 함께 읽는다 — 기준을 옮기면 두 판정이 함께 움직인다(서버 SW-S11). 학습 보상(레슨당 5)은 그대로다.
  응답에 `newAccount`(기준 시각 뒤 계정인가)를 더했다 — 옛 앱은 이 칸을 읽지 않는다.
- 앱(`launchRecordAfterClaim`): 기존 회원은 지금처럼 처음 받은 보너스로 엽전 모달 → 채팅 모달. **새 계정은 엽전 출시 모달을 띄우지 않고**(본 것으로 적음)
  채팅 새 기능 모달만 남긴다 — 가입 모달과 엽전 모달이 겹쳐 뜨지 않는다. 순서는 가입 모달(D5) → 채팅 모달.
- 학습 보상이 있는 새 계정(손님 때 레슨을 깬 뒤 가입)은 따로 알리지 않고 머리 칩의 서버 잔액으로만 보인다 — 손님일 때 기기 칩이 레슨마다 +5를 이미 셌던 값이라
  새로 알릴 것이 없고, 모달을 하나 더 세우면 이중 모달이 된다.
- 기존 회원(기준 시각 전 계정)은 가입 보상이 없고(`existing_account`) 출시 보너스 · 엽전 모달은 그대로다.

### D9. 개인정보 처리방침 — 가입 보상 확인값 (2026-11-21 사용자 결정)
- 랜딩 `apps/landing/src/legal/privacy-en.ts` · `privacy-ko.ts`(처리방침의 언어판은 영어 · 한국어 둘)의 「4. 보관 기간」에 「가입 보상 확인값」 항목과, 계정 삭제 문단에
  「삭제 뒤에도 보관하는 것은 이 값뿐」을 더했다. 시행일 2026-11-21.

### D6. C — 칩으로 날기(시안 Wallet)
- Got it이면 막과 상자가 걷히고 `LaunchCoinFlight`(엽전 여섯 · 실제 자리 측정 · 안전 타이머)가 금액 줄의 엽전에서 머리 엽전 칩으로 난다. 칩은 Got it 때 값에서 닿을
  때마다 100/6씩 오르고, 다 닿으면 지급 응답의 서버 잔액으로 맞춘다(엽전 출시 결선의 서버 잔액).
- 시안 Wallet의 토스트(「+100 yeopjeon added」)는 만들지 않았다 — 기존 엽전 날기(출시 · 연속 학습 · 결과 화면)에 토스트가 없고 칩 숫자가 같은 정보를 준다.
- 움직임 줄이기: 카드 튀기 · 모달 등장 · 톡 · 숫자 오름 · 날기 없이 최종 상태, Got it이면 곧바로 닫히고 칩은 서버 잔액.

### D7. 분석 이벤트(ADR-0029 「D3 목적 구분」, 영역 `learning`)
- `signup_reward_card_shown` — 손님 카드가 세션에 처음 보일 때 한 번.
- `signup_reward_card_tapped` — 카드를 눌러 로그인 화면으로 갈 때마다.
- `signup_reward_shown { amount }` — 서버 지급 뒤 보상 모달이 설 때 한 번.
- 가입 완료 자체는 기존 `entry_login_method_selected { method }`가 센다(ADR-0111 D6 — 같은 이벤트 · 같은 모양).

## 버린 대안
1. **앱이 지급(기기 엽전)** — 엽전은 서버 지갑이고(ADR-0140), 기기 값은 지워지면 다시 받을 수 있다. 사용자 결정 「서버가 지급하고 서버가 막는다」.
2. **가입 순간 서버가 자동 지급(auth 트리거)** — 기존 회원 판정 · 재가입 막기는 같지만, 모달을 띄울 「이번에 받았나」를 앱이 따로 물어야 하고 트리거는 운영 auth 스키마에
   거는 일이라 위험이 크다. 앱이 한 번 묻는 RPC 하나로 지급과 응답을 함께 둔다.
3. **계정 나이 창(예: 만든 지 7일 안)만으로 기존 회원 판정** — 업데이트를 늦게 받은 새 계정이 놓친다. 도입 시각 한 점이 더 단순하고 「기존 회원 제외」와 정확히 같다.
4. **이메일 · sub 원문 보관** — 탈퇴 뒤 개인정보 원문을 남기게 된다. 솔트 해시로 같은 판정을 한다.
5. **카드에 닫기(X)** — D4.

## 대가
- 신원 키 해시는 탈퇴 뒤에도 남는다 — 개인정보 처리방침에 적었다(D9).
- 다른 신원으로 만든 새 계정의 반복은 막지 못한다(D2).
- 마이그레이션을 적용하기 전에는 RPC가 없어(404) 지급 물음이 실패한다 — 카드는 서지만 가입해도 모달이 없다. 이번 실행에서는 다시 묻지 않고 기록도 남기지 않아,
  적용 뒤 다음 실행에서 받는다(`signup_reward_since`보다 늦게 만든 계정만 — 적용 전에 가입한 계정은 기존 회원이 된다).
- 새 계정은 출시 보너스가 없어 기존 회원(출시 보너스 100)과 같은 100에서 시작한다(D8). 기준 시각 전에 만들고 출시 보너스를 아직 받지 않은 기존 회원은 그대로 받는다.
- 아주 큰 글자에서는 카드가 여러 줄로 자라 지도 맨 아래 유닛을 덮을 수 있다(지도 여백은 기본 글자 기준 188 몫) — 배율 경계에서 세로 배치로 바꾸는 일은 후속.
- 가입 모달이 서 있는 동안 셸이 머리 · 바를 낭독에서 뺀다(`blocking`). 엽전 출시 모달은 지금도 빼지 않는다 — 같은 고침은 이 ADR 밖의 후속.

## 확인 필요
- ~~1 · 2 · 3~~ 2026-11-21 사용자 결정으로 닫힘(D3 · D8 · D9).
4. 운영 적용 시점 — 적용 시각이 `signup_reward_since`가 된다. 앱 배포보다 먼저 적용해도 된다(앱이 없으면 아무도 부르지 않음).

## 운영 적용(사용자)
- `supabase db push` 또는 대시보드 SQL로 `20261222120000_signup_welcome_reward.sql` 적용. 확인 질의:
  `select signup_reward, signup_reward_since from companion.settings;` · `select count(*) from companion.signup_reward_keys;`(처음 0).
- 끄기: `update companion.settings set signup_reward = 0;`(앱 변경 없이 — 지급 0이라 모달이 서지 않는다).

## 테스트
- 서버 SW-S1 ~ S11(`signup-welcome-reward.integration.test.ts`, 임베디드 Postgres).
- unit SR-U1 ~ U10, ui SR-UI1 ~ UI6, integration SR-I1 ~ I5. 기존 YL · CV 서버 테스트의 사용자는 기존 회원(2026-01-01 생성)으로 바꿨다.
- e2e [수동](../e2e/signup-welcome-reward.md).

## 개정 — 보상 모달 틀 공유 (2026-11-21, ADR-0175)

- 가입 보상 모달을 `RewardModal`(알약 · 제목 · 보조문 · 보상을 받음)로 일반화했다 — 가입 보상은 그 위의 얇은 감쌈이고 보이는 것은 같다. 푸시 캠페인 보상이 같은 틀을 쓴다.
- 지도 안내 순서에 푸시 보상이 가입 보상 다음 · 엽전 출시 앞으로 들어왔다. 푸시 보상 모달은 튜토리얼 뒤가 아니라 「첫 유닛 안내가 꺼진 뒤」에 선다(ADR-0175 D7).

## 적용 기록 — 선물 두 줄 (2026-11-25, ADR-0186 개정 3)

- 창이 서는 순간 첫날 무제한 티켓(ADR-0186)이 적용되면 이 창에 선물을 두 줄로 그린다 — 엽전 줄(주머니 · `+100 Yeopjeon` · 「Chat with the friends you meet.」)과
  무제한 줄(「Unlimited tickets · 24h」 · 「Every lesson is free until {끝 시각}.」). 두 줄이 무대 · 금액 줄을 대신하고, 금액 오름 · 날기(엽전 줄의 주머니에서) ·
  닫기 · 뒤로가기는 그대로다. 손님 이어받기 문장은 제목 아래 그대로 둔다. 적용되지 않으면 이 ADR의 창 그대로다.
- D7 `signup_reward_shown`에 `unlimited`(shown · none)를 더했다(ADR-0029 적용 기록).
- 이 ADR의 서버 · 지급 · 순서는 바뀌지 않는다. 결정과 끝 시각 표기는 [ADR-0186](0186-first-day-unlimited-tickets.md) D7.

## 개정 — 가입 보상 끄기 (2026-11-29, 사용자 결정)

- **사용자 결정**: 「튜토리얼 클리어하면 100 주는 것 제거」 — 다음 빌드 출시에 맞춰 끈다. 서버 설정 0은 출시 때 코디네이터가 한다(이 PR은 서버를 바꾸지 않는다).
- **앱(이 PR, 브랜치 `feat/tutorial-reward-1h`)**
  - 손님 지도의 「Get 100 Yeopjeon free — Sign up」 카드(`SignupRewardCard` · 앱 상수 `SIGNUP_REWARD_AMOUNT` · 자리 `signup-reward-layout`)를 지운다 — D4 폐기.
  - 가입 보상 창(「WELCOME GIFT · You're signed up!」) · 엽전 줄 · 금액 오름 · 엽전 날기 · 선물 두 줄(`SignupRewardGifts`, ADR-0186 개정 3)을 지운다 — D5 · D6 폐기.
    보상 모달 틀(`RewardModal`)은 푸시 보상 · 구독 보너스 · 첫날 무제한 시작 안내(ADR-0186 개정 5)가 그대로 쓴다.
  - 지급 물음(D1 RPC)은 남긴다: 서버가 아직 100을 주는 동안 새 앱이 받으면 그 잔액이 지갑 칩에 들어가는 것으로 끝(모달 없이). 기록은 언제나
    `{ amount, shown: true }`라 다시 묻지 않는다. 엽전 출시 지급(ADR-0140)은 첫 물음이 끝날 때까지만 미룬다(`signupRewardHoldsLaunch`) — 가입 모달이 없어 날기 대기도 없다.
  - 이벤트 `signup_reward_card_shown` · `signup_reward_card_tapped` · `signup_reward_shown`(D7)은 더 내지 않는다. 이름은 분석 계약(AN1)에 남긴다(지난 자료를 읽기 위해).
  - 문구 `cardTitle` · `cardBody` · `signUp` · `title` · `bodyGuest` · `coinsLine`(8개 언어)을 지운다. `tag`(WELCOME GIFT) · `unlimitedUntil`은 시작 안내가 쓴다.
- **언제 무엇이 바뀌나**

  | | 서버 `signup_reward` = 100(지금 · 출시 전) | 서버 = 0(출시 때 끔) |
  | --- | --- | --- |
  | 옛 앱 | 지금 그대로 — 손님 카드 · 튜토리얼 뒤 가입 보상 창(+100 · 날기) | 카드는 남지만(앱 상수) 지급 0 → 창이 서지 않음(D1 「0이면 끔」). 카드 문구 「Get 100」은 옛 앱에 남는다 |
  | 새 앱 | 카드 · 창 없음. 새 계정이 받으면 100이 지갑 칩에만 | 카드 · 창 없음, 지급 0 |

- **출시 때 서버 작업(코디네이터)**: `update companion.settings set signup_reward = 0 where id;` — 2026-11-29 운영 SELECT로 지금 100 확인.
  끄면 `companion_claim_coins()`의 「새 계정은 출시 보너스 없음」(D8, `signup_reward_since` 기준)은 그대로다 — 새 계정은 엽전 100도 출시 보너스도 받지 않는다.
- **대가**: 옛 앱의 손님 카드 「Get 100 Yeopjeon free」는 서버를 꺼도 남아, 가입해도 100이 오지 않는다(옛 앱이 강제 업데이트될 때까지). 서버를 끄지 않은 채
  새 앱만 나가면 새 계정은 안내 없이 엽전 100이 생긴다(칩 숫자만 오름).
- **테스트**: unit SR-U4 · SR-U6(기록 · 미룸) · SR-U9(문구), integration SR-I1 ~ I5(`App.signup-reward` — 손님 카드 없음 · 받으면 칩에만 · 지급 0 · 출시 모달 순서),
  PR-I7(가입 보상을 받아도 푸시 보상 모달이 곧바로).
