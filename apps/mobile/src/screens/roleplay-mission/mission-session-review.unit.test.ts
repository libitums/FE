import { describe, expect, test } from "vitest";

import { missionStartFixture } from "./mission-fixture";
import { canAbandonMission, initialMissionSession, missionSessionReducer } from "./mission-session";
import type { MissionSessionAction, MissionSessionState } from "./roleplay-mission.contract";

// `unit` 계층(MSV-U1 ~, #705 리뷰): 판이 이미 끝났으면(서버가 `ended`를 보냄) 스트림이 실패해도 끝난 채로 두고(채점으로),
// 끝난 · 채점 중인 판의 그만두기는 그만둠(abandon)이 아닙니다.

const U1 = "11111111-1111-4111-8111-111111111111";
const A1 = "22222222-2222-4222-8222-222222222222";

const run = (actions: readonly MissionSessionAction[], from?: MissionSessionState) =>
  actions.reduce(missionSessionReducer, from ?? initialMissionSession("u06-cafe"));
const ev = (event: string, data: unknown): MissionSessionAction => ({
  type: "turn-event",
  event,
  data: JSON.stringify(data),
});
const started: MissionSessionAction[] = [
  { type: "start-requested" },
  { type: "started", value: missionStartFixture },
];
const goals = missionStartFixture.goals.map((goal) => ({ id: goal.id, done: false }));
const endedThen = (tail: MissionSessionAction[]) =>
  run(
    [
      { type: "send", text: "음", inputMode: "text" },
      ev("start", { userMessageId: U1, assistantMessageId: A1 }),
      ev("mission", { goals, turnsLeft: 0, ended: "turn_limit" }),
      ...tail,
    ],
    run(started),
  );

describe("끝난 판의 스트림 실패", () => {
  test("MSV-U1 `ended`를 받은 뒤 오류 이벤트가 와도 끝남 — 대화로 돌아가지 않는다", () => {
    const state = endedThen([ev("error", { code: "upstream_unavailable", retryable: true })]);
    expect(state).toMatchObject({ phase: "ended", endReason: "turn_limit", turn: null });
  });

  test("MSV-U2 `ended`를 받은 뒤 스트림이 끊겨도 끝남", () => {
    const state = endedThen([{ type: "turn-closed" }]);
    expect(state).toMatchObject({ phase: "ended", endReason: "turn_limit", turn: null });
  });

  test("MSV-U3 `ended` 없이 실패하면 전처럼 내 줄이 실패로 남고 대화로", () => {
    const state = run(
      [{ type: "send", text: "음", inputMode: "text" }, { type: "turn-closed" }],
      run(started),
    );
    expect(state.phase).toBe("talking");
    expect(state.lines[state.lines.length - 1]).toMatchObject({ kind: "me", failed: true });
  });
});

describe("그만두기가 그만둠인가", () => {
  test("MSV-U4 시작 중 · 대화 중 · 답 기다림만 그만둠, 끝남 · 채점 · 리포트는 아님", () => {
    const talking = run(started);
    expect(canAbandonMission(run([{ type: "start-requested" }]))).toBe(true);
    expect(canAbandonMission(talking)).toBe(true);
    expect(canAbandonMission(run([{ type: "send", text: "음", inputMode: "text" }], talking))).toBe(
      true,
    );
    const ended = endedThen([{ type: "turn-closed" }]);
    expect(canAbandonMission(ended)).toBe(false);
    const grading = run([{ type: "grading-requested" }], ended);
    expect(canAbandonMission(grading)).toBe(false);
    expect(canAbandonMission(run([{ type: "finish-failed" }], grading))).toBe(false);
    expect(canAbandonMission(initialMissionSession("u06-cafe"))).toBe(false);
  });
});
