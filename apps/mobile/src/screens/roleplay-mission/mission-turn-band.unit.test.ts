import { describe, expect, test } from "vitest";

import { roleplayMissionEn } from "../../lib/ui-copy-roleplay-mission";
import { roleplayMissionJa } from "../../lib/ui-copy-roleplay-mission-es-ja";
import {
  MISSION_TURN_CELLS_MAX,
  canSpeakMission,
  counterpartTalking,
  missionTurnAnnouncement,
  missionTurnBandOf,
} from "./mission-turn-band";
import type { MissionTurnBand } from "./mission-turn-band";
import { sessionAfter, startedActions } from "./mission-ui.test-support";

// `unit` 계층(MTB-U1 ~): 대화 화면 차례 띠(시안 C, 사용자 결정 2026-11-30) — 누구 차례인가(내 차례 · 상대가 말하는 중 · 생각하는 중),
// 남은 턴 · 마지막 턴, 칸 막대 기준(턴 상한 ≤ 10), 마이크 잠금(재생 중 · 답 기다리는 중), 낭독(내 차례로 바뀔 때 한 번).

const idle = { key: null, status: "idle" } as const;
const base = { phase: "talking", endReason: null, turnsLeft: 8, turnLimit: 8 } as const;

describe("counterpartTalking — 상대 목소리가 나오거나 곧 나올 때", () => {
  test("MTB-U1 상대 말을 합성 중 · 재생 중이면 참, 힌트 예문 재생은 상대 말이 아니다", () => {
    expect(counterpartTalking({ key: "m-1", status: "loading" }, false)).toBe(true);
    expect(counterpartTalking({ key: "m-1", status: "playing" }, false)).toBe(true);
    expect(counterpartTalking({ key: "hint", status: "playing" }, false)).toBe(false);
    expect(counterpartTalking(idle, false)).toBe(false);
  });

  test("MTB-U2 자동 재생을 아직 걸지 않은 새 상대 말이 있으면 참 — 답이 온 순간 마이크가 한 번 풀렸다 잠기지 않게", () => {
    expect(counterpartTalking(idle, true)).toBe(true);
  });
});

describe("missionTurnBandOf — 띠의 상태", () => {
  test("MTB-U3 대화 중이고 상대가 말하지 않으면 내 차례, 말하면 talking, 답을 기다리면 thinking", () => {
    expect(missionTurnBandOf({ ...base, talking: false })?.speaker).toBe("mine");
    expect(missionTurnBandOf({ ...base, talking: true })?.speaker).toBe("talking");
    expect(missionTurnBandOf({ ...base, phase: "awaiting", talking: false })?.speaker).toBe(
      "thinking",
    );
    expect(missionTurnBandOf({ ...base, phase: "awaiting", talking: true })?.speaker).toBe(
      "thinking",
    );
  });

  test("MTB-U4 판이 닫혔거나(끝 이유) 대화 국면이 아니면 띠가 없다 — 끝 글은 상태 알약이 맡는다", () => {
    expect(missionTurnBandOf({ ...base, endReason: "turn_limit", talking: false })).toBeNull();
    expect(missionTurnBandOf({ ...base, phase: "ended", talking: false })).toBeNull();
    expect(missionTurnBandOf({ ...base, phase: "grading", talking: false })).toBeNull();
    expect(missionTurnBandOf({ ...base, phase: "starting", talking: false })).toBeNull();
  });

  test("MTB-U5 남은 턴이 1이면 마지막 턴, 2 이상이거나 0이면 아니다", () => {
    expect(missionTurnBandOf({ ...base, turnsLeft: 1, talking: false })?.last).toBe(true);
    expect(missionTurnBandOf({ ...base, turnsLeft: 1, talking: true })?.last).toBe(true);
    expect(missionTurnBandOf({ ...base, turnsLeft: 2, talking: false })?.last).toBe(false);
    expect(
      missionTurnBandOf({ ...base, phase: "awaiting", turnsLeft: 0, talking: false })?.last,
    ).toBe(false);
  });

  test("MTB-U6 칸 막대는 턴 상한이 10 이하일 때만 — 칸 수 = 상한, 찬 칸 = 남은 턴", () => {
    expect(MISSION_TURN_CELLS_MAX).toBe(10);
    expect(missionTurnBandOf({ ...base, turnsLeft: 7, talking: false })?.cells).toEqual({
      total: 8,
      filled: 7,
    });
    expect(
      missionTurnBandOf({ ...base, turnLimit: 10, turnsLeft: 10, talking: false })?.cells,
    ).toEqual({ total: 10, filled: 10 });
    expect(
      missionTurnBandOf({ ...base, turnLimit: 11, turnsLeft: 11, talking: false })?.cells,
    ).toBeNull();
    expect(missionTurnBandOf({ ...base, turnLimit: 0, turnsLeft: 0, talking: false })).toBeNull();
  });

  test("MTB-U7 남은 턴이 상한을 넘거나 음수여도 칸 막대는 0 ~ 상한 안", () => {
    expect(missionTurnBandOf({ ...base, turnsLeft: 12, talking: false })?.cells?.filled).toBe(8);
    expect(
      missionTurnBandOf({ ...base, phase: "awaiting", turnsLeft: -1, talking: false })?.cells
        ?.filled,
    ).toBe(0);
  });
});

describe("canSpeakMission — 마이크 · 글 보내기 잠금", () => {
  const started = sessionAfter(startedActions);

  test("MTB-U8 내 차례(대화 중 · 남은 턴 있음)이고 상대가 말하지 않을 때만 열린다", () => {
    expect(canSpeakMission(started, false)).toBe(true);
    expect(canSpeakMission(started, true)).toBe(false);
    expect(canSpeakMission({ ...started, phase: "awaiting" }, false)).toBe(false);
    expect(canSpeakMission({ ...started, turnsLeft: 0 }, false)).toBe(false);
  });
});

describe("missionTurnAnnouncement — 내 차례로 바뀔 때 한 번", () => {
  const band = (speaker: MissionTurnBand["speaker"], turnsLeft = 8): MissionTurnBand => ({
    speaker,
    turnsLeft,
    last: turnsLeft === 1,
    cells: null,
  });

  test("MTB-U9 talking · thinking · 없음에서 내 차례가 되면 「Your turn. n turns left.」, 남은 1이면 「Your turn. Last turn.」", () => {
    const copy = roleplayMissionEn.turn;
    expect(missionTurnAnnouncement(band("talking"), band("mine"), copy)).toBe(
      "Your turn. 8 turns left.",
    );
    expect(missionTurnAnnouncement(null, band("mine", 3), copy)).toBe("Your turn. 3 turns left.");
    expect(missionTurnAnnouncement(band("thinking", 1), band("mine", 1), copy)).toBe(
      "Your turn. Last turn.",
    );
  });

  test("MTB-U10 내 차례가 이어지거나 내 차례가 아니면 낭독하지 않는다", () => {
    const copy = roleplayMissionEn.turn;
    expect(missionTurnAnnouncement(band("mine"), band("mine"), copy)).toBeNull();
    expect(missionTurnAnnouncement(band("mine"), band("talking"), copy)).toBeNull();
    expect(missionTurnAnnouncement(band("talking"), null, copy)).toBeNull();
  });

  test("MTB-U11 낭독 글은 화면 언어를 따른다", () => {
    expect(
      missionTurnAnnouncement(band("talking", 5), band("mine", 5), roleplayMissionJa.turn),
    ).toBe("あなたの番です。残り5ターン。");
  });
});
