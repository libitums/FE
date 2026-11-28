import { afterEach, expect, test, vi } from "vitest";
import { screen } from "@lynx-js/react/testing-library";

import {
  boot,
  exitResult,
  flush,
  lessonPlan,
  resetApp,
  tapNode,
  u01,
} from "./test-helpers/episode-format-harness";
import { solveActivity } from "./test-helpers/episode-format-solvers";

// `integration` 계층(QA F2-2 · I2-4): 결과 화면 머리 엽전 칩은 지도 머리 칩과 **같은 출처**(서버 잔액 + 그 뒤 기기에서
// 바뀐 몫)를 봅니다. 예전에는 결과 화면만 기기에서 센 학습 엽전(받은 유닛 × 5)을 보여, 보너스 100 · 채팅에서 쓴 엽전이
// 빠진 수가 섰습니다. 서버 경계(companion_claim_coins · 가입 보상)만 목.

// 서버는 새로 깬 레슨을 다시 부를 때 더합니다 — 첫 지급은 217, 레슨을 깬 뒤의 지급은 222입니다.
const claims = vi.hoisted(() => ({ calls: 0 }));
vi.mock("../lib/coin-wallet-api", () => ({
  coinClient: () => ({
    claim: async () => {
      claims.calls += 1;
      return { learning: 0, bonus: 0, balance: claims.calls === 1 ? 217 : 222 };
    },
  }),
}));
vi.mock("../lib/signup-reward-api", () => ({
  signupRewardClient: () => ({ claim: async () => ({ granted: 0, balance: 0 }) }),
}));

afterEach(() => {
  resetApp();
  claims.calls = 0;
});

test("RC1. 결과 화면 엽전 칩은 지도 칩과 같은 잔액에서 이번 보상만큼 오른 값이다", async () => {
  await boot({ [u01]: ["intro"] });
  expect(screen.getByTestId("top-bar-coins")).toHaveTextContent("217");

  tapNode(u01, "S1");
  const plan = lessonPlan(u01, "S1");
  plan.activities.forEach((activity, index) =>
    solveActivity(activity, true, index === plan.activities.length - 1),
  );
  await flush();

  expect(screen.getByTestId("lesson-complete-screen-reward-coins")).toHaveTextContent("+ 5 REWARD");
  expect(screen.getByTestId("lesson-complete-screen-coins-chip")).toHaveAttribute(
    "accessibility-label",
    "222 coins",
  );

  exitResult();
  await flush();
  expect(screen.getByTestId("top-bar-coins")).toHaveTextContent("222");
});
