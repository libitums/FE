// 친구 스토리 그림 한 장의 일감 · 실행 맥락 · 멈춤(ADR-0192 D5) — 두 길(`companion-story-image-draw.ts`)과 고정 대상
// (`companion-story-image-subjects.ts`)이 함께 쓴다. 런타임 중립.

import type { Fetch } from "./companion-media-engines.ts";
import type { MediaEnv } from "./companion-media-env.ts";
import type { RecentPlan } from "./companion-snapshot-v2.ts";
import type { StoryShot } from "./companion-story-studio-shots.ts";

export const STORY_IMAGE_SIZE = "1024x1536";
/** webp 압축 정도 — 100(기본)이면 한 장이 1.5 MB다(2026-11-24 시험). 모두가 받는 공개 파일이라 줄인다. */
export const STORY_IMAGE_COMPRESSION = 82;

export type StoryImageJob = {
  readonly id: string;
  readonly characterId: string;
  readonly characterName: string;
  readonly look: string;
  readonly refSlug: string | null;
  readonly ko: string;
  readonly meaning: string;
  /** selfie · other는 인물이 나오는 컷(기준 그림), scene은 인물 없는 컷(손까지). */
  readonly shot: StoryShot;
  readonly scene: string;
  /** 그림 뒤 문구 맞추기에 쓰는 것 — 인물 카드 · 소재 · 추천 답안 · 붙어 있는 단어. */
  readonly persona: unknown;
  readonly topic: string;
  readonly replies: readonly string[];
  readonly wordKo: string | null;
  readonly tries: number;
  readonly recent: readonly RecentPlan[];
  readonly engine: string;
  readonly quality: string;
};

/** 멈춤 — `retry`가 참이면 다음 회차에 다시 그린다. */
export class Stop extends Error {
  constructor(
    message: string,
    readonly retry: boolean,
  ) {
    super(message);
  }
}
export const short = (error: unknown) => String((error as Error)?.message ?? error).slice(0, 300);

export type DrawContext = {
  readonly fetch: Fetch;
  readonly env: MediaEnv;
  readonly job: StoryImageJob;
  readonly anthropicKey: string;
  readonly openaiKey: string;
  /** 마지막 시도인가 — 안전하지 않은 그림은 여기서 실패로 끝난다. */
  readonly last: boolean;
  readonly meta: Record<string, unknown>;
  readonly usage: Record<string, unknown>;
  /** 이 단계에 쓸 시간(ms) — 남은 예산에서 뒤 단계 몫(`reserve`)을 뺀 만큼, 상한 `cap`. */
  readonly within: (cap: number, reserve: number) => number;
  readonly timed: <T>(name: string, work: () => Promise<T>) => Promise<T>;
};
export type Drawn = { readonly bytes: Uint8Array; readonly warnings: string[] };
