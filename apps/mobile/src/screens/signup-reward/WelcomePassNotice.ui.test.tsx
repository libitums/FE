import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@lynx-js/react/testing-library";

import { backHandlers } from "../../lib/back-handler";
import { signupRewardTestIds as ids } from "./signup-reward.contract";
import { WelcomePassNotice } from "./WelcomePassNotice";

// `ui` 계층(WN-UI1 ~ UI3, ADR-0186 개정 5): 튜토리얼을 끝낸 뒤 첫날 무제한 1시간이 시작됐다는 짧은 안내 — 보상 모달의 무제한 티켓 판
// (푸시 보상과 같은 틀 · 무대)에 있던 문구만 꽂는다. 새 문구 없음.

const tapGotIt = () =>
  act(() => {
    fireEvent.tap(within(screen.getByTestId(ids.gotIt)).getByText(/./), {});
  });

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  cleanup();
  while (backHandlers.runTop()) {
    /* 남은 등록 비움 */
  }
  vi.useRealTimers();
});

test("WN-UI1 WELCOME GIFT · Your gift is here! · 1h · 끝 시각 문장, 티켓 무대이고 엽전은 없다", () => {
  render(
    <WelcomePassNotice end={{ day: "today", hours: 21, minutes: 41 }} onDone={() => undefined} />,
  );
  const modal = screen.getByTestId(ids.modal);
  expect(modal.textContent).toContain("WELCOME GIFT");
  expect(modal.textContent).toContain("Your gift is here!");
  expect(screen.getByTestId(ids.amount).textContent).toBe("1h");
  expect(modal.textContent).toContain("Every lesson is free until today, 9:41 PM.");
  expect(screen.getByTestId(ids.ticketStage)).toBeInTheDocument();
  expect(modal.querySelector('[accessibility-label="Unlimited tickets, 1h"]')).not.toBeNull();
  expect(modal.textContent).not.toContain("Yeopjeon");
});

test("WN-UI2 끝 시각을 모르면(시계를 되돌림) 보조문은 「Start any lesson without a ticket.」", () => {
  render(<WelcomePassNotice end={null} onDone={() => undefined} />);
  expect(screen.getByTestId(ids.modal).textContent).toContain("Start any lesson without a ticket.");
});

test("WN-UI3 Got it(또는 뒤로)이면 날지 않고 곧바로 닫힌다", () => {
  const onDone = vi.fn<() => void>();
  render(<WelcomePassNotice end={{ day: "tomorrow", hours: 0, minutes: 30 }} onDone={onDone} />);
  tapGotIt();
  act(() => {
    vi.advanceTimersByTime(0);
  });
  expect(onDone).toHaveBeenCalledTimes(1);
});
