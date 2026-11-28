import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@lynx-js/react/testing-library";

import type { AnswerResult } from "../../lib/answer-result";
import type { ItemAnswerReport } from "../../lib/item-answer";
import { WordChoiceActivity } from "../word-choice/WordChoiceScreen";
import type { WordChoiceQuestion } from "../word-choice/word-choice-questions";
import { ADVANCE_TAP_HOLD_MS, setLearningInputGateForTests } from "./learning-input-gate";

// `integration` 계층(QA I8-1 · F9-1): 실제 활동 · 셸 · 보기 부품을 함께 세우고 보기를 연타합니다. 연타는 한 문항씩만
// 움직이고, 화면에 서지 않은 문항에 답이 들어가 오답으로 세어지는 일(건너뛴 오답)이 0이어야 합니다.

beforeEach(() => {
  vi.useFakeTimers();
  setLearningInputGateForTests(true);
});

afterEach(() => {
  cleanup();
  setLearningInputGateForTests(false);
  vi.useRealTimers();
});

const question = (prompt: string): WordChoiceQuestion => ({
  prompt,
  choices: ["가", "나", "다", "라"],
  answerIndex: 0,
});
const questions = ["하나", "둘", "셋", "넷", "다섯", "여섯"].map(question);

const option = (index: number) =>
  screen.getByTestId(`ui-lynx-option-selector-item-choice-${index}`);
const prompt = () => screen.getByTestId("word-choice-screen-prompt");

function wait(ms: number): void {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

// 손가락이 한 자리에 머문 채 빠르게 누르는 연타입니다. 넘김 층이 서 있으면 층이, 아니면 그 자리의 보기가 탭을 받습니다.
// 정답 보기(0)를 누릅니다 — 오답은 넘김 층 없이 Continue를 기다리므로(D1-C) 저절로 넘김의 연타는 정답에서만 납니다.
function burst(times: number, gapMs: number): void {
  for (let tap = 0; tap < times; tap += 1) {
    const layer = screen.queryByTestId("learning-shell-advance");
    fireEvent.tap(layer ?? option(0), {});
    wait(gapMs);
  }
}

// 전환(다음 틱 + page 300ms)이 끝나 새 문항이 선 뒤입니다.
function settle(): void {
  wait(0);
  wait(300);
}

function mount() {
  const reports: ItemAnswerReport[] = [];
  const finished: (readonly AnswerResult[])[] = [];
  render(
    <WordChoiceActivity
      questions={questions}
      onExit={() => {}}
      onFinish={(results) => finished.push(results)}
      onItemAnswered={(report) => reports.push(report)}
    />,
  );
  return { reports, finished };
}

test("[TG1] 문항 2에서 보기를 4번 연타해도 문항 2에만 답이 들어가고, 다음 문항은 저절로 넘어간 뒤 비어 있다", () => {
  const { reports } = mount();
  fireEvent.tap(option(0), {});
  wait(2500);
  settle();
  expect(prompt()).toHaveTextContent("둘");

  burst(4, 120);

  expect(prompt()).toHaveTextContent("둘");
  expect(reports.map((report) => report.questionIndex)).toEqual([0, 1]);

  wait(2500);
  settle();
  expect(prompt()).toHaveTextContent("셋");
  expect(reports.map((report) => report.questionIndex)).toEqual([0, 1]);
});

test("[TG2] 연타를 6번 · 넘김 층을 앞당겨도 한 번에 한 문항씩만 움직이고, 서지 않은 문항의 오답 기록이 0이다", () => {
  const { reports, finished } = mount();

  for (let index = 0; index < questions.length; index += 1) {
    expect(prompt()).toHaveTextContent(questions[index]?.prompt ?? "");
    // 보이는 문항에서 시작하는 연타 — 첫 탭이 답하고, 나머지는 판정을 읽기 전 · 새 문항이 서기 전에 닿습니다.
    burst(6, 100);
    // 판정을 본 뒤 층을 눌러 앞당깁니다.
    wait(ADVANCE_TAP_HOLD_MS);
    const layer = screen.queryByTestId("learning-shell-advance");
    if (layer !== null) fireEvent.tap(layer, {});
    settle();
  }

  // 문항마다 정확히 한 번, 그 문항이 서 있을 때 답했습니다.
  expect(reports.map((report) => report.questionIndex)).toEqual([0, 1, 2, 3, 4, 5]);
  fireEvent.tap(screen.getByTestId("learning-shell-action"), {});
  expect(finished).toHaveLength(1);
  expect(finished[0]).toHaveLength(questions.length);
});
