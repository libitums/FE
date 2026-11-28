import { expect, test, vi } from "vitest";

import {
  companionL1Sync,
  resyncCompanionL1,
  startCompanionL1Sync,
  stopCompanionL1Sync,
} from "./companion-l1-sync";

// `unit` 계층(L1-U1 ~ U4, 2026-11-17): 서버 방은 앱 화면 언어를 학습자 언어(L1)로 서버 프로필에 맞춘다 — 번역 · 교정 설명 · 추천
// 답변 뜻이 그 언어로 온다. 시작할 때 한 번, 화면 언어를 바꿀 때마다. 같은 언어는 다시 보내지 않는다.

function setup(language = "vi") {
  let current = language;
  const listeners = new Set<(l: string) => void>();
  const syncL1 = vi.fn<(l1: string) => Promise<boolean>>(async () => true);
  const change = (next: string) => {
    current = next;
    for (const listener of listeners) listener(next);
  };
  const subscribe = (listener: (l: string) => void) => {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  };
  return { syncL1, change, subscribe, current: () => current, listeners };
}

test("L1-U1 시작하면 지금 화면 언어로 한 번 맞춘다", () => {
  const s = setup("vi");
  companionL1Sync({ syncL1: s.syncL1 }, s.current, s.subscribe);
  expect(s.syncL1).toHaveBeenCalledTimes(1);
  expect(s.syncL1).toHaveBeenCalledWith("vi");
});

test("L1-U2 화면 언어를 바꾸면 다시 맞추고, 같은 언어는 보내지 않는다", () => {
  const s = setup("vi");
  companionL1Sync({ syncL1: s.syncL1 }, s.current, s.subscribe);
  s.change("ja");
  s.change("ja");
  expect(s.syncL1.mock.calls.map(([l1]) => l1)).toEqual(["vi", "ja"]);
});

test("L1-U3 못 맞췄으면 같은 언어도 다음 기회에 다시 보낸다", async () => {
  const s = setup("vi");
  s.syncL1.mockResolvedValueOnce(false);
  companionL1Sync({ syncL1: s.syncL1 }, s.current, s.subscribe);
  await Promise.resolve();
  await Promise.resolve();
  s.change("vi");
  expect(s.syncL1).toHaveBeenCalledTimes(2);
});

test("L1-U4 프로필 포트가 없으면(가짜 방 · 옛 원격) 아무것도 하지 않고, 멈추면 듣기를 뗀다", () => {
  const s = setup("vi");
  const none = companionL1Sync(undefined, s.current, s.subscribe);
  expect(s.listeners.size).toBe(0);
  none.stop();
  none.resync();
  const sync = companionL1Sync({ syncL1: s.syncL1 }, s.current, s.subscribe);
  expect(s.listeners.size).toBe(1);
  sync.stop();
  expect(s.listeners.size).toBe(0);
});

// L1-U5 ~ U7(QA R-1, 2026-11-28): 서버 l1은 계정에 하나라 다른 기기가 바꿀 수 있다 — 방에 들어갈 때 · 앱이 앞으로 올 때 같은 언어도
// 다시 맞춘다(서버 값과 같으면 `syncL1`이 쓰지 않는다). 같은 언어가 아직 가는 중이면 겹쳐 보내지 않는다.

const settle = async () => {
  for (let i = 0; i < 4; i += 1) await Promise.resolve();
};

test("L1-U5 다시 맞추기는 이미 보낸 같은 언어도 다시 보낸다", async () => {
  const s = setup("vi");
  const sync = companionL1Sync({ syncL1: s.syncL1 }, s.current, s.subscribe);
  await settle();
  sync.resync();
  expect(s.syncL1.mock.calls.map(([l1]) => l1)).toEqual(["vi", "vi"]);
});

test("L1-U6 같은 언어가 아직 가는 중이면 다시 맞추기를 겹쳐 보내지 않고, 끝난 뒤에는 보낸다", async () => {
  const s = setup("vi");
  let finish: (ok: boolean) => void = () => undefined;
  s.syncL1.mockImplementationOnce(() => new Promise<boolean>((resolve) => (finish = resolve)));
  const sync = companionL1Sync({ syncL1: s.syncL1 }, s.current, s.subscribe);
  sync.resync();
  expect(s.syncL1).toHaveBeenCalledTimes(1);
  finish(true);
  await settle();
  sync.resync();
  expect(s.syncL1).toHaveBeenCalledTimes(2);
});

test("L1-U7 지금 출처의 맞추기를 바깥(방 들어감 · 앞으로 옴)에서 다시 부르고, 멈추면 부르지 않는다", async () => {
  const s = setup("ja");
  startCompanionL1Sync({ syncL1: s.syncL1 }, s.current, s.subscribe);
  await settle();
  resyncCompanionL1();
  expect(s.syncL1.mock.calls.map(([l1]) => l1)).toEqual(["ja", "ja"]);
  stopCompanionL1Sync();
  await settle();
  resyncCompanionL1();
  expect(s.syncL1).toHaveBeenCalledTimes(2);
  expect(s.listeners.size).toBe(0);
});
