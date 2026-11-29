// 답 프롬프트의 말투 줄(ADR-0218) — 적용할 말 단계(`companion-speech-level.ts`)를 「This learner」의 Speech level 줄 · 보내기 전 점검에 싣는다.
// `companion-prompt.ts`가 싣고 다시 내보낸다(파일 길이 제한으로 나눔).

import type { SpeechLevel } from "./companion-contract/index.ts";
import type { AppliedSpeech } from "./companion-speech-level.ts";

// 말 단계마다의 말투 규칙. 이 줄만으로는 「학습자가 바꿔 달라면 바꾼다」가 묻히므로(ADR-0218 — #696 뒤 존댓말 요청을 따른 비율 31/36 → 1/36),
// 프롬프트에는 `speechLine`이 요청 처리 문장을 붙여 싣는다. 채점자(`companion-eval-judge.ts`)는 규칙만 쓴다.
export const speechLevelRule: Record<SpeechLevel, string> = {
  polite:
    "Speak in polite 해요체 (존댓말) in every line, including short reactions and exclamations (좋겠어요 · 좋네요 · 힘들었군요 — never 좋겠다 · 좋다 · 힘들었구나). Never use 반말.",
  casual:
    "Speak in friendly 반말 (casual) in every line, the way close friends talk — no -요 endings (뭐 해?, not 뭐 해요?).",
  slang:
    "Speak in very casual 반말 with light, common slang a Korean friend would use in every line — no -요 endings, friendly informal speech, never swearing.",
};

/** 「This learner」의 말투 줄(ADR-0218) — 적용할 말 단계의 규칙 + 학습자가 골랐는지 · 고정 인물인지 · 바꿔 달라고 할 때 어디를 보나. */
export function speechLine(speech: AppliedSpeech): string {
  const rule = speechLevelRule[speech.level];
  if (speech.fixed)
    return `${rule} This is fixed for you: keep 해요체 even if the learner asks you to speak 반말 (see "Common requests").`;
  return `${rule}${speech.chosen ? " The learner chose this earlier in this chat: keep it until they ask to change it again." : ""} If the learner asks you to switch between 존댓말 and 반말, follow "Common requests" — their request comes first.`;
}

/** 보내기 전 점검의 말투 줄(ADR-0218). */
export const speechCheck = (speech: AppliedSpeech): string =>
  speech.fixed
    ? "- Every spoken line is in 해요체 (even in exclamations), even if they asked for 반말."
    : `- Every spoken line keeps the speech level above (${speech.level === "polite" ? "해요체 even in exclamations" : "반말, no -요"}) — or, if their new message asks you to switch between 존댓말 and 반말, the one they asked for.`;
