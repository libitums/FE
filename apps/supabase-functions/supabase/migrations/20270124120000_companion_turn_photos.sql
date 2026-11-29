-- 답 턴이 아는 스냅샷(ADR-0215). 학습자가 인물 메시지에서 만든 스냅샷(`companion.media` kind snapshot)을 답 모델이 모르던 문제 —
-- 「사진 속 고양이 귀엽다」에 인물이 모르거나 「나 사진 못 보내」라고 답했다.
--
-- `companion_turn_photos`: 지금 대화 창(마지막 요약 뒤, `begin_turn_base`의 'history'와 같은 조건) 안의 캐릭터 메시지에 붙은 완성(complete)
-- 스냅샷 최근 `p_limit`장(메시지가 새것부터 — 앱은 결과 줄을 그 메시지 아래에 둔다). 메시지마다 가장 최근의 완성본 하나(다시 그리기를 했으면 그 결과). blocked · failed · pending은 넣지 않는다 —
-- 학습자에게 그림이 보이지 않는다. 장면은 그림을 만든 계획(`prompt`)에서 코드가 고른다(v2m action · setting · learner, v1 scene).
-- 메시지 글은 지금 메시지의 말풍선(대화 창 안이므로 그대로 있다).
--
-- `begin_turn`과 동시에 부른다(시작 트랜잭션을 늘리지 않는다). 고쳐서 다시 보내기는 그 트랜잭션이 이전 답을 숨기기 전일 수 있어,
-- `p_exclude_reply_to`(고치는 유저 메시지 id)의 답을 뺀다. 읽기만 한다. 다시 적용해도 같은 결과다.

create or replace function public.companion_turn_photos(
  p_user_id uuid,
  p_character_id text,
  p_limit integer default 3,
  p_exclude_reply_to uuid default null
)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select jsonb_agg(jsonb_build_object(
      'messageId', p.message_id,
      'segments', p.segments,
      'prompt', p.prompt,
      'messageAt', p.message_at
    ) order by p.message_at desc)
    from (
      select x.* from (
        select distinct on (md.message_id) md.message_id, m.segments, md.prompt, m.created_at as message_at
        from companion.conversations c
        join companion.messages m on m.conversation_id = c.id
        join companion.media md on md.message_id = m.id and md.user_id = p_user_id
        where c.user_id = p_user_id and c.character_id = p_character_id and c.kind = 'companion'
          and m.role = 'assistant' and m.status = 'complete' and not m.hidden
          and (c.summarized_until is null or m.created_at > c.summarized_until)
          and (p_exclude_reply_to is null or m.reply_to is distinct from p_exclude_reply_to)
          and md.kind = 'snapshot' and md.status = 'complete'
        order by md.message_id, md.created_at desc
      ) x
      order by x.message_at desc
      limit greatest(0, least(coalesce(p_limit, 3), 10))
    ) p
  ), '[]'::jsonb)
$$;

revoke all on function public.companion_turn_photos(uuid, text, integer, uuid) from public, anon, authenticated;
grant execute on function public.companion_turn_photos(uuid, text, integer, uuid) to service_role;
