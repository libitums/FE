// 학습 · 이야기 이벤트에 실행 단위 속성을 덧싣는 sink 감싸개입니다(ADR-0223). 이벤트를 만드는 결선 · 화면은 그대로 두고,
// 나가는 길목에서 앞선 이벤트를 기억해 붙입니다.
//   - D1 레슨 실행: `episode_lesson_started`가 실행을 열고(`lessonRunId` · `runNumber`), 같은 유닛의 문항 · 끝 이벤트가
//     그 값을 받습니다. 문항은 `answerSeenBefore`도 받습니다.
//   - D3 이야기 체류: `*_viewed`가 시각을 적고, 결정 이벤트(건너뜀 · 나감 · 끝까지 봄)가 지난 초를 받습니다.
// 대사 · 답 글자는 기억하지 않습니다 — 기기에 남기는 것은 유닛별 실행 수와 정답을 본 문항 열쇠뿐입니다.

import type { AnalyticsEventSinks } from "./analytics.contract";
import { getItem, isStorageAvailable, setItem } from "./storage";
import type { EpisodeIntroEvent } from "../screens/episode-intro/episode-intro.contract";

export type LearningRunStore = {
  /** 그 유닛의 실행 번호를 하나 올려 돌려줍니다(첫 실행 1). */
  readonly nextRunNumber: (unit: string) => number;
  readonly answerSeen: (item: string) => boolean;
  readonly markAnswerSeen: (item: string) => void;
};

export const learningRunsStorageKey = "libitum.analytics.lesson-runs";
export const answersSeenStorageKey = "libitum.analytics.answers-seen";
/** 정답을 본 문항 열쇠는 최근 것부터 이만큼만 둡니다 — 저장소가 끝없이 늘지 않게. */
export const answersSeenLimit = 4000;

function readJson(key: string): unknown {
  try {
    if (!isStorageAvailable()) return null;
    const raw = getItem(key);
    return raw === null ? null : (JSON.parse(raw) as unknown);
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    if (isStorageAvailable()) setItem(key, JSON.stringify(value));
  } catch {
    // 적지 못해도 이번 실행은 메모리로 셉니다.
  }
}

/** 기기 저장 판 — 저장소가 없으면 이번 실행 메모리로만 셉니다. */
export function deviceLearningRunStore(): LearningRunStore {
  const storedRuns = readJson(learningRunsStorageKey);
  const runs: Record<string, number> =
    storedRuns !== null && typeof storedRuns === "object" && !Array.isArray(storedRuns)
      ? Object.fromEntries(
          Object.entries(storedRuns as Record<string, unknown>).filter(
            (entry): entry is [string, number] =>
              typeof entry[1] === "number" && Number.isInteger(entry[1]) && entry[1] > 0,
          ),
        )
      : {};
  const storedSeen = readJson(answersSeenStorageKey);
  const seen: string[] = Array.isArray(storedSeen)
    ? storedSeen.filter((value): value is string => typeof value === "string")
    : [];
  const seenSet = new Set(seen);
  return {
    nextRunNumber: (unit) => {
      const next = (runs[unit] ?? 0) + 1;
      runs[unit] = next;
      writeJson(learningRunsStorageKey, runs);
      return next;
    },
    answerSeen: (item) => seenSet.has(item),
    markAnswerSeen: (item) => {
      if (seenSet.has(item)) return;
      seenSet.add(item);
      seen.push(item);
      while (seen.length > answersSeenLimit) {
        const dropped = seen.shift();
        if (dropped !== undefined) seenSet.delete(dropped);
      }
      writeJson(answersSeenStorageKey, seen);
    },
  };
}

/** 무작위 실행 id — 사람을 가리지 않는 표시라 암호 품질은 필요 없습니다. */
export function newLessonRunId(
  now: () => number = Date.now,
  random: () => number = Math.random,
): string {
  const time = now().toString(36);
  const noise = Math.floor(random() * 36 ** 8)
    .toString(36)
    .padStart(8, "0");
  return `${time}${noise}`;
}

