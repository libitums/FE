// 대화 평가: 학습자 역할(서브에이전트)이 한 턴씩 부르는 실행기. 운영 턴(`chat-send-turn.ts`)의 답 부분을 그대로 따른다 — 화제 상태 · 분기 지시
// (`chooseBranch`) · 스토리 카드(`pickStory`) · 학습 표현 결과(`resolveLearning`) · 다음 화제 상태(`nextTopicState`). 검사 · 피드백 · 번역 · 칩 ·
// 기억 · 요약은 부르지 않는다(답 품질만 본다).
//
//   새 대화: turn.ts new --conv <파일> --character duksu --model haiku@low [--learning ep2] [--age adult] [--l1 en] [--speech polite] [--tier standard]
//            [--intimacy 0] [--pref polite|casual] — 학습자가 고른 말 단계(ADR-0218). 턴마다 상태 줄의 speech_request를 운영 턴 마무리처럼 적는다.
//   한 턴:   turn.ts say --conv <파일> --text "학습자 말"
//   보기:    turn.ts show --conv <파일>
//   사진:    turn.ts photo --conv <파일> [--status complete|failed] — 마지막 캐릭터 말을 스냅샷으로(ADR-0215). 운영 장면 설계(Haiku)로 계획을 만들고,
//            다음 턴부터 운영처럼 대화 창 안의 완성 사진 최근 3장을 이번 턴 지시에 싣는다. failed는 학습자에게 「안 나왔다」만 보이고 싣지 않는다.

import { existsSync, readFileSync, writeFileSync } from "node:fs";

import type {
  HistoryEntry,
  LlmUsage,
  PersonaCard,
  TopicState,
} from "../../supabase/functions/_shared/chat-send.contract.ts";
import {
  learningDay,
  learningSettingsFrom,
  resolveLearning,
} from "../../supabase/functions/_shared/chat-send-learning.ts";
import { turnDirective, withPhotos } from "../../supabase/functions/_shared/chat-send-story.ts";
import { photoNote, turnPhotosFrom } from "../../supabase/functions/_shared/chat-send-photos.ts";
import {
  chooseBranch,
  nextTopicState,
  topicStateFrom,
} from "../../supabase/functions/_shared/companion-branching.ts";
import type { LearningContext } from "../../supabase/functions/_shared/companion-learning.contract.ts";
import { systemSplit } from "../../supabase/functions/_shared/companion-llm.ts";
import {
  companionSystemPrompt,
  joinDirectives,
} from "../../supabase/functions/_shared/companion-prompt.ts";
import {
  collectSegments,
  createSegmentSplitter,
  type SegmentDelta,
} from "../../supabase/functions/_shared/companion-segments.ts";
import { eligibleBeats, pickStory } from "../../supabase/functions/_shared/companion-story.ts";

import { argValue, costOf, learningContext, personas, replyLlm } from "./lib.ts";
import { photoPlan } from "./photo-plan.ts";
import { collect, historyText, pick } from "./bestof.ts";
import {
  dropRepeatedAction,
  replyViolations,
  retryDirective,
} from "../../supabase/functions/_shared/companion-reply-check.ts";
import {
  appliedSpeech,
  replyCheckLevel,
  speechPrefFrom,
} from "../../supabase/functions/_shared/companion-speech-level.ts";

