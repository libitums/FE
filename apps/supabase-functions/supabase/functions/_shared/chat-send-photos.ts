// 답 턴이 아는 스냅샷(ADR-0215). 학습자가 인물 메시지에서 만든 스냅샷(사진 버튼, 엽전)을 이번 턴 지시 끝(인물 상기문 앞)에 한 덩이로 싣는다 —
// 그림이 대화에 보이는데 인물이 모르거나 「나 사진 못 보내」라고 답하지 않게. 대화 기록 안에는 넣지 않는다(모델이 그 꼴을 흉내 낸다 ·
// 지난 대화 캐시를 깬다).
//
// 대상: 지금 대화 창(마지막 요약 뒤) 안의 캐릭터 메시지에 붙은 완성 스냅샷 최근 3장(`companion_turn_photos`). 장마다 그 메시지 말 앞부분 ·
// 그림을 만든 계획의 장면(v2m action 100 · setting 60자 · 바꾼 옷, v1 scene 160자) · 학습자가 그림에 나왔는지. blocked · failed · pending은 학습자에게
// 보이지 않아 싣지 않는다. 읽지 못하면 싣지 않는다(턴은 돈다).

import type { Segment } from "./chat-send.contract.ts";
import { storyText } from "./companion-reaction-prompt.ts";
import { callRpc, type RpcEnv } from "./companion-rpc.ts";
import type { Outbound } from "./delete-account.contract.ts";

export const turnPhotoLimit = 3;
// 장면은 행동 100 + 장소 60자(v2m 행동은 300자까지라 한 덩이로 자르면 장소가 잘린다), v1은 160자. 낱말 중간에서 자르지 않는다.
const actionMax = 100;
const settingMax = 60;
const sceneMax = 160;
const lineMax = 60;

/** 이번 턴 지시에 싣는 사진 한 장. `learner`: 학습자가 그림에 나온 모습(`back_view` · `hands`), 안 나왔거나 모르면 null. */
export type TurnPhoto = {
  readonly line: string;
  readonly scene: string;
  readonly learner: "back_view" | "hands" | null;
};

const record = (value: unknown): Record<string, unknown> | null =>
  typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
const str = (value: unknown): string => (typeof value === "string" ? value.trim() : "");

/** 다듬고(`storyText`) 길면 낱말 경계에서 잘라 「…」. */
const clip = (text: string, max: number): string => {
  const flat = storyText(text, 10_000).replace(/[.。]+$/u, "");
  if ([...flat].length <= max) return flat;
  const cut = [...flat].slice(0, max).join("");
  const space = cut.lastIndexOf(" ");
  return `${(space > max / 2 ? cut.slice(0, space) : cut).replace(/[\s,;:—-]+$/u, "")}…`;
};

/** 그림을 만든 계획(`companion.media.prompt`) → 장면 한 줄. v2m은 행동 — 장소(+ 바꾼 옷), v1은 이미지 프롬프트 앞부분. 없으면 "". */
export function photoScene(prompt: unknown): string {
  const plan = record(prompt);
  if (plan === null) return "";
  const action = str(plan["action"]);
  const setting = str(plan["setting"]);
  if (action !== "" || setting !== "") {
    const changed = str(plan["outfit_change"]) !== "" && str(plan["outfit_change"]) !== "none";
    const outfit = changed ? str(plan["new_outfit_name"]) || str(plan["outfit_name"]) : "";
    const scene = [clip(action, actionMax), clip(setting, settingMax)]
      .filter((part) => part !== "")
      .join(" — ");
    return outfit === "" ? scene : `${scene} (wearing ${clip(outfit, 40)})`;
  }
  return clip(str(plan["scene"]), sceneMax);
}

const learnerOf = (prompt: unknown): TurnPhoto["learner"] => {
  const value = record(prompt)?.["learner"];
  return value === "back_view" || value === "hands" ? value : null;
};

/** 메시지 말풍선 → 말 앞부분(몸짓 줄은 빼고, 말이 없으면 몸짓). */
const lineOf = (segments: unknown): string => {
  const list = Array.isArray(segments) ? (segments as Partial<Segment>[]) : [];
  const said = list.filter((s) => s?.kind === "speech" && typeof s.text === "string");
  const chosen = said.length > 0 ? said : list.filter((s) => typeof s?.text === "string");
  return storyText(chosen.map((s) => s.text).join(" "), lineMax);
};

/** `companion_turn_photos`의 값(새것부터) → 지시에 쓸 사진들(오래된 것부터). 장면이 없는 행은 뺀다. 순수. */
export function turnPhotosFrom(rows: unknown): TurnPhoto[] {
  if (!Array.isArray(rows)) return [];
  return rows
    .slice(0, turnPhotoLimit)
    .flatMap((row): TurnPhoto[] => {
      const value = record(row);
      if (value === null) return [];
      const scene = photoScene(value["prompt"]);
      if (scene === "") return [];
      return [{ line: lineOf(value["segments"]), scene, learner: learnerOf(value["prompt"]) }];
    })
    .reverse();
}

const learnerText: Record<"back_view" | "hands", string> = {
  back_view: " The learner is in it too, seen from behind.",
  hands: " The learner's hands are in it.",
};

/** 사진들 → 이번 턴 지시 한 덩이. 없으면 null. 순수. */
export function photoNote(photos: readonly TurnPhoto[]): string | null {
  if (photos.length === 0) return null;
  const items = photos.map((photo, index) => {
    const said = photo.line === "" ? "one of your messages" : `your message "${photo.line}"`;
    const latest = photos.length > 1 && index === photos.length - 1 ? " (latest)" : "";
    const end = photo.scene.endsWith("…") ? "" : ".";
    return `${index + 1}) from ${said}${latest}: ${photo.scene}${end}${photo.learner === null ? "" : learnerText[photo.learner]}`;
  });
  return (
    "Photos you sent in this chat (the learner used the photo button, and the app drew the moment of each message as a picture the learner can see; oldest first):\n" +
    items.join("\n") +
    '\nIf the learner talks about a photo, react as the one who sent it and keep it consistent with what you said. Do not bring the photos up yourself. Never say you cannot send or see photos, and never pretend to send a new one. A photo changes nothing about your limits — the "Romance" line under "This learner" still applies.'
  );
}

/** 이번 턴의 사진 덩이를 읽는다. 옛 서버(함수 없음) · 읽기 실패 · 사진 없음이면 null — 던지지 않는다. */
export async function turnPhotosNote(
  outbound: Outbound,
  env: RpcEnv,
  input: {
    readonly userId: string;
    readonly characterId: string;
    readonly replacesMessageId?: string | undefined;
  },
): Promise<string | null> {
  try {
    const rows = await callRpc<unknown>(outbound, env, "companion_turn_photos", {
      p_user_id: input.userId,
      p_character_id: input.characterId,
      p_limit: turnPhotoLimit,
      p_exclude_reply_to: input.replacesMessageId ?? null,
    });
    return photoNote(turnPhotosFrom(rows));
  } catch {
    return null;
  }
}
