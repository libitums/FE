import { afterEach, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@lynx-js/react/testing-library";

import { createFeedbackDraftStore } from "./feedback-draft";
import { FeedbackScreen } from "./FeedbackScreen";

vi.mock("../../lib/accessibility", () => ({ announce: vi.fn() }));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

// `ui` 계층(QA I6-3): 쓰던 글 · 별점이 화면을 나갔다 와도 남고, 키보드가 서면 그 높이만큼 스크롤 아래를 비웁니다.

function inputEvent(name: "input" | "keyboardheightchange", detail: object): void {
  const input = screen.getByTestId("ui-lynx-text-field-input");
  const EventConstructor = input.ownerDocument.defaultView!.CustomEvent;
  const ref = lynx.createSelectorQuery().select('[data-testid="ui-lynx-text-field-input"]');
  fireEvent(ref as unknown as Element, new EventConstructor(`bindEvent:${name}`, { detail }));
}

function sendButton(): HTMLElement {
  return within(screen.getByTestId("feedback-screen-send")).getByTestId("ui-lynx-button");
}

async function flush(): Promise<void> {
  await act(async () => {
    await Promise.resolve();
  });
}

test("[FDU1] 남은 초안이 있으면 별점과 글이 그대로 서고 그대로 보낼 수 있다", async () => {
  const draft = createFeedbackDraftStore();
  draft.write({ rating: 4, message: "More lessons please" });
  const onSubmit = vi.fn(async () => true);
  render(<FeedbackScreen onSubmit={onSubmit} onExit={vi.fn()} draft={draft} />);

  expect(screen.getByTestId("ui-lynx-option-selector-item-4")).toHaveAttribute(
    "data-selected",
    "true",
  );
  expect(screen.getByTestId("ui-lynx-text-field-input")).toHaveAttribute(
    "default-value",
    "More lessons please",
  );
  fireEvent.tap(sendButton(), {});
  await flush();
  expect(onSubmit).toHaveBeenCalledWith(4, "More lessons please");
});

test("[FDU2] 고른 별점 · 쓴 글은 바로 초안에 남고, 나갔다 다시 열면 이어 쓴다", () => {
  const draft = createFeedbackDraftStore();
  render(<FeedbackScreen onSubmit={vi.fn(async () => true)} onExit={vi.fn()} draft={draft} />);
  fireEvent.tap(screen.getByTestId("ui-lynx-option-selector-item-2"), {});
  inputEvent("input", { value: "Audio is too quiet" });
  expect(draft.read()).toEqual({ rating: 2, message: "Audio is too quiet" });

  cleanup();
  render(<FeedbackScreen onSubmit={vi.fn(async () => true)} onExit={vi.fn()} draft={draft} />);
  expect(screen.getByTestId("ui-lynx-option-selector-item-2")).toHaveAttribute(
    "data-selected",
    "true",
  );
  expect(screen.getByTestId("ui-lynx-text-field-input")).toHaveAttribute(
    "default-value",
    "Audio is too quiet",
  );
});

test("[FDU3] 보내기에 성공하면 초안을 비우고, 실패하면 남긴다", async () => {
  const draft = createFeedbackDraftStore();
  draft.write({ rating: 3, message: "x" });
  const failing = vi.fn(async () => false);
  render(<FeedbackScreen onSubmit={failing} onExit={vi.fn()} draft={draft} />);
  fireEvent.tap(sendButton(), {});
  await flush();
  expect(draft.read()).toEqual({ rating: 3, message: "x" });

  cleanup();
  render(<FeedbackScreen onSubmit={vi.fn(async () => true)} onExit={vi.fn()} draft={draft} />);
  fireEvent.tap(sendButton(), {});
  await flush();
  expect(draft.read()).toEqual({ rating: null, message: "" });
});

test("[FKU1] 키보드가 서면 스크롤 아래에 키보드 자리가 서고, 내려가면 거둔다", () => {
  render(<FeedbackScreen onSubmit={vi.fn(async () => true)} onExit={vi.fn()} bottomInset={34} />);
  expect(screen.queryByTestId("feedback-screen-keyboard")).toBeNull();

  inputEvent("keyboardheightchange", { height: 336 });
  const space = screen.getByTestId("feedback-screen-keyboard");
  expect(space).toHaveStyle({ height: "262px" });
  const scroll = screen.getByTestId("feedback-screen-scroll");
  // 스크롤 안이 아니라 스크롤 뒤(루트 흐름)에 섭니다 — 스크롤을 줄여야 Send가 키보드 위에 섭니다.
  expect(scroll.contains(space)).toBe(false);
  expect(scroll.parentElement!.contains(space)).toBe(true);
  expect(scroll.compareDocumentPosition(space) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

  inputEvent("keyboardheightchange", { height: 0 });
  expect(screen.queryByTestId("feedback-screen-keyboard")).toBeNull();
});
