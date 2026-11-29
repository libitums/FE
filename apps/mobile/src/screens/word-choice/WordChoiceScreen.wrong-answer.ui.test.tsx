import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@lynx-js/react/testing-library";

import { WordChoiceActivity } from "./WordChoiceScreen";
import type { WordChoiceQuestion } from "./word-choice-questions";
import { choiceItemId, expectChoiceResult } from "../../components/question-options.test-support";

// `ui` 계층(D1-C 2026-11-28): 뜻 고르기에서 틀리면 고른 보기(빨강)와 함께 정답 보기가 correct 꼴로 서고, 저절로 넘기지 않고
// 아래 Continue를 기다립니다. 맞히면 지금처럼 저절로 넘어갑니다.

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const questions: readonly WordChoiceQuestion[] = [
  { prompt: "일주일", choices: ["a day", "a month", "a week", "a year"], answerIndex: 2 },
  { prompt: "하루", choices: ["a day", "a month", "a week", "a year"], answerIndex: 0 },
];

const item = (index: number) => screen.getByTestId(choiceItemId(index));
const prompt = () => screen.getByTestId("word-choice-screen-prompt");

function mount() {
  render(<WordChoiceActivity questions={questions} onExit={() => {}} onFinish={() => {}} />);
}

test("[WA1] 오답 — 고른 보기는 incorrect, 정답 보기는 correct이고 나머지는 판정이 없다", () => {
  mount();
  fireEvent.tap(item(1), {});

  expectChoiceResult(item(1), "incorrect");
  expectChoiceResult(item(2), "correct");
  expectChoiceResult(item(0), "none");
  expectChoiceResult(item(3), "none");
});

test("[WA2] 오답 — 정답 보기는 「correct answer」로 낭독되고, 고른 보기는 incorrect다", () => {
  mount();
  fireEvent.tap(item(1), {});

  expect(item(2).getAttribute("accessibility-label")).toMatch(/, correct answer$/);
  expect(item(1).getAttribute("accessibility-label")).toMatch(/, incorrect$/);
  expect(item(0).getAttribute("accessibility-label")).not.toMatch(/correct/);
});

test("[WA3] 오답 — 넘김 층 없이 아래 Continue가 서고, 기다려도 넘어가지 않으며, 누르면 다음 문항이다", () => {
  mount();
  fireEvent.tap(item(1), {});

  expect(screen.queryByTestId("learning-shell-advance")).toBeNull();
  expect(screen.getByTestId("learning-shell-action")).toHaveTextContent("Continue");
  act(() => {
    vi.advanceTimersByTime(30_000);
  });
  expect(prompt()).toHaveTextContent("일주일");

  fireEvent.tap(screen.getByTestId("learning-shell-action"), {});
  act(() => {
    vi.advanceTimersByTime(0);
  });
  expect(prompt()).toHaveTextContent("하루");
});

test("[WA4] 정답 — 지금처럼 넘김 층이 서고 아래 버튼 없이 저절로 넘어간다", () => {
  mount();
  fireEvent.tap(item(2), {});

  expectChoiceResult(item(2), "correct");
  expect(screen.getByTestId("learning-shell-advance")).toBeInTheDocument();
  expect(screen.queryByTestId("learning-shell-action")).toBeNull();
  act(() => {
    vi.advanceTimersByTime(2500);
  });
  expect(prompt()).toHaveTextContent("하루");
});
