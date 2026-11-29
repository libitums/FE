import { afterEach, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@lynx-js/react/testing-library";

import { WordbookScreen } from "./WordbookScreen";
import { wordbookTestIds as ids } from "./wordbook.contract";
import { sampleEntries, wordbookEntry } from "./wordbook.test-support";

// `ui` 계층: My words 검색(ADR-0214 D4 — 문항에서 만난 낱말까지 넣어 300개 가까이 되는 단어장) · 뜻이 빈 줄.

afterEach(() => {
  cleanup();
});

function mount(entries = sampleEntries) {
  render(
    <WordbookScreen
      entries={entries}
      dueCount={1}
      sound={{ sourceOf: (e) => `src:${e.roman}`, play: vi.fn() }}
      onOpenWord={vi.fn()}
      onReview={vi.fn()}
      onToggleStar={vi.fn()}
      onFilterChange={vi.fn()}
    />,
  );
}

function type(value: string): void {
  const target = screen.getByTestId(ids.search);
  const EventConstructor = target.ownerDocument.defaultView?.CustomEvent;
  if (EventConstructor === undefined) throw new Error("CustomEvent is unavailable");
  const ref = lynx.createSelectorQuery().select(`[data-testid="${ids.search}"]`);
  fireEvent(
    ref as unknown as Element,
    new EventConstructor("bindEvent:input", { detail: { value } }),
  );
}

const rows = () =>
  screen.queryAllByTestId(/^wordbook-row-\d+$/).map((row) => row.textContent ?? "");

test("WSR1. 검색 칸 — 이름은 「Search words」, 한국어 · 로마자 · 뜻(대소문자 무시)으로 거른다", () => {
  mount();
  expect(screen.getByTestId(ids.search)).toHaveAttribute("placeholder", "Search words");
  type("WAT");
  expect(rows()).toHaveLength(1);
  expect(rows()[0]).toContain("물");
  type("juse");
  expect(rows()[0]).toContain("주세요");
  type("감사");
  expect(rows()[0]).toContain("감사합니다");
  type("  ");
  expect(rows()).toHaveLength(4);
});

test("WSR2. 검색은 걸러보기 칩 위에 겹친다", () => {
  mount();
  fireEvent.tap(screen.getByTestId(ids.filter("new")), {});
  type("a");
  expect(rows()).toHaveLength(2);
  type("please");
  expect(rows()).toHaveLength(0);
});

test("WSR3. 맞는 낱말이 없으면 안내 · 지우기 단추는 글이 있을 때만, 누르면 전부 다시", () => {
  mount();
  expect(screen.queryByTestId(ids.searchClear)).toBeNull();
  type("zzz");
  expect(screen.getByTestId(ids.searchEmpty).textContent).toContain("No matching words");
  const clear = screen.getByTestId(ids.searchClear);
  expect(clear).toHaveAttribute("accessibility-label", "Clear search");
  fireEvent.tap(clear, {});
  expect(rows()).toHaveLength(4);
  expect(screen.queryByTestId(ids.searchEmpty)).toBeNull();
  expect(screen.queryByTestId(ids.searchClear)).toBeNull();
});

test("WSR4. 단어장이 비면 검색 칸을 두지 않는다", () => {
  mount([]);
  expect(screen.queryByTestId(ids.search)).toBeNull();
});

test("WSR5. 뜻이 빈 줄은 에피소드만 — 앞에 「 · 」가 남지 않는다", () => {
  mount([wordbookEntry("열쇠", "yeolsoe", "", "new")]);
  const row = rows()[0] ?? "";
  expect(row).toContain("Ep 1");
  expect(row).not.toContain(" · Ep 1");
});
