// 첫날 무제한 티켓 결선 — 회원만(ADR-0186 개정 1). 개정 5: 튜토리얼(u00)을 끝낸 순간부터 1시간. 렌더 뒤마다 세션 · 기기 기록을 다시
// 읽고, 「회원 · 튜토리얼 끝냄 · 생성 48시간 안 · 기록 없음」이면 그 시각을 시작으로 적습니다(`welcomeStartDue`). 옛 앱의 가입 보상 창
// 기록이 있으면 옛 끝(24시간)까지 그대로입니다(이행). `ticketsUnlimited()`의 끝 시각을 맞추고, 머리 칩 · 무제한 모달이 그릴 이용권과
// 시작 안내를 세울 때인지 냅니다. 끝나는 순간 다시 그려 칩이 숫자로 돌아옵니다. 활성 구독이 있으면 칩 · 모달 · 판정 모두 없고,
// 구독 상태를 모르는 동안은 칩을 그리지 않습니다(개정 2).

import { useEffect, useState } from "@lynx-js/react";

import { MAX_TIMER_MS, type SubscriptionState } from "../lib/plan-access";
import { setWelcomeTicketPass } from "../lib/reward-ticket-pass";
import type { UnlimitedPass } from "../lib/unlimited-pass";
import {
  welcomeNoticeDue,
  welcomePassOf,
  welcomeStartDue,
  welcomeTicketUntilMs,
  welcomeWindowOf,
} from "../lib/welcome-pass";
import {
  deviceWelcomePassStore,
  type WelcomePassRead,
  type WelcomePassStore,
} from "./welcome-pass-record";

export type WelcomePass = {
  /** 머리 칩 · 무제한 모달 · 시작 안내가 그릴 이용권 — 없거나 시작 전 · 끝났으면 undefined. */
  readonly pass: UnlimitedPass | undefined;
  /** 튜토리얼 뒤 시작 안내를 세울 때인가(새 규칙으로 시작 · 아직 안 봄 · 이용권이 그려짐). */
  readonly noticeDue: boolean;
  /** 시작 안내를 봤다고 적고 다시 읽습니다 — background(핸들러)에서 부릅니다. */
  readonly markNoticed: () => void;
};

const sameRead = (a: WelcomePassRead | null, b: WelcomePassRead): boolean =>
  a !== null &&
  a.noticed === b.noticed &&
  a.basis.accountCreatedAt === b.basis.accountCreatedAt &&
  a.basis.legacyShownAtMs === b.basis.legacyShownAtMs &&
  a.basis.startedAtMs === b.basis.startedAtMs;

export function useWelcomePass(
  subscription: SubscriptionState,
  tutorialDone: boolean,
  store: WelcomePassStore = deviceWelcomePassStore(),
): WelcomePass {
  const [read, setRead] = useState<WelcomePassRead | null>(null);
  const [, setTick] = useState(0);

  // 저장소는 background에서만 읽습니다. 튜토리얼을 끝낸 첫 렌더에 시작을 적고 다시 읽습니다. 티켓 결선은 이 훅보다 먼저 렌더에서
  // 읽으므로 모듈 값을 맞춘 뒤 다시 그립니다. 구독 중이면 0(개정 2), 모르는 동안은 끝 시각을 두어 티켓을 쓰지 않습니다.
  useEffect(() => {
    let next = store.read();
    if (welcomeStartDue(next.basis, tutorialDone, Date.now())) {
      store.markStarted(Date.now());
      next = store.read();
    }
    setWelcomeTicketPass(welcomeTicketUntilMs(welcomeWindowOf(next.basis), subscription));
    if (!sameRead(read, next)) setRead(next);
  });
  useEffect(() => () => setWelcomeTicketPass(0), []);

  const span = read === null ? null : welcomeWindowOf(read.basis);
  const untilMs = span === null ? 0 : span.endsAtMs;
  useEffect(() => {
    const left = untilMs - Date.now();
    if (left <= 0) return undefined;
    const handle = setTimeout(() => setTick((n) => n + 1), Math.min(left + 1000, MAX_TIMER_MS));
    return () => clearTimeout(handle);
  }, [untilMs]);

  const pass = welcomePassOf(span, Date.now(), subscription);
  return {
    pass,
    noticeDue: read !== null && welcomeNoticeDue(read.basis, read.noticed, pass),
    markNoticed: () => {
      store.markNoticed();
      setTick((n) => n + 1);
    },
  };
}
