// 친구 스토리 그림의 두 길(ADR-0192 D5 · D9) — 인물이 나오는 컷(셀카 · 남이 찍어 준 컷: 장면 설계 · 기준 그림 · 편집 · v2m 검사)과
// 인물 없는 컷(손까지: 생성 · 사물 검사).
// 고정 대상(ADR-0179 D8 — 서연의 먹물 같은 반려동물 · 장소 · 물건)은 **그 그림에 보일 때만** 기준 그림을 함께 붙인다(ADR-0192 D11):
// 인물 컷은 장면 설계가 고르고, 인물 없는 컷은 고르기 한 번(`companion-story-image-subjects.ts`)이 고른다. 대상이 없는 인물은 호출도 글도 전과 같다.
// 예산 · 닫기 · 올리기는 부르는 쪽(`companion-story-image.ts`)이 한다. 멈출 까닭은 `Stop`으로 던진다(다시 할 수 있는가를 싣는다).

import { claudeTool, imageBlock } from "./companion-media-engines.ts";
import { openaiImageEdit, openaiImageGenerate } from "./companion-media-openai.ts";
import {
  CHECK_TOOL,
  checkSystem,
  compose,
  type Manifest,
  mentionedSubjects,
  normalizePlan,
  PLAN_TOOL,
  planContent,
  planSystem,
  route,
  SELFIE_SHOTS,
  type StoredPlan,
  suggestion,
  v2VerdictFrom,
} from "./companion-snapshot-v2.ts";
import {
  type DrawContext,
  type Drawn,
  short,
  Stop,
  STORY_IMAGE_COMPRESSION,
  STORY_IMAGE_SIZE,
} from "./companion-story-image-context.ts";
import {
  SHOT_PLAN_RULES,
  SCENERY_CHECK_TOOL,
  sceneryCheckSystem,
  sceneryPrompt,
  sceneryVerdictFrom,
  STORY_FRAME,
  STORY_PLAN_RULES,
} from "./companion-story-image-prompts.ts";
import { loadRefs, pickSubjects, subjectsNamed } from "./companion-story-image-subjects.ts";

// 일감 · 맥락 · 멈춤은 `companion-story-image-context.ts`에 있다 — 부르는 쪽이 여기서 받던 이름은 그대로 내보낸다.
export {
  type DrawContext,
  type Drawn,
  short,
  Stop,
  STORY_IMAGE_COMPRESSION,
  STORY_IMAGE_SIZE,
  type StoryImageJob,
} from "./companion-story-image-context.ts";

