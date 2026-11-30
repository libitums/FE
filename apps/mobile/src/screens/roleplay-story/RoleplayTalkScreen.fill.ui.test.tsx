import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@lynx-js/react/testing-library";
import type { ReactNode } from "@lynx-js/react";

import { MotionProvider } from "@libitums/ui-lynx/motion";

import { recognized, stubSpeechHost } from "../../lib/speech-host.test-support";
import type { CatalogRoleplayTurn } from "../catalog-final/catalog-final.contract";
import { RoleplayTalkScreen } from "./RoleplayTalkScreen";

// `ui` 계층(시안 「안 2」, 2026-11-30 승인): 맞힌 뒤 저절로 넘김을 기다리는 동안 Next 버튼 안에 왼쪽부터 차는 채움이 선다.
// 틀림 · close · 앱이 뒤로 간 뒤에는 채움이 없고, 움직임 줄이기면 움직이지 않는 옅은 채움이 선다. 누르면 그대로 바로 넘어간다.

const insets = { top: 0, bottom: 0, left: 0, right: 0 };
const turn = (id: string, line: string, accepted: string): CatalogRoleplayTurn => ({
  id,
  instruction: "What do you say?",
  line: { ko: line, roman: null, en: null },
  tiles: [{ ko: accepted, roman: "" }],
  accepted: [accepted],
  replyTranslation: null,
  imageUrl: null,
});
const turns = [
  turn("RP-01", "봉투 드릴까요?", "아니요, 괜찮아요."),
  turn("RP-02", "삼천 원입니다.", "카드로 할게요."),
] as const;

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function mount(heard: string, options: { readonly reduced?: boolean } = {}) {
  stubSpeechHost({ result: () => recognized(heard) });
  const screenNode: ReactNode = (
    <RoleplayTalkScreen
      insets={insets}
      ordinal={1}
      counterpartName="점원"
      turns={turns}
      wildcards={[]}
      onFinish={vi.fn()}
      onExit={vi.fn()}
    />
  );
  render(
    options.reduced === true ? (
      <MotionProvider motion="reduced">{screenNode}</MotionProvider>
    ) : (
      screenNode
    ),
  );
  fireEvent.tap(screen.getByTestId("roleplay-mic-button"), {});
}

const id = (testId: string) => screen.getByTestId(testId);
const fill = () => screen.queryByTestId("roleplay-talk-next-fill");
const line = () => id("roleplay-talk-progress").getAttribute("accessibility-label");
const nextButton = () => within(id("roleplay-talk-next")).getByTestId("ui-lynx-button");

test("[RT-F1] 맞히면 Next 안에 차오르는 채움이 서고, 버튼 이름은 그대로이며 채움은 낭독되지 않는다", () => {
  mount("아니요 괜찮아요");
  const filled = fill();
  expect(filled).not.toBeNull();
  expect(filled).toHaveAttribute("data-fill", "run");
  expect(filled?.getAttribute("class")).toContain("roleplay-next-fill-run");
  expect(nextButton()).toHaveAttribute("accessibility-label", "Next");
  // 채움 층은 접근성 트리 밖입니다.
  expect(within(id("roleplay-talk-next")).getByTestId("ui-lynx-button-underlay")).toHaveAttribute(
    "accessibility-elements-hidden",
    "true",
  );
});

test("[RT-F2] 2초가 지나 꽉 찬 뒤에도 내 문장 소리를 기다리는 동안은 채움이 남는다", () => {
  mount("아니요 괜찮아요");
  // 소리 없는 턴이라 2초에 넘어갑니다 — 그 직전까지 채움이 남아 있습니다.
  act(() => {
    vi.advanceTimersByTime(1_990);
  });
  expect(fill()).toHaveAttribute("data-fill", "run");
  act(() => {
    vi.advanceTimersByTime(20);
  });
  expect(line()).toBe("Line 2 / 2");
  expect(fill()).toBeNull();
});

test("[RT-F3] 틀리면 채움이 없다", () => {
  mount("카드로 할게요");
  expect(id("roleplay-talk-verdict")).toHaveTextContent("Not quite");
  expect(fill()).toBeNull();
});

test("[RT-F4] close(모범 정답을 읽을 차례)는 저절로 넘기지 않으므로 채움이 없다", () => {
  mount("아니요 괜찮아여");
  expect(id("roleplay-talk-close-chip")).toBeTruthy();
  expect(fill()).toBeNull();
});

test("[RT-F5] 앱이 뒤로 가면 채움이 사라진다 — 저절로 넘기지 않고 누르기를 기다린다", () => {
  mount("아니요 괜찮아요");
  expect(fill()).not.toBeNull();
  act(() => {
    lynx.getJSModule("GlobalEventEmitter").emit("appDidEnterBackground", []);
  });
  expect(fill()).toBeNull();
  act(() => {
    vi.advanceTimersByTime(12_000);
  });
  expect(line()).toBe("Line 1 / 2");
});

test("[RT-F6] 움직임 줄이기면 움직이지 않는 옅은 채움이 선다", () => {
  mount("아니요 괜찮아요", { reduced: true });
  const filled = fill();
  expect(filled).toHaveAttribute("data-fill", "still");
  expect(filled?.getAttribute("class")).toContain("roleplay-next-fill-still");
  expect(filled?.getAttribute("class")).not.toContain("roleplay-next-fill-run");
});

test("[RT-F7] 채움이 차는 중에 누르면 바로 넘어간다", () => {
  mount("아니요 괜찮아요");
  act(() => {
    vi.advanceTimersByTime(500);
  });
  fireEvent.tap(nextButton(), {});
  expect(line()).toBe("Line 2 / 2");
  expect(fill()).toBeNull();
});
