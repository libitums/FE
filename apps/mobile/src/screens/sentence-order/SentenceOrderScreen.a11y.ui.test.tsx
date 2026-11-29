import { afterEach, expect, test } from "vitest";
import { cleanup, fireEvent, render, screen } from "@lynx-js/react/testing-library";

import { SentenceOrderActivity } from "./SentenceOrderScreen";
import type { SentenceOrderQuestion } from "./sentence-order-questions";

// `ui` 계층(QA F7-1): Lynx Android는 flatten된 view를 접근성 트리에서 지웁니다 — TalkBack이 대화 순서 문항의 말풍선 ·
// 조각을 잡지 못했습니다. 낭독 요소(말풍선 칸 · 대화 조각 · 문장 조각)는 flatten false로 남습니다. iOS · vitest는 이
// 차이를 보이지 않으므로 속성을 직접 봅니다.

const turns: SentenceOrderQuestion = {
  prompt: "대화 순서대로 놓으세요.",
  chips: ["며칠 묵으시죠?", "일주일 묵어요.", "여권 여기 있어요."],
  answerOrder: [2, 0, 1],
  instruction: "Put the conversation in order.",
  dialogue: {
    opening: { speaker: "counterpart", text: "네, 여권 좀 보여주세요." },
    speakers: ["me", "counterpart", "me"],
    chipSpeakers: ["counterpart", "me", "me"],
  },
};

const plain: SentenceOrderQuestion = {
  prompt: "Here's my passport.",
  chips: ["있어요.", "여권", "여기"],
  answerOrder: [1, 2, 0],
  instruction: "Build the sentence.",
};

afterEach(() => {
  cleanup();
});

function mount(question: SentenceOrderQuestion): void {
  render(<SentenceOrderActivity questions={[question]} onExit={() => {}} onFinish={() => {}} />);
}

test("SO-A11Y1. 대화 순서 — 말풍선 칸과 창고 조각이 flatten false다", () => {
  mount(turns);
  for (const position of [0, 1, 2, 3]) {
    expect(screen.getByTestId(`sentence-order-dialogue-slot-${position}`)).toHaveAttribute(
      "flatten",
      "false",
    );
  }
  for (const index of [0, 1, 2]) {
    expect(screen.getByTestId(`sentence-order-dialogue-chip-${index}`)).toHaveAttribute(
      "flatten",
      "false",
    );
  }
});

test("SO-A11Y2. 문장 순서 — 창고 조각과 놓인 조각이 flatten false다", () => {
  mount(plain);
  for (const index of [0, 1, 2]) {
    expect(screen.getByTestId(`sentence-order-chip-${index}`)).toHaveAttribute("flatten", "false");
  }
  fireEvent.tap(screen.getByTestId("sentence-order-chip-1"), {});
  expect(screen.getByTestId("sentence-order-chip-1")).toHaveAttribute("flatten", "false");
});