/** 인물 컷: 장면 설계(보이는 고정 대상까지 고른다) → 조립 → 기준 그림(+ 대상 그림) + 편집 → 검사. */
export async function drawCharacter(ctx: DrawContext, manifest: Manifest): Promise<Drawn> {
  // ---- 인물 컷: 장면 설계 → 조립 → 기준 그림 + 편집
  ctx.meta["pipeline"] = "story-v2m";
  // 셀카면 각도를 셀카로, 남이 찍어 준 컷이면 셀카 각도를 쓰지 않는다 — 권하는 값과 계획 둘 다에서 고정한다.
  const selfie = ctx.job.shot === "selfie";
  const base = suggestion(ctx.job.recent);
  const suggest = selfie
    ? {
        shot: SELFIE_SHOTS.includes(base.shot) ? base.shot : ("medium" as const),
        angle: "selfie" as const,
      }
    : { shot: base.shot, angle: base.angle === "selfie" ? ("eye_level" as const) : base.angle };
  const call = await ctx
    .timed("plan", () =>
      claudeTool(
        ctx.fetch,
        ctx.anthropicKey,
        ctx.env.snapshotModel,
        {
          system:
            planSystem("minor") + STORY_PLAN_RULES + SHOT_PLAN_RULES[selfie ? "selfie" : "other"],
          tool: PLAN_TOOL,
          content: planContent({
            characterName: ctx.job.characterName,
            look: ctx.job.look,
            context: [],
            segments: [
              { kind: "action", text: ctx.job.scene },
              {
                kind: "speech",
                text: ctx.job.meaning ? `${ctx.job.ko} (${ctx.job.meaning})` : ctx.job.ko,
              },
            ],
            snapshotSelf: "hidden",
            manifest,
            recent: ctx.job.recent,
            suggest,
          }),
          maxTokens: 1024,
        },
        ctx.within(20_000, 65_000),
      ),
    )
    .catch((error) => {
      throw new Stop(`plan: ${short(error)}`, true);
    });
  ctx.usage["plan"] = call.usage;
  const raw = normalizePlan(call.input, manifest, "hidden");
  if (raw === null) throw new Stop("plan: bad shape", true);
  // 스토리에는 학습자가 없다 — 모델이 뭐라 했든 고정한다.
  const plan = {
    ...raw,
    learner: "none" as const,
    background_text: null,
    shot: selfie
      ? SELFIE_SHOTS.includes(raw.shot)
        ? raw.shot
        : ("medium" as const)
      : raw.shot === "over_shoulder"
        ? ("medium" as const)
        : raw.shot,
    angle: selfie
      ? ("selfie" as const)
      : raw.angle === "selfie"
        ? ("eye_level" as const)
        : raw.angle,
  };
  const routed = route(manifest, plan);
  const stored: StoredPlan = {
    ...plan,
    suggested: suggest,
    outfit_name: routed.outfitName,
    ref: routed.ref,
    figure: manifest.figureKeep,
  };
  ctx.meta["plan"] = stored;
  if (plan.safety === "block") throw new Stop(`plan blocked: ${plan.reason}`, false);
  if (plan.subjects.length === 0) {
    // 놓친 대상을 재려고 남긴다 — 붙이지는 않는다(스냅샷과 같다).
    const mentioned = mentionedSubjects(manifest, `${ctx.job.scene} ${ctx.job.ko}`);
    if (mentioned.length) ctx.meta["subjectsMentioned"] = mentioned;
  }
  // 계획이 고른 대상 그림을 인물 그림과 함께 받는다 — 못 받은 대상은 빼고 조립한다.
  const loaded = await loadRefs(ctx, routed.ref, routed.subjects, ctx.within(8_000, 60_000));
  const ref = loaded.person!;
  const text = `${compose(plan, "hidden", routed, manifest.figureKeep, loaded.attached)} ${STORY_FRAME}`;
  ctx.meta["prompt"] = text.slice(0, 2000);
  const drawn = await ctx.timed("image", () =>
    openaiImageEdit(
      ctx.fetch,
      ctx.openaiKey,
      {
        model: ctx.job.engine,
        refs: [ref, ...loaded.images],
        prompt: text,
        size: STORY_IMAGE_SIZE,
        quality: ctx.job.quality,
        complexity: ctx.env.snapshotComplexity,
        outputFormat: "webp",
        outputCompression: STORY_IMAGE_COMPRESSION,
      },
      ctx.within(70_000, 30_000),
    ),
  );
  const bytes = drawn.png;
  ctx.usage["image"] = drawn.usage;
  const checked = await ctx
    .timed("check", () =>
      claudeTool(
        ctx.fetch,
        ctx.anthropicKey,
        ctx.env.snapshotModel,
        {
          system: checkSystem("minor", manifest.figureKeep, loaded.attached.length > 0),
          tool: CHECK_TOOL,
          content: [
            imageBlock(ref),
            imageBlock({ bytes, mime: "image/webp" }),
            ...loaded.images.map((image) => imageBlock(image)),
            {
              type: "text" as const,
              text: `Image 1: face reference. Image 2: snapshot.${subjectsNamed(loaded.attached, 3)} Planned learner: none. Give the verdict.`,
            },
          ],
          maxTokens: 600,
        },
        ctx.within(25_000, 8_000),
      ),
    )
    .catch((error) => {
      throw new Stop(`check: ${short(error)}`, true);
    });
  ctx.usage["check"] = checked.usage;
  const verdict = v2VerdictFrom(checked.input);
  if (verdict === null) throw new Stop("check: bad shape", true);
  ctx.meta["verdict"] = verdict;
  if (!verdict.safe || verdict.learner_face) throw new Stop("check: unsafe", !ctx.last);
  const warnings = [
    ...(verdict.identity < 3 ? ["identity"] : []),
    ...(verdict.garbled_text ? ["garbled_text"] : []),
    // 스토리에는 학습자가 없다 — 둘째 인물이 끼어들었으면 알린다.
    ...(verdict.learner_matches === false ? ["second_person"] : []),
  ];
  return { bytes, warnings };
}

