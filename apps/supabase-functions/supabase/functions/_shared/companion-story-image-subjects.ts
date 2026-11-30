// 친구 스토리 그림의 고정 대상(ADR-0179 D8 · ADR-0192 D11 — 서연의 먹물 같은 반려동물 · 장소 · 물건): 그 그림에 보일 때만 기준 그림을 붙인다.
// 인물 컷은 장면 설계가 고르고(`companion-story-image-draw.ts`), 인물 없는 컷은 여기 고르기 한 번이 고른다. 기준 그림 받기와 검사 글의
// 번호 줄은 두 길이 함께 쓴다.

import { claudeTool, downloadRef, type Image } from "./companion-media-engines.ts";
import {
  type Manifest,
  mentionedSubjects,
  planSubjects,
  type RoutedSubject,
  routeSubjects,
} from "./companion-snapshot-v2.ts";
import { type DrawContext, short, Stop } from "./companion-story-image-context.ts";
import {
  SUBJECT_PICK_SYSTEM,
  SUBJECT_PICK_TOOL,
  subjectPickContent,
} from "./companion-story-image-prompts.ts";

/**
 * 고른 대상의 기준 그림을 받는다 — 인물 그림(`person`)이 있으면 함께, 동시에. 못 받은 대상은 빼고 그린다(`meta.subjectsMissing`, 스냅샷과
 * 같다). 인물 그림을 못 받으면 멈춘다(다음 회차에 다시).
 */
export async function loadRefs(
  ctx: DrawContext,
  person: string | null,
  subjects: readonly RoutedSubject[],
  timeoutMs: number,
): Promise<{ person: Image | null; attached: RoutedSubject[]; images: Image[] }> {
  const names = [...(person === null ? [] : [person]), ...subjects.map((s) => s.ref)];
  const loaded = await ctx.timed("ref", () =>
    Promise.allSettled(names.map((name) => downloadRef(ctx.fetch, ctx.env, name, timeoutMs))),
  );
  const rest = person === null ? loaded : loaded.slice(1);
  if (person !== null && loaded[0]!.status === "rejected")
    throw new Stop(`ref: ${short(loaded[0]!.reason)}`, true);
  const attached: RoutedSubject[] = [];
  const images: Image[] = [];
  const missing: { id: string; error: string }[] = [];
  rest.forEach((result, i) => {
    const subject = subjects[i]!;
    if (result.status === "fulfilled") {
      attached.push(subject);
      images.push(result.value);
    } else missing.push({ id: subject.id, error: short(result.reason) });
  });
  if (subjects.length) ctx.meta["subjects"] = attached.map((s) => s.id);
  if (missing.length) ctx.meta["subjectsMissing"] = missing;
  const first = person === null ? null : (loaded[0] as PromiseFulfilledResult<Image>).value;
  return { person: first, attached, images };
}

/** 검사 글에 적는 대상 그림의 번호 줄 — `from`은 첫 대상 그림의 번호. */
export const subjectsNamed = (subjects: readonly RoutedSubject[], from: number) =>
  subjects
    .map((s, i) => ` Image ${from + i}: fixed subject reference (${s.kind}, ${s.id}).`)
    .join("");

/**
 * 인물 없는 컷에 보이는 고정 대상을 고른다(ADR-0192 D11) — 대상이 있는 인물만 부른다. 부르는 말로 자동으로 붙이지 않는다
 * (「치즈」는 음식이기도 하다): 그림 주문과 한 줄을 읽고 화면에 있는 것만. 고르기가 실패하면 대상 없이 그리지 않고 다음 회차로 미룬다
 * (먹물이 나오는 컷을 다른 고양이로 그리는 것보다 낫다).
 */
export async function pickSubjects(ctx: DrawContext, manifest: Manifest): Promise<RoutedSubject[]> {
  if (manifest.subjects.length === 0) return [];
  const call = await ctx
    .timed("subjects", () =>
      claudeTool(
        ctx.fetch,
        ctx.anthropicKey,
        ctx.env.snapshotModel,
        {
          system: SUBJECT_PICK_SYSTEM,
          tool: SUBJECT_PICK_TOOL,
          content: subjectPickContent({
            characterName: ctx.job.characterName,
            manifest,
            scene: ctx.job.scene,
            ko: ctx.job.ko,
            meaning: ctx.job.meaning,
          }),
          maxTokens: 400,
        },
        ctx.within(15_000, 70_000),
      ),
    )
    .catch((error) => {
      throw new Stop(`subjects: ${short(error)}`, true);
    });
  ctx.usage["subjects"] = call.usage;
  const input = call.input as Record<string, unknown> | null;
  if (typeof input !== "object" || input === null || !Array.isArray(input["subjects"]))
    throw new Stop("subjects: bad shape", true);
  const picked = routeSubjects(manifest, planSubjects(input["subjects"], manifest));
  if (picked.length === 0) {
    const mentioned = mentionedSubjects(manifest, `${ctx.job.scene} ${ctx.job.ko}`);
    if (mentioned.length) ctx.meta["subjectsMentioned"] = mentioned;
  }
  return picked;
}
