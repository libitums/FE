import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@lynx-js/react/testing-library";

import { ListeningActivity } from "./ListeningScreen";
import { questionsForStep } from "./listening-steps.test-support";
import { initialSessionOptions } from "../../lib/session-options";
import { choiceItemId, expectChoiceResult } from "../../components/question-options.test-support";

// `ui` 계층(D1-C 2026-11-28): 듣기에서 틀리면 정답 보기가 correct 꼴로 함께 서고 「correct answer」로 낭독되며, 저절로
// 넘기지 않고 아래 Continue를 기다립니다. 맞히면 지금처럼 저절로 넘어갑니다.

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const questions = questionsForStep("ordering");
const first = questions[0];
if (first === undefined) throw new Error("ordering 문항이 모자란다");
const wrong = first.answerIndex === 0 ? 1 : 0;

const item = (index: number) => screen.getByTestId(choiceItemId(index));
const counter = () => screen.getByTestId("learning-shell-session");

function mount() {
  render(
    <ListeningActivity
      questions={questions}
      onExit={() => {}}
      onFinish={() => {}}
      sessionOptions={initialSessionOptions}
    />,
  );
}

test("[LA1] 오답 — 고른 보기는 incorrect, 정답 보기는 correct이고 「correct answer」로 낭독된다", () => {
  mount();
  fireEvent.tap(item(wrong), {});

  expectChoiceResult(item(wrong), "incorrect");
  expectChoiceResult(item(first.answerIndex), "correct");
  expect(item(first.answerIndex).getAttribute("accessibility-label")).toMatch(/, correct answer$/);
});

test("[LA2] 오답 — 넘김 층 없이 Continue를 기다리고, 누르면 다음 문항이다", () => {
  mount();
  const before = counter().textContent;
  fireEvent.tap(item(wrong), {});

  expect(screen.queryByTestId("learning-shell-advance")).toBeNull();
  act(() => {
    vi.advanceTimersByTime(30_000);
  });
  expect(counter().textContent).toBe(before);

  fireEvent.tap(screen.getByTestId("learning-shell-action"), {});
  act(() => {
    vi.advanceTimersByTime(0);
  });
  expect(counter().textContent).not.toBe(before);
});

test("[LA3] 정답 — 넘김 층이 서고 저절로 넘어간다", () => {
  mount();
  const before = counter().textContent;
  fireEvent.tap(item(first.answerIndex), {});

  expect(screen.getByTestId("learning-shell-advance")).toBeInTheDocument();
  expect(screen.queryByTestId("learning-shell-action")).toBeNull();
  act(() => {
    vi.advanceTimersByTime(2500);
  });
  expect(counter().textContent).not.toBe(before);
});
