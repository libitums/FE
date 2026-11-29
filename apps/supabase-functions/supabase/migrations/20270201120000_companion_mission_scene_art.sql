-- 롤플레이 미션: 대화 화면의 장면 그림을 서버 정의로 옮긴다(사용자 결정 2026-11-30, ADR-0193 개정).
-- 정의의 선택 칸 `sceneArt`({ path, zoom, shiftY } — 모양 검사는 계약 `missionSceneArtSchema` · 미션 파일 단위 테스트)를
-- 목록(`companion_list_missions`)의 미션 칸에 그대로 싣는다. 칸이 없는 정의는 null — 앱은 앱 표 → 표지 순서로 대체한다.
-- 원본: 20270122120000_companion_mission.sql의 `companion.mission_card_json`(운영 정의와 글자 그대로 같음을 pg_get_functiondef로 확인).
-- 바꾼 것: 'sceneArt' 한 칸. 목록 함수는 이 함수의 결과에 칸을 덧붙이므로(`||`) 함께 바뀐다. 함수 교체뿐이라 테이블 잠금이 없다.

create or replace function companion.mission_card_json(d jsonb)
returns jsonb language sql immutable as $$
  select jsonb_build_object(
    'id', d->>'id',
    'episodeId', d->>'episodeId',
    'version', (d->>'version')::integer,
    'title', d->'title',
    'image', d->'image',
    'counterpart', jsonb_build_object('label', d->'counterpart'->'label', 'characterId', d->'counterpart'->>'characterId'),
    'opening', d->'opening',
    'goals', coalesce((
      select jsonb_agg(jsonb_build_object('id', g.value->>'id', 'required', (g.value->>'required')::boolean, 'label', g.value->'label')
        order by g.ordinality)
      from jsonb_array_elements(d->'goals') with ordinality g
    ), '[]'::jsonb),
    'turnLimit', (d->>'turnLimit')::integer,
    'sceneArt', d->'sceneArt'
  )
$$;

revoke all on function companion.mission_card_json(jsonb) from public;
