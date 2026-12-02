// 롤플레이 미션(ADR-0193)의 결선입니다 — 스위치 · 출처 선택 · 목록 구독. 메신저 결선(`messenger-chat-wiring.ts`)처럼
// 출처는 앱 프로세스 싱글턴입니다. 출처는 셋 — 서버(`mission-start` · `chat-send` + `conversation_id` · `mission-hint` ·
// `mission-finish` · `mission-stt` · `mission-tts`, `roleplay-mission-host.ts`), 가짜(dev 빌드만), 빈 구현(그 밖).
// 서버 출처는 스위치 상수가 켜졌거나 테스터 빌드(`ROLEPLAY_MISSION_BUILD=server`)일 때 고릅니다. 시험 계정 · 서버 스위치는
// 서버가 봅니다 — 아니면 목록이 비어 미션 항목이 서지 않습니다.

import { useEffect, useState } from "@lynx-js/react";

import {
  unavailableAudioDevice,
  unavailableMissionSource,
} from "../screens/roleplay-mission/mission-unavailable";
import type { MissionAudioDevice } from "../screens/roleplay-mission/mission-voice.contract";
import type {
  MissionList,
  MissionSource,
} from "../screens/roleplay-mission/roleplay-mission.contract";
import { ROLEPLAY_MISSION_READY } from "../screens/roleplay-mission/roleplay-mission-ready";
import { devMissionAudioDevice, devMissionSource } from "./roleplay-mission-dev-fakes";
import { missionHostDevice, missionServerSource } from "./roleplay-mission-host";

let enabledOverride: boolean | null = null;
let sourceOverride: MissionSource | null = null;
let singleton: MissionSource | null = null;
let deviceOverride: MissionAudioDevice | null = null;
let deviceSingleton: MissionAudioDevice | null = null;
const listeners = new Set<() => void>();

/** 미션 항목 · 화면을 켜는가 — 상수 스위치 또는 테스터 빌드 변수. 테스트 · 개발 미리보기만 덮어씁니다. */
export function roleplayMissionEnabled(): boolean {
  return enabledOverride ?? (ROLEPLAY_MISSION_READY || __ROLEPLAY_MISSION_BUILD__ !== "off");
}

/** 서버 출처를 쓰는가 — 출시(상수 켬) · 테스터 빌드(`server`). `fake` 빌드와 개발 미리보기는 가짜를 씁니다. */
const usesServer = (): boolean => ROLEPLAY_MISSION_READY || __ROLEPLAY_MISSION_BUILD__ === "server";

const serverMissionSource = (): MissionSource | null =>
  usesServer() ? missionServerSource() : null;

export function roleplayMissionSource(): MissionSource {
  if (sourceOverride !== null) return sourceOverride;
  // 가짜는 dev 빌드에만 — release는 `__DEV__`가 false라 가짜 · fixture가 번들에서 빠집니다(`roleplay-mission-dev-fakes.ts`).
  // `__DEV__ ?` 삼항을 풀지 않습니다(MD-S2).
  singleton ??=
    serverMissionSource() ?? (__DEV__ ? devMissionSource() : null) ?? unavailableMissionSource;
  return singleton;
}

/**
 * 기기 녹음 · 재생 — 서버 출처 · `fake` 테스터 빌드는 호스트 녹음 모듈(`MissionRecorderModule`)과 `AudioPlaybackModule`의 주소
 * 재생(가짜 출처는 녹음을 받아 적지 않고 대본 글을 돌려줍니다). 모듈이 없는 옛 호스트면 null(dev는 가짜, 그 밖은 마이크가 꺼짐).
 */
const hostAudioDevice = (): MissionAudioDevice | null =>
  usesServer() || __ROLEPLAY_MISSION_BUILD__ === "fake" ? missionHostDevice() : null;

export function roleplayMissionAudioDevice(): MissionAudioDevice {
  if (deviceOverride !== null) return deviceOverride;
  deviceSingleton ??=
    hostAudioDevice() ?? (__DEV__ ? devMissionAudioDevice() : null) ?? unavailableAudioDevice;
  return deviceSingleton;
}

/** 테스트 · 개발 미리보기 전용 — 스위치와 출처 · 기기 음성을 끼웁니다. 인자 없이 부르면 되돌립니다. */
export function setRoleplayMissionForTest(
  override: {
    readonly enabled: boolean;
    readonly source?: MissionSource;
    readonly device?: MissionAudioDevice;
  } | null = null,
): void {
  enabledOverride = override?.enabled ?? null;
  sourceOverride = override?.source ?? null;
  deviceOverride = override?.device ?? null;
  singleton = null;
  deviceSingleton = null;
}

/** 판이 끝났습니다(리포트를 받음) — 목록의 최고 기록을 다시 읽게 알립니다. */
export function notifyMissionResultsChanged(): void {
  for (const listener of listeners) listener();
}

/**
 * 미션 목록(`companion_list_missions()`)입니다. 스위치가 꺼져 있으면 아무것도 부르지 않고 늘 `null`입니다 —
 * 상태가 바뀌지 않으므로 지금 앱의 렌더 · 이벤트가 그대로입니다.
 *
 * `active`(탭 화면이 서 있음)일 때만 읽습니다 — 스플래시 · 로그인 · 강제 업데이트 화면에서는 부르지 않습니다. 부팅 때 부르면
 * 토큰을 얻으려는 갱신이 진입의 세션 갱신과 겹쳐 같은 갱신 토큰을 두 번 쓰고, 막힌 실행에서도 갱신이 나갑니다(ADR-0086 D6).
 * 탭 화면으로 돌아올 때마다 다시 읽어 잠금 · 최고 기록이 따라옵니다. 읽은 목록은 탭을 떠나 있는 동안에도 그대로 둡니다.
 */
export function useRoleplayMissions(active: boolean): MissionList | null {
  const enabled = roleplayMissionEnabled();
  const [list, setList] = useState<MissionList | null>(null);
  useEffect(() => {
    if (!enabled || !active) return;
    let alive = true;
    const load = () => {
      roleplayMissionSource()
        .list()
        .then(
          (value) => {
            if (alive) setList(value);
          },
          () => undefined,
        );
    };
    load();
    listeners.add(load);
    return () => {
      alive = false;
      listeners.delete(load);
    };
  }, [enabled, active]);
  return enabled ? list : null;
}
