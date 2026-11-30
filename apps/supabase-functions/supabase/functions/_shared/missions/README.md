# 미션 파일 (ADR-0193 D4)

롤플레이 미션의 **정본은 이 폴더의 JSON 파일들**입니다. 스크립트가 서버 표 `companion.missions`(`definition jsonb`)로 올리고, DB를 손으로 고치지 않습니다.

- 파일 하나 = 미션 하나. 파일 이름은 `<id>.json`.
- 모양은 계약 패키지의 `missionDefinitionSchema`(`packages/companion-contract/src/mission.ts`)이고, 서버는 `validateMission`(`../mission-definition.ts`)으로 읽습니다.
- 내용을 바꾸면 `version`을 올립니다 — 지난 결과가 어느 판의 정의로 채점됐는지 남습니다.
- `targetExpressions`는 에피소드 콘텐츠(`apps/mobile/content/episodes/<episodeId>.json`의 `patterns` · `words`)의 id와 글 그대로입니다. 단위 테스트(`mission-files.unit.test.ts`)가 확인합니다.
  - 학습자가 말할 표현을 고릅니다(상대역 대사의 패턴 — 예: 「{시간}쯤 걸려요.」 — 은 빼는 편). 패턴이 없는 에피소드(`u07-jaemin`)는 `words`의 문법 · 낱말(`gram:` · `voca:` · `expr:`)에서 고릅니다.
- `opening`은 본편의 상대역 대사 하나 그대로입니다(한 · 로마자 · 영어 모두 — 단위 테스트 MF3).
- `goals[].withhold`(학습자가 꺼낼 목표)에 예시 대사 · 진입 대사가 걸리면 안 됩니다(MF7 — 예시를 따라 그 정보를 먼저 말하게 됨).
- `counterpart.base`(캐스트만, 선택)는 페르소나 카드의 바탕 네 칸(`name` · `age` · `job` · `speech`)을 옮겨 둔 것입니다. 실험실 번들 · 테스트용이고, 서버는 DB의 카드가 있으면 그것을 먼저 씁니다.
- `counterpart.voice`(선택)는 상대역의 ElevenLabs 음성 id입니다 — `mission-tts`가 이 목소리로 읽습니다. 없으면 서버 기본값(`COMPANION_MISSION_TTS_VOICE`, 비우면 편의점 점원 `l6fNdLYgoqjfTIPUeFc9`). 지금 값은 대시보드 실험실과 같습니다: `u01-water` 점원 = 실험실 기본값, 캐스트(윤경 · 미나 · 도윤 · 재민) = 캐스트 표(`companion.characters.media.voiceId`), 단역(백반집 이모 · 역무원 · 빨래방 손님) = 큐레이션 `audio/story/characters.yaml`의 그 인물 `voice_id`(본편 음성과 같음).
- `sceneArt`(선택)는 대화 화면(장면 몰입형)의 배경 그림입니다 — 상대가 정면에 선 에피소드 컷을 고릅니다(ADR-0193 D17).
  - `path`: 그 에피소드 JSON의 `image_url` 그대로(`content/images/<에피소드 id>/<파일>.webp`). 단위 테스트(MF6)가 에피소드에 있는 경로인지 봅니다.
  - `zoom`: 1 ~ 2. 화면을 덮도록 채운 뒤 이만큼 더 키웁니다(1.1 = 가장자리를 조금 잘라 인물을 키움).
  - `shiftY`: 0 ~ 1. 키워서 남는 세로 자리 — 0 = 위 맞춤, 0.5 = 가운데, 1 = 아래 맞춤.
  - 없으면 앱이 자기 표(1화 · 6화) → 미리보기 표지(가운데) 순서로 대체합니다. 앱 업데이트 없이 그림을 바꾸려면 이 칸을 고치고 `version`을 올려 다시 올립니다.
  - 예: `"sceneArt": { "path": "content/images/u06-cafe/pre-5-v2.webp", "zoom": 1.1, "shiftY": 0 }`
- 파일을 고치면 실험실 번들을 다시 만듭니다: `pnpm mission:bundle`.

## 지금 미션 (2026-12-01 — 0화 튜토리얼은 없음)

| 미션 | 상대역(화면 호칭) | 필수 | 선택(⟵ 학습자가 꺼냄) | 턴 |
| --- | --- | --- | --- | --- |
| `u01-water` 편의점에서 계산하기 | 편의점 점원 | bag · pay | receipt · ⟵ask | 8 |
| `u02-checkin` 체크인하기 | 게스트하우스 사장님(윤경) | name · passport | nights · ⟵wifi | 8 |
| `u03-mina` 룸메이트와 인사하기 | 룸메이트(미나) | name · country | job · ⟵ask | 8 |
| `u04-directions` 식당 가는 길 묻기 | 카페 직원(도윤) | place · way | trip · ⟵far | 8 |
| `u05-baekban` 백반집에서 주문하기 | 백반집 이모 | people · dish | side · ⟵best | 8 |
| `u06-cafe` 커피 주문하기 | 카페 직원(도윤) | order · pay | stay · ⟵price | 10 |
| `u07-jaemin` 자리 착각 사과하기 | 창가 손님(재민) | sorry · move | trip · ⟵may | 8 |
| `u08-umbrella` 우산 빌리기 | 창가 손님(재민) | none · take | where · ⟵back | 8 |
| `u09-subway` 지하철 길 묻기 | 역무원 | route · platform | tcard · ⟵exit | 10 |
| `u10-laundry` 코인 빨래방 쓰기 | 빨래방 손님 | how · card | wait · ⟵price | 8 |

- 모든 장면의 기대 화계는 존댓말(polite)입니다 — 미나도 본편(3화)에서 서로 해요체로 말합니다.
- 선택 목표는 상대역이 여는 것 하나 + 학습자가 꺼내는 것 하나로 둡니다(2026-12-01 결정 — 둘 다 학습자 몫이면 필수 뒤 상대역이 기다리기만 한다).
- 필수 목표는 늘 상대역이 꺼낼 수 있는 것(`opener` counterpart)으로 둡니다. 학습자가 꺼낼 필수 목표는 연출 지시의 hurry 비트(「필수로 곧장」)와 「묻지 마라」가 부딪힙니다.
