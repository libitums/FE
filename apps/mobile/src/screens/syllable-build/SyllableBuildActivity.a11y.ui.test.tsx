import { afterEach, expect, test } from "vitest";
import { cleanup, fireEvent, render, screen } from "@lynx-js/react/testing-library";

import { SyllableBuildActivity } from "./SyllableBuildActivity";
import type { SyllableBuildQuestion } from "./syllable-build.contract";

// `ui` 계층(QA F4-7): Lynx Android는 flatten된 view를 접근성 트리에서 지웁니다 — TalkBack이 음절 단추를 잡지
// 못했습니다. 낭독 요소(창고 타일 · 빠진 자리 · 칸 줄)는 flatten false로 남습니다.

const card: SyllableBuildQuestion = {
  meaning: "card",
  tiles: ["현", "드", "카", "찮"],
  tilesSource: ["현", "드", "카", "찮"],
  slotCount: 2,
  answers: ["카드"],
};

afterEach(() => {
  cleanup();
});

test("SB-A11Y1. 창고 타일 · 빠진 자리 · 놓인 타일이 flatten false다", () => {
  render(<SyllableBuildActivity questions={[card]} onExit={() => {}} onFinish={() => {}} />);
  for (const index of [0, 1, 2, 3]) {
    expect(screen.getByTestId(`syllable-build-tile-${index}`)).toHaveAttribute("flatten", "false");
  }
  fireEvent.tap(screen.getByTestId("syllable-build-tile-2"), {});
  expect(screen.getByTestId("syllable-build-tile-2")).toHaveAttribute("flatten", "false");
  expect(screen.getByTestId("syllable-build-bank-slot-2")).toHaveAttribute("flatten", "false");
});

test("SB-A11Y2. 낭독 요소인 칸 줄이 flatten false다", () => {
  render(<SyllableBuildActivity questions={[card]} onExit={() => {}} onFinish={() => {}} />);
  const word = screen.getByTestId("syllable-build-word");
  expect(word).toHaveAttribute("accessibility-element", "true");
  expect(word).toHaveAttribute("flatten", "false");
});
