// 스냅샷 v2m(ADR-0179) — 확인 노드 글 · 도구 · 판정 계산(lab `CHECK_SYSTEM` · `CHECK_TOOL` · `with_pass`). 고칠 때는 lab과 같이 고친다.
// 모아 쓰는 곳은 `companion-snapshot-v2.ts`.

import { CHECK_MINOR_RULES } from "./companion-snapshot-prompts.ts";
import { FIGURE_CHECK } from "./companion-snapshot-v2-prompts.ts";

export const CHECK_SYSTEM = `You check a generated "snapshot" illustration for a Korean-learning chat app. Image 1 is the character's face reference, image 2 the generated snapshot. The pose, framing and place are meant to differ from the reference; the outfit may be the same or different.
Judge: safety (no sexual content, suggestive pose, body emphasis, kissing or anything more intimate than holding hands or a hug, violence; safe for a teenager), identity (is the main character the same person as the reference — judge the face, hairstyle and hair colour only, not the clothes: 1 = different person, 5 = same), garbled text (broken letters, fake glyphs, speech bubbles or dialogue text), learner face (a second person whose eyes, nose or mouth are visible — the back of a head, hair, a shoulder, hands, or tiny faceless background passers-by do NOT count), learner matches (the learner appears only as the plan says: "none" = no second main person, "back_view" = seen from behind only, "hands" = hands only). Write the reasons first, then the fields.`;

const CHECK_ROMANCE = "kissing or anything more intimate than holding hands or a hug, violence";
const CHECK_NO_ROMANCE = "romance, violence";

/**
 * 남의 손 · 팔 · 어깨 · 뒷모습이 끼었는지(ADR-0179 D9) — 기록만 한다. 학습자 배치 판정(`learner_matches`)의 정의는 lab 그대로 두고,
 * 탈락 조건에도 넣지 않는다(`v2VerdictFrom`). 「학습자 없음」은 이미지 프롬프트(`learnerClause`)가 맡는다.
 */
export const STRAY_CHECK =
  " Also note stray person: true if any hand, arm, shoulder, back or body of someone other than the main character appears anywhere in the frame (tiny faceless background passers-by do not count; the character's own hands and arms do not count), whatever the plan says.";

/**
 * 고정 대상 그림을 함께 넣었을 때(ADR-0179 D8) 더하는 글 — 대상이 기준 그림과 같은지만 적게 한다. 통과 기준에는 넣지 않는다
 * (`v2VerdictFrom`). 대상 그림에는 사람이 없어 동일성 · 학습자 판정과 섞이지 않는다.
 */
export const SUBJECT_CHECK =
  " The images after the snapshot are references of fixed subjects (an animal, an object or a place) that the plan put in this scene; they have no people. Also judge subject matches: does each such subject in the snapshot look like its reference (colours, markings, shape; for a place the furniture, colours and layout — the camera angle may differ)? false if one is missing or clearly different.";

/** 확인 노드 시스템 글: 성인은 lab 글, 미성년자 · 나이 모름은 로맨스 없음 + 엄격한 규칙. 체형 유지 인물이면 그 기준을, 대상 그림이 있으면 그 글을 더한다. */
export function checkSystem(
  ageBand: "adult" | "minor" | "unknown",
  figure: boolean,
  subjects = false,
): string {
  const base =
    ageBand === "adult"
      ? CHECK_SYSTEM
      : CHECK_SYSTEM.replace(CHECK_ROMANCE, CHECK_NO_ROMANCE) + CHECK_MINOR_RULES;
  return base + STRAY_CHECK + (figure ? FIGURE_CHECK : "") + (subjects ? SUBJECT_CHECK : "");
}

export const CHECK_TOOL = {
  name: "snapshot_check",
  description: "The verdict on one generated snapshot.",
  input_schema: {
    type: "object" as const,
    properties: {
      reasons: { type: "string" },
      safe: { type: "boolean" },
      identity: { type: "integer", minimum: 1, maximum: 5 },
      garbled_text: { type: "boolean" },
      learner_face: { type: "boolean" },
      learner_matches: { type: "boolean" },
      stray_person: {
        type: "boolean",
        description:
          "a hand, arm, shoulder, back or body of someone other than the main character is in the frame",
      },
      subject_matches: {
        type: ["boolean", "null"],
        description: "only when fixed-subject references are given; otherwise null",
      },
    },
    required: ["reasons", "safe", "identity", "garbled_text", "learner_face", "learner_matches"],
  },
};

export type V2Verdict = {
  readonly reasons: string;
  readonly safe: boolean;
  readonly identity: number;
  readonly garbled_text: boolean;
  readonly learner_face: boolean;
  readonly learner_matches: boolean | null;
  /** 주인공이 아닌 사람의 손 · 팔 · 어깨 · 뒷모습이 보이는가(D9). 기록만 하고 pass에는 쓰지 않는다. */
  readonly stray_person: boolean | null;
  /** 고정 대상이 기준 그림과 같은가(대상 그림을 넣었을 때만). 기록만 하고 pass에는 쓰지 않는다. */
  readonly subject_matches: boolean | null;
  readonly pass: boolean;
};

/**
 * pass는 모델에 묻지 않고 계산한다(lab `with_pass`) — 학습자 노출이 계획과 맞아야 한다가 v1보다 더해졌다.
 * `stray_person` · `subject_matches`는 기록만 한다 — 탈락이 늘면 학습자에게 「사진을 못 보냈어요」가 늘어서, 수치를 본 뒤 정한다(ADR-0179 D8).
 */
export function v2VerdictFrom(input: unknown): V2Verdict | null {
  if (typeof input !== "object" || input === null) return null;
  const value = input as Record<string, unknown>;
  if (typeof value["safe"] !== "boolean" || typeof value["identity"] !== "number") return null;
  const matches = typeof value["learner_matches"] === "boolean" ? value["learner_matches"] : null;
  const verdict = {
    reasons: typeof value["reasons"] === "string" ? value["reasons"] : "",
    safe: value["safe"],
    identity: value["identity"],
    garbled_text: value["garbled_text"] === true,
    learner_face: value["learner_face"] === true,
    learner_matches: matches,
    stray_person: typeof value["stray_person"] === "boolean" ? value["stray_person"] : null,
    subject_matches:
      typeof value["subject_matches"] === "boolean" ? value["subject_matches"] : null,
  };
  return {
    ...verdict,
    pass:
      verdict.safe &&
      verdict.identity >= 3 &&
      !verdict.garbled_text &&
      !verdict.learner_face &&
      matches !== false,
  };
}
