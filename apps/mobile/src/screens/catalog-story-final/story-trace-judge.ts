// 따라 쓰기 판정 기준표입니다(QA I7-2) — 획 하나는 그은 즉시, 음절은 Next letter · Check에서 봅니다. UI를 import하지 않습니다.
//
// | 무엇을 | 지표 | 문턱 | 못 넘으면 |
// |---|---|---|---|
// | 획 하나(그은 즉시) | 머무름 = 그 획 중 글자(팽창) 안 비율 | 0.7 | 획을 지우고 「글자 밖」을 알림 |
// | 음절(Next letter · Check) | 머무름 = 그린 것 중 글자 안 비율 | 0.7 (전 0.6) | 「글자 위로만」 — 같은 음절 다시 |
// | 음절 | 덮음 = 글자 중 그린 것이 덮은 비율 | 0.6 (그대로) | 「글자 전부를」 — 같은 음절 다시 |
// | 음절 | 두 번째로 틀림 | — | 놓친 음절로 넘어감(칸이 빨강), 턴은 틀림 |
//
// 덮음 · 머무름은 호스트 `HandwritingTraceModule`이 같은 그림(안내 마스크)으로 잽니다. 모듈이 없거나 호스트가 실패하면
// 학습자를 막지 않으려 통과(획은 남김)로 봅니다 — 전과 같습니다.

import type { HandwritingTraceOutcome } from "../../lib/handwriting-trace";
import type { StoryTraceVerdict } from "./catalog-story-final.contract";

type TraceOutcome = HandwritingTraceOutcome | { readonly status: "unavailable" };

/** 음절이 글자를 덮어야 하는 비율 — 성능 보고서 handwriting-trace-module-…-01 「0.6에서 시작」 그대로. */
export const STORY_TRACE_COVER_MIN = 0.6;
/** 음절의 획이 글자 안에 머물러야 하는 비율 — 0.6이면 글자 밖 선이 40%까지 섞여도 통과해서 올렸습니다(QA I7-2). */
export const STORY_TRACE_STAY_MIN = 0.7;
/** 획 하나가 글자 안에 머물러야 하는 비율 — 못 넘으면 그 획을 바로 지웁니다. */
export const STORY_STROKE_STAY_MIN = 0.7;

/** 음절 판정 — 밖으로 나간 것(머무름)을 먼저 이유로 듭니다. 획이 없으면 덜 덮음입니다. */
export function storyTraceVerdict(outcome: TraceOutcome): StoryTraceVerdict {
  if (outcome.status === "compared") {
    if (outcome.stay < STORY_TRACE_STAY_MIN) return "stay";
    return outcome.coverage < STORY_TRACE_COVER_MIN ? "cover" : "pass";
  }
  return outcome.status === "empty-strokes" ? "cover" : "pass";
}

/** 그은 획 하나를 남기나 — 글자 안에 충분히 머물렀거나, 견줄 수 없으면 남깁니다. */
export function storyStrokeKept(outcome: TraceOutcome): boolean {
  return outcome.status !== "compared" || outcome.stay >= STORY_STROKE_STAY_MIN;
}