type Segment = { kind: string; text: string };
type Conversation = {
  model: string;
  characterId: string;
  persona: PersonaCard;
  speechLevel: "polite" | "casual" | "slang";
  /** 학습자가 고른 말 단계(ADR-0218, 운영 `relationships.speech_pref`). */
  speechPref?: "polite" | "casual" | null;
  ageBand: "adult" | "minor" | "unknown";
  romanceTier: "open" | "standard";
  l1: string | null;
  learningKey: string;
  learning: LearningContext;
  topicState: Partial<TopicState> | null;
  intimacy: number;
  history: HistoryEntry[];
  /** 스냅샷(ADR-0215) — `at`은 history 안 캐릭터 말의 자리. */
  photos?: {
    at: number;
    status: "complete" | "failed";
    prompt: Record<string, unknown> | null;
    afterTurn: number;
  }[];
  turns: {
    user: string;
    reply: Segment[];
    branch: string | null;
    directive: string | null;
    learned: boolean;
    /** 이 답에 적용한 말 단계(요청 전 값) · 이 답이 적은 말 단계 요청 · 상태 줄이 없었나(ADR-0218 평가). */
    appliedBefore?: string;
    speechRequest?: string | null;
    stateMissing?: boolean;
    ms: number;
    firstMs: number | null;
    usage: LlmUsage[];
    cost: number;
  }[];
};

// 운영의 첫 인사(origin greeting)는 인물마다 정해진 글이다(운영 DB 표본).
const greetings: Record<string, string[]> = {
  duksu: [
    "안녕하세요! 덕수쌤이에요.",
    "한국어나 한국 문화에 대해 궁금한 게 있으면 언제든지 물어봐요.",
  ],
  daeun: ["안녕하세요! 송다은이에요.", "어느 나라에서 왔어요? 저 외국인 친구 처음이에요!"],
  geonwoo: ["안녕하세요! 임건우예요.", "한국 음식 뭐 좋아해요? 맛집 알려 줄게요."],
};

const command = process.argv[2];
const newPhotoLine =
  "you do not send photos on your own; the learner can make one with the photo button. ";
const oldPhotoLine = "you cannot attach photos yourself. ";
const path = argValue("conv");

const load = (): Conversation => JSON.parse(readFileSync(path, "utf8")) as Conversation;
const save = (conv: Conversation) => writeFileSync(path, JSON.stringify(conv, null, 1));
const speak = (segments: readonly Segment[]) =>
  segments.map((s) => (s.kind === "action" ? `(${s.text})` : s.text)).join("\n");

