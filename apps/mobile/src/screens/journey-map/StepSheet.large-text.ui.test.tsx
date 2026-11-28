import { afterEach, expect, test } from "vitest";
import { cleanup, render, screen } from "@lynx-js/react/testing-library";

import { StepSheet } from "./StepSheet";

// `ui` 계층: 큰 글자(배율 1.5 이상)에서 시작 말풍선이 고정 폭(250) 대신 화면 폭을 받는다(QA I5-1 — 좁은 폭에 큰 제목이
// 서너 줄로 접혀 진행 줄과 겹치고 말풍선이 화면 아래로 넘치던 것). 폭 자체는 CSS가 지고, 여기서는 배율에 따라 판이 어느
// 배치를 받는가만 본다.

function setGlobalProps(value: unknown): void {
  (lynx as unknown as { __globalProps: unknown }).__globalProps = value;
}

afterEach(() => {
  cleanup();
  setGlobalProps(undefined);
});

function mount(): void {
  render(
    <StepSheet
      caretOffset={0}
      title="Ordering"
      top={0}
      lessonOrdinal={3}
      completedActivityCount={0}
      totalActivityCount={4}
      onStart={() => {}}
      onClose={() => {}}
    />,
  );
}

const panelClass = (): string => screen.getByTestId("step-sheet-panel").getAttribute("class") ?? "";

test.each([[1.5], [2]])(
  "SL1. 배율 %s이면 판이 넓은 배치(`step-sheet-panel-wide`)다",
  (fontScale) => {
    setGlobalProps({ fontScale });
    mount();
    expect(panelClass().split(" ")).toEqual(["step-sheet-panel", "step-sheet-panel-wide"]);
  },
);

test.each([
  ["배율 1.3", { fontScale: 1.3 }],
  ["배율을 모르면", undefined],
])("SL2. %s이면 고정 폭 그대로다", (_label, globalProps) => {
  setGlobalProps(globalProps);
  mount();
  expect(panelClass()).toBe("step-sheet-panel");
});
