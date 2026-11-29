-- 운영 도구 에셋 조회(ops-dashboard `docs/admin-contract.md` §H-A) — 사용자를 가로질러 시간순으로 스냅샷 · 음성 · 스토리를 본다. 20270120 뒤에 적용한다.
-- 공통 규칙(`p_actor` · 열람 기록 · `service_role`만 · 짧은 오류 코드)은 20261212 그대로다.
--
-- 1. RPC 둘: `ops_media_feed`(스냅샷 · 음성) · `ops_story_feed`(내 스토리 · 거절된 사진 · 친구 스토리). 목록 한 번에 열람 기록 한 줄.
-- 2. 쪽 넘김은 키셋 — 정렬은 늘 `시각 desc, id desc`, 다음 쪽은 `(시각, id) < (p_before, p_before_id)`. 같은 시각의 줄도 빠지거나 겹치지 않는다.
--    답의 `next`는 그 쪽 마지막 줄의 `{before, beforeId}`(더 없으면 null).
-- 3. 시험 계정 거르기(`p_testers` include · exclude · only)는 `ops.is_tester`와 같은 기준(`raw_app_meta_data->>'duru_tester' = 'true'`).
-- 4. 거절된 사진: 격리 버킷 경로(`quarantinePath`)를 처음 내보낸다 — 운영 도구가 한 장씩 누를 때만 열고 그 한 번을 기록한다.
--    **분류 `sexual_minors`는 경로를 절대 내보내지 않는다**(`quarantinePath` null, `hasPhoto`는 그대로). 아동 성착취물일 수 있는 그림을
--    운영 도구가 받아 넘기지 않게 DB가 먼저 막는다.
-- 5. 파일 경로는 내보내지 않는다 — 스냅샷 · 음성의 `storage_path` · `prompt` · `meta` 전체 · `hold_id`는 빼고 `meta`의 engine · model · quality만.
-- 6. 인덱스: 세 표의 시간순 목록(`media`는 종류 먼저) + 줄마다 세는 수(답장 · 퀴즈)의 외래 키 쪽.
--
-- 다시 적용해도 같은 결과다.

-- ------------------------------------------------------------------ 인덱스

create index if not exists media_kind_feed_idx on companion.media (kind, created_at desc, id desc);
create index if not exists my_stories_feed_idx on companion.my_stories (posted_at desc, id desc);
create index if not exists my_story_rejections_feed_idx on companion.my_story_rejections (created_at desc, id desc);
create index if not exists stories_feed_idx on companion.stories (posted_at desc, id desc);
-- 줄마다 세는 수 — 사용자를 가로지르면 기존 인덱스(사용자 먼저)를 타지 못한다.
create index if not exists my_story_replies_story_idx on companion.my_story_replies (my_story_id) where my_story_id is not null;
create index if not exists my_story_quizzes_story_idx on companion.my_story_quizzes (story_id, created_at desc) where story_id is not null;
create index if not exists story_replies_story_id_idx on companion.story_replies (story_id);

-- ------------------------------------------------------------------ 내부 도우미

-- 공통 거르기 검사(오류는 짧은 코드). 없는 사용자는 `not_found`.
create or replace function ops.check_feed_filters(
  p_user uuid, p_testers text, p_from timestamptz, p_to timestamptz, p_limit integer, p_before timestamptz, p_before_id uuid
)
returns void
language plpgsql
stable
set search_path = ''
as $$
begin
  if p_testers is null or p_testers not in ('include', 'exclude', 'only') then
    raise exception 'invalid_testers' using errcode = '22023';
  end if;
  if p_from is not null and p_to is not null and p_from >= p_to then
    raise exception 'invalid_range' using errcode = '22023';
  end if;
  if p_limit is null or p_limit not between 1 and 200 then
    raise exception 'invalid_limit' using errcode = '22023';
  end if;
  -- `p_before_id`만 오면 어디서 자를지 모른다.
  if p_before is null and p_before_id is not null then
    raise exception 'invalid_before' using errcode = '22023';
  end if;
  if p_user is not null and not ops.user_exists(p_user) then
    raise exception 'not_found';
  end if;
end;
$$;

