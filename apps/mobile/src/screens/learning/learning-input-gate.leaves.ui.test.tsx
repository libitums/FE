import { afterEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@lynx-js/react/testing-library";
import type { ReactNode } from "@lynx-js/react";

import { LearningInputGateContext } from "./learning-input-gate";
import { QuestionOptions } from "../../components/QuestionOptions";
import { SyllableTile } from "../syllable-build/SyllableTile";
import { PairMatchTile } from "../pair-match/PairMatchTile";
import { SentenceOrderChip } from "../sentence-order/SentenceOrderChip";
import { SentenceOrderDialogueChip } from "../sentence-order/SentenceOrderDialogueChip";
import { SentenceOrderAction } from "../sentence-order/SentenceOrderAction";

// QA I8-1 · F9-1: 모든 문항 유형의 탭 자리(뜻 고르기 · 그림 · 듣기 보기, 음절 타일, 짝 맞추기 타일, 순서 조각, 순서의
// Check)가 셸의 자물쇠를 읽습니다. 닫혀 있으면 탭이 판정 · 배치로 이어지지 않고, 열려 있으면 그대로입니다.

afterEach(cleanup);

function gated(open: boolean, children: ReactNode) {
  return (
    <LearningInputGateContext.Provider value={{ open: () => open }}>
      {children}
    </LearningInputGateContext.Provider>
  );
}

type Leaf = {
  readonly name: string;
  readonly mount: (onTap: () => void) => ReactNode;
  readonly target: () => HTMLElement;
};

const leaves: readonly Leaf[] = [
  {
    name: "문항 보기(뜻 · 그림 · 듣기)",
    mount: (onTap) => (
      <QuestionOptions
        testId="options"
        groupLabel="고르세요"
        options={[{ text: "가" }, { text: "나" }]}
        accessibilityLabels={["가", "나"]}
        layout="stack"
        density="regular"
        state={{ kind: "open" }}
        onSelect={onTap}
      />
    ),
    target: () => screen.getByTestId("ui-lynx-option-selector-item-choice-1"),
  },
  {
    name: "음절 타일",
    mount: (onTap) => (
      <SyllableTile index={0} text="가" placedOrdinal={null} interaction="tappable" onTap={onTap} />
    ),
    target: () => screen.getByTestId("syllable-build-tile-0"),
  },
  {
    name: "짝 맞추기 타일",
    mount: (onTap) => (
      <PairMatchTile
        side="word"
        index={0}
        text="가"
        mark="idle"
        pairOrdinal={null}
        partnerText={null}
        result={null}
        interaction="enabled"
        onTap={onTap}
      />
    ),
    target: () => screen.getByTestId("pair-match-word-0"),
  },
  {
    name: "순서 조각",
    mount: (onTap) => <SentenceOrderChip index={0} text="가" placedOrdinal={null} onTap={onTap} />,
    target: () => screen.getByTestId("sentence-order-chip-0"),
  },
  {
    name: "대화 순서 조각",
    mount: (onTap) => (
      <SentenceOrderDialogueChip
        index={0}
        text="가"
        meaning={undefined}
        speaker="me"
        interaction="tappable"
        onTap={onTap}
      />
    ),
    target: () => screen.getByTestId("sentence-order-dialogue-chip-0"),
  },
  {
    name: "순서의 Check",
    mount: (onTap) => <SentenceOrderAction label="Check" check disabled={false} onTap={onTap} />,
    target: () => within(screen.getByTestId("sentence-order-check")).getByTestId("ui-lynx-button"),
  },
];

describe.each(leaves)("[IGL] $name", ({ mount, target }) => {
  test("자물쇠가 닫혀 있으면 탭이 이어지지 않는다", () => {
    const onTap = vi.fn<() => void>();
    render(gated(false, mount(onTap)));
    fireEvent.tap(target(), {});
    expect(onTap).not.toHaveBeenCalled();
  });

  test("자물쇠가 열려 있으면 탭이 그대로 이어진다", () => {
    const onTap = vi.fn<() => void>();
    render(gated(true, mount(onTap)));
    fireEvent.tap(target(), {});
    expect(onTap).toHaveBeenCalledTimes(1);
  });
});
