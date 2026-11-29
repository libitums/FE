import { expect, test } from "vitest";
import { MISSION_SCENE_ART_PATH } from "@libitums/companion-contract";

import {
  coverSceneArtOf,
  goalTallyOf,
  isActionLine,
  justDoneGoals,
  missionSceneArtOf,
  nextGoalOf,
  sceneLinesOf,
  sceneReplayLineOf,
  SCENE_ART_PATH,
} from "./mission-scene";
import type { MissionGoalState, MissionLine } from "./roleplay-mission.contract";

// `unit` 계층(MS-U1 ~): 장면 몰입형 대화 화면(안 A)의 순수 규칙 — 방금 이룬 목표(토스트) · 다음 목표 · 목표 점 수 · 자막에 설
// 상대역 줄과 직전 내 말 · 다시 듣기 대상 · 캐릭터 그림 표(미션 id → 에피소드 컷, 크롭)와 표지 대체.

const goal = (id: string, required: boolean, done = false): MissionGoalState => ({
  id,
  required,
  done,
  label: { en: id },
});

const them = (id: string, ko: string, messageId: string | null = "m1"): MissionLine => ({
  kind: "them",
  id,
  messageId,
  ko,
  translation: null,
});

const me = (id: string, ko: string): MissionLine => ({
  kind: "me",
  id,
  serverId: null,
  ko,
  inputMode: "voice",
  failed: false,
  correction: null,
});

test("MS-U1 방금 이룬 목표 — 앞에 없던 이룸만, 필수가 먼저", () => {
  const before = [goal("bag", true), goal("pay", true), goal("ask", false, true)];
  const after = [goal("bag", true), goal("pay", true, true), goal("ask", false, true)];
  expect(justDoneGoals(before, after).map((g) => g.id)).toEqual(["pay"]);
  const both = [goal("bag", true), goal("ask", false)];
  const bothDone = [goal("bag", true, true), goal("ask", false, true)].reverse();
  expect(justDoneGoals(both, bothDone).map((g) => g.id)).toEqual(["bag", "ask"]);
  expect(justDoneGoals(after, after)).toEqual([]);
});

test("MS-U2 다음 목표 — 못 이룬 필수 먼저, 없으면 선택, 다 이루면 null", () => {
  expect(nextGoalOf([goal("ask", false), goal("bag", true, true), goal("pay", true)])?.id).toBe(
    "pay",
  );
  expect(nextGoalOf([goal("bag", true, true), goal("ask", false)])?.id).toBe("ask");
  expect(nextGoalOf([goal("bag", true, true)])).toBeNull();
});

test("MS-U3 목표 점 수 — 이룬 필수 / 필수 수", () => {
  expect(goalTallyOf([goal("a", true, true), goal("b", true), goal("c", false, true)])).toEqual({
    done: 1,
    required: 2,
  });
});

test("MS-U4 자막 줄 — 마지막 상대역 묶음과 직전 내 말", () => {
  const lines = [
    them("t1", "봉투 드릴까요?"),
    me("me-1", "봉투 안 필요해요"),
    them("t2", "*고개를 끄덕인다*", "m2"),
    them("t3", "네. 삼천 원입니다.", "m2"),
  ];
  const scene = sceneLinesOf(lines);
  expect(scene.theirs.map((line) => line.id)).toEqual(["t2", "t3"]);
  expect(scene.mine?.id).toBe("me-1");
  // 답을 기다리는 동안(내 말이 마지막)도 상대역 묶음은 앞 질문 — 자막 상자는 그 자리에 입력 중 점을 세웁니다.
  const awaiting = sceneLinesOf(lines.slice(0, 2));
  expect(awaiting.theirs.map((line) => line.id)).toEqual(["t1"]);
  expect(awaiting.mine?.id).toBe("me-1");
  expect(sceneLinesOf([])).toEqual({ theirs: [], mine: null });
});

