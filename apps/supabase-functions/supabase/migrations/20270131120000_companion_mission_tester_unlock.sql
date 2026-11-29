-- 롤플레이 미션: 테스터(`auth.users.raw_app_meta_data->>'duru_tester' = 'true'`)는 에피소드 잠금(episode_locked)을 건너뛴다
-- (사용자 결정 2026-11-30 「테스터는 잠금 건너뛰게 해줘」, ADR-0193 개정).
-- 원본: 20270122120000_companion_mission.sql의 `companion.mission_unavailable_reason`(운영 정의와 글자 그대로 같음을 pg_get_functiondef로 확인).
-- 바꾼 것: episode_locked 분기에 `not coalesce(p_tester, false) and` 한 조건. 스위치(disabled) · testers_only · 꺼진 미션(mission_disabled)
-- 분기와 그 순서, 그리고 뒤따르는 계정 단위 판정(나이 · 일시 차단 · 사용 시간) · 값(가격)은 그대로다.
-- 이 함수 하나를 판정(`companion.mission_gate` → 판 시작) · 목록(`companion_list_missions`의 available · unlocked) · 운영 조회
-- (`companion_inspect_missions`)가 같이 쓰므로 세 곳이 함께 바뀐다. 함수 교체뿐이라 테이블 잠금이 없다. 다시 적용해도 같다.

set lock_timeout = '5s';

create or replace function companion.mission_unavailable_reason(p_user_id uuid, m companion.missions, s companion.settings, p_tester boolean)
returns text language sql stable as $$
  select case
    when not s.missions_enabled then 'disabled'
    when s.missions_testers_only and not coalesce(p_tester, false) then 'testers_only'
    when not m.enabled then 'mission_disabled'
    when not coalesce(p_tester, false)
      and not companion.mission_episode_done(p_user_id, m.episode_id, m.definition->'completionKeys') then 'episode_locked'
  end
$$;
