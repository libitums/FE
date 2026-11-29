-- 학습자가 청한 말 단계(ADR-0218, 2026-11-29).
--
-- 학습자가 「존댓말로 해 주세요」 · 「반말해도 돼요」처럼 말 단계를 바꿔 달라고 하면 인물은 그 답부터 따르고, 다시 바꿔 달라고 할 때까지 지킨다.
-- 답 모델이 상태 줄에 `speech_request`("polite" | "casual")를 적으면 chat-send가 턴 마무리에 넘기고, 여기서 그 인물과의 관계 행에 남긴다.
-- 다음 턴의 시작이 그 값을 돌려주면 chat-send가 「적용할 말 단계 = speech_pref ?? 친밀도 단계(speech_level), 인물 상한까지」를 계산한다.
--
-- 바꾸는 것:
-- 1. `companion.relationships.speech_pref` 칸(null · polite · casual). 행이 학습자 × 인물이라 인물마다 따로이고, 「Clear chat」
--    (`companion_clear_chat`, 20261211)이 행을 지우므로 함께 사라진다. 친밀도 단계(`speech_level`)는 그대로 — 로맨스 선(ADR-0168)은 계속
--    친밀도 단계로 정한다(존댓말을 청했다고 선이 바뀌지 않는다).
-- 2. `companion_finish_turn`에 인자 `p_speech_request text default null`. 답이 간 턴(`complete`)에서 polite · casual이면 적는다. 그 밖의 값 ·
--    다른 상태(차단 · 위기 · 실패)는 무시한다. 기본값이 있어 옛 chat-send(인자 없음)도 그대로 돈다 — 그래서 이 마이그레이션이 함수보다 먼저다.
-- 3. `companion.begin_turn_base`(턴 시작 · 고쳐서 다시 보내기가 함께 쓴다)가 `speechPref`를 돌려준다.
-- 4. `companion_proactive_context`(선톡)가 `speechPref`를 돌려준다 — 선톡도 학습자가 고른 말 단계로 말을 건다.
--
-- 바꾸지 않는 것: 첫 인사(`companion_greet_context`) — 대화가 비었을 때만 모델이 쓰고(Clear chat 뒤면 값도 지워져 있다), 해금 인사는 정해진 글이다.
-- 칩 맥락(`companion_suggest_context`) — 첫 인사 · 선톡 뒤 칩만 그 함수를 쓰고 턴의 칩은 턴 시작 값을 쓴다.
--
-- 함수 정의는 운영과 저장소가 어긋난 적이 있어(20270119와 같은 방식) 통째로 다시 쓰지 않고 지금 정의에서 해당 줄만 바꾼다.
-- 줄이 없으면(정의가 예상과 다르면) 멈춘다. 다시 실행해도 같다(이미 바뀌었으면 건너뜀).

alter table companion.relationships
  add column if not exists speech_pref text check (speech_pref in ('polite', 'casual'));

comment on column companion.relationships.speech_pref is
  '학습자가 청한 말 단계(ADR-0218) — null이면 친밀도 단계(speech_level) 그대로. 다시 청할 때까지 유지, Clear chat이 행과 함께 지운다.';

-- 2. 턴 마무리 — 인자를 하나 더 받는 새 정의를 만들고 옛 정의를 지운다(같은 이름 두 개가 있으면 PostgREST가 고르지 못한다).
do $$
declare
  v_old regprocedure := to_regprocedure(
    'public.companion_finish_turn(uuid,text,jsonb,jsonb,text[],timestamptz,jsonb,integer,jsonb,uuid)');
  v_def text;
  v_args text := 'p_hold_id uuid)';
  v_args_new text := 'p_hold_id uuid, p_speech_request text DEFAULT NULL::text)';
  v_anchor text := E'  if p_status = ''complete'' and p_topic_state is not null and jsonb_typeof(p_topic_state) = ''object'' then\n';
  v_block text := E'  -- 학습자가 청한 말 단계(20270129, ADR-0218): 답이 간 턴에서만 적고, 다시 청할 때까지 둔다. 친밀도 단계는 위에서 따로 오른다.\n'
    || E'  if p_status = ''complete'' and p_speech_request in (''polite'', ''casual'') and v_rel.user_id is not null then\n'
    || E'    update companion.relationships set speech_pref = p_speech_request, updated_at = now()\n'
    || E'    where user_id = v_user.user_id and character_id = v_character;\n'
    || E'  end if;\n\n';
begin
  if v_old is null then
    if to_regprocedure(
      'public.companion_finish_turn(uuid,text,jsonb,jsonb,text[],timestamptz,jsonb,integer,jsonb,uuid,text)') is not null then
      return;
    end if;
    raise exception 'companion_finish_turn: old definition not found';
  end if;
  v_def := pg_get_functiondef(v_old);
  if position(v_args in v_def) = 0 then
    raise exception 'companion_finish_turn: argument list not found';
  end if;
  if position(v_anchor in v_def) = 0 then
    raise exception 'companion_finish_turn: topic state line not found';
  end if;
  execute replace(replace(v_def, v_args, v_args_new), v_anchor, v_block || v_anchor);
  drop function public.companion_finish_turn(uuid, text, jsonb, jsonb, text[], timestamptz, jsonb, integer, jsonb, uuid);
end $$;

revoke all on function public.companion_finish_turn(uuid, text, jsonb, jsonb, text[], timestamptz, jsonb, integer, jsonb, uuid, text)
  from public, anon, authenticated;
grant execute on function public.companion_finish_turn(uuid, text, jsonb, jsonb, text[], timestamptz, jsonb, integer, jsonb, uuid, text)
  to service_role;

-- 3. 턴 시작 — 친밀도 숫자 다음에 학습자가 고른 말 단계.
do $$
declare
  v_def text := pg_get_functiondef('companion.begin_turn_base(uuid,text,uuid,text,text,integer,text,timestamptz)'::regprocedure);
  v_line text := E'    ''intimacy'', coalesce(v_intimacy, 0),\n';
  v_new text := E'    ''intimacy'', coalesce(v_intimacy, 0),\n'
    || E'    -- 학습자가 청한 말 단계(20270129, ADR-0218). 없으면 null.\n'
    || E'    ''speechPref'', (select r.speech_pref from companion.relationships r where r.user_id = p_user_id and r.character_id = p_character_id),\n';
begin
  if position('''speechPref''' in v_def) > 0 then
    return;
  end if;
  if position(v_line in v_def) = 0 then
    raise exception 'begin_turn_base: intimacy line not found';
  end if;
  execute replace(v_def, v_line, v_new);
end $$;

-- 4. 선톡 맥락 — 말 단계 다음에 학습자가 고른 말 단계.
do $$
declare
  v_def text := pg_get_functiondef('public.companion_proactive_context(uuid,text,integer,timestamptz)'::regprocedure);
  v_line text := E'    ''speechLevel'', coalesce(r.speech_level, ''polite''),\n';
  v_new text := E'    ''speechLevel'', coalesce(r.speech_level, ''polite''),\n'
    || E'    ''speechPref'', r.speech_pref, -- 학습자가 청한 말 단계(20270129, ADR-0218)\n';
begin
  if position('''speechPref''' in v_def) > 0 then
    return;
  end if;
  if position(v_line in v_def) = 0 then
    raise exception 'companion_proactive_context: speechLevel line not found';
  end if;
  execute replace(v_def, v_line, v_new);
end $$;

notify pgrst, 'reload schema';
