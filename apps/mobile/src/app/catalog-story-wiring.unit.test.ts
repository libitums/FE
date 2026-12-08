import { expect, test, vi } from "vitest";

import type { CatalogLessonWiring } from "./catalog-lesson-wiring";
import { withCatalogStory } from "./catalog-story-wiring";
import type { CatalogStoryWiringArgs } from "./catalog-story-wiring";
import type { NavAction } from "./nav-state";

// `unit` 계층: 막간 이야기의 나가는 길. 이야기는 결과 화면의 「Next lesson」 위에 쌓일 수 있어서(push), 끝내기 ·
// 건너뛰기 · 나가기가 한 칸만 돌아가면(`back`) 같은 INT를 가리키는 결과 화면이 다시 서고 그 버튼이 같은 이야기를
// 또 엽니다(무한 반복). 그래서 셋 다 쌓인 화면을 걷고 지도(탭 루트)로 갑니다(`backToRoot`).

function wiring() {
  const dispatch = vi.fn<(action: NavAction) => void>();
  const args = {
    episodeContent: { catalog: [] },
    catalogSections: [],
    catalogProgress: {},
    setCatalogProgress: vi.fn(),
    dispatch,
    episodeIntroEventSink: null,
    learnerFill: {},
  } as unknown as CatalogStoryWiringArgs;
  return { story: withCatalogStory({} as unknown as CatalogLessonWiring, args), dispatch };
}

test("SW1. 이야기를 끝내면(배너가 닫힘) 지도로 간다 — 결과 화면으로 한 칸만 돌아가지 않는다", () => {
  const { story, dispatch } = wiring();
  story.onFinishCatalogStory("u01", "INT");
  expect(dispatch).toHaveBeenCalledWith({ type: "backToRoot" });
  expect(dispatch).not.toHaveBeenCalledWith({ type: "back" });
});

test("SW2. 건너뛰면 지도로 간다", () => {
  const { story, dispatch } = wiring();
  story.onSkipCatalogStory("u01", "INT");
  expect(dispatch).toHaveBeenCalledWith({ type: "backToRoot" });
});

test("SW3. 나가면 지도로 간다", () => {
  const { story, dispatch } = wiring();
  story.onExitCatalogStory("u01", "INT", "story");
  expect(dispatch).toHaveBeenCalledWith({ type: "backToRoot" });
});

// 분석 속성(ADR-0223 D2 · D3): 문자 · 전화 막간의 상대가 메신저 인물이면 그 id를, 결정 이벤트는 컷 수를 싣는다.
function storyWiring(story: unknown) {
  const sink = vi.fn();
  const args = {
    episodeContent: {
      catalog: [
        { id: "u06", status: "ready", version: "v1", episode: { units: [{ id: "INT", story }] } },
      ],
    },
    catalogSections: [],
    catalogProgress: {},
    setCatalogProgress: vi.fn(),
    dispatch: vi.fn(),
    episodeIntroEventSink: sink,
    learnerFill: {},
  } as unknown as CatalogStoryWiringArgs;
  return { story: withCatalogStory({} as unknown as CatalogLessonWiring, args), sink };
}

test("SW4. 문자 막간의 상대가 성을 뺀 인물 이름이면 그 인물 id와 컷 수를 싣는다", () => {
  const { story, sink } = storyWiring({
    form: "message",
    cuts: [{}, {}, {}],
    chat: { counterpart: "도윤", turns: [{}] },
  });
  story.onFinishCatalogStory("u06", "INT");
  expect(sink).toHaveBeenCalledWith({
    name: "episode_story_completed",
    episodeId: "u06",
    unitKey: "INT",
    form: "message",
    characterId: "doyun",
    cutCount: "3",
  });
});

test("SW5. 전화 막간의 상대가 인물이 아니면(가게) characterId 키가 없다", () => {
  const { story, sink } = storyWiring({
    form: "call",
    cuts: [{}],
    call: { counterpart: "익선 게스트하우스", lines: [{}] },
  });
  story.onExitCatalogStory("u06", "INT", "story");
  const [event] = sink.mock.calls[0] as [Record<string, unknown>];
  expect(event).not.toHaveProperty("characterId");
  expect(event).toMatchObject({ name: "episode_story_exited", form: "call", cutCount: "1" });
});
