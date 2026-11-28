import { afterEach, expect, test } from "vitest";
import { cleanup, render, screen } from "@lynx-js/react/testing-library";

import { WordbookScreen } from "./WordbookScreen";
import { wordbookTestIds as ids } from "./wordbook.contract";
import { sampleEntries } from "./wordbook.test-support";

// `ui` 계층: 큰 글자(배율 1.5 이상)에서 단어 줄이 옆으로 늘어선 것을 접어 아래로 쌓는다(QA I5-4 — 칩 · 단추에 폭을 뺏겨
// 한국어가 한 자씩 세로로 접히던 것). 쌓는 모양 자체는 CSS가 지고, 여기서는 배율에 따라 줄이 어느 배치를 받는가만 본다.

function setGlobalProps(value: unknown): void {
  (lynx as unknown as { __globalProps: unknown }).__globalProps = value;
}

afterEach(() => {
  cleanup();
  setGlobalProps(undefined);
});

function mount(): void {
  render(
    <WordbookScreen
      entries={sampleEntries}
      dueCount={1}
      sound={{ sourceOf: () => null, play: () => {} }}
      onOpenWord={() => {}}
      onReview={() => {}}
      onToggleStar={() => {}}
      onFilterChange={() => {}}
    />,
  );
}

/** 줄(`.wordbook-row`)은 재생 단추의 부모입니다. */
const rowClassOf = (index: number): string =>
  screen.getByTestId(ids.rowPlay(index)).parentElement?.getAttribute("class") ?? "";

test.each([[1.5], [2]])(
  "WL1. 배율 %s이면 줄마다 큰 글자 배치(`wordbook-row-large`)다",
  (fontScale) => {
    setGlobalProps({ fontScale });
    mount();
    for (const index of sampleEntries.map((_, i) => i)) {
      expect(rowClassOf(index).split(" ")).toEqual(["wordbook-row", "wordbook-row-large"]);
    }
  },
);

test.each([
  ["배율 1.3", { fontScale: 1.3 }],
  ["배율 1", { fontScale: 1 }],
  ["배율을 모르면", undefined],
])("WL2. %s이면 기본 배치 그대로다", (_label, globalProps) => {
  setGlobalProps(globalProps);
  mount();
  expect(rowClassOf(0)).toBe("wordbook-row");
});
