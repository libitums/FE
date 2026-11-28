// 앱이 앞으로 올 때 서버 지갑을 다시 읽는 한 자리입니다(QA I2-1) — 다른 기기에서 쓴 엽전 · 체험이 켜 둔 앱에 서게.
// 서버 대화 출처가 서 있으면 그 출처가 잔액 · 체험 남은 수를 함께 읽고, 아직 없으면(메신저를 열기 전) 잔액만 읽어 머리 칩에 알립니다.
// 로그인이 없으면 요청하지 않습니다(토큰 없음 → 읽지 않음). background 스레드에서만 부릅니다.

import { plansClient } from "../lib/plans-api";
import type { ChatSource } from "../screens/messenger-chat/chat-source.contract";
import { reportServerBalance } from "./server-balance-report";

export function refreshForegroundWallet(source: ChatSource | null): void {
  "background only";
  const refreshWallet = source?.server?.refreshWallet;
  if (refreshWallet !== undefined) {
    refreshWallet();
    return;
  }
  void plansClient()
    .balance()
    .then((balance) => {
      if (balance !== null) reportServerBalance(balance);
    })
    .catch(() => undefined);
}