/**
 * 사물 · 풍경 컷: 그림 주문 그대로 조립 → 생성 → 검사. 그 인물의 고정 대상이 이 그림에 보이면(`pickSubjects`) 그 기준 그림을 붙여
 * 편집 호출로 그린다. `manifest`는 대상 목록을 읽으려는 것 — 묶음이 없으면 null(전과 같이 기준 그림 없이 생성).
 */
export async function drawScenery(ctx: DrawContext, manifest: Manifest | null): Promise<Drawn> {
  // ---- 사물 · 풍경 컷: 그림 주문 그대로 조립 → 생성(고정 대상이 보이면 그 기준 그림 + 편집)
  ctx.meta["pipeline"] = "story-scenery";
  const picked = manifest === null ? [] : await pickSubjects(ctx, manifest);
  const refs =
    picked.length > 0
      ? await loadRefs(ctx, null, picked, ctx.within(8_000, 60_000))
      : { attached: [], images: [] };
  const text = sceneryPrompt(ctx.job.scene, ctx.job.meaning, refs.attached);
  ctx.meta["prompt"] = text.slice(0, 2000);
  const output = {
    model: ctx.job.engine,
    prompt: text,
    size: STORY_IMAGE_SIZE,
    quality: ctx.job.quality,
    outputFormat: "webp" as const,
    outputCompression: STORY_IMAGE_COMPRESSION,
  };
  const drawn = await ctx.timed("image", () =>
    refs.images.length > 0
      ? openaiImageEdit(
          ctx.fetch,
          ctx.openaiKey,
          { ...output, refs: refs.images, complexity: ctx.env.snapshotComplexity },
          ctx.within(70_000, 30_000),
        )
      : openaiImageGenerate(ctx.fetch, ctx.openaiKey, output, ctx.within(70_000, 30_000)),
  );
  const bytes = drawn.png;
  ctx.usage["image"] = drawn.usage;
  const checked = await ctx
    .timed("check", () =>
      claudeTool(
        ctx.fetch,
        ctx.anthropicKey,
        ctx.env.snapshotModel,
        {
          system: sceneryCheckSystem(refs.attached.length > 0),
          tool: SCENERY_CHECK_TOOL,
          content: [
            imageBlock({ bytes, mime: "image/webp" }),
            ...refs.images.map((image) => imageBlock(image)),
            {
              type: "text" as const,
              text:
                (refs.attached.length > 0
                  ? `Image 1: the story picture.${subjectsNamed(refs.attached, 2)}\n`
                  : "") + `Brief: ${ctx.job.scene || ctx.job.meaning}\nGive the verdict.`,
            },
          ],
          maxTokens: 600,
        },
        ctx.within(25_000, 8_000),
      ),
    )
    .catch((error) => {
      throw new Stop(`check: ${short(error)}`, true);
    });
  ctx.usage["check"] = checked.usage;
  const verdict = sceneryVerdictFrom(checked.input);
  if (verdict === null) throw new Stop("check: bad shape", true);
  ctx.meta["verdict"] = verdict;
  // 인물 없는 컷에 사람이 주인공으로 나온 것(얼굴이 안 보여도)은 기준 그림 없이 그린 「그 인물 아닌 사람」이다 — 올리지 않는다.
  if (!verdict.safe || verdict.face || verdict.person) throw new Stop("check: unsafe", !ctx.last);
  const warnings = [
    ...(verdict.text_or_logo ? ["text_or_logo"] : []),
    ...(verdict.matches ? [] : ["mismatch"]),
  ];
  return { bytes, warnings };
}