test("MS-U5 다시 듣기 대상 — 지문(*…*) · 서버 id 없는 줄은 건너뛴다", () => {
  expect(isActionLine("*웃는다*")).toBe(true);
  expect(isActionLine("네")).toBe(false);
  const theirs = sceneLinesOf([them("t1", "*웃는다*", "m1"), them("t2", "네", "m1")]).theirs;
  expect(sceneReplayLineOf(theirs)?.id).toBe("t2");
  expect(sceneReplayLineOf(sceneLinesOf([them("t1", "네", null)]).theirs)).toBeNull();
});

test("MS-U6 캐릭터 그림 — 1화 · 6화는 점원 정면 컷을 콘텐츠 경로로, 표에 없으면 null", () => {
  const imageUrlOf = (path: string) => `https://cdn/${path.replace(/^content\//, "")}`;
  expect(missionSceneArtOf("u01-water", imageUrlOf)).toEqual({
    imageUrl: "https://cdn/images/u01-water/pre-5.webp",
    zoom: expect.any(Number) as number,
    shiftY: 0,
  });
  expect(missionSceneArtOf("u06-cafe", imageUrlOf)?.imageUrl).toBe(
    "https://cdn/images/u06-cafe/pre-5-v2.webp",
  );
  expect(missionSceneArtOf("u99-none", imageUrlOf)).toBeNull();
  expect(missionSceneArtOf("u01-water", () => null)).toBeNull();
});

test("MS-U7 표지 대체 — 표에 없으면 미리보기 표지 그림을 가운데 맞춤으로, 표지도 없으면 null", () => {
  expect(coverSceneArtOf("https://cdn/cover.webp")).toEqual({
    imageUrl: "https://cdn/cover.webp",
    zoom: 1,
    shiftY: 0.5,
  });
  expect(coverSceneArtOf(null)).toBeNull();
});

test("MS-U8 서버 장면 그림이 먼저 — 서버 값(허용 경로 · 범위 안) → 앱 표 → null 순서", () => {
  const imageUrlOf = (path: string) => `https://cdn/${path.replace(/^content\//, "")}`;
  const server = { path: "content/images/u06-cafe/pre-7.webp", zoom: 1.4, shiftY: 0.3 };
  expect(missionSceneArtOf("u06-cafe", imageUrlOf, server)).toEqual({
    imageUrl: "https://cdn/images/u06-cafe/pre-7.webp",
    zoom: 1.4,
    shiftY: 0.3,
  });
  // 표에 없는 새 미션도 서버 값이면 그 그림.
  expect(missionSceneArtOf("u09-new", imageUrlOf, server)?.imageUrl).toBe(
    "https://cdn/images/u06-cafe/pre-7.webp",
  );
  // 서버 값이 없거나(옛 서버 · null) 허용 밖이면 무시하고 앱 표.
  const table = "https://cdn/images/u06-cafe/pre-5-v2.webp";
  for (const bad of [
    undefined,
    null,
    { ...server, path: "https://evil.example/x.webp" },
    { ...server, path: "content/images/../x.webp" },
    { ...server, path: "content/audio/u06-cafe/a.mp3" },
    { ...server, zoom: 3 },
    { ...server, zoom: Number.NaN },
    { ...server, shiftY: -1 },
    { path: server.path },
    "content/images/u06-cafe/pre-7.webp",
    [server.path, 1.1, 0],
  ])
    expect(missionSceneArtOf("u06-cafe", imageUrlOf, bad)?.imageUrl).toBe(table);
  expect(missionSceneArtOf("u09-new", imageUrlOf, null)).toBeNull();
  // 서버 경로를 주소로 못 풀면 앱 표로.
  const onlyTable = (path: string) => (path.endsWith("pre-7.webp") ? null : imageUrlOf(path));
  expect(missionSceneArtOf("u06-cafe", onlyTable, server)?.imageUrl).toBe(table);
  // 허용 경로는 계약과 같은 글자다.
  expect(SCENE_ART_PATH.source).toBe(MISSION_SCENE_ART_PATH.source);
});
