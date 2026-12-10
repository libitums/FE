# 롤플레이 미션 운영 준비 계획 (2026-11-29)

> 이 문서는 **계획 · 점검**이다. 운영 DB 쓰기 · 함수 배포 · 버킷 업로드 · 설정 변경은 아무것도 하지 않았다 — 아래 「승인받을 실행 단계」를
> 사용자가 승인한 뒤 실행한다. 운영 DB는 SELECT로만 읽었다(2026-11-29, 프로젝트 `wgwnitgyotyvixozwrzu`). 기준 코드는 `origin/main` 3b71e1d7(#704 미션 서버).
> 정본: [PRD](../specs/ai-companion-mission.md) · [ADR-0193](../adr/0193-companion-mission.md) · [미션 파이프라인](../specs/ai-companion-mission-pipeline.md) ·
> `apps/supabase-functions/README.md` 「롤플레이 미션 DB」.

## 0. 한눈에

- **미션 몫으로 운영에 없는 것은 마이그레이션 하나(`20270122120000_companion_mission`)뿐이다.** 「미적용」으로 알려졌던 나머지 여섯
  (20270121 · 20270123 · 20270124 · 20270129 둘 · 20270130)은 **객체 · 데이터가 이미 운영에 있다** — 이력(`supabase_migrations.schema_migrations`)에만 없다.
- 이력에 없는 저장소 마이그레이션은 모두 19개다. 그중 17개는 운영에 반영돼 있고(이력만 빠짐), **실제로 안 된 것은 미션과 `20270117120000_ad_ticket` 둘**이다.
  PRD §0.9 「1단계 마이그레이션 기록이 정리될 때까지 2단계를 적용하지 않는다」가 가리키는 일이 바로 이 17개의 이력 정리다.
- 미션 마이그레이션은 다른 미적용 파일에 기대지 않고, 다른 파일도 미션에 기대지 않는다 → **미션만 먼저 적용할 수 있다.**
- **main의 `chat-send`를 배포하는 데 새로 필요한 마이그레이션은 없다**(턴 사진 · 말 단계 객체는 이미 운영에 있음). 미션 턴이 실제로 돌려면 미션 마이그레이션이 있어야 한다.
- **앱은 아직 운영 서버로 미션을 할 수 없다.** #705(곧 머지)의 `serverMissionSource`는 `null`(가짜 출처만) · 녹음 호스트 모듈도 없음 — 테스터 「빌드」 확인은
  서버 출처를 붙이는 후속 PR(PRD §8 N3)이 있어야 한다. 그 전까지 운영 확인은 테스터 토큰으로 함수를 직접 부르는 방식이다(§6).

## 1. 미션이 운영에서 돌려면 필요한 것

| 구분 | 항목 | 운영 지금 | 할 일 |
| --- | --- | --- | --- |
| DB | `20270122120000_companion_mission.sql`(2,110줄, 한 트랜잭션) | 없음(표 · 함수 · 칸 0개, 이름 충돌 0) | 적용(§3 방법) |
| DB | 예약 작업 `companion-close-stale-missions`(`supabase/cron/companion-mission.sql`, 5분마다) | 없음 | 마이그레이션 뒤 한 번 실행 |
| DB | 미션 정의 2개(`_shared/missions/u01-water.json` v4 · `u06-cafe.json` v4) → `companion.missions` | 없음 | `companion_upsert_mission` 두 번(§5 ④) |
| DB 설정 | `companion.settings.missions_enabled`(기본 false) · `missions_testers_only`(기본 true) | 칸 없음 | 테스터 확인 때 `missions_enabled = true`만. `testers_only`는 true 유지 |
| DB 설정 | `mission_cost` 10 · 가중치 0.5/0.3/0.2 · 힌트 감점 5 · 힌트 3 · 빈 턴 10 · 방치 30분 · 음성 3/턴 · STT 1800초/일 · TTS 20000자/일 | 칸 없음 | 기본값 그대로(값 결정 M1 · M3은 사용자 몫) |
| DB 설정 | `plans.daily_free_missions` free 1 · unlimited_tickets 1 · chat_plus 3 · premium 5(free만 결정, 나머지 임시 M1) | 칸 없음 | 마이그레이션이 넣음 |
| 함수(새로) | `mission-start` · `mission-hint` · `mission-finish` · `mission-stt` · `mission-tts` | 없음 | 배포(`verify_jwt = false`, config.toml에 있음) |
| 함수(바뀜) | `chat-send`(미션 갈래 + main의 #740 · #741) | 12c515f6 판 | 배포 — §4.3 영향 |
| 함수(선택) | `companion-eval` · `companion-greet` · `companion-proactive` · `companion-suggest` 등 | 12c515f6 판 | 미션에는 불필요. #741(말 단계)을 선톡 · 첫 인사까지 맞추려면 따로 결정 |
| 비밀 | `ANTHROPIC_API_KEY` · `COMPANION_LLM=anthropic` · `ELEVENLABS_API_KEY` | 있음(이름 · 다이제스트만 확인) | 그대로 |
| 비밀 | `COMPANION_MISSION_{,JUDGE_,FEEDBACK_,HINT_,GRADER_}MODEL`, `COMPANION_MISSION_STT_*` · `TTS_*` · `AUTOSEND_*` | 없음 | **두지 않는다** — 코드 기본값(답 · 판정 · 교정 · 힌트 `claude-haiku-5-5`, 채점 `claude-sonnet-5-5`, Scribe `scribe_v3`, TTS `eleven_v4_turbo`) |
| 비밀 | 검사 · 번역 모델 | `COMPANION_MODERATION_MODEL` = `claude-haiku-5-5`(다이제스트로 확인), 번역은 미설정(코드 기본) | 그대로 |
| 비상 스위치 | 서버: `missions_enabled = false` 한 줄(모든 미션 함수 · 미션 턴이 `not_available`) · 미션별 `companion.missions.enabled` | — | §5 되돌리기 1순위 |
| 버킷 | `companion-media`(비공개, 기존) 아래 `mission-tts/` 합성 캐시 | 버킷 있음, `mission-tts/` 0개 | 할 일 없음(첫 합성 때 생김). `companion_media_orphans`가 이 폴더를 빼도록 마이그레이션이 다시 정의 |
| 콘텐츠 | `apps/supabase-functions/mission-lab-bundle.json` | — | **운영에 올리지 않는다** — 대시보드 「롤플레이 실험실」용 저장소 파일. 운영 런타임은 DB의 정의만 읽는다 |
| 콘텐츠 | 에피소드 완료 조건: `learning_progress.progress.catalogProgress.<episodeId>`에 `RP`(정의에 `completionKeys` 없음) | — | 테스터가 u01-water · u06-cafe의 RP를 끝냈어야 열림 |
| 앱 | 빌드 상수 `ROLEPLAY_MISSION_READY`(#705, false) → 출시 번들에서 미션 코드 빠짐(`__ROLEPLAY_MISSION_IN_BUNDLE__`) | — | 꺼 둔 채로 머지 |
| 앱 | **테스터만 여는 방법** | 앱에는 없음(상수 하나, 원격 플래그 · 테스터 판정 없음). 서버에는 있음(`missions_enabled` + `missions_testers_only` + `auth.users.raw_app_meta_data.duru_tester`) | 테스터 빌드 = 상수를 켠 내부 빌드 + 서버 출처를 붙이는 후속 PR. 서버가 테스터 외에는 `not_available(testers_only)`로 막으므로 앱 쪽 테스터 판정은 없어도 안전 |

테스터 계정 8개 중 **u01 · u06 RP를 모두 끝낸 것은 2개**(`26d513a7…` 생년 있음 · 잔액 782, `d5419cfc…` 생년 없음 · 잔액 0). 나머지 6개는 `episode_locked`로 막힌다.
생년이 없으면 나이대 판정이 어떻게 나오는지에 따라 막힐 수 있으니 확인은 `26d513a7…`로 한다.

## 2. 의존성 표

### 2.1 이력에 없는 저장소 마이그레이션 19개 — 운영 반영 여부(SELECT로 확인)

| 파일 | PR · 커밋 | 쓰는 코드 | 운영 반영 | 근거(SELECT) |
| --- | --- | --- | --- | --- |
| 20261213130000_ops_admin_testers | 9de825dd | 대시보드 운영 도구 | **됨** | `ops_tester_state(p_actor,p_user)` · `ops_set_tester` 있음 |
| 20261214130000_ops_admin_sort | 9de825dd | 대시보드 | **됨** | `ops_search_users`에 `p_sort` · `p_dir` |
| 20261215130000_ops_admin_moderation | 9de825dd | 대시보드 | **됨** | `ops_user_moderation` 있음 |
| 20261216120000_companion_friends | #508 | chat-send 등 | **됨** | `companion_friends()` 있음 |
| 20261218120000_companion_romance_ladder | 2c99e0e1 | 카드 데이터 | **됨** | 다은 `romance` 새 글 · 덕수 `romanceOff` |
| 20261227130000_ops_admin_media_counts | 9de825dd | 대시보드 | **됨** | `ops_search_users` 정의에 `snapshots` |
| 20270114120000_companion_memory_local_date | 0f40dd23 | 기억 추출 | **됨** | `memory_batch(p_conversation_id,p_limit,p_min_user)` |
| 20270114130000_companion_memory_per_character | 0f40dd23 | 데이터 이전 | **됨(11-27 한 번)** | 파일 주석. 지금 공유 층(`character_id is null`) 636행 남음 — 미션과 무관, 다시 돌릴지는 따로 |
| 20270114140000_companion_memory_prompt_window | 0f40dd23 | chat-send | **됨** | `begin_turn_base` 있음(뒤 파일이 고친 판) |
| 20270117120000_ad_ticket | #65x(3b0da3ba) | `admob-ssv`(미배포) | **안 됨** | `ad_ticket_*` 표 · 함수 · `settings.ad_ticket_enabled` 없음 |
| 20270118120000_ops_admin_insights | cf61152b | 대시보드 | **됨** | `ops.guardrail_revs` · `ops.moderation_reviews` 있음 |
| 20270120120000_ops_admin_insights_fix | 3260f8a4 | 대시보드 | **됨** | `moderation_events_rev_idx` 있음 |
| 20270121120000_companion_persona_tastes | #694 | 카드 데이터(chat-send가 읽음) | **됨** | 해준 likes에 Nirvana · 덕수 likes에 김치찌개 |
| **20270122120000_companion_mission** | **#704** | **미션 함수 다섯 · chat-send 미션 갈래** | **안 됨** | 미션 표 · 함수 · 칸 0개, `conversations_kind_check` = `kind = 'companion'`만 |
| 20270123120000_companion_persona_pets_games | #707 | 카드 데이터 | **됨** | 건우 background에 보리 · 다은 likes에 League of Legends |
| 20270124120000_companion_turn_photos | #740 | chat-send(`chat-send-photos.ts`) | **됨** | `companion_turn_photos(p_user_id,p_character_id,p_limit,p_exclude_reply_to)` |
| 20270129120000_companion_speech_pref | #741 | chat-send · 선톡(`chat-send-context/finish.ts`) | **됨** | `relationships.speech_pref` · `companion_finish_turn(…, p_speech_request)` |
| 20270129130000_companion_doyun_register | #741 | 카드 데이터 | **됨** | 도윤 카드에 `register` 없음 |
| 20270130120000_companion_geonwoo_english_score | #742 | 카드 데이터 | **됨** | 건우 goals[0]에 「English score (TOEIC)」 |

### 2.2 서로 의존하는가(SQL의 표 · 칸 · 함수 참조로 판정)

- **미션 → 다른 미적용 파일: 없음.** 미션 SQL이 참조하는 기존 객체 32개(`companion.is_tester` · `usage_gap` · `lock_wallet` · `settle_hold` · `release_hold` ·
  `plan_active` · `message_json` · `media_eligible` · `pushed_today` · `companion_learning_context` · `companion_story_push_candidates` …)는 모두 운영에 있다.
  `speech_pref` · `companion_turn_photos` · `ad_ticket` · 카드 데이터를 참조하지 않는다.
- **다른 파일 → 미션: 없음.** 20270123 ~ 20270130은 미션이 다시 정의하는 함수 · 제약(`companion_release_stale_holds` · `companion_media_orphans` ·
  `companion_proactive_push_gate` · `companion_story_push_candidates` · `messages_origin_check` · `credit_holds_reason_check` · `conversations_kind_check`)을 건드리지 않는다.
  20270128(ops_admin_assets)도 마찬가지. 그래서 「미션은 main 마이그레이션보다 뒤 번호여야 한다」(README)는 지금 운영에서는 실질 문제가 아니다.
- **미션이 다시 정의하는 기존 함수 넷은 운영 정의와 출발점이 같다.** 운영 `pg_get_functiondef`와 미션 파일을 비교: 세 함수는 미션 몫 한 줄
  (`reason <> 'mission'` · `mission-tts/%` 제외 · `c.kind = 'companion'`) 말고 같고, `companion_story_push_candidates`는 DO 블록이 찾는 줄이 운영 정의에 있다(바꿀 줄 찾음 = true).
- **결론: 미션만 먼저 적용 가능.** ad_ticket은 미션과 무관(스위치 기본 off).

### 2.3 main의 chat-send를 배포할 때 필요한 마이그레이션 최소 집합

- 12c515f6(운영 판) → main 사이 chat-send가 따라가는 파일 52개가 바뀌었다. 바꾼 PR: #741(말 단계 — `companion_finish_turn`의 `p_speech_request`, `begin_turn_base`의 `speechPref`),
  #740(`companion_turn_photos`), #704(미션 갈래 · `missionLlmFor`).
- #741 · #740의 SQL은 운영에 이미 있다 → **컴패니언 턴을 위한 추가 마이그레이션 = 없음(공집합).**
- 미션 턴(본문에 `conversation_id`)은 `companion_mission_begin_turn` · `companion_mission_finish_turn`을 부르므로 **미션 턴까지 = `20270122120000` 하나.**
  미션 마이그레이션 없이 chat-send만 배포하면 미션 턴은 RPC 404 → `internal_error`로 끝나고, 컴패니언 턴은 영향 없다(아래 §4.3).
- 주의: main chat-send를 배포하면 **#740(턴이 스냅샷을 앎) · #741(청한 말 단계 유지)이 모든 사용자에게 켜진다.** 두 PR의 DB는 이미 운영에 있지만 함수는 아직 아니다.
  같은 번들(`chat-send-context/finish/reply.ts`)을 쓰는 `companion-greet` · `companion-proactive` · `companion-suggest` · `companion-eval` 등은 12c515f6에 남아
  선톡 · 첫 인사는 말 단계 선호를 아직 모른다(DB가 값을 돌려줘도 옛 코드는 무시 — 오류는 아님).

## 3. 순서 문제 — 20270122가 이미 적용된 20270128보다 앞선 날짜

- **CLI `supabase db push`(v2.121.0 설치됨)**: 원격 마지막 이력(20270128)보다 앞선 로컬 파일이 있으면 적용하지 않고 멈춘다
  (「Found local migration files to be inserted before the last migration on remote database」) — `--include-all`을 붙여야 한다.
  그런데 지금 앞선 파일은 미션 하나가 아니라 **19개**라, `--include-all`은 19개를 모두 실행한다: 이미 반영된 17개를 다시 돌리고(카드 `update` 다시 쓰기,
  `memory_per_character`의 데이터 이전 다시 실행 → 공유 기억 636행 이동 · 일부 잊음, `create function`(replace 아님) 충돌 가능), ad_ticket도 함께 들어간다. **쓰지 않는다.**
- **MCP `apply_migration(name, query)`**: 버전 인자가 없다 — 이력 버전을 적용 시각으로 서버가 매긴다(예: `20261129…_companion_mission`). 저장소 파일 이름(20270122…)과
  어긋나 다음 `db push`가 같은 파일을 미적용으로 보고 다시 돌리려 한다(→ `create table` 실패). 운영 이력의 2027 버전 행 중 `created_by`가 계정 메일이고 statements 1개인 행들은
  이렇게 들어간 뒤 맞춰진 것으로 보이나 확인 못 했다. 또 파일 안의 `begin; … commit;`이 도구의 트랜잭션과 겹친다. **쓰지 않는다.**
- **파일 이름 바꾸기**(예: 20270131120000_companion_mission): `db push`가 앞선 파일 문제 없이 받지만, 남은 18개의 이력 문제는 그대로라 `db push`는 여전히 `--include-all`을 요구한다.
  게다가 #705 브랜치 · 문서 3곳이 파일 이름을 가리키고, 기능상 순서 의존이 없으니(§2.2) 바꿀 이득이 없다. **하지 않는다.**
- **권장: 「이력 먼저 정리 → 미션만 개별 실행 → 이력 한 줄」**
  1. `supabase migration repair --status applied <17개 버전>` — SQL을 돌리지 않고 이력 행만 넣는다. 17개는 §2.1에서 「됨」인 것.
     (ad_ticket은 넣지 않는다 — 실제로 없으니. ad_ticket을 적용할지 · 이력에 「적용」으로만 둘지는 사용자 결정 D3.)
  2. `supabase db push --dry-run --include-all`로 남은 것이 **미션(+ ad_ticket)뿐**인지 확인(읽기만).
  3. 미션 파일을 `supabase db query --linked -f <파일>`로 실행(파일 전체가 `begin … commit` 한 트랜잭션, 실패하면 아무것도 남지 않음).
     잠금 대기를 끊으려면 파일 앞에 `set lock_timeout = '5s';` 한 줄을 붙인 임시 사본으로 실행한다(비밀 없음).
  4. `supabase migration repair --status applied 20270122120000` — 저장소 버전 그대로 이력에 남긴다.
  5. 다시 `db push --dry-run --include-all` → 남은 것 = ad_ticket만(또는 없음).
  - 대안(같은 결과): 1 뒤에 ad_ticket도 결정이 났으면 `db push --include-all` 한 번으로 미션(+ad_ticket)을 CLI가 적용 · 기록. 2의 dry-run 목록을 본 뒤에만.

## 4. 마이그레이션 위험 점검

### 4.1 미션 마이그레이션(20270122)

운영 크기: `conversations` 5,702행 3.8 MB · `messages` 59,973행 85 MB · `credit_holds` 24,816행 7.5 MB · `plans` 4행 · `settings` 1행. 열린 예약 1개.

| 항목 | 내용 | 위험 |
| --- | --- | --- |
| 잠금 | `conversations` · `messages` · `credit_holds` · `plans` · `settings`에 ACCESS EXCLUSIVE(제약 교체 · 칸 추가). 한 트랜잭션이라 커밋까지 쥔다 | **중** — 그동안 모든 채팅 턴 · 선톡 · 예약 정리가 멈춰 기다린다. 함수 42개 생성은 빠르고, 가장 긴 것은 `messages_origin_check` 다시 검사(6만 행 스캔, 1초 안쪽 예상). 사용 적은 시간 + `lock_timeout 5s` |
| 제약 다시 검사 | `messages_origin_check` · `credit_holds_reason_check` · `conversations_kind_check` · `conversations_kind_shape` · FK `conversations_mission_version_fkey` 모두 기존 행 전체 검사(`NOT VALID` 아님) | 낮음 — 운영 값이 모두 통과(origin 5종 · reason 4종 · kind=companion만 · character_id null 0행) |
| 칸 추가 | `conversations` 칸 6개 · `credit_holds.conversation_id`(기본값 없음 → 메타데이터만). `plans` · `settings`에 기본값 있는 NOT NULL 칸(작은 표, PG11+ 빠른 기본값) | 낮음 |
| 대량 UPDATE | `update companion.plans`(4행)뿐. 나머지 update는 함수 안 | 없음 |
| NOT NULL 풀기 | `conversations.character_id` · `credit_holds.character_id` drop not null(미션 행만 비움, 새 check가 컴패니언 행은 지킴) | 낮음 |
| RLS | 새 표 7개 모두 RLS 켬 · `anon/authenticated` 권한 회수 · `service_role`만. 앱 RPC는 `companion_list_missions()` · `companion_list_mission_results()`(security definer, `authenticated`) 둘 | 낮음 |
| 기존 함수 재정의 4개 | 운영 정의와 비교해 미션 몫 한 줄만 다름(§2.2) | 낮음 — 되돌리기 SQL에 운영 원본을 그대로 둔다(§4.3) |
| 이름 충돌 | 새 표 7 · 함수 42 · 색인 7 · 제약 3 · 칸 21 · 예약 작업 1 — 운영에 같은 이름 없음 | 없음 |
| kind 필터 없는 기존 함수 | 운영 함수 중 `companion.conversations`를 읽고 `kind`를 안 보는 것 11개. 대부분 대화 id로 찾음(요약 · 기억 표시 · 퀴즈). 운영 도구(`ops_tester_state` · `ops_user_moderation` · `ops.moderation_scope` · `companion_rating_stats`)는 미션 판이 통계에 섞일 수 있음. `companion_operator_reset(user, character)`은 그 인물의 미션 판도 지우고, 열린 판 단위 예약은 `conversation_id`가 null이 된 채 남는다(정리 작업이 `mission`을 빼므로) | 낮음 — 테스터 데이터에만 생김. 테스터 초기화 전 판을 끝내 둔다 |

### 4.2 이력만 넣는 17개

`migration repair`는 SQL을 돌리지 않는다 — 객체 위험 없음. 위험은 「반영 안 된 것을 반영됐다고 적는 것」 하나라 §2.1 근거 쿼리로 확인했다(확인 쿼리는 §5 ①에 다시).

### 4.3 되돌리기 SQL 초안(미션, 20270122)

전제: 테스터 판만 있을 때. 미션 행이 일반 사용자에게 생긴 뒤라면 되돌리지 말고 스위치만 끈다(`missions_enabled = false`).

```sql
set lock_timeout = '5s';
begin;
-- 0. 예약 작업
select cron.unschedule('companion-close-stale-missions') where exists (select 1 from cron.job where jobname = 'companion-close-stale-missions');
-- 1. 미션 데이터(열린 판 단위 예약은 돌려주고 지운다 — 테스터 엽전)
select companion.release_hold(id) from companion.credit_holds where reason = 'mission' and status = 'open';
delete from companion.credit_holds where reason = 'mission';
delete from companion.conversations where kind = 'mission';   -- messages · mission_results · mission_hints · mission_voice_calls는 cascade
-- 2. 다시 정의한 기존 함수 넷 — 운영 원본(2026-11-29 pg_get_functiondef)
create or replace function public.companion_release_stale_holds(p_older_than interval)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  v_hold record;
  v_count integer := 0;
  v_media interval := make_interval(mins => (select media_pending_minutes from companion.settings));
begin
  for v_hold in select id, user_id, client_message_id, reason from companion.credit_holds
    where status = 'open' and created_at < now() - case when reason = 'message' then p_older_than else greatest(p_older_than, v_media) end loop
    perform companion.release_hold(v_hold.id);
    if v_hold.reason = 'message' then
      update companion.messages set status = 'failed'
      where user_id = v_hold.user_id and client_message_id = v_hold.client_message_id and status = 'pending';
    else
      update companion.media set status = 'failed', failure = 'expired', error = 'stale hold released', finished_at = now()
      where hold_id = v_hold.id and status = 'pending';
    end if;
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;
create or replace function public.companion_media_orphans(p_limit integer)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v jsonb;
begin
  if to_regclass('storage.objects') is null then
    return '[]'::jsonb;
  end if;
  execute $q$
    select coalesce(jsonb_agg(x.name order by x.name), '[]'::jsonb) from (
      select o.name from storage.objects o
      where o.bucket_id = 'companion-media'
        and o.name not like 'samples/%'
        and not exists (select 1 from companion.media m where m.storage_path = o.name)
      order by o.name limit $1
    ) x
  $q$ into v using greatest(1, least(coalesce(p_limit, 100), 1000));
  return v;
end;
$$;
create or replace function public.companion_proactive_push_gate(p_user_id uuid, p_character_id text default null)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'mode', (select proactive_push from companion.settings),
    'tester', companion.is_tester(p_user_id),
    'hasDevice', exists (select 1 from public.push_devices d where d.user_id = p_user_id),
    'hasRoom', coalesce((
      select max(m.created_at) from companion.conversations c
      join companion.messages m on m.conversation_id = c.id and m.role = 'user'
      where c.user_id = p_user_id and c.character_id = p_character_id
    ) >= (select max(d.created_at) from public.push_devices d where d.user_id = p_user_id), false),
    'pushedToday', companion.pushed_today(p_user_id, now(), array['선톡', '스토리', '스토리 시험', '스토리 반응'])
  )
$$;
do $$
declare
  v_def text := pg_get_functiondef('public.companion_story_push_candidates(timestamptz,integer)'::regprocedure);
begin
  execute replace(v_def,
    'where cv.user_id = d.user_id and cv.character_id = l.character_id and cv.kind = ''companion'' and m.created_at >= d.created_at',
    'where cv.user_id = d.user_id and cv.character_id = l.character_id and m.created_at >= d.created_at');
end $$;
-- 3. 새 함수 42개(이름으로 모두)
do $$
declare r record;
begin
  for r in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where (n.nspname = 'companion' and p.proname like 'mission\_%')
       or (n.nspname = 'public' and (p.proname like 'companion\_mission\_%' or p.proname in (
         'companion_upsert_mission', 'companion_save_mission_translation', 'companion_close_stale_missions',
         'companion_list_missions', 'companion_list_mission_results', 'companion_inspect_missions', 'companion_inspect_mission')))
  loop
    execute 'drop function ' || r.sig;
  end loop;
end $$;
-- 4. 새 표(참조 순서)
drop table companion.mission_hints, companion.mission_voice_calls, companion.mission_results,
  companion.mission_translations, companion.mission_usage;
-- 5. 기존 표에 더한 것
alter table companion.conversations
  drop constraint conversations_kind_shape,
  drop constraint conversations_mission_version_fkey,
  drop column mission_id, drop column mission_version, drop column status,
  drop column mission_state, drop column ended_at, drop column end_reason;   -- 색인 셋은 칸과 함께 사라짐
alter table companion.conversations alter column character_id set not null;
alter table companion.conversations drop constraint conversations_kind_check;
alter table companion.conversations add constraint conversations_kind_check check (kind = 'companion');
drop table companion.mission_versions, companion.missions;
alter table companion.messages drop constraint messages_origin_check;
alter table companion.messages add constraint messages_origin_check
  check (origin in ('turn', 'proactive', 'crisis', 'greeting', 'story_reaction'));
alter table companion.credit_holds drop constraint credit_holds_character_shape, drop column conversation_id;
alter table companion.credit_holds alter column character_id set not null;
alter table companion.credit_holds drop constraint credit_holds_reason_check;
alter table companion.credit_holds add constraint credit_holds_reason_check
  check (reason in ('message', 'photo', 'voice', 'photo_redraw'));
alter table companion.plans drop column daily_free_missions;
alter table companion.settings
  drop column missions_enabled, drop column missions_testers_only, drop column mission_cost,
  drop column mission_weight_task, drop column mission_weight_accuracy, drop column mission_weight_expression,
  drop column mission_hint_penalty, drop column mission_hint_limit, drop column mission_wasted_turn_limit,
  drop column mission_stale_after, drop column mission_voice_per_turn, drop column mission_stt_daily_seconds,
  drop column mission_tts_daily_chars;
commit;
-- 6. 이력: supabase migration repair --status reverted 20270122120000
```

`mission-tts/` 합성 파일은 Storage에서 따로 지운다(되돌린 뒤 `companion_media_orphans`가 이 폴더를 다시 「주인 없음」으로 센다).
되돌리기 SQL은 로컬 DB(마이그레이션 적용 → 이 SQL → 적용 전 스키마와 `pg_dump --schema-only` 비교)에서 먼저 확인한다 — 아직 돌려 보지 않았다.

## 5. 배포 순서 · 확인 · 되돌리기

| 단계 | 할 일 | 확인 | 실패하면 |
| --- | --- | --- | --- |
| ① 이력 정리 | `supabase migration repair --status applied` 17개(§3) | 아래 확인 쿼리 A가 17개 모두 true · `list_migrations`에 17개 | `repair --status reverted <버전>`(이력 행만 지움) |
| ② 미션 DB | `db query --linked -f`(lock_timeout 붙인 사본) → `repair --status applied 20270122120000` | 확인 쿼리 B | 트랜잭션이 통째로 취소됨(잠금 시간 초과면 다시). 적용 뒤 문제면 §4.3 |
| ③ 예약 작업 | `supabase/cron/companion-mission.sql` 실행 | `select jobname, schedule from cron.job where jobname = 'companion-close-stale-missions'` | `select cron.unschedule('companion-close-stale-missions')` |
| ④ 미션 정의 | `node apps/supabase-functions/scripts/upload-missions.ts`(dry-run, 키 불필요)로 검증 → MCP `execute_sql`로 `select public.companion_upsert_mission('<u01 JSON>'::jsonb)` · 같은 방법으로 u06 — **서비스 키를 다루지 않는 길** | `select id, version, enabled from companion.missions` → u01-water 4 · u06-cafe 4 | `update companion.missions set enabled = false where id = …` |
| ⑤ 함수 | `apps/supabase-functions`에서 `supabase functions deploy mission-start mission-hint mission-finish mission-stt mission-tts chat-send --project-ref wgwnitgyotyvixozwrzu`(main 3b71e1d7 이상, #705는 서버 코드를 바꾸지 않음) | `list_edge_functions`에 다섯 개 ACTIVE · chat-send 새 버전. 로그에 `chat_send` 오류율 · 지연이 배포 전과 같은지(일반 턴 몇 개) | chat-send만 이전 판으로: 12c515f6을 체크아웃한 작업 트리에서 `functions deploy chat-send`. 미션 함수는 스위치가 꺼져 있으면 두어도 무해 |
| ⑥ 스위치(테스터만) | `update companion.settings set missions_enabled = true;`(`missions_testers_only`는 true 그대로) | 확인 쿼리 C | `update companion.settings set missions_enabled = false;` — 즉시 모든 미션 진입 · 턴이 `not_available` |
| ⑦ 테스터 확인 | §6 시나리오(테스터 계정 `26d513a7…`로 함수 직접 호출) | §6 표 | ⑥ 되돌리기 |
| ⑧ 테스터 빌드 | **후속 PR 필요**: `serverMissionSource`(`mission-start` · `chat-send`+`conversation_id` · `mission-hint` · `mission-finish`) · 녹음 호스트 모듈, 그 뒤 상수를 켠 내부 빌드 | 기기에서 §6을 다시 | 내부 빌드만 회수 — 출시 번들은 상수 false라 영향 없음 |

확인 쿼리(모두 SELECT):

```sql
-- A. 이력 정리 대상 17개가 정말 반영됐는가
select
  to_regprocedure('public.ops_tester_state(text,uuid)') is not null as t1213,
  (select position('p_sort' in pg_get_function_identity_arguments('public.ops_search_users(text,text,text,boolean,text,timestamptz,timestamptz,integer,integer,text,text)'::regprocedure)) > 0) as t1214,
  to_regprocedure('public.ops_user_moderation(text,uuid,integer,timestamptz)') is not null as t1215,
  to_regprocedure('public.companion_friends()') is not null as t1216,
  (select persona ? 'romanceOff' from companion.characters where id = 'duksu') as t1218,
  to_regprocedure('companion.memory_batch(uuid,integer,integer)') is not null as t0114,
  to_regclass('ops.guardrail_revs') is not null as t0118,
  to_regclass('companion.moderation_events_rev_idx') is not null as t0120,
  (select (persona->>'likes') like '%Nirvana%' from companion.characters where id = 'haejun') as t0121,
  (select (persona->>'background') like '%보리%' from companion.characters where id = 'geonwoo') as t0123,
  to_regprocedure('public.companion_turn_photos(uuid,text,integer,uuid)') is not null as t0124,
  exists (select 1 from information_schema.columns where table_schema = 'companion' and table_name = 'relationships' and column_name = 'speech_pref') as t0129a,
  (select not (persona ? 'register') from companion.characters where id = 'doyun') as t0129b,
  (select persona->'goals'->>0 like '%TOEIC%' from companion.characters where id = 'geonwoo') as t0130;
-- B. 미션 DB
select count(*) filter (where proname like '%mission%') as mission_fns,           -- 42 이상
       (select count(*) from pg_tables where schemaname = 'companion' and tablename like 'mission%') as mission_tables,  -- 7
       (select pg_get_constraintdef(oid) from pg_constraint where conname = 'conversations_kind_check') as kind_check,
       (select missions_enabled from companion.settings) as enabled                -- false
from pg_proc;
-- C. 열림(테스터 한 명 기준 · 비테스터 한 명 기준) — service_role 함수라 SQL 편집기에서
select companion.mission_gate('<테스터 uuid>', 'u06-cafe', now());   -- result ok
select companion.mission_gate('<비테스터 uuid>', 'u06-cafe', now()); -- not_available testers_only
```

### 5.1 사용자에게 미치는 영향 — 미션이 꺼진 앱에는 무영향인가(코드로 확인)

- **chat-send의 갈림**: `chat-send-handler.ts`가 맨 앞에서 `isMissionTurnRequest`(본문을 복제해 `conversation_id`가 있는지만 봄)로 나눈다. 출시 앱(미션 코드 없음 ·
  #705도 상수 false)은 `conversation_id`를 보내지 않는다 → 컴패니언 갈래 그대로. 비용은 요청 본문 복제 · JSON 파싱 한 번.
- **LLM 계층**: `chat-send/index.ts`가 `companionLlmFor` 대신 `missionLlmFor`를 쓴다 — `{...base, missionTurn, gradeMission, missionHint, judgeMission, withUsage}`로
  기존 메서드를 그대로 넘기므로 컴패니언 턴은 같은 호출이다. 미션 모델 환경 값이 없어도 기본값으로 만들어질 뿐 부팅 오류 없음.
- **SQL**: `companion_begin_turn` · `companion_finish_turn`은 바뀌지 않는다(D3). 다시 정의한 넷은 미션 행이 없으면 결과가 같다(조건 `reason <> 'mission'` ·
  `kind = 'companion'` · `mission-tts/%` 제외). 새 제약은 기존 값을 모두 허용.
- **단, 함께 켜지는 것**: main chat-send 배포는 #740 · #741을 모든 사용자에게 켠다(§2.3). 미션과 별개로 그 두 PR이 배포 승인된 것인지 사용자 확인이 필요하다(D2).
- **배포 순간**: 함수 배포는 무중단(새 요청부터 새 판). 마이그레이션은 §4.1 잠금 몇 초 — 그동안 보낸 메시지는 기다렸다 처리된다(시간 초과 아님 예상).

## 6. 테스터 확인 시나리오와 비용

### 6.1 호출 방법(앱 서버 출처가 생기기 전)

테스터 계정 `26d513a7…`의 액세스 토큰을 셸 변수에만 담아(파일에 쓰지 않음) 함수를 부른다. 본문:

- `POST /functions/v1/mission-start` `{"contract_version":1,"mission_id":"u06-cafe"}` → `conversationId` · `opening` · `goals` · `turnsLeft` · `charge`
- `POST /functions/v1/chat-send` `{"contract_version":1,"conversation_id":"…","client_message_id":"<uuid v4>","text":"…","input_mode":"text"}` → SSE(`mission` 이벤트)
- `POST /functions/v1/mission-hint` `{"contract_version":1,"conversation_id":"…"}`
- `POST /functions/v1/mission-finish` `{"contract_version":1,"conversation_id":"…"}`(그만두기는 `"abandon":true`)
- 음성: `mission-stt`(multipart WAV) · `mission-tts` `{"conversation_id":"…","kind":"message","message_id":"…"}`

### 6.2 시나리오

| # | 시나리오 | 기대 | 볼 곳 |
| --- | --- | --- | --- |
| T1 | 스위치 off에서 시작 | 403 `not_available(disabled)` | 응답 |
| T2 | 비테스터 계정 · 스위치 on | `not_available(testers_only)` | 응답 |
| T3 | RP를 안 끝낸 테스터(`b0872632…` 등) | `not_available(episode_locked)` | 응답 |
| T4 | u06 정상 진행 → 필수 둘 달성 | `mission` 이벤트 `requiredDone: true`, 판은 열린 채 | SSE · `companion_inspect_mission(<판>)` |
| T5 | 필수 뒤 끝내기 → 실제 Sonnet 채점 → 리포트 | 200 리포트(`outcome: success`, 점수 = 0.5·과업 + 0.3·정확도 + 0.2·표현 − 5·힌트), 5 ~ 8초 | `mission_results` 한 행 · `payment = free_daily`(오늘 첫 판) |
| T6 | 턴 소진(u01 턴 상한 8, 목표를 피해 말하기) | 8번째 턴에 `end_reason = turn_limit`, 다음 턴은 `mission_ended`, finish → `outcome: fail` 리포트 | `conversations.end_reason` |
| T7 | 그만두기(`abandon: true`) | `status = abandoned` · `end_reason = user` · 예약 확정(돌려주지 않음) · 리포트 없음 | `credit_holds.status = settled` |
| T8 | 채점 실패 재시도 | 운영에서 실패를 일부러 만들 수단은 없다(가짜 계층 전용 `[grade-fail]`). 운영은 같은 판에 finish를 두 번 불러 결과가 하나인지(멱등)만, 실패 경로는 통합 테스트(`mission-server.integration.test.ts`)를 근거로 | `mission_results` 1행 |
| T9 | 힌트 3번 → 4번째 | 셋은 예문 + `hintsLeft` 감소, 넷째는 `hint_limit` | 응답 · 리포트 `hintsUsed` |
| T10 | 오늘 두 번째 판(무료 1회 소진) | `charge.source = credits` · 10엽전 예약 → 결과 저장 때 확정 | `credit_wallets` 잔액 −10 |
| T11 | 진행 중인 판 두고 새 판 시작 | 앞 판 `abandoned`(또는 필수 달성이면 `pending` → 다음 finish가 채점) | `conversations` |
| T12 | 방치 30분 | 5분 예약 작업이 `stale`로 닫음 | `cron.job_run_details` |
| T13 | 음성 왕복(STT → 턴 → TTS) | STT 글 · `autoSend`, TTS 서명 주소(같은 글 두 번째는 `cached`) | `mission_voice_calls` |
| T14 | 회귀: 같은 테스터의 일반 컴패니언 턴 · 다른 계정 턴 | 배포 전과 같음, 미션 판이 메신저 목록 · 선톡에 안 나옴 | 앱 · `chat_send` 로그 |

### 6.3 비용 추정(한 판)

운영 모델: 답 · 판정 · 교정 · 힌트 Haiku 5.5($0.10 / $0.50 per 1M 입력 / 출력), 채점 Sonnet 5.5($2 / $10), 입력 · 출력 검사 Haiku 5.5(`COMPANION_MODERATION_MODEL`).

| 호출 | 판당 횟수 | 실측 · 추정 |
| --- | --- | --- |
| 학습자 턴(답 + 판정 + 교정, 고정 앞부분 1.7 ~ 2.1k 토큰 캐시) | u01 ≤ 8 · u06 ≤ 10(빈 턴 ≤ 10 더) | 실측 턴당 $0.0007(56턴 $0.040) |
| 입력 · 출력 검사 | 턴마다 2 | 추정 턴당 ≈ $0.0002 |
| 힌트 | ≤ 3 | 추정 번당 ≈ $0.0003 |
| 채점(Sonnet, 출력 ≤ 3000, 실측 600 ~ 900) | 1 | 실측 번당 ≈ $0.017, 5 ~ 8초 |
| 진입 대사 · 목표 번역 | 미션 × 판 × 언어마다 1번(캐시) | 무시할 만함 |

- **글 한 판 ≈ $0.02 ~ 0.03**(실측 「턴 + 채점, 음성 제외」 $0.019 ~ 0.022에 검사 몫). 최악(빈 턴 10 + 턴 10 + 힌트 3 + 채점 재시도) ≈ $0.04.
  호출 수: 턴당 4 ~ 5번(답 · 판정 · 교정 · 검사 2) × 턴 + 채점 1 + 힌트 ≤ 3 → 판당 약 35 ~ 55번.
- **음성(ElevenLabs)**은 따로: 사용자 하루 STT 1,800초 · TTS 20,000자 상한, 판당 STT ≤ 턴 상한 × 3, TTS ≤ (턴 상한 + 1 + 힌트 상한) × 3. 원가는 `mission_voice_calls`의
  `outcome = 'ok'` 줄 초 · 글자 합으로 잰다(요금표 단가는 계정 요금제에 따름 — 여기서 추정하지 않음).
- 테스터 확인 §6.2 전체(판 약 12개) ≈ LLM $0.3 + 음성 몇 분.

## 7. 사용자 결정이 필요한 것

| # | 결정 | 기본안 |
| --- | --- | --- |
| D1 | 이력 정리 17개(`migration repair --status applied`) 승인 | 승인 — 객체는 이미 있음(§2.1) |
| D2 | main chat-send 배포 = #740 · #741을 모든 사용자에게 켜는 것까지 승인하는가 | 미션 확인에 chat-send가 필요하므로 함께. 아니면 미션 테스트를 chat-send 배포 승인까지 미룬다 |
| D3 | ad_ticket(20270117): 적용 · 「적용」으로 이력만 · 그대로 둠 | 그대로 둠(미션과 무관). 단 그대로 두면 이후 `db push`는 계속 `--include-all`을 요구 |
| D4 | 미션 값 M1(정액 10 · 요금제별 무료 횟수) · M3(가중치) | 테스터 단계는 임시 기본값 그대로 |
| D5 | 테스터 빌드를 위한 서버 출처 후속 PR(N3) 착수 | 서버 확인(§6) 통과 뒤 |
| D6 | `memory_per_character` 공유 기억 636행 다시 옮기기 | 미션과 별개 — 이번에 하지 않음 |

## 8. 승인받을 실행 단계(명령 · SQL 이름)

1. `supabase migration repair --status applied 20261213130000 20261214130000 20261215130000 20261216120000 20261218120000 20261227130000 20270114120000 20270114130000 20270114140000 20270118120000 20270120120000 20270121120000 20270123120000 20270124120000 20270129120000 20270129130000 20270130120000 --linked`(이력만, D1)
2. `supabase db push --dry-run --include-all`(읽기만 — 미션(+ad_ticket)만 남았는지)
3. `supabase db query --linked -f <20270122120000_companion_mission.sql 앞에 set lock_timeout = '5s' 붙인 사본>`
4. `supabase migration repair --status applied 20270122120000 --linked`
5. SQL 편집기: `supabase/cron/companion-mission.sql`(예약 `companion-close-stale-missions`)
6. MCP `execute_sql`: `select public.companion_upsert_mission(<u01-water.json>)` · `select public.companion_upsert_mission(<u06-cafe.json>)`
7. `supabase functions deploy mission-start mission-hint mission-finish mission-stt mission-tts chat-send --project-ref wgwnitgyotyvixozwrzu`(D2)
8. `update companion.settings set missions_enabled = true;`(testers_only는 true 유지)
9. §6.2 T1 ~ T14(테스터 토큰은 셸 변수에만)
10. (되돌리기 대기) 스위치 off 한 줄 · chat-send 12c515f6 재배포 · §4.3 SQL
