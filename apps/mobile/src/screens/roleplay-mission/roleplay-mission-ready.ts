// 롤플레이 미션의 스위치입니다(메신저 `MESSENGER_MEDIA_READY`와 같은 방식). 켜져 있으면 모든 빌드가 미션 코드를 싣고
// 서버 출처로 미션을 엽니다 — 누구에게 목록을 줄지는 서버가 정합니다(`companion.settings`의 `missions_enabled` ·
// `missions_testers_only`). 끄면 롤플레이 목록에 미션 항목이 없고 미션 route로 가는 길이 없으며 출시 번들에서 미션 코드가 빠집니다.
// 테스트와 개발 미리보기는 `setRoleplayMissionForTest`(app/roleplay-mission-wiring.ts)로 출처를 끼웁니다.
export const ROLEPLAY_MISSION_READY = true;
