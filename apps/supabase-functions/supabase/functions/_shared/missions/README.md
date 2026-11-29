# 미션 파일 (ADR-0193 D4)

롤플레이 미션의 **정본은 이 폴더의 JSON 파일들**입니다. 스크립트가 서버 표 `companion.missions`(`definition jsonb`)로 올리고, DB를 손으로 고치지 않습니다.

- 파일 하나 = 미션 하나. 파일 이름은 `<id>.json`.
- 모양은 계약 패키지의 `missionDefinitionSchema`(`packages/companion-contract/src/mission.ts`)이고, 서버는 `validateMission`(`../mission-definition.ts`)으로 읽습니다.
- 내용을 바꾸면 `version`을 올립니다 — 지난 결과가 어느 판의 정의로 채점됐는지 남습니다.
- `targetExpressions`는 에피소드 콘텐츠(`apps/mobile/content/episodes/<episodeId>.json`의 `patterns` · `words`)의 id와 글 그대로입니다. 단위 테스트(`mission-files.unit.test.ts`)가 확인합니다.
- `counterpart.base`(캐스트만, 선택)는 페르소나 카드의 바탕 네 칸(`name` · `age` · `job` · `speech`)을 옮겨 둔 것입니다. 실험실 번들 · 테스트용이고, 서버는 DB의 카드가 있으면 그것을 먼저 씁니다.
- `counterpart.voice`(선택)는 상대역의 ElevenLabs 음성 id입니다 — `mission-tts`가 이 목소리로 읽습니다. 없으면 서버 기본값(`COMPANION_MISSION_TTS_VOICE`, 비우면 편의점 점원 `l6fNdLYgoqjfTIPUeFc9`). 지금 값은 대시보드 실험실과 같습니다: `u01-water` 점원 = 실험실 기본값, `u06-cafe` 도윤 = 스냅샷 실험실 캐스트 표의 `rCm09Tf1yMYbOyCRLDyB`.
- `sceneArt`(선택)는 대화 화면(장면 몰입형)의 배경 그림입니다 — 상대가 정면에 선 에피소드 컷을 고릅니다(ADR-0193 D16).
  - `path`: 그 에피소드 JSON의 `image_url` 그대로(`content/images/<에피소드 id>/<파일>.webp`). 단위 테스트(MF6)가 에피소드에 있는 경로인지 봅니다.
  - `zoom`: 1 ~ 2. 화면을 덮도록 채운 뒤 이만큼 더 키웁니다(1.1 = 가장자리를 조금 잘라 인물을 키움).
  - `shiftY`: 0 ~ 1. 키워서 남는 세로 자리 — 0 = 위 맞춤, 0.5 = 가운데, 1 = 아래 맞춤.
  - 없으면 앱이 자기 표(1화 · 6화) → 미리보기 표지(가운데) 순서로 대체합니다. 앱 업데이트 없이 그림을 바꾸려면 이 칸을 고치고 `version`을 올려 다시 올립니다.
  - 예: `"sceneArt": { "path": "content/images/u06-cafe/pre-5-v2.webp", "zoom": 1.1, "shiftY": 0 }`
- 파일을 고치면 실험실 번들을 다시 만듭니다: `pnpm mission:bundle`.
