import { afterEach, beforeEach, expect, test } from "vitest";
import { act, render } from "@lynx-js/react/testing-library";

import { contentSyncEventName } from "./use-episode-content-refresh";
import {
  boot,
  doneCount,
  down,
  env,
  flush,
  keysFor,
  ok,
  setUp,
  snap,
  tearDown,
} from "./use-journey-progress.cache.test-support";
import { useJourneyProgress } from "./use-journey-progress";

// `integration` 계층(FG-I1 ~ FG-I4, QA I2-1): 켜 둔 앱이 앞으로 오면(호스트 `contentSyncOpportunity`) 다른 기기가 바꾼 서버 진행을
// 다시 불러와 기존 규칙(ADR-0035 D3 — 합집합 · 티켓은 남은 장수가 적은 쪽)으로 합치고, 연속 학습을 다시 읽는다(축하하지 않음).
// 대역은 경계뿐입니다 — 저장소 · `fetch`(학습 RPC). 로그인 전에는 요청하지 않습니다.

let streak = "1";
const ticketsOf = (refillAtMs: number) => ({ refillAtMs, grantedMs: 0, grantDay: "" });

beforeEach(() => {
  setUp();
  streak = "1";
  const stub = globalThis.fetch as unknown as (url: string, init: unknown) => Promise<unknown>;
  globalThis.fetch = (async (url: string, init: unknown) =>
    url.endsWith("learning_streak")
      ? (env.requests.push(url), { status: 200, text: async () => streak })
      : stub(url, init)) as unknown as typeof fetch;
});
afterEach(tearDown);

const foreground = async () => {
  act(() => {
    lynx.getJSModule("GlobalEventEmitter").emit(contentSyncEventName, []);
  });
  await flush();
};

test("FG-I1 앞으로 오면 서버 진행을 다시 불러와 다른 기기에서 끝낸 유닛 · 엽전 유닛을 더한다", async () => {
  env.load = async () => ok(snap({ catalogProgress: keysFor(1) }));
  await boot();
  expect(doneCount(env.progress)).toBe(1);
  expect(env.loads).toBe(1);

  env.load = async () =>
    ok(snap({ catalogProgress: keysFor(3), coinUnits: { u01: ["S1", "S2"] } }));
  await foreground();
  expect(env.loads).toBe(2);
  expect(doneCount(env.progress)).toBe(3);
  expect(env.progress.coinUnits).toEqual({ u01: ["S1", "S2"] });
  // 다시 불러오는 동안 지도에 로딩 줄이 다시 서지 않습니다.
  expect(env.progress.progressLoadPhase).toBe("loaded");
});

test("FG-I2 앞으로 오면 다른 기기에서 쓴 티켓이 반영된다(필드마다 큰 값)", async () => {
  env.load = async () => ok(snap({ tickets: ticketsOf(1_000) }));
  await boot();
  env.load = async () => ok(snap({ tickets: ticketsOf(9_000) }));
  await foreground();
  expect(env.progress.tickets.refillAtMs).toBe(9_000);
});

test("FG-I3 앞으로 오면 연속 학습을 다시 읽고, 다른 기기가 늘린 연속은 축하하지 않는다", async () => {
  await boot();
  expect(env.progress.streakDays).toBe(1);
  streak = "4";
  await foreground();
  expect(env.progress.streakDays).toBe(4);
  expect(env.progress.streakCelebration).toBe(false);
});

test("FG-I4 로그인 전(동기화 객체 없음)에는 앞으로 와도 요청하지 않고, 다시 읽기 실패는 진행을 지우지 않는다", async () => {
  function Bare() {
    env.progress = useJourneyProgress({}, []);
    return null;
  }
  render(<Bare />);
  await foreground();
  expect(env.requests).toEqual([]);

  env.load = async () => ok(snap({ catalogProgress: keysFor(2) }));
  await act(async () => {
    await env.progress.syncFromServer();
  });
  env.load = async () => down;
  await foreground();
  expect(doneCount(env.progress)).toBe(2);
});
