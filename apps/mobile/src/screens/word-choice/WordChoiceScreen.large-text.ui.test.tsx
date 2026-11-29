import { afterEach, expect, test } from "vitest";
import { cleanup, render, screen } from "@lynx-js/react/testing-library";

import { WordChoiceActivity } from "./WordChoiceScreen";
import type { WordChoiceQuestion } from "./word-choice-questions";

// `ui` 계층: 큰 글자(배율 1.5 이상)에서 그림 문항의 그림 틀이 16:9로 낮아진다(QA I5-2 — 그림이 첫 화면을 다 차지해 보기
// 첫 줄이 화면 밖으로 밀렸다). 비율 자체는 CSS가 지고, 여기서는 배율에 따라 틀이 어느 비율 클래스를 받는가만 본다.

function setGlobalProps(value: unknown): void {
  (lynx as unknown as { __globalProps: unknown }).__globalProps = value;
}

afterEach(() => {
  cleanup();
  setGlobalProps(undefined);
});

const pictureQuestion = (choices: WordChoiceQuestion["choices"]): WordChoiceQuestion => ({
  prompt: "water",
  choices,
  answerIndex: 0,
  instruction: "Which word matches the picture?",
  picture: { url: "https://cdn/images/u01-water/s1-05.jpg", answerRomanization: "mul" },
});

function frameClass(choices: WordChoiceQuestion["choices"]): string {
  render(
    <WordChoiceActivity
      questions={[pictureQuestion(choices)]}
      onExit={() => {}}
      onFinish={() => {}}
    />,
  );
  return screen.getByTestId("word-choice-picture-frame").getAttribute("class") ?? "";
}

const four: WordChoiceQuestion["choices"] = ["물", "카드", "현금", "영수증"];
const two: WordChoiceQuestion["choices"] = ["물", "카드"];

test.each([
  ["보기 4개 · 배율 2", four, 2],
  ["보기 2개 · 배율 1.5", two, 1.5],
])("WCL1. %s이면 틀이 16:9다", (_label, choices, fontScale) => {
  setGlobalProps({ fontScale });
  expect(frameClass(choices)).toContain("word-choice-picture-frame-16-9");
});

test.each([
  ["보기 4개 · 배율 1.3", four, { fontScale: 1.3 }, "word-choice-picture-frame-4-3"],
  ["보기 2개 · 배율을 모르면", two, undefined, "word-choice-picture-frame-1-1"],
])("WCL2. %s이면 보기 수대로다", (_label, choices, globalProps, expected) => {
  setGlobalProps(globalProps);
  expect(frameClass(choices)).toContain(expected);
});
