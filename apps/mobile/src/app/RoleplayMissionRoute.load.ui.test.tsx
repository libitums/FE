import { afterEach, expect, test, vi } from "vitest";
import { act, cleanup, render } from "@lynx-js/react/testing-library";

import { backHandlers } from "../lib/back-handler";
import { createFakeMissionSource } from "../screens/roleplay-mission/mission-fake-source";
import { createFakeAudioDevice } from "../screens/roleplay-mission/mission-fake-voice";
import { id, insets, maybe } from "../screens/roleplay-mission/mission-ui.test-support";
import type { MissionSource } from "../screens/roleplay-mission/roleplay-mission.contract";
import { RoleplayMissionRoute } from "./RoleplayMissionFlow";

// `ui` 계층(MRL-UI1 ~, #705 리뷰): 미션 route가 목록을 읽는 동안 · 읽기에 실패했을 때 · 목록에 없는 미션일 때 짙은 바탕에 갇히지
// 않는가 — 뒤로가기는 목록으로, 실패 · 없음은 목록으로 돌아갑니다(실패 화면 · 다시 시도는 시안을 기다립니다).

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

test("MRL-UI2 목록 읽기에 실패하면 목록으로 돌아간다", async () => {
  const inner = createFakeMissionSource({ schedule: (task) => task() });
  const onExit = mount({ ...inner, list: () => Promise.reject(new Error("offline")) });
  await settle();
  expect(onExit).toHaveBeenCalledTimes(1);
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
