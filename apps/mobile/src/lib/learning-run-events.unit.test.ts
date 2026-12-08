import { describe, expect, test } from "vitest";

import type { AnalyticsEventSinks } from "./analytics.contract";
import { nullSinks } from "./airbridge-events.test-support";
import {
  answersSeenLimit,
  newLessonRunId,
  withLearningRunProperties,
  type LearningRunStore,
} from "./learning-run-events";
import type { EpisodeIntroEvent } from "../screens/episode-intro/episode-intro.contract";

function memoryStore(): LearningRunStore & { readonly seen: Set<string> } {
  const runs = new Map<string, number>();
  const seen = new Set<string>();
  return {
    seen,
    nextRunNumber: (unit) => {
      const next = (runs.get(unit) ?? 0) + 1;
      runs.set(unit, next);
      return next;
    },
    answerSeen: (item) => seen.has(item),
    markAnswerSeen: (item) => void seen.add(item),
  };
}

function harness(store = memoryStore()) {
  const sent: Record<string, unknown>[] = [];
  let now = 1_000_000;
  let ids = 0;
  const base: AnalyticsEventSinks = {
    ...nullSinks,
    episodeIntroEventSink: (event) => void sent.push(event as unknown as Record<string, unknown>),
  };
  const sinks = withLearningRunProperties(
    base,
    store,
    () => now,
    () => `run-${++ids}`,
  );
  const emit = (event: EpisodeIntroEvent) => sinks.episodeIntroEventSink?.(event);
  return { sent, emit, store, advance: (ms: number) => void (now += ms) };
}

const started = (unitKey = "S1"): EpisodeIntroEvent => ({
  name: "episode_lesson_started",
  episodeId: "ep1",
  unitKey,
  unitRole: "lesson",
  questionCount: "2",
  shownItemCount: "2",
  skippedItemCount: "0",
});

const answered = (
  itemId: string,
  result: "correct" | "incorrect" | "skipped",
  extra: { hintUsed?: "listen" | "show"; contentVersion?: string; unitKey?: string } = {},
): EpisodeIntroEvent =>
  ({
    name: "episode_item_answered",
    episodeId: "ep1",
    unitKey: extra.unitKey ?? "S1",
    itemId,
    itemType: "LISTEN_SELECT",
    result,
    density: "regular",
    ...(extra.hintUsed === undefined ? {} : { hintUsed: extra.hintUsed }),
    ...(extra.contentVersion === undefined ? {} : { contentVersion: extra.contentVersion }),
  }) as EpisodeIntroEvent;

const finished = (unitKey = "S1"): EpisodeIntroEvent => ({
  name: "episode_lesson_finished",
  episodeId: "ep1",
  unitKey,
  unitRole: "lesson",
  verdict: "passed",
  correctCount: "1",
  questionCount: "2",
  skippedCount: "0",
});

