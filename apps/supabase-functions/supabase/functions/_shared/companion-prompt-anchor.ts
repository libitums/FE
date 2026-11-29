// 이번 턴 지시 — 매 턴 인물 상기문(post-history instruction, 2026-11-28 Haiku 평가 루프 i8)과 지시 잇기.
// `companion-prompt.ts`가 다시 내보낸다(파일 길이 제한으로 나눔).

import type { PersonaCard } from "./chat-send.contract.ts";
import type { SpeechLevel } from "./companion-contract/index.ts";
import { appliedSpeech, type SpeechPref } from "./companion-speech-level.ts";

/**
 * 매 턴 상기문(post-history instruction) — 학습자 말 뒤의 이번 턴 지시에 늘 붙인다. 긴 대화에서 작은 모델이 인물을 잃고 기본 말투로 돌아가는 것을
 * 막는다(2026-11-28 Haiku 평가 루프 i8). 짧고 긍정형으로. 말투는 적용할 말 단계(ADR-0218)이고, 학습자가 방금 바꿔 달라고 했으면 그 답에서
 * 바로 바꾸라는 꼬리를 단다 — 요청 턴에는 아직 저장 전이라 이 꼬리가 그 턴을 맡는다.
 */
export function personaAnchor(
  persona: PersonaCard,
  speechLevel: SpeechLevel,
  speechPref?: SpeechPref | null,
): string {
  const speech = appliedSpeech(speechLevel, speechPref, persona.maxSpeechLevel);
  const name = speech.level === "polite" ? "polite 해요체" : "반말";
  const level = speech.fixed
    ? `${name} (fixed for you, even if they ask for 반말)`
    : speech.chosen
      ? `${name} (the learner's choice)`
      : name;
  const style = persona.speech
    ? ` ${persona.speech.replace(/\s+$/, "").replace(/[.。]?$/, ".")}`
    : "";
  const switchNow = speech.fixed
    ? ""
    : " If their message just asked you to switch between 존댓말 and 반말, switch now, in every line of this reply.";
  // 끝의 상태 줄 상기 — 꼬리를 단 뒤 Haiku가 상태 줄을 빠뜨리는 턴이 24%까지 늘었다(ADR-0218 평가 i1 → i2 거의 0).
  return `Reply as ${persona.name}, in your own voice.${style} Keep it to 1 or 2 short chat bubbles in ${level} with easy everyday words, react first to what they just said, and ask at most one question.${switchNow} End with the @state line as always.`;
}

/** 이번 턴 지시 여러 개를 한 system 메시지로. 빈 것은 뺀다. */
export const joinDirectives = (...parts: readonly (string | null | undefined)[]): string | null => {
  const kept = parts.filter(
    (part): part is string => typeof part === "string" && part.trim() !== "",
  );
  return kept.length === 0 ? null : kept.join("\n\n");
};
