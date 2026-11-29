import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@lynx-js/react/testing-library";

import type { AnswerResult } from "../../lib/answer-result";
import type { HandwritingTraceOutcome, HandwritingTraceRequest } from "../../lib/handwriting-trace";
import { CatalogStoryFinalScreen } from "./CatalogStoryFinalScreen";
import type { StoryFinalWriteTurn } from "./catalog-story-final.contract";

// `ui` 계층: 따라 쓰기 즉시 알림(QA I7-2) — 글자 밖 획은 그은 즉시 지우고 알리며, 틀린 음절은 그 자리에서 이유를 알리고
// 다시 쓰게 하고, 두 번째로 틀리면 놓친 음절(빨간 칸)로 넘어갑니다. 손글씨 모듈만 대역이고 문턱은 unit이 집니다.

type Pending = {
  readonly request: HandwritingTraceRequest;
  readonly reply: (outcome: HandwritingTraceOutcome) => void;
};
const host = vi.hoisted(() => ({ pending: [] as Pending[] }));
vi.mock("../../lib/handwriting-trace", () => ({
  isHandwritingTraceAvailable: () => true,
  guideHandwritingTrace: (
    _request: unknown,
    onResult: (outcome: { status: "rendered"; image: string; box: string; font: string }) => void,
  ) => {
    onResult({ status: "rendered", image: "iVBOR", box: "0,0,1,1", font: "f" });
    return "requested";
  },
  compareHandwritingTrace: (
    request: HandwritingTraceRequest,
    onResult: (outcome: HandwritingTraceOutcome) => void,
  ) => {
    host.pending.push({ request, reply: onResult });
    return "requested";
  },
}));

const write: StoryFinalWriteTurn = {
  speakerName: "점원",
  imageUrl: null,
  replyTranslation: null,
  correctNote: null,
  id: "S8-03",
  kind: "write",
  instruction: "Trace it.",
  line: { ko: "삼천 원입니다.", roman: null, en: null },
  template: "___ 할게요.",
  answer: "카드로 할게요.",
  syllables: ["카", "드"],
};

beforeEach(() => {
  host.pending.length = 0;
  render(
    <CatalogStoryFinalScreen
      insets={{ top: 0, bottom: 0, left: 0, right: 0 }}
      ordinal={1}
      turns={[write]}
      onFinish={vi.fn<(results: readonly AnswerResult[]) => void>()}
      onExit={vi.fn<() => void>()}
    />,
  );
});
afterEach(() => {
  cleanup();
});

const compared = (coverage: number, stay: number): HandwritingTraceOutcome => ({
  status: "compared",
  coverage,
  stay,
  drawnArea: 1,
  guideArea: 1,
  font: "f",
  guideBox: "",
});
const draw = () => {
  const surface = screen.getByTestId("drawing-surface");
  fireEvent.touchstart(surface, { touches: [{ x: 10, y: 10 }] });
  fireEvent.touchmove(surface, { touches: [{ x: 40, y: 40 }] });
  fireEvent.touchend(surface, {});
};
const reply = (outcome: HandwritingTraceOutcome) => {
  const next = host.pending.shift();
  if (next === undefined) throw new Error("no pending compare");
  act(() => next.reply(outcome));
  return next.request;
};
const action = () =>
  within(screen.getByTestId("catalog-story-final-action")).queryByTestId("ui-lynx-button");
const hint = () => screen.queryByTestId("catalog-story-final-trace-hint");
const cell = (index: number) => screen.getByTestId(`catalog-story-final-cell-${index}`);
/** 획 하나를 긋고 글자 안이라 남깁니다. */
const drawKept = () => {
  draw();
  reply(compared(0.2, 0.95));
};

test("ST1. 그은 획 하나를 바로 견주고, 글자 밖이면 지우고 그 자리에서 알린다", () => {
  draw();
  const request = reply(compared(0.05, 0.3));
  expect(request.strokes).toHaveLength(1);
  expect(request.glyph).toBe("카");
  expect(hint()).toHaveTextContent("That line was outside the letter, so it was erased.");
  // 남은 획이 없어 Next letter가 서지 않습니다.
  expect(action()).not.toBeInTheDocument();
});

test("ST2. 글자 안 획은 남고, 덜 덮은 음절은 이유를 알리며 같은 음절을 비우고 다시 쓴다", () => {
  drawKept();
  expect(hint()).not.toBeInTheDocument();
  fireEvent.tap(action() as Element, {});
  const request = reply(compared(0.3, 0.9));
  expect(request.strokes).toHaveLength(1);
  expect(hint()).toHaveTextContent("Not quite. Trace every part of the letter.");
  expect(cell(0)).toHaveAttribute("data-state", "writing");
  expect(action()).not.toBeInTheDocument();
});

test("ST3. 글자 밖으로 나간 음절은 「글자 위로」를 알리고, 두 번째로 틀리면 놓친 칸으로 넘어간다", () => {
  drawKept();
  fireEvent.tap(action() as Element, {});
  reply(compared(0.9, 0.6));
  expect(hint()).toHaveTextContent("Not quite. Keep your lines on the letter.");
  drawKept();
  fireEvent.tap(action() as Element, {});
  reply(compared(0.3, 0.9));
  expect(cell(0)).toHaveAttribute("data-state", "missed");
  expect(cell(0)).toHaveAttribute("accessibility-label", "Letter 1 of 2, 카, missed");
  expect(cell(1)).toHaveAttribute("data-state", "writing");
  expect(hint()).toHaveTextContent("Let's move on. This letter counts as missed.");
});

test("ST4. 통과한 음절은 칸에 쓰이고 알림이 없다", () => {
  drawKept();
  fireEvent.tap(action() as Element, {});
  reply(compared(0.8, 0.9));
  expect(cell(0)).toHaveAttribute("data-state", "written");
  expect(hint()).not.toBeInTheDocument();
});
