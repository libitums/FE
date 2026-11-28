import { afterEach, expect, test, vi } from "vitest";
import { act, cleanup, render } from "@lynx-js/react/testing-library";
import type { ReactNode } from "@lynx-js/react";

import { createFakeMissionSource } from "./mission-fake-source";
import type { FakeMissionOptions } from "./mission-fake-source";
import type { MissionSource } from "./roleplay-mission.contract";
import { useMissionSession } from "./use-mission-session";
import type { MissionSessionControl } from "./use-mission-session";

// `ui` 계층(MSR-UI1 ~): 한 판의 결선이 연타 · 경합에서 요청을 두 번 보내지 않는가(#705 리뷰). 같은 렌더의 제어 함수를 두 번
// 부르면(연타 · 받아 적기 중 글 전송처럼 다시 그리기 전에 두 번 오는 경우) 옛 클로저의 상태로는 둘 다 통과했습니다.

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const settle = async () => {
  for (let i = 0; i < 6; i += 1) await act(async () => Promise.resolve());
};

type Calls = { start: number; sendTurn: number; hint: number; finish: number; abandon: number };

function counted(options: FakeMissionOptions = {}): { source: MissionSource; calls: Calls } {
  const inner = createFakeMissionSource({ schedule: (task) => task(), ...options });
  const calls: Calls = { start: 0, sendTurn: 0, hint: 0, finish: 0, abandon: 0 };
  const source: MissionSource = {
    ...inner,
    start: (missionId) => {
      calls.start += 1;
      return inner.start(missionId);
    },
    // 스트림은 다음 틱에 흐릅니다(실제 SSE처럼) — 보낸 직후에는 답을 기다리는 중입니다.
    sendTurn: (request, listener) => {
      calls.sendTurn += 1;
      let cancel = () => undefined as void;
      void Promise.resolve().then(() => {
        cancel = inner.sendTurn(request, listener);
      });
      return () => cancel();
    },
    hint: (conversationId) => {
      calls.hint += 1;
      return inner.hint(conversationId);
    },
    finish: (conversationId, abandon) => {
      if (abandon) calls.abandon += 1;
      else calls.finish += 1;
      return inner.finish(conversationId, abandon);
    },
  };
  return { source, calls };
}

function mount(source: MissionSource): () => MissionSessionControl {
  let latest: MissionSessionControl | null = null;
  function Probe(): ReactNode {
    latest = useMissionSession(source, "u06-cafe");
    return <view data-testid="probe" data-phase={latest.state.phase} />;
  }
  render(<Probe />);
  return () => {
    if (latest === null) throw new Error("not mounted");
    return latest;
  };
}

async function talking(source: MissionSource): Promise<() => MissionSessionControl> {
  const control = mount(source);
  act(() => control().start());
  await settle();
  expect(control().state.phase).toBe("talking");
  return control;
}

test("MSR-UI1 시작을 두 번 눌러도 시작 요청은 한 번", async () => {
  const { source, calls } = counted();
  const control = mount(source);
  const first = control();
  act(() => {
    first.start();
    first.start();
  });
  await settle();
  expect(calls.start).toBe(1);
});

test("MSR-UI2 받아 적기가 보내는 중에 글 전송이 와도 턴은 한 번 — 다시 그리기 전 두 번째 보내기를 막는다", async () => {
  const { source, calls } = counted();
  const control = await talking(source);
  const same = control();
  act(() => {
    same.send("아이스 아메리카노 한 잔 주세요", "voice");
    same.send("아이스 아메리카노 한 잔 주세요", "text");
  });
  await settle();
  expect(calls.sendTurn).toBe(1);
  expect(control().state.lines.filter((line) => line.kind === "me")).toHaveLength(1);
});

test("MSR-UI3 힌트를 두 번 눌러도 힌트 요청은 한 번", async () => {
  const { source, calls } = counted();
  const control = await talking(source);
  const same = control();
  act(() => {
    same.hint();
    same.hint();
  });
  await settle();
  expect(calls.hint).toBe(1);
  expect(control().state.hintsUsed).toBe(1);
});

test("MSR-UI4 채점 다시 시도를 두 번 눌러도 채점 요청은 한 번", async () => {
  const { source, calls } = counted({ grading: "fail-once", pendingReport: true });
  const pending = await pendingIdOf(source);
  const control = mount(source);
  act(() => control().openPending(pending));
  await settle();
  expect(control().state.phase).toBe("grading-failed");
  const before = calls.finish;
  const same = control();
  act(() => {
    same.retryGrading();
    same.retryGrading();
  });
  await settle();
  expect(calls.finish - before).toBe(1);
  expect(control().state.phase).toBe("report");
});

test("MSR-UI5 끝난 판 · 채점 중에 그만두기는 그만둠(abandon)을 보내지 않는다", async () => {
  vi.useFakeTimers();
  const { source, calls } = counted();
  const control = await talking(source);
  for (const text of ["아이스 아메리카노 한 잔 주세요", "포장이요", "카드로 할게요", "얼마예요?"]) {
    act(() => control().send(text, "text"));
    await settle();
  }
  expect(control().state.phase).toBe("ended");
  act(() => control().quit());
  await settle();
  expect(calls.abandon).toBe(0);
  expect(control().state.phase).toBe("ended");
  await act(async () => {
    vi.runOnlyPendingTimers();
  });
  await settle();
  act(() => control().quit());
  await settle();
  expect(calls.abandon).toBe(0);
});

test("MSR-UI6 대화 중 그만두기는 여전히 그만둠을 한 번 보낸다", async () => {
  const { source, calls } = counted();
  const control = await talking(source);
  const same = control();
  act(() => {
    same.quit();
    same.quit();
  });
  await settle();
  expect(calls.abandon).toBe(1);
  expect(control().state.phase).toBe("abandoned");
});

async function pendingIdOf(source: MissionSource): Promise<string> {
  const list = await source.list();
  const found = list.pendingReports?.[0]?.conversationId;
  if (found === undefined) throw new Error("no pending report");
  return found;
}
