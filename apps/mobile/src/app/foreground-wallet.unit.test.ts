import { beforeEach, expect, test, vi } from "vitest";

import type { ChatSource } from "../screens/messenger-chat/chat-source.contract";
import { refreshForegroundWallet } from "./foreground-wallet";

// `unit` 계층(FW-U1 · FW-U2, QA I2-1): 앱이 앞으로 오면 서버 지갑을 다시 읽는다. 서버 출처가 서 있으면 그 출처가 잔액 · 체험을
// 함께 읽고(한 번), 없으면 잔액만 읽어 머리 칩에 알린다. 못 읽으면(로그인 없음 · 실패) 알리지 않는다.

const balance = vi.fn<() => Promise<number | null>>();
vi.mock("../lib/plans-api", () => ({ plansClient: () => ({ balance: () => balance() }) }));
const reportServerBalance = vi.fn<(value: number) => void>();
vi.mock("./server-balance-report", () => ({
  reportServerBalance: (value: number) => reportServerBalance(value),
}));

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
const sourceWith = (server: unknown) => ({ server }) as unknown as ChatSource;

beforeEach(() => {
  vi.clearAllMocks();
});

test("FW-U1 서버 출처가 있으면 그 출처의 지갑 다시 읽기만 부른다", async () => {
  const refreshWallet = vi.fn<() => void>();
  refreshForegroundWallet(sourceWith({ refreshWallet }));
  await flush();
  expect(refreshWallet).toHaveBeenCalledTimes(1);
  expect(balance).not.toHaveBeenCalled();
});

test("FW-U2 서버 출처가 없으면 잔액을 읽어 머리 칩에 알리고, 못 읽으면 알리지 않는다", async () => {
  balance.mockResolvedValueOnce(42).mockResolvedValueOnce(null);
  refreshForegroundWallet(null);
  await flush();
  refreshForegroundWallet(sourceWith(null));
  await flush();
  expect(balance).toHaveBeenCalledTimes(2);
  expect(reportServerBalance.mock.calls).toEqual([[42]]);
});
