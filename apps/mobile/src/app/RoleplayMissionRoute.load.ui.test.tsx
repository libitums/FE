import { afterEach, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, within } from "@lynx-js/react/testing-library";

import { backHandlers } from "../lib/back-handler";
import { createFakeMissionSource } from "../screens/roleplay-mission/mission-fake-source";
import { createFakeAudioDevice } from "../screens/roleplay-mission/mission-fake-voice";
import { id, insets, maybe } from "../screens/roleplay-mission/mission-ui.test-support";
import type { MissionSource } from "../screens/roleplay-mission/roleplay-mission.contract";
import { RoleplayMissionRoute } from "./RoleplayMissionFlow";

// `ui` 계층(MRL-UI1 ~, #705 리뷰): 미션 route가 목록을 읽는 동안 · 읽기에 실패했을 때 · 목록에 없는 미션일 때 짙은 바탕에 갇히지
// 않는가 — 뒤로가기는 목록으로, 없음은 목록으로 돌아갑니다. 읽기 실패는 까닭 · 다시 시도 · 목록으로(2026-11-30, 서버 출처).

afterEach(() => {
  cleanup();
});

const settle = async () => {
  for (let i = 0; i < 6; i += 1) await act(async () => Promise.resolve());
};

function mount(source: MissionSource, missionId = "u06-cafe") {
  const onExit = vi.fn<() => void>();
  render(
    <RoleplayMissionRoute
      missionId={missionId}
      insets={insets}
      source={source}
      device={createFakeAudioDevice()}
      imageUrlOf={() => null}
      ordinalOf={() => null}
      onExit={onExit}
      onReport={() => undefined}
    />,
  );
  return onExit;
}

test("MRL-UI1 읽는 동안 뒤로가기는 목록으로 나간다", async () => {
  const inner = createFakeMissionSource();
  const onExit = mount({ ...inner, list: () => new Promise(() => undefined) });
  await settle();
  expect(id("roleplay-mission-loading")).toBeInTheDocument();
  act(() => {
    expect(backHandlers.runTop()).toBe(true);
  });
  expect(onExit).toHaveBeenCalledTimes(1);
});

test("MRL-UI2 목록 읽기에 실패하면 까닭과 다시 시도 · 목록으로 — 다시 시도가 되면 미리보기", async () => {
  const inner = createFakeMissionSource({ schedule: (task) => task() });
  let fail = true;
  const onExit = mount({
    ...inner,
    list: () => (fail ? Promise.reject(new Error("offline")) : inner.list()),
  });
  await settle();
  expect(onExit).not.toHaveBeenCalled();
  expect(id("roleplay-mission-load-failed")).toHaveTextContent("Couldn't open this mission");
  fail = false;
  fireEvent.tap(within(id("roleplay-mission-load-retry")).getByText("Try again"), {});
  await settle();
  expect(id("roleplay-mission-preview")).toBeInTheDocument();
});

test("MRL-UI2b 읽기 실패 화면의 목록으로 · 뒤로가기는 목록으로 나간다", async () => {
  const inner = createFakeMissionSource({ schedule: (task) => task() });
  const onExit = mount({ ...inner, list: () => Promise.reject(new Error("offline")) });
  await settle();
  fireEvent.tap(within(id("roleplay-mission-load-exit")).getByText("Back to list"), {});
  act(() => {
    expect(backHandlers.runTop()).toBe(true);
  });
  expect(onExit).toHaveBeenCalledTimes(2);
});

test("MRL-UI3 목록에 없는 미션이면 목록으로 돌아간다", async () => {
  const onExit = mount(createFakeMissionSource({ schedule: (task) => task() }), "no-such-mission");
  await settle();
  expect(onExit).toHaveBeenCalledTimes(1);
});

test("MRL-UI4 읽으면 미리보기 — 나가지 않는다", async () => {
  const onExit = mount(createFakeMissionSource({ schedule: (task) => task() }));
  await settle();
  expect(maybe("roleplay-mission-loading")).not.toBeInTheDocument();
  expect(onExit).not.toHaveBeenCalled();
});
