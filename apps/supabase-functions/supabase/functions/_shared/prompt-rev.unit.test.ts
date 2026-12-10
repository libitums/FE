import { expect, test } from "vitest";

import { systemSplit } from "./companion-llm.ts";
import { companionSystemPrompt, type PromptInput } from "./companion-prompt.ts";
import { promptRev, promptRevOfSystem, revisedSystemPrompt } from "./prompt-rev.ts";

// 답 프롬프트 리비전(ADR-0222) — 같은 판이면 학습자가 달라도 같은 값, 인물 · 규칙이 바뀌면 다른 값.
const base: PromptInput = {
  persona: { name: "민수" },
  speechLevel: "polite",
  ageBand: "adult",
  l1: null,
  expressions: [],
  summary: null,
  feedbackMode: "separate",
  memories: [],
  directive: null,
};

test("PR1. 8자리 16진수, 기억 · 요약 · 배운 표현 · 이번 턴 지시가 달라도 같은 값", () => {
  const plain = promptRev(companionSystemPrompt(base).stable);
  expect(plain).toMatch(/^[0-9a-f]{8}$/);
  const personal = companionSystemPrompt({
    ...base,
    l1: "vi",
    memories: ["고양이를 키운다"],
    summary: "어제 김밥 이야기를 했다",
    expressions: [{ id: "e1", kind: "phrase", surface: "안녕하세요", roman: null, gloss: "hello" }],
    directive: "짧게 인사한다",
  });
  expect(promptRev(personal.stable)).toBe(plain);
});

test("PR2. 인물 카드가 다르면 다른 값", () => {
  const other = companionSystemPrompt({ ...base, persona: { name: "지수" } });
  expect(promptRev(other.stable)).not.toBe(promptRev(companionSystemPrompt(base).stable));
});

test("PR3. 이은 시스템 글에서 구해도 고정부로 구한 값과 같다", () => {
  const prompt = companionSystemPrompt(base);
  expect(promptRevOfSystem(`${prompt.stable}${systemSplit}${prompt.dynamic}`)).toBe(
    promptRev(prompt.stable),
  );
  expect(promptRevOfSystem(prompt.stable)).toBe(promptRev(prompt.stable));
});

test("PR4. revisedSystemPrompt — 이은 시스템 글과 리비전을 한 번에", () => {
  const made = revisedSystemPrompt(base);
  const prompt = companionSystemPrompt(base);
  expect(made.system).toBe(`${prompt.stable}${systemSplit}${prompt.dynamic}`);
  expect(made.rev).toBe(promptRev(prompt.stable));
});
