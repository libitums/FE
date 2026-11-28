import { expect, test } from "vitest";

import type { PersonaCard } from "./chat-send.contract.ts";
import { companionSystemPrompt } from "./companion-prompt.ts";
import { kitSection } from "./companion-persona-kits.ts";

// QA2 F1-22 · F6-6 — 완전 초보가 영어 설명을 부탁하면 「한국어로만」이라며 거절, 글자 대화인데 매 턴 발음 따라 하기, 바로 앞에서 한 말을
// 되물음. 그리고 실재 작품 · 사람 이름을 확신 없이 대는 것(해준 「그랬나봐」 가수 오류).
const duksu: PersonaCard = { name: "덕수쌤", romanceOff: true, maxSpeechLevel: "polite" };
const prompt = (memories: readonly string[] = []) =>
  companionSystemPrompt({
    persona: duksu,
    characterId: "duksu",
    speechLevel: "polite",
    ageBand: "adult",
    l1: "en",
    expressions: [],
    summary: null,
    feedbackMode: "separate",
    memories,
    directive: null,
  });

test("QP1. 다른 언어로 물어도 거절하거나 「한국어로만」이라고 하지 않고, 아주 쉬운 한국어로 바로 답한다(앱이 번역을 보여 준다)", () => {
  const { stable } = prompt();
  expect(stable).toContain("never refuse");
  expect(stable).toContain("한국어로만");
  expect(stable).toMatch(/explain[^\n]*in their language[^\n]*very easy Korean/);
});

test("QP2. 글자 대화 — 소리 내 따라 하기 · 음절 끊어 말하기를 시키지 않는다(덕수쌤 놀이 재료에도 없다)", () => {
  const { stable } = prompt();
  expect(stable).toMatch(/never ask them to say[^\n]*out loud[^\n]*repeat after you/);
  const kit = kitSection("duksu");
  expect(kit).not.toContain("say it with me");
  expect(kit).not.toContain("syllable by syllable");
  expect(kit).toContain("they can only type");
});

test("QP3. 기억이 있어도 이 대화에서 이미 들은 것은 되묻지 않는다 — 앞부분(모든 학습자) 규칙", () => {
  const { stable, dynamic } = prompt(["이름은 마리아"]);
  expect(stable).toMatch(/Before you ask[^\n]*already told you[^\n]*never ask it again/);
  expect(dynamic).toContain("Do not ask about them again");
});

test("QP4. 실재 노래 · 작품 · 사람은 제목과 만든 사람을 확신할 때만 — 아니면 이름 없이 일반적으로", () => {
  const { stable } = prompt();
  expect(stable).toMatch(
    /real song, artist, film, show or book only when you are completely sure of both the title and who made it/,
  );
});
