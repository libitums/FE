# 운영 절차 — 롤플레이 미션 내부 테스터 빌드 (ADR-0193, PRD §8 N3)

> **2026-12-02부터 출시 스위치가 켜졌다**(`ROLEPLAY_MISSION_READY = true`, ADR-0193 D20). 이 뒤로 짓는 모든 빌드는 빌드 변수 없이도
> 미션 코드를 싣고 서버 출처를 쓴다. 누구에게 열지는 운영 서버 스위치(`missions_testers_only`)가 정한다 — 같은 날 `false`로 바꿔
> 모든 계정에 열었다. 그 전에 나간 스토어 빌드(Android 33 · iOS 33까지)에는 미션 코드가 없어 다음 빌드부터 보인다.
> 아래 빌드 변수는 스위치를 다시 껐을 때의 테스터 빌드와 `fake`(화면 확인용) 빌드에만 뜻이 있다.

## 스위치 셋

| 자리 | 값 | 하는 일 |
|---|---|---|
| 상수 `apps/mobile/src/screens/roleplay-mission/roleplay-mission-ready.ts` | `true`(2026-12-02부터) | 출시 스위치. `true`면 모든 빌드가 서버 출처로 미션을 싣는다. `false`로 되돌리면 출시 번들에서 미션 코드가 빠진다 |
| 빌드 변수 `ROLEPLAY_MISSION_BUILD` | 비움 · `off` | 출시와 같다(미션 코드 0) |
| | `server` | 미션을 싣고 **실제 서버 출처**를 쓴다(테스터 빌드) |
| | `fake` | 미션을 싣고 **가짜 출처**를 쓴다(dev 빌드에서만 가짜가 실림 — 화면 · 녹음 확인용, 서버를 부르지 않음) |
| 운영 서버 `companion.settings` | `missions_enabled = true`, `missions_testers_only = false`(2026-12-02부터 전체 공개) | 모든 로그인 계정에 미션 목록을 준다. `missions_testers_only = true`로 되돌리면 테스터(`auth.users.raw_app_meta_data.duru_tester = "true"`)에게만 주고, 그 밖의 계정은 빈 목록 → 앱에 미션 항목이 서지 않는다 |

앱에는 테스터 판정이 없다. 테스터가 아닌 계정이 테스터 빌드를 써도 서버가 빈 목록 · `not_available`로 막는다.

## 빌드

```sh
export PATH="$HOME/.nvm/versions/node/v22.23.5/bin:$PATH"
# 번들 — 미션을 서버 출처로 싣는다
ROLEPLAY_MISSION_BUILD=server pnpm --filter @libitums/mobile build
# 그 뒤 호스트는 평소처럼(번들을 담는 빌드 — Android `assembleBundled`, iOS 번들 포함 빌드)
```

- 녹음은 호스트 모듈 `MissionRecorderModule`(iOS · Android, 이 PR)이 있어야 한다. 그 전 호스트에 새 번들만 얹으면 마이크가 꺼지고 글로만 할 수 있다.
- 값 파일(`.env.local` 등)은 평소 내부 빌드와 같다. 미션 전용 비밀 값은 앱에 없다.
- 확인: 산출 번들에 미션 화면 문자열이 있어야 한다 — `grep -c "roleplay-mission-preview" apps/mobile/dist/main.lynx.bundle`이 0보다 크다.
  출시 빌드(변수 없음)에서는 0이어야 한다(`pnpm size:check`와 함께 본다).

## 무엇을 부르나 (서버 출처, `apps/mobile/src/screens/roleplay-mission/mission-server-source.ts`)

| 포트 | 서버 | 제한 시간 · 재시도 |
|---|---|---|
| 목록 | RPC `companion_list_missions()` | 10초. 실패하면 목록에 미션 항목 없음, 미션 화면 안에서는 「Couldn't open this mission」 · 다시 시도 |
| 시작 | `mission-start` | 20초 |
| 턴 | `chat-send` + `conversation_id`(SSE, 메신저와 같은 호스트 스트림) | 호스트 스트림 규칙(연결 10초 · 무응답 30초) |
| 힌트 | `mission-hint` | 20초 |
| 끝내기 · 채점 · 그만두기 | `mission-finish` | 45초. 202 `grading_in_progress` · 연결 실패면 3초 쉬고 다시(모두 4번). 그만두기는 한 번 |
| 받아 적기 | `mission-stt` — 호스트가 16kHz mono 16-bit PCM WAV를 multipart(`contract_version` · `conversation_id` · 파일 `audio`)로 올림 | 호스트 연결 15초 · 전체 30초 |
| 합성 | `mission-tts` → 서명된 mp3 주소를 `AudioPlaybackModule`로 재생 | 20초. 실패는 조용히(글자만) |

## 오류가 화면에 어떻게 보이나

| 서버 응답 | 화면 |
|---|---|
| 시작 402 `insufficient_credits` · `trial_exhausted` | 미리보기에 「You don't have enough Yeopjeon…」 |
| 시작 403 `not_available`(스위치 꺼짐 · 테스터 아님 · 에피소드 잠김) · 404 `mission_not_found` | 미리보기에 「This mission isn't open yet…」 |
| 시작 403 `age_restricted` · `usage_time_limit` · `temporarily_blocked` | 미리보기에 그 까닭 |
| 시작 그 밖(401 · 5xx · 연결 실패 · 시간 초과) | 미리보기에 「Couldn't start the mission. Check your connection…」 |
| 턴 스트림 전 거절(409 `mission_ended` · 429 `mission_turn_cap` · 403 등) · 스트림 `error` · 연결 끊김 | 내 줄이 「보내지 못함」(다시 보내기) |
| 힌트 409 `hint_limit` · `no_goal_left` · 503 `hint_unavailable` · 연결 실패 | 힌트 단추가 꺼짐(남은 힌트 0) |
| 채점 200 `grading_failed` · 재시도 뒤에도 실패 | 「We couldn't score this」 · 다시 시도(돌려줬으면 환불 안내) |
| 받아 적기 422 `speech_empty` | 「We couldn't hear you…」 |
| 받아 적기 429 `speech_busy` · `voice_limit` | 「Too many requests right now…」 |
| 받아 적기 그 밖 · 연결 실패 · 모듈 없음 | 「Speech recognition isn't responding…」 |
| 합성 오류 | 소리 없이 글자만 |

## 운영 서버 확인

테스터 계정 로그인이 필요하다. `duru_tester` 표시는 운영 DB 쓰기라 사용자가 정한 뒤에만 한다(이 문서는 표시를 바꾸지 않는다).
확인 시나리오와 비용은 미션 출시 계획(§6)을 따른다.
