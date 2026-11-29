// 대화 화면 차례 띠의 결선입니다(시안 C, 사용자 결정 2026-11-30) — 판 상태 · 재생 상태 · 자동 재생 대기를 순수 판정
// (`mission-turn-band.ts`)에 넘겨 띠 상태와 마이크 잠금을 내고, 내 차례로 바뀔 때 한 번 낭독합니다. 화면의 자식(자막)이 상대 말을
// 먼저 낭독하고 이 훅(부모)의 효과가 뒤에 돌아 「상대 말 → Your turn」 순서가 됩니다.

import { useEffect, useRef } from "@lynx-js/react";
import { resolveReducedMotion, useMotion } from "@libitums/ui-lynx/motion";

import { announce } from "../../lib/accessibility";
import type { RoleplayMissionCopy } from "../../lib/ui-copy-roleplay-mission";
import {
  canSpeakMission,
  counterpartTalking,
  missionTurnAnnouncement,
  missionTurnBandOf,
} from "./mission-turn-band";
import type { MissionTurnBand } from "./mission-turn-band";
import type { MissionPlayback } from "./mission-voice.contract";
import type { MissionSessionState } from "./roleplay-mission.contract";

export type MissionTurn = {
  readonly band: MissionTurnBand | null;
  /** 마이크 · 글 보내기가 열려 있는가(내 차례 · 남은 턴 있음 · 상대가 말하지 않음). */
  readonly enabled: boolean;
  /** 상대 차례(말하는 중 · 생각하는 중) — 마이크 회색 잠금 · 자막 테 강조. */
  readonly theirTurn: boolean;
  /** 마이크 낭독 뒤 몫 — 「10 turns left」 · 「last turn」. */
  readonly turnsSpoken: string | null;
  readonly reducedMotion: boolean;
};

export function useMissionTurn(
  state: MissionSessionState,
  playback: MissionPlayback,
  autoPlayPending: boolean,
  copy: RoleplayMissionCopy,
): MissionTurn {
  const talking = counterpartTalking(playback, autoPlayPending);
  const band = missionTurnBandOf({ ...state, talking });
  const reducedMotion = resolveReducedMotion(undefined, useMotion());
  const previous = useRef<MissionTurnBand | null>(null);
  const speaker = band?.speaker ?? null;
  useEffect(() => {
    const line = missionTurnAnnouncement(previous.current, band, copy.turn);
    previous.current = band;
    if (line !== null) announce(line);
    // band는 렌더마다 새 객체라 값 칸만 의존성으로 둡니다 — 낭독은 차례가 바뀔 때만 나옵니다(missionTurnAnnouncement).
  }, [speaker, band?.turnsLeft, band?.last, copy.turn]);
  return {
    band,
    enabled: canSpeakMission(state, talking),
    theirTurn: speaker === "talking" || speaker === "thinking",
    turnsSpoken:
      band === null ? null : band.last ? copy.turn.lastTurnSpoken : copy.turnsLeft(band.turnsLeft),
    reducedMotion,
  };
}
