import { afterEach, expect, test, vi } from "vitest";
import { cleanup, fireEvent, screen, within } from "@lynx-js/react/testing-library";

import { App } from "./App";
import { openSettingsFromMore } from "./test-helpers/more-menu";
import { legacyPassedSeed } from "./test-helpers/progress-seed";
import { renderSignedInApp } from "./test-helpers/signed-in-app";
import { sessionFeedbackDraft } from "../screens/feedback/feedback-draft";

// 설정 › 피드백에서 고른 별점이 화면을 나갔다 다시 열어도 남는가(QA I6-3) — 앱 결선(render-screen)이 하나뿐인 초안
// 보관함을 쓰는지 봅니다.

const settingsCell = (id: string): HTMLElement =>
  within(screen.getByTestId(`ui-lynx-settings-group-item-${id}`)).getByTestId(
    "ui-lynx-settings-cell",
  );

afterEach(() => {
  cleanup();
  sessionFeedbackDraft.clear();
  vi.unstubAllGlobals();
});

test("[FDI1] 별점을 고르고 나갔다가 다시 열면 그 별점이 그대로 서 있다", async () => {
  await renderSignedInApp(<App progressSeed={legacyPassedSeed} />);
  openSettingsFromMore();
  fireEvent.tap(settingsCell("feedback"), {});
  fireEvent.tap(screen.getByTestId("ui-lynx-option-selector-item-3"), {});
  fireEvent.tap(
    within(screen.getByTestId("feedback-screen-exit")).getByTestId("ui-lynx-round-button"),
    {},
  );
  expect(screen.getByTestId("settings-screen-title")).toBeInTheDocument();

  fireEvent.tap(settingsCell("feedback"), {});

  expect(screen.getByTestId("ui-lynx-option-selector-item-3")).toHaveAttribute(
    "data-selected",
    "true",
  );
});
