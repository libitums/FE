// 메인 스레드는 첫 프레임(스플래시)만 그리고 세션(`AppSession`)을 돌리지 않습니다(ADR-0149 「줄인 기록」 2).
// background의 첫 렌더가 메인 스레드의 첫 프레임에 그대로 붙어야(hydrate) 하므로, 두 스레드가 같은 요소를 만드는지 봅니다.

import { afterEach, expect, test, vi } from "vitest";
import { cleanup, render } from "@lynx-js/react/testing-library";

import { App } from "./App";

// 세션의 결선입니다 — 메인 스레드에서 불리면 세션 전체가 메인 스레드 번들에 실립니다.
const sessionRan = vi.hoisted(() => ({ threads: [] as boolean[] }));
vi.mock("./screen-wiring", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./screen-wiring")>();
  return {
    ...actual,
    screenWiring: (...args: Parameters<typeof actual.screenWiring>) => {
      sessionRan.threads.push(__MAIN_THREAD__);
      return actual.screenWiring(...args);
    },
  };
});

afterEach(() => {
  sessionRan.threads = [];
});

// 빌드는 메인 스레드에서 전역 이벤트 구독(`useLynxGlobalEventListener`)을 빼지만 테스트 변환은 남깁니다 — 테스트 환경의
// 메인 스레드 `lynx`에는 그 모듈이 없어, 구독만 하고 아무것도 받지 않는 자리를 둡니다.
function stubMainThreadEventModule(): void {
  const mainLynx = lynxTestingEnv.mainThread.globalThis.lynx as { getJSModule?: unknown };
  mainLynx.getJSModule = () => ({ addListener: () => {}, removeListener: () => {} });
}

function mainThreadFrame(): string {
  stubMainThreadEventModule();
  const { container } = render(<App />, { enableMainThread: true, enableBackgroundThread: false });
  const html = container.innerHTML;
  // 테스트 안에서 다음 렌더를 위해 자동 정리(afterEach)와 같은 일을 합니다.
  cleanup();
  lynxTestingEnv.reset();
  return html;
}

function backgroundFirstRender(): string {
  const { container } = render(<App />);
  const html = container.innerHTML;
  // 테스트 안에서 다음 렌더를 위해 자동 정리(afterEach)와 같은 일을 합니다.
  cleanup();
  lynxTestingEnv.reset();
  return html;
}

test("FF1. 메인 스레드는 세션 결선을 만들지 않는다 — 첫 프레임만 그린다", () => {
  const html = mainThreadFrame();

  expect(sessionRan.threads).toEqual([]);
  expect(html).toContain('data-testid="app-shell"');
  expect(html).toContain("splash-screen");
});

test("FF2. 메인 스레드의 첫 프레임은 background 첫 렌더와 같은 요소다", () => {
  const onBackground = backgroundFirstRender();
  const onMain = mainThreadFrame();

  expect(onMain).toBe(onBackground);
});

test("FF3. 두 스레드를 함께 그리면 첫 프레임에 background가 붙어 같은 요소가 남는다", () => {
  const onBackground = backgroundFirstRender();
  stubMainThreadEventModule();
  const { container } = render(<App />, { enableMainThread: true });

  expect(container.innerHTML).toBe(onBackground);
  expect(sessionRan.threads.every((onMainThread) => !onMainThread)).toBe(true);
});
