import { afterEach, expect, test, vi } from "vitest";
import { cleanup, render, screen } from "@lynx-js/react/testing-library";

import { OnboardingQuizCards } from "./OnboardingQuizCards";
import { OnboardingScreen } from "./OnboardingScreen";
import { OnboardingStoryCards } from "./OnboardingStoryCards";

// `ui` 계층(QA-U5): 글자 배율 2.0(Android 최대 · iOS AX2)에서 첫 소개 화면 카드 글자가 겹치던 것. 카드 영역이 고정 높이라
// 둘째 스텝의 겹친 카드(절대 배치 · 고정 높이) 안에서 두 줄로 접힌 표현 · 로마자 · 재생 단추가 서로 덮었고, 첫 스텝 대화
// 카드는 버블을 반쯤 잘랐습니다. 큰 글자(배율 1.5 이상)에서는 카드 영역이 높이 대신 최소 높이를 받아 내용만큼 자라고, 카드가
// 큰 글자 배치를 받는지만 봅니다. 배치 값 자체는 CSS가 지고 `onboarding-large-text.css.unit.test.ts`가 봅니다.

function setGlobalProps(value: unknown): void {
  (lynx as unknown as { __globalProps: unknown }).__globalProps = value;
}

afterEach(() => {
  cleanup();
  setGlobalProps(undefined);
});

const classesOf = (testId: string): string[] =>
  (screen.getByTestId(testId).getAttribute("class") ?? "").split(" ");
const stageStyle = (): string =>
  screen.getByTestId("onboarding-screen-stage").getAttribute("style") ?? "";
const stackCardClasses = (): string[] =>
  Array.from(screen.getByTestId("onboarding-screen-stack").children).map(
    (card) => card.getAttribute("class") ?? "",
  );

test.each([[1.5], [2]])(
  "OB-L1. 배율 %s이면 화면이 큰 글자 배치이고 카드 영역은 높이가 아니라 최소 높이다",
  (fontScale) => {
    setGlobalProps({ fontScale });
    render(<OnboardingScreen onComplete={vi.fn()} />);
    expect(classesOf("onboarding-screen")).toEqual([
      "onboarding-screen",
      "onboarding-screen-large",
    ]);
    expect(stageStyle()).toMatch(/min-height:\s*400px/);
    expect(stageStyle()).not.toMatch(/(^|[;\s])height:/);
  },
);

test.each([
  ["배율 1.3", { fontScale: 1.3 }],
  ["배율을 모르면", undefined],
])("OB-L2. %s이면 지금 배치 그대로다(고정 높이 400)", (_label, globalProps) => {
  setGlobalProps(globalProps);
  render(<OnboardingScreen onComplete={vi.fn()} />);
  expect(classesOf("onboarding-screen")).toEqual(["onboarding-screen"]);
  expect(stageStyle()).toMatch(/(^|[;\s])height:\s*400px/);
  expect(stageStyle()).not.toMatch(/min-height/);
});

test("OB-L3. 배율 2이면 대화 카드가 버블을 자르지 않고 자라는 배치다", () => {
  setGlobalProps({ fontScale: 2 });
  render(<OnboardingStoryCards />);
  expect(classesOf("onboarding-screen-chat")).toEqual([
    "onboarding-screen-card-slot",
    "onboarding-screen-chat-grow",
  ]);
});

test("OB-L4. 배율 2이면 겹친 카드 묶음이 앞 카드를 흐름에 두고 뒤 카드만 띄운다", () => {
  setGlobalProps({ fontScale: 2 });
  render(<OnboardingQuizCards />);
  expect(classesOf("onboarding-screen-stack")).toEqual([
    "onboarding-screen-stack",
    "onboarding-screen-stack-grow",
  ]);
  expect(stackCardClasses()).toEqual([
    "onboarding-screen-stack-card-grow onboarding-screen-stack-card-grow-back",
    "onboarding-screen-stack-card-grow onboarding-screen-stack-card-grow-middle",
    "onboarding-screen-stack-card-grow onboarding-screen-stack-card-grow-front",
  ]);
});

test("OB-L5. 배율을 모르면 대화 카드 · 겹친 카드 묶음은 지금 배치다", () => {
  render(<OnboardingStoryCards />);
  expect(classesOf("onboarding-screen-chat")).toEqual([
    "onboarding-screen-card-slot",
    "onboarding-screen-chat",
  ]);
  cleanup();
  render(<OnboardingQuizCards />);
  expect(classesOf("onboarding-screen-stack")).toEqual(["onboarding-screen-stack"]);
  expect(stackCardClasses()).toEqual([
    "onboarding-screen-stack-card onboarding-screen-stack-card-back",
    "onboarding-screen-stack-card onboarding-screen-stack-card-middle",
    "onboarding-screen-stack-card onboarding-screen-stack-card-front",
  ]);
});
