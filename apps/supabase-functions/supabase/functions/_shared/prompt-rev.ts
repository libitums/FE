// 답 프롬프트 리비전(ADR-0222) — 캐릭터 메시지가 어떤 지시문으로 만들어졌는지 가르는 8자리입니다. 그 턴에 실제로 쓴 고정부(인물 카드와
// 공통 규칙)와 학습자 칸의 틀을 이은 글의 해시라, 배포 시각을 짐작하지 않고 프롬프트 변경 전후를 나눌 수 있습니다.
// 학습자마다 달라지는 값(기억 · 요약 · 배운 표현 · 이번 턴 지시)은 넣지 않습니다. 넣으면 같은 판이 턴마다 다른 값이 되어 묶이지 않습니다.

import { companionSystemPrompt, type PromptInput } from "./companion-prompt.ts";
import { systemSplit } from "./companion-llm.ts";
import { fnv1a } from "./guardrail-rev.ts";

// 학습자 칸(`dynamic`)은 값을 비운 대표 입력 하나로 틀만 잽니다. 단계 · 연령대마다 바뀌는 문장은 고정부 쪽 규칙이 정본입니다.
let dynamicTemplateCached: string | null = null;
function dynamicTemplate(): string {
  dynamicTemplateCached ??= companionSystemPrompt({
    persona: { name: "rev-template" },
    speechLevel: "polite",
    ageBand: "adult",
    l1: null,
    expressions: [],
    summary: null,
    feedbackMode: "separate",
    memories: [],
    directive: null,
  }).dynamic;
  return dynamicTemplateCached;
}

/** 고정부(`companionSystemPrompt(...).stable`)로 구한 답 프롬프트 리비전(8자리 16진수)입니다. */
export function promptRev(stable: string): string {
  return fnv1a(`${stable}\n\u0000\n${dynamicTemplate()}`);
}

/** 고정부와 학습자 칸을 `systemSplit`으로 이은 시스템 글에서 리비전을 구합니다. 구분자가 없으면 글 전체를 고정부로 봅니다. */
export function promptRevOfSystem(system: string): string {
  const at = system.indexOf(systemSplit);
  return promptRev(at === -1 ? system : system.slice(0, at));
}

/** 시스템 글(고정부 + `systemSplit` + 학습자 칸)과 그 리비전을 함께 만듭니다. */
export function revisedSystemPrompt(input: PromptInput): {
  readonly stable: string;
  readonly dynamic: string;
  readonly system: string;
  readonly rev: string;
} {
  const { stable, dynamic } = companionSystemPrompt(input);
  return { stable, dynamic, system: `${stable}${systemSplit}${dynamic}`, rev: promptRev(stable) };
}
