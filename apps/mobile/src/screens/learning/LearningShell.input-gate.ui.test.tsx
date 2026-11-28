import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@lynx-js/react/testing-library";

import { LearningShell } from "./LearningShell";
import type { LearningShellProps } from "./learning-shell-props";
import {
  ADVANCE_TAP_HOLD_MS,
  setLearningInputGateForTests,
  useLearningInputGate,
} from "./learning-input-gate";

// QA I8-1 · F9-1: 답한 뒤 다음 문항이 화면에 설 때까지 셸이 탭을 받지 않는다. 시험 환경은 자물쇠를 기본으로 끄므로
// (`vitest.setup.ts`) 여기서 켭니다.
beforeEach(() => {
  vi.useFakeTimers();
  setLearningInputGateForTests(true);
});

afterEach(() => {
  cleanup();
  setLearningInputGateForTests(false);
  vi.useRealTimers();
});

// 작업 영역 안의 부품이 탭을 받는 순간 자물쇠를 읽는 모습입니다(보기 · 타일과 같은 자리).
function GatedProbe({ onTap }: { readonly onTap: () => void }) {
  const gate = useLearningInputGate();
  return (
    <view
      data-testid="gated-probe"
      bindtap={() => {
        if (gate.open()) onTap();
      }}
    />
  );
}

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

test("[IG1] 답한 직후의 넘김 층 탭은 넘기지 않고, 판정을 읽을 시간이 지난 뒤의 탭은 넘긴다", () => {
  const run = vi.fn<() => void>();
  render(shell({ advance: { label: "Continue", run, delayMs: 2500 } }));

  fireEvent.tap(screen.getByTestId("learning-shell-advance"), {});
  expect(run).not.toHaveBeenCalled();

  act(() => {
    vi.advanceTimersByTime(ADVANCE_TAP_HOLD_MS);
  });
  fireEvent.tap(screen.getByTestId("learning-shell-advance"), {});
  expect(run).toHaveBeenCalledTimes(1);
});

test("[IG2] 층 탭이 막혀도 저절로 넘김은 제시간에 한 번 일어난다", () => {
  const run = vi.fn<() => void>();
  render(shell({ advance: { label: "Continue", run, delayMs: 2500 } }));

  fireEvent.tap(screen.getByTestId("learning-shell-advance"), {});
  act(() => {
    vi.advanceTimersByTime(2500);
  });
  expect(run).toHaveBeenCalledTimes(1);
});

test("[IG3] 새 문항이 들어오는 동안 작업 영역의 탭과 아래 버튼은 받지 않고, 전환이 끝나면 받는다", () => {
  const probe = vi.fn<() => void>();
  const action = vi.fn<() => void>();
  const view = render(
    shell({
      questionIndex: 0,
      workspace: <GatedProbe onTap={probe} />,
      actionLabel: "Check",
      onAction: action,
    }),
  );

  view.rerender(
    shell({
      questionIndex: 1,
      workspace: <GatedProbe onTap={probe} />,
      actionLabel: "Check",
      onAction: action,
    }),
  );

  // 백그라운드가 새 문항으로 바뀐 그 렌더부터 닫혀 있습니다 — 화면이 따라오기 전의 탭이 새 문항에 닿지 않습니다.
  fireEvent.tap(screen.getByTestId("gated-probe"), {});
  fireEvent.tap(screen.getByTestId("learning-shell-action"), {});
  expect(probe).not.toHaveBeenCalled();
  expect(action).not.toHaveBeenCalled();

  act(() => {
    vi.advanceTimersByTime(0);
  });
  act(() => {
    vi.advanceTimersByTime(300);
  });
  fireEvent.tap(screen.getByTestId("gated-probe"), {});
  fireEvent.tap(screen.getByTestId("learning-shell-action"), {});
  expect(probe).toHaveBeenCalledTimes(1);
  expect(action).toHaveBeenCalledTimes(1);
});

test("[IG4] 레슨 중간 활동으로 마운트된 첫 문항도 전환이 끝난 뒤에 탭을 받는다", () => {
  const probe = vi.fn<() => void>();
  render(shell({ questionIndex: 3, workspace: <GatedProbe onTap={probe} /> }));

  fireEvent.tap(screen.getByTestId("gated-probe"), {});
  expect(probe).not.toHaveBeenCalled();

  act(() => {
    vi.advanceTimersByTime(0);
  });
  act(() => {
    vi.advanceTimersByTime(300);
  });
  fireEvent.tap(screen.getByTestId("gated-probe"), {});
  expect(probe).toHaveBeenCalledTimes(1);
});

test("[IG5] 자물쇠를 끈 시험 환경에서는 곧바로 받는다", () => {
  setLearningInputGateForTests(false);
  const run = vi.fn<() => void>();
  const probe = vi.fn<() => void>();
  render(
    shell({
      questionIndex: 2,
      workspace: <GatedProbe onTap={probe} />,
      advance: { label: "Continue", run, delayMs: 2500 },
    }),
  );

  fireEvent.tap(screen.getByTestId("gated-probe"), {});
  fireEvent.tap(screen.getByTestId("learning-shell-advance"), {});
  expect(probe).toHaveBeenCalledTimes(1);
  expect(run).toHaveBeenCalledTimes(1);
});
