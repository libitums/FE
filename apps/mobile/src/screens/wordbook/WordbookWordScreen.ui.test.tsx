import { afterEach, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@lynx-js/react/testing-library";

import type { WordbookEntry } from "../../app/wordbook-entries";
import { WordbookWordScreen } from "./WordbookWordScreen";
import { wordbookTestIds as ids } from "./wordbook.contract";
import { sampleEntries } from "./wordbook.test-support";

// `ui` 계층: 단어 자세히(ADR-0169) — 단어 · 로마자 · Listen/Slow · 뜻 · 이야기 예문 · 처음 본 날 · 맞힌 수 · Practice.

afterEach(() => {
  cleanup();
});

function mount(
  entry: WordbookEntry | null = sampleEntries[2] ?? null,
  exampleSource: string | null = "src:example",
) {
  const play = vi.fn<(source: string, slow: boolean) => void>();
  const onBack = vi.fn();
  const onPractice = vi.fn();
  render(
    <WordbookWordScreen
      entry={entry}
      sound={{ sourceOf: (e) => `src:${e.roman}`, exampleSourceOf: () => exampleSource, play }}
      onBack={onBack}
      onPractice={onPractice}
    />,
  );
  return { play, onBack, onPractice };
}

test("WW1. 단어 · 로마자 · 뜻 · 상태 칩 · 이야기 예문 · 에피소드 · 처음 본 날 · 맞힌 수", () => {
  mount();
  const text = screen.getByTestId(ids.word).textContent ?? "";
  for (const part of [
    "주세요",
    "juseyo",
    "please give",
    "Review",
    "From your story",
    "물 좀 주세요.",
    "Some water, please.",
    "Episode 1 · At the guesthouse",
    "First seen",
    "Nov 18",
    "3 of 5",
  ])
    expect(text).toContain(part);
});

test("WW2. Listen은 보통 · Slow는 느리게", () => {
  const { play } = mount();
  fireEvent.tap(screen.getByTestId(ids.listen), {});
  expect(play).toHaveBeenLastCalledWith("src:juseyo", false);
  fireEvent.tap(screen.getByTestId(ids.slow), {});
  expect(play).toHaveBeenLastCalledWith("src:juseyo", true);
});

test("WW3. 예문이 없으면 예문 상자가 없다", () => {
  mount(sampleEntries[0]);
  expect(screen.getByTestId(ids.word).textContent).not.toContain("From your story");
});

test("WW4. Practice this word · 뒤로", () => {
  const { onPractice, onBack } = mount();
  fireEvent.tap(within(screen.getByTestId(ids.practice)).getByTestId("ui-lynx-button"), {});
  expect(onPractice).toHaveBeenCalledTimes(1);
  fireEvent.tap(within(screen.getByTestId(ids.back)).getByTestId("ui-lynx-round-button"), {});
  expect(onBack).toHaveBeenCalledTimes(1);
});

test("WW5. 카탈로그에서 사라진 단어면 뒤로만", () => {
  const { onBack } = mount(null);
  expect(screen.queryByTestId(ids.practice)).not.toBeInTheDocument();
  fireEvent.tap(within(screen.getByTestId(ids.back)).getByTestId("ui-lynx-round-button"), {});
  expect(onBack).toHaveBeenCalledTimes(1);
});

// ---------------------------------------------------------------- 접근성 감사(ADR-0169 a11y)

test("WW6. Listen · Slow는 flatten false", () => {
  mount();
  expect(screen.getByTestId(ids.listen)).toHaveAttribute("flatten", "false");
  expect(screen.getByTestId(ids.slow)).toHaveAttribute("flatten", "false");
});

test("WW-E1. 예문 영어가 빈 낱말 표 예문은 로마자만 — 끝에 「 · 」가 남지 않는다(ADR-0214 빈 칸)", () => {
  const base = sampleEntries[2] as WordbookEntry;
  mount({ ...base, example: { ko: "열쇠 주세요.", roman: "yeolsoe juseyo.", meaning: "" } });
  const text = screen.getByTestId(ids.word).textContent ?? "";
  expect(text).toContain("yeolsoe juseyo.");
  expect(text).not.toContain("yeolsoe juseyo. ·");
});

// ---------------------------------------------------------------- 예문 듣기(ADR-0214 D4, 사용자 채택 2026-11-29)

test("WW-P1. 예문 옆 「Play example」 — 누르면 예문 소리를 보통 빠르기로, 이름 · flatten false", () => {
  const { play } = mount();
  const button = screen.getByTestId(ids.playExample);
  expect(button).toHaveAttribute("accessibility-label", "Play example");
  expect(button).toHaveAttribute("accessibility-traits", "button");
  expect(button).toHaveAttribute("flatten", "false");
  fireEvent.tap(button, {});
  expect(play).toHaveBeenLastCalledWith("src:example", false);
});

test("WW-P2. 예문 소리가 없으면(음성 정보 파일에 없음) 단추를 두지 않는다 · 예문이 없으면 없다", () => {
  mount(sampleEntries[2], null);
  expect(screen.getByTestId(ids.word).textContent).toContain("물 좀 주세요.");
  expect(screen.queryByTestId(ids.playExample)).not.toBeInTheDocument();
  cleanup();
  mount(sampleEntries[0]);
  expect(screen.queryByTestId(ids.playExample)).not.toBeInTheDocument();
});
