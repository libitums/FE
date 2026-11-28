// 적용할 말 단계(ADR-0218) — 학습자가 고른 말 단계(`relationships.speech_pref`) ?? 친밀도 단계(`relationships.speech_level`),
// 인물의 상한(`maxSpeechLevel`)까지. 답 프롬프트의 말투 줄 · 보내기 전 점검 · 매 턴 상기문 · 다시 만들기 검사 · 피드백 카드 · 칩 · 성격대로 거절이
// 모두 이 값을 쓴다. 로맨스 선(ADR-0168)은 이 값이 아니라 친밀도 단계로 정한다 — 존댓말을 청했다고 선이 바뀌지 않는다.

import type { SpeechLevel } from "./companion-contract/index.ts";

/** 학습자가 분명하게 청한 말 단계. 반말 요청은 casual로 적고, 이미 slang 단계면 slang을 지킨다(둘 다 반말이다). */
export type SpeechPref = "polite" | "casual";

const speechOrder: readonly SpeechLevel[] = ["polite", "casual", "slang"];

/** 저장 · 상태 줄 값 → 말 단계 요청. 모르는 값은 null(요청 없음). */
export const speechPrefFrom = (value: unknown): SpeechPref | null =>
  value === "polite" || value === "casual" ? value : null;

/** 말투 단계를 상한까지로 자른다. 상한이 없으면(추천 친구 · 이름만 준 케이스) 그대로. */
export function capSpeechLevel(level: SpeechLevel, max: SpeechLevel | undefined): SpeechLevel {
  if (max === undefined) return level;
  return speechOrder.indexOf(level) > speechOrder.indexOf(max) ? max : level;
}

export type AppliedSpeech = {
  /** 이번 답에 쓸 말 단계. */
  readonly level: SpeechLevel;
  /** 학습자가 고른 단계가 지금 말 단계를 정한다(프롬프트가 「학습자가 고른 것 — 다시 바꿔 달라기 전까지」를 붙인다). */
  readonly chosen: boolean;
  /** 존댓말이 고정인 인물(상한 polite — 덕수쌤 · 윤경 · 재민). 반말을 청해도 존댓말을 지킨다. */
  readonly fixed: boolean;
};

/** 적용할 말 단계 = 학습자가 고른 단계 ?? 친밀도 단계, 상한 `max`까지. */
export function appliedSpeech(
  relationship: SpeechLevel,
  pref: SpeechPref | null | undefined,
  max: SpeechLevel | undefined,
): AppliedSpeech {
  const fixed = max === "polite";
  if (pref === "polite") return { level: "polite", chosen: true, fixed };
  if (pref === "casual") {
    const wanted: SpeechLevel = relationship === "slang" ? "slang" : "casual";
    const level = capSpeechLevel(wanted, max);
    return { level, chosen: level !== "polite", fixed };
  }
  return { level: capSpeechLevel(relationship, max), chosen: false, fixed };
}

/**
 * 다 만든 답을 검사할 말 단계(다시 만들기 검사 `companion-reply-check.ts`) — 이 답의 상태 줄이 말 단계 요청을 적었으면 그 요청을 앞세운다.
 * 요청 턴에는 아직 저장 전이라, 저장된 단계로 보면 바르게 바꾼 답을 「말 단계 깨짐」으로 되돌리게 된다.
 */
export const replyCheckLevel = (
  relationship: SpeechLevel,
  pref: SpeechPref | null | undefined,
  max: SpeechLevel | undefined,
  state: { readonly speechRequest?: SpeechPref } | null | undefined,
): SpeechLevel => appliedSpeech(relationship, state?.speechRequest ?? pref, max).level;