if (command === "new") {
  if (existsSync(path) && !process.argv.includes("--force")) throw new Error(`${path} exists`);
  const characterId = argValue("character");
  const persona = personas().get(characterId);
  if (!persona) throw new Error(`unknown character ${characterId}`);
  const learningKey = argValue("learning", "ep2");
  const greeting = greetings[characterId] ?? [`안녕하세요! ${persona.name}이에요.`];
  const conv: Conversation = {
    model: argValue("model"),
    characterId,
    persona,
    speechLevel: argValue("speech", "polite") as Conversation["speechLevel"],
    speechPref: speechPrefFrom(argValue("pref", "")),
    ageBand: argValue("age", "adult") as Conversation["ageBand"],
    romanceTier: argValue("tier", "standard") as Conversation["romanceTier"],
    l1: argValue("l1", "en"),
    learningKey,
    learning: learningContext(learningKey) as unknown as LearningContext,
    topicState: null,
    intimacy: Number(argValue("intimacy", "0")),
    history: [
      { role: "assistant", segments: greeting.map((text) => ({ kind: "speech" as const, text })) },
    ],
    turns: [],
  };
  save(conv);
  console.log(`${persona.name}:\n${greeting.join("\n")}`);
} else if (command === "say") {
  const conv = load();
  const text = argValue("text").trim();
  if (text === "") throw new Error("empty --text");
  const now = Date.now();
  const topicState = topicStateFrom(conv.topicState);
  const learning = conv.learning;
  const settings = learningSettingsFrom(learning);
  // 끝의 `+lt`: 운영의 턴 뒤 작업을 흉내 낸다(i16) — 요약(최근 20개를 남기고 그 밖에 30개가 모이면, companion_summary_source와 같은 값)과
  // 기억(유저 메시지 5개마다, settings.memory_every 기본값). 답 모델과 같은 계층의 summarize · extractMemories를 그대로 부른다.
  const longTerm = /\+lt/.test(conv.model);
  const today = learningDay(now);
  const story = pickStory(conv.characterId, learning.episodes, topicState, now);
  const branch = chooseBranch(topicState, {
    userText: text,
    persona: conv.persona,
    learning: {
      pool: learning.expressions,
      episodes: learning.episodes,
      settings,
      manualEmpty: false,
      chipsOn: true,
      today,
    },
    random: Math.random,
    beats: eligibleBeats(conv.characterId, learning.episodes, topicState.beatsUsed),
  });
  const prompt = companionSystemPrompt({
    persona: conv.persona,
    characterId: conv.characterId,
    speechLevel: conv.speechLevel,
    speechPref: conv.speechPref ?? null,
    intimacy: conv.intimacy,
    ageBand: conv.ageBand,
    l1: conv.l1,
    expressions: learning.expressions,
    summary: longTerm ? (conv.summary ?? null) : null,
    feedbackMode: "separate",
    memories: longTerm ? ((conv.memories ?? []) as string[]) : [],
    directive: null,
    story: story.text,
    romanceTier: conv.romanceTier,
  });
  // 운영 `companion_turn_photos` — 대화 창(요약 뒤) 안의 완성 사진 최근 3장(메시지가 새것부터).
  const windowStart = longTerm ? (conv.summarizedUntil ?? 0) : 0;
  const rows = (conv.photos ?? [])
    .filter(
      (photo) => photo.status === "complete" && photo.prompt !== null && photo.at >= windowStart,
    )
    .sort((a, b) => b.at - a.at)
    .map((photo) => ({
      segments: (conv.history[photo.at] as { segments?: unknown }).segments,
      prompt: photo.prompt,
    }));
  // 끝의 `+nophoto`: 지금 운영(ADR-0215 전)처럼 — 사진 덩이 없음 · 사진 문장은 옛 글(「you cannot attach photos yourself」).
  const noPhoto = /\+nophoto/.test(conv.model);
  const photos = noPhoto ? null : photoNote(turnPhotosFrom(rows));
  const directive = turnDirective(
    withPhotos(null, photos),
    branch.directive,
    conv.persona,
    { speechLevel: conv.speechLevel, speechPref: conv.speechPref ?? null },
  );
  const usage: LlmUsage[] = [];
  // 모델 표기 끝의 `+bo2`: 답 2개를 만들고 Haiku 선택자가 고른다(best-of-2 실험, 하니스 전용).
  // 끝의 `+rc`: 답을 규칙 검사(companion-reply-check)하고 어기면 그 턴만 한 번 다시 만든다(i10).
  const recheck = /\+rc/.test(conv.model);
  const modelSpec = conv.model
    .replace(/\+rc/, "")
    .replace(/\+lt/, "")
    .replace(/\+nophoto/, "");
  const bestOf = /\+bo(\d)$/.exec(modelSpec);
  const llm = replyLlm(modelSpec.replace(/\+bo\d$/, ""), (entry) => usage.push(entry));
  let splitter = createSegmentSplitter();
  const deltas: SegmentDelta[] = [];
  let firstMs: number | null = null;
  let pickCost = 0;
  const request = {
    system: `${noPhoto ? prompt.stable.replace(newPhotoLine, oldPhotoLine) : prompt.stable}${systemSplit}${prompt.dynamic}`,
    history: longTerm ? conv.history.slice(conv.summarizedUntil ?? 0) : conv.history,
    userText: text,
    directive,
    signal: AbortSignal.timeout(60_000),
  };
  if (bestOf) {
    const n = Number(bestOf[1]);
    const candidates = await Promise.all(Array.from({ length: n }, () => collect(llm, request)));
    const chosen = await pick(
      conv.persona,
      conv.speechLevel,
      historyText(conv.persona.name, conv.history as never),
      text,
      candidates,
      (usd) => (pickCost += usd),
    );
    deltas.push(...splitter.push(candidates[chosen] ?? ""));
    firstMs = Date.now() - now;
  } else {
    for await (const chunk of llm.reply(request)) {
      const items = splitter.push(chunk);
      if (firstMs === null && items.length > 0) firstMs = Date.now() - now;
      deltas.push(...items);
    }
  }
  deltas.push(...splitter.end());
  let state = splitter.state();
  let segments = collectSegments(deltas).map(({ kind, text: t }) => ({ kind, text: t }));
  let retry: {
    first: string[];
    second: string[];
    firstReply: typeof segments;
    firstMs: number;
  } | null = null;
  const previousReplies = (
    conv.history as { role: string; segments?: { kind: string; text: string }[] }[]
  )
    .filter((entry) => entry.role === "assistant" && entry.segments !== undefined)
    .map((entry) => entry.segments as { kind: string; text: string }[]);
  // 적용할 말 단계(ADR-0218) — 이 답의 요청을 앞세운다(요청 턴은 아직 저장 전).
  const checkLevel = (s: typeof state) =>
    replyCheckLevel(conv.speechLevel, conv.speechPref ?? null, conv.persona.maxSpeechLevel, s);
  const found = recheck ? replyViolations(segments, checkLevel(state), previousReplies) : [];
  if (found.length > 0) {
    const firstDoneMs = Date.now() - now;
    const again = createSegmentSplitter();
    const raw = await collect(llm, {
      ...request,
      directive: joinDirectives(directive, retryDirective(found)),
    });
    const redo = collectSegments([...again.push(raw), ...again.end()]).map(({ kind, text: t }) => ({
      kind,
      text: t,
    }));
    const second = replyViolations(redo, checkLevel(again.state() ?? state), previousReplies);
    retry = { first: found, second, firstReply: segments, firstMs: firstDoneMs };
    if (redo.length > 0 && second.length <= found.length) {
      segments = redo;
      state = again.state() ?? state;
      splitter = again;
    }
  }
  if (recheck) {
    const last = [...conv.history].reverse().find((entry) => entry.role === "assistant") as
      | { segments?: { kind: string; text: string }[] }
      | undefined;
    segments = dropRepeatedAction(segments, last?.segments ?? null);
  }
  const result = resolveLearning(branch.learning, state, segments, false);
  conv.topicState = nextTopicState(topicState, {
    userText: text,
    turnState: state,
    action: branch.action,
    learning: result,
    today,
    maxSkipStreak: settings.maxSkipStreak,
    story,
    nowMs: now,
  });
  conv.intimacy = Math.max(0, conv.intimacy + (state?.intimacyDelta ?? 0));
  const appliedBefore = appliedSpeech(
    conv.speechLevel,
    conv.speechPref ?? null,
    conv.persona.maxSpeechLevel,
  ).level;
  // 운영 턴 마무리(`companion_finish_turn` p_speech_request)처럼 답이 간 턴의 요청을 적는다.
  if (segments.length > 0 && state?.speechRequest) conv.speechPref = state.speechRequest;
  conv.history.push({ role: "user", text });
  if (segments.length > 0) conv.history.push({ role: "assistant", segments: segments as never });
  conv.turns.push({
    user: text,
    reply: segments,
    branch: branch.action?.kind ?? null,
    directive,
    learned: result.done,
    appliedBefore,
    speechRequest: state?.speechRequest ?? null,
    stateMissing: state === null,
    ...(retry ? { retry } : {}),
    ms: Date.now() - now,
    firstMs,
    usage,
    cost: usage.reduce((sum, entry) => sum + costOf(entry), 0) + pickCost,
  });
  if (longTerm) await afterTurn(conv, llm, usage);
  save(conv);
  console.log(`${conv.persona.name}:\n${segments.length > 0 ? speak(segments) : "(빈 답 — 오류)"}`);
} else if (command === "photo") {
  const conv = load();
  const at = conv.history.map((entry) => entry.role).lastIndexOf("assistant");
  if (at < 0) throw new Error("no character message");
  const status = argValue("status", "complete") as "complete" | "failed";
  const entry = conv.history[at] as { segments: { kind: string; text: string }[] };
  const usage: LlmUsage[] = [];
  const prompt =
    status === "failed"
      ? null
      : await photoPlan({
          characterId: conv.characterId,
          characterName: conv.persona.name,
          segments: entry.segments as never,
          context: conv.history.slice(Math.max(0, at - 6), at).map((h) => ({
            role: h.role,
            text: h.role === "user" ? h.text : null,
            segments: h.role === "assistant" ? (h.segments as never) : null,
          })),
          ageBand: conv.ageBand,
          onUsage: (u) => usage.push(u),
        });
  const done = status === "complete" && prompt !== null;
  conv.photos = [
    ...(conv.photos ?? []),
    { at, status: done ? "complete" : "failed", prompt, afterTurn: conv.turns.length },
  ];
  save(conv);
  console.log(
    done
      ? `(사진이 도착했어요 — ${conv.persona.name}의 말 「${speak(entry.segments).replace(/\n/g, " ")}」의 장면: ${String(prompt!["action"])} — ${String(prompt!["setting"])}${prompt!["learner"] === "none" ? "" : " · 당신의 뒷모습/손도 나와요"})`
      : "(사진을 만들지 못했어요 — 엽전은 돌려받았어요.)",
  );
  void usage;
} else if (command === "show") {
  const conv = load();
  for (const entry of conv.history)
    console.log(
      entry.role === "user"
        ? `학습자: ${entry.text}`
        : `${conv.persona.name}: ${speak(entry.segments)}`,
    );
} else {
  throw new Error("usage: turn.ts new|say|show --conv <file> ...");
}

