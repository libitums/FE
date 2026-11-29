import { afterEach, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, screen, within } from "@lynx-js/react/testing-library";

import { App } from "./App";
import { openSettingsFromMore } from "./test-helpers/more-menu";
import { legacyPassedSeed, u01OpenSeed } from "./test-helpers/progress-seed";
import { catalogNodeTestId } from "./test-helpers/map-unit-testid";
import { renderSignedInApp } from "./test-helpers/signed-in-app";
import { edgeSwipeBackEventName } from "../lib/system-back";

// iOS 왼쪽 가장자리 스와이프(QA I4-3, ADR-0043 개정) — 호스트가 `edgeSwipeBack` 전역 이벤트를 쏘면 열린 층 · 화면의
// 「보이는 닫기」 한 건만 부릅니다. 닫을 것이 없는 탭 루트에서는 아무것도 하지 않습니다(Android 뒤로가기처럼 여정 탭으로
// 가거나 앱을 떠나지 않습니다). 호스트 모듈이 없는 iOS라 응답(`SystemBackModule.respond`)도 없습니다.

const tap = (id: string): void => void fireEvent.tap(screen.getByTestId(id), {});
const settingsCell = (id: string): HTMLElement =>
  within(screen.getByTestId(`ui-lynx-settings-group-item-${id}`)).getByTestId(
    "ui-lynx-settings-cell",
  );
const isSelected = (tab: string): boolean =>
  screen.getByTestId(`ui-lynx-bottom-navigator-item-${tab}`).getAttribute("data-selected") ===
  "true";

function swipeBack(): void {
  act(() => {
    lynx.getJSModule("GlobalEventEmitter").emit(edgeSwipeBackEventName, []);
  });
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test("[ES1] 설정 → 피드백에서 스와이프하면 설정 루트로 돌아온다", async () => {
  await renderSignedInApp(<App progressSeed={legacyPassedSeed} />);
  openSettingsFromMore();
  fireEvent.tap(settingsCell("feedback"), {});
  expect(screen.getByTestId("feedback-screen-title")).toBeInTheDocument();

  swipeBack();

  expect(screen.getByTestId("settings-screen-title")).toBeInTheDocument();
  expect(screen.queryByTestId("feedback-screen-title")).not.toBeInTheDocument();
});

test("[ES2] 학습 화면에서 스와이프하면 나가기 확인창이 서고, 다시 스와이프하면 확인창만 닫힌다", async () => {
  await renderSignedInApp(<App progressSeed={u01OpenSeed} />);
  tap(catalogNodeTestId("u01-water", "S1"));
  tap("step-sheet-start");
  expect(screen.getByTestId("learning-run-header-exit")).toBeInTheDocument();

  swipeBack();
  expect(screen.getByTestId("ui-lynx-dialog")).toBeInTheDocument();

  swipeBack();
  expect(screen.queryByTestId("ui-lynx-dialog")).not.toBeInTheDocument();
  expect(screen.getByTestId("learning-run-header-exit")).toBeInTheDocument();
});

test("[ES3] 닫을 것이 없는 탭 루트(롤플레이 · 여정)에서는 아무것도 바뀌지 않는다", async () => {
  await renderSignedInApp(<App progressSeed={legacyPassedSeed} />);
  tap("ui-lynx-bottom-navigator-item-roleplay");
  expect(screen.getByTestId("roleplay-list-screen-title")).toBeInTheDocument();

  swipeBack();
  expect(screen.getByTestId("roleplay-list-screen-title")).toBeInTheDocument();
  expect(isSelected("roleplay")).toBe(true);

  tap("ui-lynx-bottom-navigator-item-journey");
  swipeBack();
  expect(screen.getByTestId("journey-map-screen")).toBeInTheDocument();
  expect(isSelected("journey")).toBe(true);
});

test("[ES4] 스와이프는 Android 뒤로가기 응답(respond)을 보내지 않는다 — 토큰이 없는 이벤트다", async () => {
  const respond = vi.fn<(token: string, outcome: string) => void>();
  vi.stubGlobal("NativeModules", { SystemBackModule: { ready: () => undefined, respond } });
  await renderSignedInApp(<App progressSeed={legacyPassedSeed} />);
  tap("top-bar-notifications");
  expect(screen.getByTestId("notifications-screen-title")).toBeInTheDocument();

  swipeBack();

  expect(screen.getByTestId("journey-map-screen")).toBeInTheDocument();
  expect(respond).not.toHaveBeenCalled();
});