describe("withLearningRunProperties: lesson runs (ADR-0223 D1)", () => {
  test("LR1. started, items and finished of one run share lessonRunId and runNumber", () => {
    const { sent, emit } = harness();
    emit(started());
    emit(answered("i1", "correct"));
    emit(finished());
    expect(sent.map((event) => [event.lessonRunId, event.runNumber])).toEqual([
      ["run-1", "1"],
      ["run-1", "1"],
      ["run-1", "1"],
    ]);
  });

  test("LR2. reopening the same unit gets a new id and the next runNumber; other units count separately", () => {
    const { sent, emit } = harness();
    emit(started("S1"));
    emit(finished("S1"));
    emit(started("S1"));
    emit(started("S2"));
    expect(sent.map((event) => [event.unitKey, event.lessonRunId, event.runNumber])).toEqual([
      ["S1", "run-1", "1"],
      ["S1", "run-1", "1"],
      ["S1", "run-2", "2"],
      ["S2", "run-3", "1"],
    ]);
  });

  test("LR3. events of another unit or after finish carry no run properties", () => {
    const { sent, emit } = harness();
    emit(started("S1"));
    emit(answered("i9", "correct", { unitKey: "S2" }));
    emit(finished("S1"));
    emit(answered("i1", "correct"));
    expect(sent[1]).not.toHaveProperty("lessonRunId");
    expect(sent[3]).not.toHaveProperty("lessonRunId");
  });

  test("LR4. answerSeenBefore is false on first judgement and true after a judged or revealed attempt", () => {
    const { sent, emit } = harness();
    emit(answered("i1", "incorrect"));
    emit(answered("i1", "correct"));
    emit(answered("i2", "skipped"));
    emit(answered("i2", "correct"));
    emit(answered("i3", "skipped", { hintUsed: "show" }));
    emit(answered("i3", "correct"));
    expect(sent.map((event) => event.answerSeenBefore)).toEqual([
      false,
      true,
      false,
      false,
      false,
      true,
    ]);
  });

  test("LR5. the seen key includes the content version: a reused item id in a new version starts unseen", () => {
    const { sent, emit } = harness();
    emit(answered("i1", "correct", { contentVersion: "v1" }));
    emit(answered("i1", "correct", { contentVersion: "v2" }));
    expect(sent.map((event) => event.answerSeenBefore)).toEqual([false, false]);
  });

  test("LR6. unrelated events pass through unchanged and a null sink stays null", () => {
    const { sent, emit } = harness();
    const viewed: EpisodeIntroEvent = {
      name: "episode_intro_continued",
      episodeId: "ep1",
      hasPrologue: true,
    };
    emit(viewed);
    expect(sent).toEqual([viewed]);
    expect(withLearningRunProperties(nullSinks, memoryStore())).toBe(nullSinks);
  });

  test("LR7. a throwing store still lets the original event out", () => {
    const store: LearningRunStore = {
      nextRunNumber: () => {
        throw new Error("storage");
      },
      answerSeen: () => false,
      markAnswerSeen: () => {},
    };
    const { sent, emit } = harness(store as ReturnType<typeof memoryStore>);
    emit(started());
    expect(sent).toHaveLength(1);
    expect(sent[0]).not.toHaveProperty("lessonRunId");
  });
});

describe("withLearningRunProperties: story dwell (ADR-0223 D3)", () => {
  test("SD1. story decisions carry whole seconds since the story was viewed", () => {
    const { sent, emit, advance } = harness();
    const base = { episodeId: "ep1", unitKey: "INT", form: "message" };
    emit({ name: "episode_story_viewed", ...base });
    advance(12_900);
    emit({ name: "episode_story_exited", ...base, stage: "story" });
    expect(sent[1]).toMatchObject({ elapsedSeconds: "12" });
  });

  test("SD2. cover decisions use the intro viewed time; without a viewed event there is no key", () => {
    const { sent, emit, advance } = harness();
    emit({ name: "episode_intro_skipped", episodeId: "ep2" });
    emit({ name: "episode_intro_viewed", episodeId: "ep1" });
    advance(3_000);
    emit({ name: "episode_prologue_completed", episodeId: "ep1", prologueKind: "cuts" });
    expect(sent[0]).not.toHaveProperty("elapsedSeconds");
    expect(sent[2]).toMatchObject({ elapsedSeconds: "3" });
  });
});

describe("newLessonRunId", () => {
  test("ID1. ids are lowercase base36 and differ with the random part", () => {
    const a = newLessonRunId(
      () => 1_700_000_000_000,
      () => 0.1,
    );
    const b = newLessonRunId(
      () => 1_700_000_000_000,
      () => 0.2,
    );
    expect(a).toMatch(/^[0-9a-z]+$/);
    expect(a).not.toBe(b);
  });

  test("ID2. the seen-answer cap is a positive bound", () => {
    expect(answersSeenLimit).toBeGreaterThan(0);
  });
});
