import { describe, expect, test } from "vitest";

import { personaAnchor, speechLine } from "./companion-prompt.ts";
import { commonRequests } from "./companion-prompt-requests.ts";
import { parseTurnState } from "./companion-segments.ts";
import { appliedSpeech, replyCheckLevel, speechPrefFrom } from "./companion-speech-level.ts";
import { stateLine } from "./companion-prompt.ts";

// ADR-0218: 적용할 말 단계 = 학습자가 고른 단계 ?? 친밀도 단계, 인물 상한까지.
describe("적용할 말 단계", () => {
  test("SL1. 고른 단계가 없으면 친밀도 단계(상한까지)", () => {
    expect(appliedSpeech("casual", null, "slang")).toEqual({
      level: "casual",
      chosen: false,
      fixed: false,
    });
    expect(appliedSpeech("slang", undefined, "casual").level).toBe("casual");
    expect(appliedSpeech("casual", null, "polite")).toMatchObject({ level: "polite", fixed: true });
  });

  test("SL2. 존댓말을 고르면 친밀도와 상관없이 존댓말", () => {
    expect(appliedSpeech("slang", "polite", "slang")).toEqual({
      level: "polite",
      chosen: true,
      fixed: false,
    });
    expect(appliedSpeech("polite", "polite", "polite")).toMatchObject({ level: "polite" });
  });

  test("SL3. 반말을 고르면 반말 — 이미 slang이면 slang, 상한 polite 인물은 존댓말을 지킨다", () => {
    expect(appliedSpeech("polite", "casual", "slang")).toMatchObject({
      level: "casual",
      chosen: true,
    });
    expect(appliedSpeech("slang", "casual", "slang").level).toBe("slang");
    expect(appliedSpeech("polite", "casual", undefined).level).toBe("casual");
    expect(appliedSpeech("polite", "casual", "polite")).toEqual({
      level: "polite",
      chosen: false,
      fixed: true,
    });
  });

  test("SL4. 저장 값은 polite · casual만", () => {
    expect(speechPrefFrom("polite")).toBe("polite");
    expect(speechPrefFrom("casual")).toBe("casual");
    expect(speechPrefFrom("slang")).toBeNull();
    expect(speechPrefFrom(undefined)).toBeNull();
  });

  test("SL5. 다시 만들기 검사는 이 답의 요청을 앞세운다(요청 턴은 아직 저장 전)", () => {
    expect(replyCheckLevel("casual", null, "casual", { speechRequest: "polite" })).toBe("polite");
    expect(replyCheckLevel("casual", "polite", "casual", null)).toBe("polite");
    expect(replyCheckLevel("polite", "polite", "slang", { speechRequest: "casual" })).toBe(
      "casual",
    );
    expect(replyCheckLevel("polite", null, "polite", { speechRequest: "casual" })).toBe("polite");
  });
});

describe("말투 줄 · 상기문 · 요청 문장 · 상태 줄", () => {
  test("SL6. 말투 줄은 요청이 먼저라고 적고, 고른 단계 · 고정 인물을 밝힌다", () => {
    const plain = speechLine(appliedSpeech("casual", null, "casual"));
    expect(plain).toContain("no -요 endings");
    expect(plain).toContain('follow "Common requests" — their request comes first');
    expect(plain).not.toContain("chose this");
    expect(speechLine(appliedSpeech("casual", "polite", "casual"))).toContain(
      "The learner chose this earlier in this chat",
    );
    const fixed = speechLine(appliedSpeech("polite", "casual", "polite"));
    expect(fixed).toContain("This is fixed for you");
    expect(fixed).not.toContain("their request comes first");
  });

  test("SL7. 상기문 꼬리 — 방금 바꿔 달라고 했으면 이번 답에서 바꾼다(고정 인물은 없음)", () => {
    const friend = { name: "권해준", maxSpeechLevel: "casual" as const };
    expect(personaAnchor(friend, "casual")).toContain("in 반말 with easy");
    expect(personaAnchor(friend, "casual")).toContain("switch now, in every line of this reply");
    expect(personaAnchor(friend, "casual", "polite")).toContain(
      "in polite 해요체 (the learner's choice)",
    );
    const teacher = personaAnchor({ name: "덕수쌤", maxSpeechLevel: "polite" }, "polite", "casual");
    expect(teacher).toContain("fixed for you");
    expect(teacher).not.toContain("switch now");
  });

  test("SL8. 자주 오는 요청에 말 단계 요청 · 아닌 말, 상태 줄에 speech_request", () => {
    expect(commonRequests).toContain("switch in this very reply");
    expect(commonRequests).toContain("never by refusing, bargaining");
    expect(commonRequests).toContain("These are not requests");
    expect(stateLine).toContain('"speech_request"');
    expect(parseTurnState('{"intimacy_delta": 1, "speech_request": "polite"}')).toMatchObject({
      speechRequest: "polite",
    });
    expect(parseTurnState('{"intimacy_delta": 1, "speech_request": null}')).not.toHaveProperty(
      "speechRequest",
    );
    expect(parseTurnState('{"intimacy_delta": 1, "speech_request": "slang"}')).not.toHaveProperty(
      "speechRequest",
    );
  });
});