-- 줄의 사용자 칸 `{id, email, name, tester}` — `ops_moderation_feed`의 `user`와 같은 출처.
create or replace function ops.feed_user(p_user uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object('id', u.id, 'email', u.email, 'name', lp.name,
    'tester', coalesce(u.raw_app_meta_data->>'duru_tester' = 'true', false))
  from auth.users u
  left join public.learner_profiles lp on lp.user_id = u.id
  where u.id = p_user
$$;

-- ------------------------------------------------------------------ RPC — 스냅샷 · 음성

create or replace function public.ops_media_feed(
  p_actor text, p_kind text, p_status text default 'complete', p_character text default null,
  p_user uuid default null, p_testers text default 'include', p_from timestamptz default null, p_to timestamptz default null,
  p_limit integer default 60, p_before timestamptz default null, p_before_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
set statement_timeout = '8s'
as $$
declare
  v_actor text := ops.actor(p_actor);
  v_items jsonb;
  v_more boolean;
  v_last_at timestamptz;
  v_last_id uuid;
begin
  if p_kind is null or p_kind not in ('snapshot', 'voice') then
    raise exception 'invalid_kind' using errcode = '22023';
  end if;
  if p_status is null or p_status not in ('complete', 'problem', 'pending', 'all') then
    raise exception 'invalid_status' using errcode = '22023';
  end if;
  if p_character is not null and p_character !~ '^[a-z][a-z0-9-]{0,63}$' then
    raise exception 'invalid_character' using errcode = '22023';
  end if;
  perform ops.check_feed_filters(p_user, p_testers, p_from, p_to, p_limit, p_before, p_before_id);

  select coalesce(jsonb_agg(x.item order by x.n) filter (where x.n <= p_limit), '[]'::jsonb),
    count(*) > p_limit,
    (array_agg(x.at) filter (where x.n = p_limit))[1],
    (array_agg(x.id) filter (where x.n = p_limit))[1]
  into v_items, v_more, v_last_at, v_last_id
  from (
    select row_number() over (order by m.created_at desc, m.id desc) n, m.created_at at, m.id,
      jsonb_build_object(
        'id', m.id, 'kind', m.kind, 'status', m.status, 'characterId', m.character_id,
        'createdAt', m.created_at, 'finishedAt', m.finished_at, 'charge', m.charge, 'cost', m.cost,
        'text', m.text, 'source', m.source, 'aspect', m.aspect, 'failure', m.failure, 'error', m.error,
        'verdict', m.verdict, 'engine', m.meta->>'engine', 'model', m.meta->>'model', 'quality', m.meta->>'quality',
        'user', jsonb_build_object('id', u.id, 'email', u.email, 'name', lp.name, 'tester', t.tester)) item
    from companion.media m
    join auth.users u on u.id = m.user_id
    cross join lateral (select coalesce(u.raw_app_meta_data->>'duru_tester' = 'true', false) tester) t
    left join public.learner_profiles lp on lp.user_id = m.user_id
    where m.kind = p_kind
      and case p_status
        when 'all' then true
        when 'problem' then m.status in ('blocked', 'failed')
        else m.status = p_status end
      and (p_character is null or m.character_id = p_character)
      and (p_user is null or m.user_id = p_user)
      and (p_testers = 'include' or t.tester = (p_testers = 'only'))
      and (p_from is null or m.created_at >= p_from)
      and (p_to is null or m.created_at < p_to)
      and (p_before is null
        or (p_before_id is null and m.created_at < p_before)
        or (p_before_id is not null and (m.created_at, m.id) < (p_before, p_before_id)))
    order by m.created_at desc, m.id desc
    limit p_limit + 1
  ) x;

  perform ops.log(v_actor, 'view', 'media_feed', p_user, jsonb_strip_nulls(jsonb_build_object(
    'kind', p_kind, 'status', p_status, 'character', p_character, 'testers', p_testers,
    'from', p_from, 'to', p_to, 'before', p_before)));
  return jsonb_build_object('items', v_items, 'hasMore', v_more,
    'next', case when v_more then jsonb_build_object('before', v_last_at, 'beforeId', v_last_id) end);
end;
$$;

-- ------------------------------------------------------------------ RPC — 스토리

-- 출처마다 받는 거르기가 다르다. 뜻이 없는 거르기를 주면 `invalid_filter`:
--   · mine — kind(word · card · photo · text) · status(checking · live · expired) · user · testers. character는 안 된다.
--   · rejected — status(requested · upheld · overturned) · user · testers. kind · character는 안 된다.
--   · friend — character만. kind · status · user를 주거나 testers가 include가 아니면 안 된다(캐릭터가 올린 것이라 사용자가 없다).
create or replace function public.ops_story_feed(
  p_actor text, p_source text, p_kind text default null, p_status text default null, p_character text default null,
  p_user uuid default null, p_testers text default 'include', p_from timestamptz default null, p_to timestamptz default null,
  p_limit integer default 60, p_before timestamptz default null, p_before_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
set statement_timeout = '8s'
as $$
declare
  v_actor text := ops.actor(p_actor);
  v_items jsonb;
  v_more boolean;
  v_last_at timestamptz;
  v_last_id uuid;
begin
  if p_source is null or p_source not in ('mine', 'rejected', 'friend') then
    raise exception 'invalid_source' using errcode = '22023';
  end if;
  if p_testers is null or p_testers not in ('include', 'exclude', 'only') then
    raise exception 'invalid_testers' using errcode = '22023';
  end if;
  if (p_source = 'mine' and p_character is not null)
    or (p_source = 'rejected' and (p_kind is not null or p_character is not null))
    or (p_source = 'friend' and (p_kind is not null or p_status is not null or p_user is not null or p_testers <> 'include')) then
    raise exception 'invalid_filter' using errcode = '22023';
  end if;
  if p_source = 'mine' and p_kind is not null and p_kind not in ('word', 'card', 'photo', 'text') then
    raise exception 'invalid_kind' using errcode = '22023';
  end if;
  if p_status is not null and p_status <> all (case p_source
      when 'mine' then array['checking', 'live', 'expired']
      else array['requested', 'upheld', 'overturned'] end) then
    raise exception 'invalid_status' using errcode = '22023';
  end if;
  if p_character is not null and p_character !~ '^[a-z][a-z0-9-]{0,63}$' then
    raise exception 'invalid_character' using errcode = '22023';
  end if;
  perform ops.check_feed_filters(p_user, p_testers, p_from, p_to, p_limit, p_before, p_before_id);

  if p_source = 'mine' then
    -- 줄은 `ops_user_stories`의 스토리 줄과 같은 칸 · 같은 계산 + `user`.
    select coalesce(jsonb_agg(x.item order by x.n) filter (where x.n <= p_limit), '[]'::jsonb),
      count(*) > p_limit,
      (array_agg(x.at) filter (where x.n = p_limit))[1],
      (array_agg(x.id) filter (where x.n = p_limit))[1]
    into v_items, v_more, v_last_at, v_last_id
    from (
      select p.n, p.at, p.id, jsonb_build_object(
          'id', s.id, 'kind', s.kind,
          'status', case when s.status = 'live' and s.expires_at <= now() then 'expired' else s.status end,
          'createdAt', s.posted_at, 'expiresAt', s.expires_at, 'background', s.background,
          'ko', s.ko, 'roman', s.roman, 'meaning', s.meaning, 'lineOriginal', s.line_original,
          'overlays', s.overlays, 'scene', s.scene, 'imagePath', s.image_path,
          'seen', (select count(*) from companion.my_story_seen x where x.story_id = s.id),
          'reactions', coalesce((select jsonb_agg(jsonb_build_object('characterId', r.character_id, 'rank', r.rank, 'angle', r.angle,
              'status', r.status, 'messageId', r.message_id, 'dueAt', r.due_at, 'doneAt', r.done_at) order by r.rank)
            from companion.my_story_reactions r where r.story_id = s.id), '[]'::jsonb),
          'replies', (select count(*) from companion.my_story_replies x where x.my_story_id = s.id),
          'quiz', (select jsonb_build_object('word', q.word, 'result', q.result, 'characterId', q.character_id)
            from companion.my_story_quizzes q where q.story_id = s.id order by q.created_at desc limit 1),
          'user', ops.feed_user(s.user_id)) item
      from (
        -- 쪽을 먼저 자르고(키셋) 그 줄만 수를 센다.
        select row_number() over (order by s.posted_at desc, s.id desc) n, s.posted_at at, s.id
        from companion.my_stories s
        join auth.users u on u.id = s.user_id
        where (p_kind is null or s.kind = p_kind)
          and case p_status
            when 'checking' then s.status = 'checking'
            when 'live' then s.status = 'live' and s.expires_at > now()
            when 'expired' then s.status = 'live' and s.expires_at <= now()
            else true end
          and (p_user is null or s.user_id = p_user)
          and (p_testers = 'include'
            or coalesce(u.raw_app_meta_data->>'duru_tester' = 'true', false) = (p_testers = 'only'))
          and (p_from is null or s.posted_at >= p_from)
          and (p_to is null or s.posted_at < p_to)
          and (p_before is null
            or (p_before_id is null and s.posted_at < p_before)
            or (p_before_id is not null and (s.posted_at, s.id) < (p_before, p_before_id)))
        order by s.posted_at desc, s.id desc
        limit p_limit + 1
      ) p
      join companion.my_stories s on s.id = p.id
    ) x;

  elsif p_source = 'rejected' then
    select coalesce(jsonb_agg(x.item order by x.n) filter (where x.n <= p_limit), '[]'::jsonb),
      count(*) > p_limit,
      (array_agg(x.at) filter (where x.n = p_limit))[1],
      (array_agg(x.id) filter (where x.n = p_limit))[1]
    into v_items, v_more, v_last_at, v_last_id
    from (
      select row_number() over (order by j.created_at desc, j.id desc) n, j.created_at at, j.id,
        jsonb_build_object(
          'id', j.id, 'category', j.category, 'createdAt', j.created_at, 'purgeAfter', j.purge_after,
          'reviewRequestedAt', j.review_requested_at, 'reviewResult', j.review_result, 'reviewedAt', j.reviewed_at,
          -- sexual_minors는 경로가 있어도 내보내지 않는다.
          'quarantinePath', case when j.category = 'sexual_minors' then null else j.quarantine_path end,
          'hasPhoto', j.quarantine_path is not null,
          'user', jsonb_build_object('id', u.id, 'email', u.email, 'name', lp.name, 'tester', t.tester)) item
      from companion.my_story_rejections j
      join auth.users u on u.id = j.user_id
      cross join lateral (select coalesce(u.raw_app_meta_data->>'duru_tester' = 'true', false) tester) t
      left join public.learner_profiles lp on lp.user_id = j.user_id
      where case p_status
          when 'requested' then j.review_requested_at is not null and j.review_result is null
          when 'upheld' then j.review_result = 'upheld'
          when 'overturned' then j.review_result = 'overturned'
          else true end
        and (p_user is null or j.user_id = p_user)
        and (p_testers = 'include' or t.tester = (p_testers = 'only'))
        and (p_from is null or j.created_at >= p_from)
        and (p_to is null or j.created_at < p_to)
        and (p_before is null
          or (p_before_id is null and j.created_at < p_before)
          or (p_before_id is not null and (j.created_at, j.id) < (p_before, p_before_id)))
      order by j.created_at desc, j.id desc
      limit p_limit + 1
    ) x;

  else
    select coalesce(jsonb_agg(x.item order by x.n) filter (where x.n <= p_limit), '[]'::jsonb),
      count(*) > p_limit,
      (array_agg(x.at) filter (where x.n = p_limit))[1],
      (array_agg(x.id) filter (where x.n = p_limit))[1]
    into v_items, v_more, v_last_at, v_last_id
    from (
      select p.n, p.at, p.id, jsonb_build_object(
          'id', s.id, 'characterId', s.character_id, 'day', s.day, 'postedAt', s.posted_at, 'createdAt', s.posted_at,
          'expiresAt', s.expires_at, 'poolId', s.pool_id, 'imagePath', sp.image_path,
          'lineKo', sp.line_ko, 'lineRoman', sp.line_roman, 'meaningEn', sp.meaning->>'en', 'word', sp.word,
          'replyChips', sp.replies,
          'replyCount', (select count(*) from companion.story_replies r where r.story_id = s.id),
          'draftId', sp.draft_id, 'shot', d.shot, 'user', null) item
      from (
        select row_number() over (order by s.posted_at desc, s.id desc) n, s.posted_at at, s.id
        from companion.stories s
        where (p_character is null or s.character_id = p_character)
          and (p_from is null or s.posted_at >= p_from)
          and (p_to is null or s.posted_at < p_to)
          and (p_before is null
            or (p_before_id is null and s.posted_at < p_before)
            or (p_before_id is not null and (s.posted_at, s.id) < (p_before, p_before_id)))
        order by s.posted_at desc, s.id desc
        limit p_limit + 1
      ) p
      join companion.stories s on s.id = p.id
      join companion.story_pool sp on sp.id = s.pool_id
      left join companion.story_drafts d on d.id = sp.draft_id
    ) x;
  end if;

  perform ops.log(v_actor, 'view', 'story_feed', p_user, jsonb_strip_nulls(jsonb_build_object(
    'source', p_source, 'kind', p_kind, 'status', p_status, 'character', p_character, 'testers', p_testers,
    'from', p_from, 'to', p_to, 'before', p_before)));
  return jsonb_build_object('items', v_items, 'hasMore', v_more,
    'next', case when v_more then jsonb_build_object('before', v_last_at, 'beforeId', v_last_id) end);
end;
$$;

-- ------------------------------------------------------------------ 권한

revoke all on function ops.check_feed_filters(uuid, text, timestamptz, timestamptz, integer, timestamptz, uuid) from public, anon, authenticated;
revoke all on function ops.feed_user(uuid) from public, anon, authenticated;

revoke all on function public.ops_media_feed(text, text, text, text, uuid, text, timestamptz, timestamptz, integer, timestamptz, uuid) from public, anon, authenticated;
grant execute on function public.ops_media_feed(text, text, text, text, uuid, text, timestamptz, timestamptz, integer, timestamptz, uuid) to service_role;
revoke all on function public.ops_story_feed(text, text, text, text, text, uuid, text, timestamptz, timestamptz, integer, timestamptz, uuid) from public, anon, authenticated;
grant execute on function public.ops_story_feed(text, text, text, text, text, uuid, text, timestamptz, timestamptz, integer, timestamptz, uuid) to service_role;