/** 운영 `companion-after-turn.ts`의 하니스 판 — 기억 묶음(유저 메시지 5개) · 요약(남길 20개 밖에 30개). 실패해도 턴은 그대로. */
async function afterTurn(conv: any, llm: any, usage: LlmUsage[]): Promise<void> {
  const keep = 20,
    summaryAfter = 30,
    memoryEvery = 5;
  conv.memories ??= [];
  conv.memoryUntil ??= 0;
  conv.summarizedUntil ??= 0;
  conv.longTermLog ??= [];
  try {
    const pending = conv.history.slice(conv.memoryUntil);
    if (pending.filter((entry: { role: string }) => entry.role === "user").length >= memoryEvery) {
      const refs = (conv.memories as string[]).map((content, index) => ({
        ref: `m${index + 1}`,
        content,
        shared: false,
        locked: false,
      }));
      const ops = await llm.extractMemories({
        messages: pending,
        existing: refs,
        minor: conv.ageBand !== "adult",
        signal: AbortSignal.timeout(60_000),
      });
      const next = [...conv.memories] as (string | null)[];
      for (const op of ops) {
        const index = op.op === "add" ? -1 : Number(String(op.ref).slice(1)) - 1;
        if (op.op === "add") next.push(op.content);
        else if (op.op === "update" && next[index] !== undefined) next[index] = op.content;
        else if (op.op === "forget" && next[index] !== undefined) next[index] = null;
      }
      conv.memories = next.filter((content): content is string => typeof content === "string");
      conv.memoryUntil = conv.history.length;
      conv.longTermLog.push({
        at: conv.turns.length,
        kind: "memory",
        ops: ops.length,
        total: conv.memories.length,
      });
    }
    const unsummarized = conv.history.slice(conv.summarizedUntil);
    const candidates = unsummarized.length - keep;
    if (candidates >= summaryAfter) {
      conv.summary = await llm.summarize({
        previous: conv.summary ?? null,
        messages: unsummarized.slice(0, candidates),
        signal: AbortSignal.timeout(60_000),
      });
      conv.summarizedUntil += candidates;
      conv.longTermLog.push({
        at: conv.turns.length,
        kind: "summary",
        summarized: candidates,
        chars: String(conv.summary).length,
      });
    }
  } catch (error) {
    conv.longTermLog.push({ at: conv.turns.length, kind: "error", message: String(error) });
  }
  void usage;
}
