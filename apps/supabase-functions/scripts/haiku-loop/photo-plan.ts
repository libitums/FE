// 스냅샷 계획 만들기(ADR-0215 평가용) — 운영 v2m 장면 설계(`planSystem` · `PLAN_TOOL` · `planContent` · `normalizePlan`)를 운영 스냅샷 모델
// (Haiku 5.5)로 그대로 부른다. 기준 그림 · 옷장 묶음은 저장소 밖이라 기본 옷 한 벌짜리 가짜 묶음을 쓴다. 그림은 그리지 않는다 — 답 턴이 받는 것은
// 계획(`companion.media.prompt`)뿐이다. 같은 입력은 `data/photo-plans.json`에 남겨 다시 부르지 않는다(실행끼리 같은 그림).

import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import Anthropic from "@anthropic-ai/sdk";

import type { LlmUsage, Segment } from "../../supabase/functions/_shared/chat-send.contract.ts";
import {
  type Manifest,
  normalizePlan,
  PIPELINE,
  PLAN_TOOL,
  planContent,
  planSystem,
  suggestion,
} from "../../supabase/functions/_shared/companion-snapshot-v2.ts";
import type { ContextLine } from "../../supabase/functions/_shared/companion-snapshot-prompts.ts";

import { apiKey, here } from "./lib.ts";

// 운영 `companion.characters.media.look`(20261130) — 없는 인물은 카드에서 짧게.
const looks: Record<string, string> = {
  duksu:
    "Korean language teacher in his 30s: bald crown with one lock of front hair, horn-rimmed glasses, red bow tie, friendly comic expression.",
  yoonkyung:
    "69-year-old Korean woman who runs a small shop in Ikseon-dong: short silver-grey bob, thin angular glasses, small frame, thin knit or shirt with a cardigan and a dark apron, warm eye wrinkles.",
  mina: "Woman in her mid-20s traveling in Korea: honey dark-blonde wavy hair below the collarbone, almond eyes with grey-blue irises, distinct brows, casual clothes.",
  doyun:
    "22-year-old idol trainee who works at a cafe: dark brown hair, big round playful eyes with light brown irises, bright energetic expression.",
  jaemin:
    "29-year-old office worker who climbs on weekends: black heavy hair with bangs touching the brows, narrow calm eyes with heavy lids, thick straight brows, neat clothes.",
  seoyeon:
    "28-year-old tattoo artist and illustrator: black bob with blunt bangs, small tattoos on her forearms, oversized black shirt.",
  haejun:
    "31-year-old LP bar owner from Busan: wavy shoulder-length dark hair tied back, light stubble, denim shirt with rolled sleeves.",
  daeun:
    "23-year-old computer science student: long dark-brown hair in a half-up style, round glasses, hoodie and jeans.",
  geonwoo:
    "24-year-old business student who runs: short black hair, athletic build, bright grin, track jacket.",
};

const manifestOf = (characterId: string): Manifest => ({
  version: 1,
  pipeline: PIPELINE,
  slug: characterId,
  figureKeep: false,
  outfits: [
    {
      id: 1,
      name: "default",
      description: looks[characterId] ?? "everyday casual clothes",
      default: true,
      image: true,
    },
  ],
  refs: {},
});

const cachePath = join(here, "data/photo-plans.json");
let client: Anthropic | null = null;

/** 캐릭터 메시지 하나의 계획. 실패하면 null(평가에서 그 사진을 빼고 돈다). */
export async function photoPlan(input: {
  readonly characterId: string;
  readonly characterName: string;
  readonly segments: readonly Segment[];
  readonly context: readonly ContextLine[];
  readonly ageBand: "adult" | "minor" | "unknown";
  readonly onUsage?: (usage: LlmUsage) => void;
}): Promise<Record<string, unknown> | null> {
  const manifest = manifestOf(input.characterId);
  const suggest = suggestion([], () => 0.37);
  const content = planContent({
    characterName: input.characterName,
    look: looks[input.characterId] ?? "",
    context: input.context,
    segments: input.segments,
    snapshotSelf: "female",
    manifest,
    recent: [],
    suggest,
  });
  const key = createHash("sha256")
    .update(`${input.ageBand}\n${content}`)
    .digest("hex")
    .slice(0, 16);
  const cache = existsSync(cachePath)
    ? (JSON.parse(readFileSync(cachePath, "utf8")) as Record<string, Record<string, unknown>>)
    : {};
  if (cache[key]) return cache[key];
  client ??= new Anthropic({ apiKey: apiKey(), maxRetries: 3 });
  try {
    const response = await client.messages.create({
      model: "claude-haiku-5-5",
      max_tokens: 1024,
      system: planSystem(input.ageBand),
      tools: [PLAN_TOOL as unknown as Anthropic.Tool],
      tool_choice: { type: "tool", name: PLAN_TOOL.name },
      messages: [{ role: "user", content }],
    });
    input.onUsage?.({
      step: "reply",
      model: "claude-haiku-5-5",
      inputTokens: response.usage.input_tokens,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: response.usage.output_tokens,
    });
    const block = response.content.find((item) => item.type === "tool_use");
    if (block === undefined || block.type !== "tool_use") return null;
    const plan = normalizePlan(block.input, manifest, "female");
    if (plan === null || plan.safety === "block") return null;
    const stored = { ...plan, outfit_name: plan.outfit_id === 1 ? "default" : null };
    const fresh = existsSync(cachePath)
      ? (JSON.parse(readFileSync(cachePath, "utf8")) as Record<string, unknown>)
      : {};
    writeFileSync(cachePath, JSON.stringify({ ...fresh, [key]: stored }, null, 1));
    return stored;
  } catch {
    return null;
  }
}
