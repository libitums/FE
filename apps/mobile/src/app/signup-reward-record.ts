// 가입 보상(ADR-0174)의 판정과 기기 기록입니다. 지급의 정본은 서버 원장(계정당 한 번)이고, 이 기록은 「이 기기에서 이 계정의 지급을
// 이미 물었나」만 적습니다(`shown`은 옛 앱의 모달 기록 — 개정 2026-11-29부터 카드 · 모달이 없어 새 기록은 언제나 참). 판정은 순수,
// 기록은 기기 저장소(계정마다 따로).

import type { AccountState } from "../lib/guest-session";
import type { SignupRewardClaim } from "../lib/signup-reward-api";
import { getItem, isStorageAvailable, setItem } from "../lib/storage";
import { progressUserId } from "./pending-learning-progress";

export const signupRewardStorageKey = (userId: string): string => `libitum.signup-reward.${userId}`;

/** 받은 수(받지 않았으면 0)와 모달을 봤는지(옛 앱 기록 — 새 기록은 언제나 참). */
export type SignupRewardRecord = { readonly amount: number; readonly shown: boolean };

export function signupRewardRecordFrom(raw: string | null): SignupRewardRecord | null {
  if (raw === null || raw.trim() === "") return null;
  try {
    const value = JSON.parse(raw) as Record<string, unknown> | null;
    const amount = value?.amount;
    if (typeof amount !== "number" || !Number.isInteger(amount) || amount < 0) return null;
    return { amount, shown: value?.shown === true };
  } catch {
    return null;
  }
}

/** 지급 응답 뒤의 기록 — 받았든(서버 설정이 아직 100) 아니든 이 기기에서 끝난 것으로 적습니다. 모달은 없습니다(개정 2026-11-29). */
export function signupRewardRecordAfter(claim: SignupRewardClaim): SignupRewardRecord {
  return { amount: Math.max(0, claim.granted), shown: true };
}

/**
 * 엽전 출시 지급 · 모달(ADR-0140)을 미루나 — 로그인했고 이 계정의 가입 보상을 아직 묻지 않았을 때만. 물음이 끝나면(받음 · 지급 0)
 * 받은 몫이 지갑 칩에 들어간 뒤 출시 흐름이 갑니다. 물었는데 실패했으면(기록 없음) 막지 않습니다 — RPC가 없는 서버에서도 출시 모달이 섭니다.
 */
export function signupRewardHoldsLaunch(input: {
  readonly account: AccountState;
  readonly record: SignupRewardRecord | null;
  readonly attempted: boolean;
}): boolean {
  const { account, record, attempted } = input;
  return account === "signed-in" && record === null && !attempted;
}

/** 날기 동안 칩 — 「Got it」 때 값에서 닿은 몫만큼 오릅니다(넘치지 않음). */
export function flightCoinCount(from: number, amount: number, landed: number, of: number): number {
  const share = of <= 0 ? 1 : Math.min(1, Math.max(0, landed / of));
  return from + Math.round(amount * share);
}

export type SignupRewardStore = {
  readonly read: () => SignupRewardRecord | null;
  readonly write: (record: SignupRewardRecord) => void;
};

/** 지금 로그인한 계정의 기록 — background(효과 · 핸들러)에서만 부릅니다. 로그인이 없으면 읽지도 쓰지도 않습니다. */
export const deviceSignupRewardStore: SignupRewardStore = {
  read: () => {
    "background only";
    try {
      const userId = progressUserId();
      return userId !== null && isStorageAvailable()
        ? signupRewardRecordFrom(getItem(signupRewardStorageKey(userId)))
        : null;
    } catch {
      return null;
    }
  },
  write: (record) => {
    "background only";
    try {
      const userId = progressUserId();
      if (userId !== null && isStorageAvailable())
        setItem(signupRewardStorageKey(userId), JSON.stringify(record));
    } catch {
      // 저장 실패가 화면을 막지 않습니다 — 다음 실행에 서버가 already_claimed로 답해 모달은 다시 서지 않습니다.
    }
  },
};
