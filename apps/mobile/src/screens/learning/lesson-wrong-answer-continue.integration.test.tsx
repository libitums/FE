import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@lynx-js/react/testing-library";

import type { AnswerResult } from "../../lib/answer-result";
import type { ItemAnswerReport } from "../../lib/item-answer";
import { initialSessionOptions } from "../../lib/session-options";
import { choiceItemId, expectChoiceResult } from "../../components/question-options.test-support";
import { ListeningActivity } from "../listening/ListeningScreen";
import { questionsForStep } from "../listening/listening-steps.test-support";
import { WordChoiceActivity } from "../word-choice/WordChoiceScreen";
import type { WordChoiceQuestion } from "../word-choice/word-choice-questions";
import { setLearningInputGateForTests } from "./learning-input-gate";

// `integration` 계층(D1-C 2026-11-28): 실제 활동 · 셸 · 보기 부품 · 입력 자물쇠를 함께 세웁니다. 오답 → 정답 보기 표시 →
// Continue 전에는 저절로 넘기지 않음 → Continue → 다음 문항. Continue도 셸의 자물쇠(#712)를 읽어 새 문항이 서기 전의 탭과
// 연타가 문항을 건너뛰지 않습니다.

beforeEach(() => {
  vi.useFakeTimers();
  setLearningInputGateForTests(true);
});

afterEach(() => {
  cleanup();
  setLearningInputGateForTests(false);
  vi.useRealTimers();
});

function wait(ms: number): void {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

// 전환(다음 틱 + page 300ms)이 끝나 새 문항이 선 뒤입니다.
function settle(): void {
  wait(0);
  wait(300);
}

const item = (index: number) => screen.getByTestId(choiceItemId(index));
const continueButton = () => screen.getByTestId("learning-shell-action");

const wordQuestions: readonly WordChoiceQuestion[] = [
  { prompt: "일주일", choices: ["a day", "a month", "a week", "a year"], answerIndex: 2 },
  { prompt: "하루", choices: ["a day", "a month", "a week", "a year"], answerIndex: 0 },
  { prompt: "한 달", choices: ["a day", "a month", "a week", "a year"], answerIndex: 1 },
];

test("[WC1] 뜻 고르기 — 오답이면 정답이 보이고, Continue 전에는 넘어가지 않으며, Continue 연타는 한 문항만 넘긴다", () => {
  const reports: ItemAnswerReport[] = [];
  const finished: (readonly AnswerResult[])[] = [];
  render(
    <WordChoiceActivity
      questions={wordQuestions}
      onExit={() => {}}
      onFinish={(results) => finished.push(results)}
      onItemAnswered={(report) => reports.push(report)}
    />,
  );
  const prompt = () => screen.getByTestId("word-choice-screen-prompt");

  fireEvent.tap(item(1), {});
  expectChoiceResult(item(1), "incorrect");
  expectChoiceResult(item(2), "correct");
  expect(screen.queryByTestId("learning-shell-advance")).toBeNull();

  // 예전 저절로 넘김(2.5초)을 한참 넘겨도 그대로입니다. 보기를 다시 눌러도 판정이 바뀌지 않습니다.
  wait(20_000);
  fireEvent.tap(item(2), {});
  expect(prompt()).toHaveTextContent("일주일");
  expect(reports.map((report) => report.questionIndex)).toEqual([0]);

  // Continue를 연타 — 메인 스레드가 아직 그린 같은 단추에 탭이 잇달아 닿아도 첫 탭만 넘깁니다. 새 문항이 서는 동안
  // 그 자리(보기)에 닿는 탭은 자물쇠가 삼킵니다.
  const pressed = continueButton();
  fireEvent.tap(pressed, {});
  fireEvent.tap(pressed, {});
  wait(0);
  fireEvent.tap(item(1), {});
  settle();
  expect(prompt()).toHaveTextContent("하루");

  // 다음 문항은 비어 있고, 맞히면 지금처럼 저절로 넘어갑니다.
  expectChoiceResult(item(0), "none");
  fireEvent.tap(item(0), {});
  expect(screen.queryByTestId("learning-shell-action")).toBeNull();
  wait(2500);
  settle();
  expect(prompt()).toHaveTextContent("한 달");
  expect(reports.map((report) => report.outcome)).toEqual(["incorrect", "correct"]);
});

test("[WC2] 듣기 — 오답이면 정답이 보이고, Continue를 눌러야 다음 문항이다", () => {
  const questions = questionsForStep("ordering");
  const first = questions[0];
  if (first === undefined) throw new Error("ordering 문항이 모자란다");
  const wrong = first.answerIndex === 0 ? 1 : 0;
  render(
    <ListeningActivity
      questions={questions}
      onExit={() => {}}
      onFinish={() => {}}
      sessionOptions={initialSessionOptions}
    />,
  );
  const session = () => screen.getByTestId("learning-shell-session").textContent;
  const before = session();

  fireEvent.tap(item(wrong), {});
  expectChoiceResult(item(first.answerIndex), "correct");
  wait(20_000);
  expect(session()).toBe(before);

  fireEvent.tap(continueButton(), {});
  settle();
  expect(session()).not.toBe(before);
  expectChoiceResult(item(0), "none");
});
