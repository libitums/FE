import { afterEach, expect, test, vi } from "vitest";
import { act, cleanup, render } from "@lynx-js/react/testing-library";

import { pushReceivedEventName } from "./foreground-push";
import { contentSyncEventName } from "./use-episode-content-refresh";
import { useMessengerRefresh } from "./use-messenger-refresh";

// `ui` 계층(ES-UI6 · FS-UI18 · LS-UI3): 앱이 앞으로 오거나 연결이 돌아오면(호스트 신호) 메신저 목록을 맞추고(열린 방 + 바뀐 닫힌 방),
// 서 있는 친구 스토리 목록에도 다시 읽기를 알린다(ADR-0178 「다시 읽기」). 앱이 앞에 있을 때 온 인물의 채팅 푸시(FP-UI1, ADR-0200
// 개정)는 그 인물의 방만 다시 읽는다.

const refreshOpenRoom = vi.fn<() => void>();
const pullRoom = vi.fn<(roomId: string) => void>();
const syncRooms = vi.fn<() => void>();
vi.mock("./messenger-chat-wiring", () => ({
  currentMessengerChatSource: () => ({ server: { refreshOpenRoom, pullRoom, syncRooms } }),
}));
vi.mock("./foreground-push", () => ({
  pushReceivedEventName: "pushNotificationReceived",
  foregroundChatPushRoom: (_source: unknown, raw: unknown) => (raw === "mina" ? "room-mina" : null),
}));
const resyncCompanionL1 = vi.fn<() => void>();
vi.mock("../screens/messenger-chat/companion-l1-sync", () => ({
  resyncCompanionL1: () => resyncCompanionL1(),
}));
const notifyFriendStoriesReload = vi.fn<() => void>();
vi.mock("./friend-stories-wiring", () => ({
  notifyFriendStoriesReload: () => notifyFriendStoriesReload(),
}));

const refreshForegroundWallet = vi.fn<(source: unknown) => void>();
vi.mock("./foreground-wallet", () => ({
  refreshForegroundWallet: (source: unknown) => refreshForegroundWallet(source),
}));

afterEach(cleanup);

function Probe() {
  useMessengerRefresh();
  return <view />;
}

test("ES-UI6 · FS-UI18 · LS-UI3 contentSyncOpportunity가 오면 목록을 맞추고(열린 방 + 바뀐 닫힌 방) 스토리 목록에 알린다", () => {
  render(<Probe />);
  expect(syncRooms).not.toHaveBeenCalled();
  expect(notifyFriendStoriesReload).not.toHaveBeenCalled();
  act(() => {
    lynx.getJSModule("GlobalEventEmitter").emit(contentSyncEventName, []);
  });
  expect(syncRooms).toHaveBeenCalledTimes(1);
  expect(notifyFriendStoriesReload).toHaveBeenCalledTimes(1);
});

// L1-UI1(QA R-1): 앱이 앞으로 오면 학습자 언어(서버 l1)를 이 기기 화면 언어로 다시 맞춘다 — 다른 기기가 바꿔 놓았을 수 있다.
test("L1-UI1 contentSyncOpportunity가 오면 학습자 언어를 다시 맞춘다", () => {
  vi.clearAllMocks();
  render(<Probe />);
  expect(resyncCompanionL1).not.toHaveBeenCalled();
  act(() => {
    lynx.getJSModule("GlobalEventEmitter").emit(contentSyncEventName, []);
  });
  expect(resyncCompanionL1).toHaveBeenCalledTimes(1);
});

test("FP-UI1 앞에서 받은 채팅 푸시는 그 인물의 방만 다시 읽고, 모르는 인물이면 아무것도 하지 않는다", () => {
  vi.clearAllMocks();
  render(<Probe />);
  act(() => {
    lynx.getJSModule("GlobalEventEmitter").emit(pushReceivedEventName, ["mina"]);
    lynx.getJSModule("GlobalEventEmitter").emit(pushReceivedEventName, ["nobody"]);
  });
  expect(pullRoom).toHaveBeenCalledTimes(1);
  expect(pullRoom).toHaveBeenCalledWith("room-mina");
  expect(notifyFriendStoriesReload).not.toHaveBeenCalled();
});

// FW-UI1(QA I2-1): 앱이 앞으로 오면 서버 지갑을 다시 읽는다 — 다른 기기에서 쓴 엽전 · 체험. 지금 출처를 넘긴다.
test("FW-UI1 contentSyncOpportunity가 오면 지금 출처로 지갑을 다시 읽는다", () => {
  vi.clearAllMocks();
  render(<Probe />);
  expect(refreshForegroundWallet).not.toHaveBeenCalled();
  act(() => {
    lynx.getJSModule("GlobalEventEmitter").emit(contentSyncEventName, []);
  });
  expect(refreshForegroundWallet).toHaveBeenCalledTimes(1);
  expect(refreshForegroundWallet.mock.calls[0]?.[0]).toHaveProperty("server.syncRooms", syncRooms);
});
