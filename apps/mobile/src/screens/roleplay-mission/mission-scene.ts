// 장면 몰입형 대화 화면(안 A, 2026-11-29 사용자 결정)의 순수 규칙입니다 — 방금 이룬 목표(토스트) · 다음 목표 · 목표 점 수 · 자막 상자에
// 설 상대역 줄과 직전 내 말 · 다시 듣기 대상 · 캐릭터 그림 표. UI를 import하지 않습니다.

import type { MissionGoalState, MissionLine, MissionSceneArt } from "./roleplay-mission.contract";

export type { MissionSceneArt };

type TheirLine = Extract<MissionLine, { kind: "them" }>;
type MyLine = Extract<MissionLine, { kind: "me" }>;

/** 앞 목록에 없던 이룸 — 필수가 먼저(토스트는 첫째를 보입니다). 목표는 되돌리지 않으므로 늘어난 것만 셉니다. */
export function justDoneGoals(
  before: readonly MissionGoalState[],
  after: readonly MissionGoalState[],
): readonly MissionGoalState[] {
  const was = new Set(before.filter((goal) => goal.done).map((goal) => goal.id));
  const fresh = after.filter((goal) => goal.done && !was.has(goal.id));
  return [...fresh.filter((goal) => goal.required), ...fresh.filter((goal) => !goal.required)];
}

/** HUD 아래 「Next · …」 — 못 이룬 필수 먼저, 없으면 못 이룬 선택, 다 이뤘으면 `null`. */
export function nextGoalOf(goals: readonly MissionGoalState[]): MissionGoalState | null {
  return (
    goals.find((goal) => goal.required && !goal.done) ?? goals.find((goal) => !goal.done) ?? null
  );
}

/** 목표 점 옆 「n/m」 — 이룬 필수 수 / 필수 수. */
export function goalTallyOf(goals: readonly MissionGoalState[]): {
  readonly done: number;
  readonly required: number;
} {
  const required = goals.filter((goal) => goal.required);
  return { done: required.filter((goal) => goal.done).length, required: required.length };
}

/** 행동 · 서술 지문(「*…*」) — 서버가 읽지 않으므로 다시 듣기 대상이 아닙니다. */
export const isActionLine = (ko: string): boolean => ko.startsWith("*") && ko.endsWith("*");

/** 자막 상자에 설 마지막 상대역 묶음(이어진 상대역 줄들)과 화면에 한 줄로 남길 직전 내 말. */
export function sceneLinesOf(lines: readonly MissionLine[]): {
  readonly theirs: readonly TheirLine[];
  readonly mine: MyLine | null;
} {
  let end = lines.length - 1;
  while (end >= 0 && lines[end]?.kind !== "them") end -= 1;
  let start = end;
  while (start > 0 && lines[start - 1]?.kind === "them") start -= 1;
  const theirs = end < 0 ? [] : (lines.slice(start, end + 1) as TheirLine[]);
  let mine: MyLine | null = null;
  for (let index = lines.length - 1; index >= 0 && mine === null; index -= 1) {
    const line = lines[index];
    if (line?.kind === "me") mine = line;
  }
  return { theirs, mine };
}

/** 자막 상자의 다시 듣기가 부를 줄 — 서버 메시지 id가 있고 지문이 아닌 첫 줄. 없으면 `null`(단추 없음). */
export function sceneReplayLineOf(theirs: readonly TheirLine[]): TheirLine | null {
  return theirs.find((line) => line.messageId !== null && !isActionLine(line.ko)) ?? null;
}

/**
 * 앱 표(옛 서버 · 서버 값이 없을 때) — 미션 id → 에피소드 장면 컷(상대가 계산대 너머 정면에 선 그림). 1화 pre-5(「계산대 위에 생수
 * 한 병. 건너편에 점원이 서 있다.」) · 6화 pre-5-v2(「도윤이 고개를 들다 눈이 마주친다.」). 2026-11-30부터 미션 파일의 `sceneArt`가
 * 같은 값을 서버에서 내려 줍니다(ADR-0193 개정) — 표는 칸을 모르는 옛 서버를 위한 대체입니다.
 * 경로는 에피소드 JSON의 `image_url` 그대로이고 콘텐츠 그림 포트가 원격 주소로 풉니다.
 */
const SCENE_ART: Readonly<
  Record<string, { readonly path: string; readonly zoom: number; readonly shiftY: number }>
> = {
  "u01-water": { path: "content/images/u01-water/pre-5.webp", zoom: 1.1, shiftY: 0 },
  "u06-cafe": { path: "content/images/u06-cafe/pre-5-v2.webp", zoom: 1.1, shiftY: 0 },
};

/** 계약 `MISSION_SCENE_ART_PATH`와 같은 글자(값을 가져오면 zod가 번들에 들어가 옮겨 둡니다 — 단위 테스트가 같은지 봅니다). */
export const SCENE_ART_PATH =
  /^content\/images\/[a-z0-9]+(?:-[a-z0-9]+)*\/[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*\.(?:webp|png|jpe?g)$/;

const within = (value: unknown, min: number, max: number): value is number =>
  typeof value === "number" && value >= min && value <= max;

/** 서버의 `sceneArt`(목록 칸, 모양을 믿지 않음) — 허용 경로 · 범위 안이면 그 값, 아니면 null(무시). */
function serverSceneArtOf(
  raw: unknown,
): { readonly path: string; readonly zoom: number; readonly shiftY: number } | null {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return null;
  const { path, zoom, shiftY } = raw as Record<string, unknown>;
  if (typeof path !== "string" || path.length > 200 || !SCENE_ART_PATH.test(path)) return null;
  return within(zoom, 1, 2) && within(shiftY, 0, 1) ? { path, zoom, shiftY } : null;
}

/**
 * 대화 화면의 장면 그림 — 서버 값(`sceneArt`) → 앱 표 → null(화면이 표지로 대체) 순서. 서버 값이 허용 밖이거나 주소로 풀리지
 * 않으면 앱 표로 내려갑니다.
 */
export function missionSceneArtOf(
  missionId: string,
  imageUrlOf: (path: string) => string | null,
  server?: unknown,
): MissionSceneArt | null {
  for (const entry of [serverSceneArtOf(server), SCENE_ART[missionId] ?? null]) {
    if (entry === null) continue;
    const imageUrl = imageUrlOf(entry.path);
    if (imageUrl !== null) return { imageUrl, zoom: entry.zoom, shiftY: entry.shiftY };
  }
  return null;
}

/** 표에 없는 미션은 미리보기 표지 그림(에피소드 첫 그림)을 가운데 맞춤으로 깝니다. 표지도 없으면 짙은 바탕. */
export function coverSceneArtOf(coverUrl: string | null): MissionSceneArt | null {
  return coverUrl === null ? null : { imageUrl: coverUrl, zoom: 1, shiftY: 0.5 };
}
