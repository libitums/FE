import { describe, expect, test } from "vitest";

import { failurePlan, resendOutcomeOf } from "./chat-remote-resend";
import type { TurnOutcome } from "./companion-outcome";

// `unit` 계층(RS-U1 ~ U3): 서버 방 고친 문장 다시 보내기의 결과 · 실패 처리 규칙(ADR-0129 개정 2026-11-30) — 순수.

const ok: TurnOutcome = { kind: "ok" };
const recover: TurnOutcome = { kind: "recover" };
const unsentChecked: TurnOutcome = { kind: "unsent", notice: null, check: true };
const unsentKnown: TurnOutcome = { kind: "unsent", notice: "rate-limited", check: false };
const noCredits: TurnOutcome = { kind: "notice", notice: "no-credits" };
const replyFailed: TurnOutcome = { kind: "notice", notice: "reply-failed" };
const blocked: TurnOutcome = {
  kind: "block",
  block: { kind: "temporarily-blocked", until: 1 },
};

describe("RS-U1 결과 이벤트 값", () => {
  test("서버가 받았으면 sent — 답이 끊겨 채우는 중(recover)도", () => {
    expect(resendOutcomeOf(ok, null)).toBe("sent");
    expect(resendOutcomeOf(recover, null)).toBe("sent");
  });

  test("409 not_latest_message는 not_latest, 엽전 부족은 no_coins", () => {
    expect(resendOutcomeOf(unsentChecked, "not_latest_message")).toBe("not_latest");
    expect(resendOutcomeOf(noCredits, "insufficient_credits")).toBe("no_coins");
  });

  test("받지 못해 Not sent로 남으면 not_sent, 그 밖(막힘 · 답 실패)은 failed", () => {
    expect(resendOutcomeOf(unsentChecked, null)).toBe("not_sent");
    expect(resendOutcomeOf(unsentKnown, "rate_limited")).toBe("not_sent");
    expect(resendOutcomeOf(blocked, "temporarily_blocked")).toBe("failed");
    expect(resendOutcomeOf(replyFailed, null)).toBe("failed");
  });
});

describe("RS-U2 옛 턴 되돌리기", () => {
  test("서버가 받았으면(start) 되돌리지 않는다 — 서버도 옛 턴을 숨겼다", () => {
    expect(failurePlan(ok, null, true).restore).toBe(false);
    expect(failurePlan(recover, null, true).restore).toBe(false);
    expect(failurePlan(replyFailed, null, true).restore).toBe(false);
  });

  test("확실히 못 받았으면(사전 오류 · 엽전 부족 · 막힘) 바로 되돌린다", () => {
    expect(failurePlan(noCredits, "insufficient_credits", false).restore).toBe(true);
    expect(failurePlan(blocked, "temporarily_blocked", false).restore).toBe(true);
    expect(failurePlan(unsentKnown, "rate_limited", false).restore).toBe(true);
  });

  test("받았는지 모르면(끊김 · 409) 되돌리지 않고 기록 다시 읽기에 맡긴다", () => {
    expect(failurePlan(unsentChecked, null, false).restore).toBe(false);
    expect(failurePlan(unsentChecked, "not_latest_message", false).restore).toBe(false);
  });
});

describe("RS-U3 Not sent를 다시 보낼 때", () => {
  test("Not sent로 남은 글은 다시 보낼 때도 옛 글을 바꾼다(같은 멱등 id)", () => {
    expect(failurePlan(unsentChecked, null, false).retry).toBe(true);
    expect(failurePlan(unsentKnown, "rate_limited", false).retry).toBe(true);
  });

  test("409면 바꿀 수 없으니 다시 보낼 때는 보통 글로, 성공 · 회색 줄이면 잊는다", () => {
    expect(failurePlan(unsentChecked, "not_latest_message", false).retry).toBe(false);
    expect(failurePlan(ok, null, true).retry).toBe(false);
    expect(failurePlan(noCredits, "insufficient_credits", false).retry).toBe(false);
  });
});