type Clock = () => number;

type OpenRun = { readonly unit: string; readonly lessonRunId: string; readonly runNumber: string };

const unitOf = (episodeId: string, unitKey: string): string => `${episodeId}:${unitKey}`;
// 같은 itemId가 판마다 다른 문제로 쓰일 수 있어 판 버전까지 열쇠에 넣습니다. 버전이 없으면 id만 씁니다.
const itemOf = (episodeId: string, itemId: string, contentVersion: string | undefined): string =>
  contentVersion === undefined
    ? `${episodeId}:${itemId}`
    : `${episodeId}:${itemId}@${contentVersion}`;

const elapsedOf = (startedAt: number | undefined, now: number): string | undefined =>
  startedAt === undefined ? undefined : String(Math.max(0, Math.floor((now - startedAt) / 1000)));

/** 학습 sink를 감싸 레슨 실행 · 이야기 체류 속성을 덧싣습니다. 없는 sink는 그대로입니다. */
export function withLearningRunProperties(
  sinks: AnalyticsEventSinks,
  store: LearningRunStore,
  clock: Clock = Date.now,
  newRunId: () => string = newLessonRunId,
): AnalyticsEventSinks {
  const sink = sinks.episodeIntroEventSink;
  if (sink === null) return sinks;
  let run: OpenRun | null = null;
  const viewedAt = new Map<string, number>();

  const withRun = (episodeId: string, unitKey: string) =>
    run !== null && run.unit === unitOf(episodeId, unitKey)
      ? { lessonRunId: run.lessonRunId, runNumber: run.runNumber }
      : {};

  const decorate = (event: EpisodeIntroEvent): EpisodeIntroEvent => {
    switch (event.name) {
      case "episode_lesson_started": {
        const unit = unitOf(event.episodeId, event.unitKey);
        run = { unit, lessonRunId: newRunId(), runNumber: String(store.nextRunNumber(unit)) };
        return { ...event, lessonRunId: run.lessonRunId, runNumber: run.runNumber };
      }
      case "episode_item_answered": {
        const item = itemOf(event.episodeId, event.itemId, event.contentVersion);
        const answerSeenBefore = store.answerSeen(item);
        // 맞혔거나 틀려서 정답이 공개됐거나 정답 보기를 썼으면 이 뒤로는 본 문항입니다. 건너뜀은 정답을 보이지 않습니다.
        if (event.result !== "skipped" || event.hintUsed === "show") store.markAnswerSeen(item);
        return { ...event, ...withRun(event.episodeId, event.unitKey), answerSeenBefore };
      }
      case "episode_lesson_finished": {
        const decorated = { ...event, ...withRun(event.episodeId, event.unitKey) };
        if (run !== null && run.unit === unitOf(event.episodeId, event.unitKey)) run = null;
        return decorated;
      }
      case "episode_intro_viewed":
        viewedAt.set(`${event.episodeId}:intro`, clock());
        return event;
      case "episode_story_viewed":
        viewedAt.set(unitOf(event.episodeId, event.unitKey), clock());
        return event;
      case "episode_intro_skipped":
      case "episode_intro_exited":
      case "episode_prologue_completed": {
        const elapsedSeconds = elapsedOf(viewedAt.get(`${event.episodeId}:intro`), clock());
        return elapsedSeconds === undefined ? event : { ...event, elapsedSeconds };
      }
      case "episode_story_skipped":
      case "episode_story_exited":
      case "episode_story_completed": {
        const elapsedSeconds = elapsedOf(
          viewedAt.get(unitOf(event.episodeId, event.unitKey)),
          clock(),
        );
        return elapsedSeconds === undefined ? event : { ...event, elapsedSeconds };
      }
      default:
        return event;
    }
  };

  return {
    ...sinks,
    episodeIntroEventSink: (event) => {
      let decorated = event;
      try {
        decorated = decorate(event);
      } catch {
        // 덧싣기가 실패해도 원래 이벤트는 나갑니다.
      }
      sink(decorated);
    },
  };
}
