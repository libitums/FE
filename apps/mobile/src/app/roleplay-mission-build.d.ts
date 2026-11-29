// 롤플레이 미션 코드를 번들에 싣는가 — `lynx.config.ts`의 `defineDCE`가 빌드 시점에 글자로 바꿔 넣습니다(dev 빌드이거나 스위치가
// 켜졌을 때 true). 테스트는 `vitest.config.ts`의 `define`이 true로 둡니다(ADR-0193).
declare const __ROLEPLAY_MISSION_IN_BUNDLE__: boolean;
// 내부 테스터 빌드의 미션 스위치(빌드 변수 `ROLEPLAY_MISSION_BUILD`) — `off`(기본, 출시) · `server`(서버 출처) · `fake`(가짜 출처, dev만).
// 테스트는 `off`입니다(`setRoleplayMissionForTest`로 켭니다).
declare const __ROLEPLAY_MISSION_BUILD__: "off" | "server" | "fake";
