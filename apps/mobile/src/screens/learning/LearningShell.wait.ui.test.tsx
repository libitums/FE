import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@lynx-js/react/testing-library";

import { LearningShell } from "./LearningShell";
import type { LearningShellProps } from "./learning-shell-props";

// `ui` 계층(D1-C 2026-11-28): 넘김 걸음이 `delayMs: null`이면 저절로 넘기지 않고 넘김 층도 세우지 않습니다. 아래 주 버튼
// 「Continue」가 그 걸음을 한 번만 밟고, 스크린리더 초점이 그 버튼으로 갑니다.

const focused = vi.hoisted(() => [] as string[]);
vi.mock("../../lib/accessibility", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../lib/accessibility")>()),
  focusAccessibilityElement: (id: string) => focused.push(id),
}));

beforeEach(() => {
  vi.useFakeTimers();
  focused.length = 0;
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function shell(props: Partial<LearningShellProps>) {
  return (
    <LearningShell
      form="word-choice"
      questionIndex={0}
      questionCount={4}
      instruction="고르세요"
      onExit={() => {}}
      card={<text>카드</text>}
      {...props}
    />
  );
}

test("[SW1] 기다리는 걸음은 넘김 층 없이 아래 Continue로 서고, 오래 기다려도 저절로 넘기지 않는다", () => {
  const run = vi.fn<() => void>();
  render(shell({ advance: { label: "Continue", run, delayMs: null } }));

  expect(screen.queryByTestId("learning-shell-advance")).toBeNull();
  const action = screen.getByTestId("learning-shell-action");
  expect(action).toHaveTextContent("Continue");
  expect(action).toHaveAttribute("accessibility-traits", "button");
  expect(action).toHaveAttribute("id", "learning-shell-action");

  act(() => {
    vi.advanceTimersByTime(60_000);
  });
  expect(run).not.toHaveBeenCalled();
});

test("[SW2] Continue를 연타해도 걸음은 한 번만 밟힌다", () => {
  const run = vi.fn<() => void>();
  render(shell({ advance: { label: "Continue", run, delayMs: null } }));

  fireEvent.tap(screen.getByTestId("learning-shell-action"), {});
  fireEvent.tap(screen.getByTestId("learning-shell-action"), {});
  expect(run).toHaveBeenCalledTimes(1);
});

test("[SW3] 기다리는 걸음이 서면 다음 프레임에 스크린리더 초점이 Continue로 간다 — 저절로 넘기는 걸음은 옮기지 않는다", () => {
  const view = render(shell({ advance: { label: "Continue", run: () => {}, delayMs: 2500 } }));
  act(() => {
    vi.advanceTimersByTime(100);
  });
  expect(focused).toEqual([]);

  view.rerender(shell({ advance: { label: "Continue", run: () => {}, delayMs: null } }));
  act(() => {
    vi.advanceTimersByTime(100);
  });
  expect(focused).toEqual(["learning-shell-action"]);
});

test("[SW4] 기다리는 동안 걸음 객체가 새로 와도 초점을 다시 당기지 않는다", () => {
  const view = render(shell({ advance: { label: "Continue", run: () => {}, delayMs: null } }));
  act(() => {
    vi.advanceTimersByTime(100);
  });
  view.rerender(shell({ advance: { label: "Continue", run: () => {}, delayMs: null } }));
  act(() => {
    vi.advanceTimersByTime(100);
  });
  expect(focused).toEqual(["learning-shell-action"]);
});
