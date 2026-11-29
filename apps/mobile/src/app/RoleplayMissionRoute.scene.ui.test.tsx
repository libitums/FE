import { afterEach, expect, test } from "vitest";
import { act, cleanup, render } from "@lynx-js/react/testing-library";

import { createFakeMissionSource } from "../screens/roleplay-mission/mission-fake-source";
import { createFakeAudioDevice } from "../screens/roleplay-mission/mission-fake-voice";
import { id, insets, tapButton } from "../screens/roleplay-mission/mission-ui.test-support";
import type { MissionSource } from "../screens/roleplay-mission/roleplay-mission.contract";
import { RoleplayMissionRoute } from "./RoleplayMissionFlow";

// `ui` 계층(MSA-UI1 ~, ADR-0193 개정 2026-11-30): 대화 화면의 장면 그림은 목록의 서버 값(`sceneArt`)이 먼저이고, 없거나 허용 밖이면
// 앱 표(1화 · 6화), 그것도 없으면 표지(가운데)입니다. 옛 서버(칸 없음)는 지금과 같습니다.

afterEach(() => {
  cleanup();
});

const settle = async () => {
  for (let i = 0; i < 6; i += 1) await act(async () => Promise.resolve());
};

function withSceneArt(sceneArt: unknown): MissionSource {
  const inner = createFakeMissionSource({ schedule: (task) => task() });
  return {
    ...inner,
    list: async () => {
      const list = await inner.list();
      return {
        ...list,
        missions: list.missions.map((item) =>
          item.id === "u06-cafe" ? ({ ...item, sceneArt } as typeof item) : item,
        ),
      };
    },
  };
}

async function sceneSrcOf(source: MissionSource): Promise<string | null> {
  render(
    <RoleplayMissionRoute
      missionId="u06-cafe"
      insets={insets}
      source={source}
      device={createFakeAudioDevice()}
      imageUrlOf={() => "https://cdn/cover.webp"}
      ordinalOf={() => 6}
      contentImageUrlOf={(path) => `https://cdn/${path}`}
      onExit={() => undefined}
      onReport={() => undefined}
    />,
  );
  await settle();
  tapButton("roleplay-mission-preview-start");
  await settle();
  const src = id("roleplay-mission-scene-art").querySelector("image")?.getAttribute("src") ?? null;
  cleanup();
  return src;
}

test("MSA-UI1 서버 sceneArt가 있으면 그 그림, 없거나(옛 서버 · null) 허용 밖이면 앱 표의 6화 컷", async () => {
  const art = { path: "content/images/u06-cafe/pre-7.webp", zoom: 1.2, shiftY: 0.2 };
  expect(await sceneSrcOf(withSceneArt(art))).toBe(
    "https://cdn/content/images/u06-cafe/pre-7.webp",
  );
  const table = "https://cdn/content/images/u06-cafe/pre-5-v2.webp";
  expect(await sceneSrcOf(withSceneArt(undefined))).toBe(table);
  expect(await sceneSrcOf(withSceneArt(null))).toBe(table);
  expect(await sceneSrcOf(withSceneArt({ ...art, path: "https://evil.example/x.webp" }))).toBe(
    table,
  );
});
