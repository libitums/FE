import { expect, test } from "vitest";

import {
  STORY_STROKE_STAY_MIN,
  STORY_TRACE_COVER_MIN,
  STORY_TRACE_STAY_MIN,
  storyStrokeKept,
  storyTraceVerdict,
} from "./story-trace-judge";

// `unit` 계층: 따라 쓰기 판정 기준표(QA I7-2) — 획 하나는 그은 즉시 글자 안에 머물렀는지, 음절은 덮음 · 머무름으로 판정하고
// 틀린 이유(밖으로 나감 · 덜 덮음)를 가른다. 모듈이 없거나 호스트가 실패하면 학습자를 막지 않는다.

const compared = (coverage: number, stay: number) => ({
  status: "compared" as const,
  coverage,
  stay,
  drawnArea: 1,
  guideArea: 1,
  font: "f",
  guideBox: "",
});

test("J1. 기준표 — 음절 덮음 0.6 · 음절 머무름 0.7 · 획 머무름 0.7", () => {
  expect([STORY_TRACE_COVER_MIN, STORY_TRACE_STAY_MIN, STORY_STROKE_STAY_MIN]).toEqual([
    0.6, 0.7, 0.7,
  ]);
});

test("J2. 음절 — 둘 다 넘으면 통과, 밖으로 나간 것이 먼저 이유이고 그다음 덜 덮음이다", () => {
  expect(storyTraceVerdict(compared(0.6, 0.7))).toBe("pass");
  // 예전 기준(머무름 0.6)에서는 통과였던 글자 밖 선이 섞인 쓰기입니다.
  expect(storyTraceVerdict(compared(0.9, 0.65))).toBe("stay");
  expect(storyTraceVerdict(compared(0.3, 0.5))).toBe("stay");
  expect(storyTraceVerdict(compared(0.59, 0.95))).toBe("cover");
  expect(storyTraceVerdict({ status: "empty-strokes" })).toBe("cover");
  expect(storyTraceVerdict({ status: "failed" })).toBe("pass");
  expect(storyTraceVerdict({ status: "malformed" })).toBe("pass");
  expect(storyTraceVerdict({ status: "unavailable" })).toBe("pass");
});

test("J3. 획 하나 — 글자 안에 0.7 이상 머물면 남기고, 아니면 지운다. 견줄 수 없으면 남긴다", () => {
  expect(storyStrokeKept(compared(0.1, 0.7))).toBe(true);
  expect(storyStrokeKept(compared(0.1, 0.69))).toBe(false);
  expect(storyStrokeKept(compared(0, 0))).toBe(false);
  expect(storyStrokeKept({ status: "failed" })).toBe(true);
  expect(storyStrokeKept({ status: "unavailable" })).toBe(true);
});
