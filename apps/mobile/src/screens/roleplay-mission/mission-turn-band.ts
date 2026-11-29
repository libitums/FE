// 대화 화면 차례 띠(시안 C, 사용자 결정 2026-11-30)의 순수 판정 — 누구 차례인가 · 남은 턴 · 마지막 턴 · 칸 막대, 그리고 마이크 잠금
// (상대가 말하는/생각하는 동안 마이크 · 글 보내기는 잠김)과 내 차례로 바뀔 때의 낭독. JSX · 상태를 두지 않습니다.

import type { MissionTurnCopy } from "../../lib/ui-copy-roleplay-mission-turn";
import { canSendMission } from "./mission-session";
import type { MissionPlayback } from "./mission-voice.contract";
import type { MissionSessionState } from "./roleplay-mission.contract";

/** 칸 막대를 그리는 턴 상한의 끝 — 넘으면 남은 수 글만 섭니다(칸이 너무 잘아짐). */
export const MISSION_TURN_CELLS_MAX = 10;

/** 띠의 상태 — 내 차례 · 상대 목소리가 나오는 중 · 상대 답을 기다리는 중. */
export type MissionTurnSpeaker = "mine" | "talking" | "thinking";

export type MissionTurnBand = {
  readonly speaker: MissionTurnSpeaker;
  readonly turnsLeft: number;
  /** 남은 턴이 1 — 띠 테 · 칸 · 수가 경고 색, 글은 「Your last turn」. */
  readonly last: boolean;
  /** 칸 막대 — 칸 수 = 턴 상한, 찬 칸 = 남은 턴. 상한이 10을 넘으면 `null`. */
  readonly cells: { readonly total: number; readonly filled: number } | null;
};

/**
 * 상대 목소리가 나오는(또는 곧 나올) 중인가 — 상대 말(메시지 자리)을 합성 · 재생하는 중이거나, 자동 재생을 아직 걸지 않은 새 상대 말이
 * 있을 때. 힌트 예문 듣기(`hint` 자리)는 상대 말이 아니라 잠그지 않습니다.
 */
export function counterpartTalking(playback: MissionPlayback, autoPlayPending: boolean): boolean {
  if (autoPlayPending) return true;
  return playback.status !== "idle" && playback.key !== null && playback.key !== "hint";
}

export type MissionTurnBandInput = Pick<
  MissionSessionState,
  "phase" | "endReason" | "turnsLeft" | "turnLimit"
> & {
  readonly talking: boolean;
};

/** 띠 상태. 대화 중 · 답 기다림이 아니거나 판이 닫혔으면(끝 글은 상태 알약 몫) `null`. */
export function missionTurnBandOf(input: MissionTurnBandInput): MissionTurnBand | null {
  const { phase, endReason, turnsLeft, turnLimit, talking } = input;
  if (endReason !== null || turnLimit <= 0) return null;
  if (phase !== "talking" && phase !== "awaiting") return null;
  const speaker: MissionTurnSpeaker =
    phase === "awaiting" ? "thinking" : talking ? "talking" : "mine";
  return {
    speaker,
    turnsLeft,
    last: turnsLeft === 1,
    cells:
      turnLimit > MISSION_TURN_CELLS_MAX
        ? null
        : { total: turnLimit, filled: Math.min(Math.max(turnsLeft, 0), turnLimit) },
  };
}

/** 지금 말하거나 글을 보낼 수 있는가 — 내 차례(`canSendMission`)이고 상대가 말하지 않을 때만. */
export function canSpeakMission(state: MissionSessionState, talking: boolean): boolean {
  return canSendMission(state) && !talking;
}

/** 내 차례로 바뀌는 순간의 낭독 한 줄 — 그 밖의 바뀜(이어지는 내 차례 · 상대 차례)은 `null`. */
export function missionTurnAnnouncement(
  previous: MissionTurnBand | null,
  next: MissionTurnBand | null,
  copy: MissionTurnCopy,
): string | null {
  if (next === null || next.speaker !== "mine") return null;
  if (previous !== null && previous.speaker === "mine") return null;
  return next.last ? copy.lastTurnAnnounce : copy.yourTurnAnnounce(next.turnsLeft);
}
