import { expect, test } from "vitest";

import type { ChatSendEnv, CompanionLlm, TranslationRequest } from "./chat-send.contract.ts";
import { startTranslation } from "./chat-send-translate.ts";
import { translationContent, translationSystem } from "./companion-llm-prompts.ts";
import { speakerGender, translationProblems } from "./companion-translation-check.ts";

// QA2 I2-6 · F3-4 · R-2 — 번역 줄에 다른 문자 체계(타밀 「Lizkி」) · 한글이 붙은 낱말(「1호線」) · 남자 인물의 태국어 여성 어미.

test("TC1. 학습자 언어의 문자 체계 밖 글자(타밀 · 키릴 · 일본 가나)는 script 문제다 — 라틴 · 한글 · 숫자 · 기호는 괜찮다", () => {
  expect(
    translationProblems("Lizkி, nice to meet you", { l1: "en", kind: "speech", gender: null }),
  ).toEqual(["script"]);
  expect(translationProblems("Привет! Hello", { l1: "es", kind: "speech", gender: null })).toEqual([
    "script",
  ]);
  expect(
    translationProblems("Halo, ありがとう", { l1: "id", kind: "speech", gender: null }),
  ).toEqual(["script"]);
  expect(
    translationProblems("'졸려요' means sleepy 😴 (100%)", {
      l1: "en",
      kind: "speech",
      gender: null,
    }),
  ).toEqual([]);
  expect(
    translationProblems("Chào bạn! Tôi là Đức.", { l1: "vi", kind: "speech", gender: null }),
  ).toEqual([]);
  expect(
    translationProblems("駅で待ってるね。ローマ字OK", { l1: "ja", kind: "speech", gender: null }),
  ).toEqual([]);
  expect(
    translationProblems("我們去吃飯吧！", { l1: "zh-TW", kind: "speech", gender: null }),
  ).toEqual([]);
  expect(translationProblems("မင်္ဂလာပါ", { l1: "my", kind: "speech", gender: null })).toEqual([]);
  expect(translationProblems("สวัสดี", { l1: "th", kind: "speech", gender: null })).toEqual([]);
  // 표에 없는 언어는 문자 체계를 모르니 보지 않는다.
  expect(translationProblems("Привет", { l1: "ru", kind: "speech", gender: null })).toEqual([]);
});

test("TC2. 한글이 다른 문자와 한 낱말로 붙으면 glued_korean — 띄우거나 따옴표로 가른 한국어 낱말은 괜찮다", () => {
  expect(
    translationProblems("1호線に乗ってね", { l1: "ja", kind: "speech", gender: null }),
  ).toEqual(["glued_korean"]);
  expect(translationProblems("Take line 1호", { l1: "en", kind: "speech", gender: null })).toEqual(
    [],
  );
  expect(
    translationProblems("「졸려요」は眠いという意味", { l1: "ja", kind: "speech", gender: null }),
  ).toEqual([]);
  expect(translationProblems("Say 김밥abc", { l1: "en", kind: "speech", gender: null })).toEqual([
    "glued_korean",
  ]);
});

test("TC3. 태국어 대사에서 남자 인물의 여성 어미(ค่ะ · คะ) · 여자 인물의 남성 어미(ครับ)는 speaker_gender — 행동 줄 · 다른 언어는 보지 않는다", () => {
  const male = { l1: "th", kind: "speech", gender: "male" } as const;
  const female = { l1: "th", kind: "speech", gender: "female" } as const;
  expect(translationProblems("สวัสดีค่ะ", male)).toEqual(["speaker_gender"]);
  expect(translationProblems("ไปไหนมาคะ?", male)).toEqual(["speaker_gender"]);
  expect(translationProblems("ได้คะแนนเต็มเลยครับ", male)).toEqual([]);
  expect(translationProblems("สวัสดีครับ", female)).toEqual(["speaker_gender"]);
  expect(translationProblems("สวัสดีค่ะ", female)).toEqual([]);
  expect(translationProblems("ยิ้มค่ะ", { ...male, kind: "action" })).toEqual([]);
  expect(translationProblems("สวัสดีค่ะ", { ...male, gender: null })).toEqual([]);
});

test("TC4. 인물 성별 — 페르소나 gender가 먼저, 없으면 알려진 인물 이름 표, 모르면 null", () => {
  expect(speakerGender({ name: "덕수쌤" })).toBe("male");
  expect(speakerGender({ name: "정윤경" })).toBe("female");
  expect(speakerGender({ name: "권해준" })).toBe("male");
  expect(speakerGender({ name: "송다은" })).toBe("female");
  expect(speakerGender({ name: "덕수쌤", gender: "female" })).toBe("female");
  expect(speakerGender({ name: "모르는 사람" })).toBeNull();
  expect(speakerGender(null)).toBeNull();
});

test("TC5. 번역 지시 — 문자 체계 · 한글 붙이기 금지, 이름 목록에 인물 성별과 성별 표지 규칙", () => {
  const system = translationSystem("th", 2);
  expect(system).toContain("writing system");
  expect(system).toContain("1号線");
  const content = translationContent({
    segments: [{ kind: "speech", text: "안녕하세요" }],
    glossary: { characterName: "덕수쌤", characterGender: "male" },
  });
  expect(content).toContain("덕수쌤: the character's name — a man");
  expect(content).toContain("ครับ");
});

const env = { translation: "every" } as ChatSendEnv;
const stubLlm = (answers: string[][], seen: TranslationRequest[] = []) =>
  ({
    translate: async (request: TranslationRequest) => {
      seen.push(request);
      return answers.shift() ?? [];
    },
  }) as unknown as CompanionLlm;
const segments = [
  { kind: "speech" as const, text: "1호선 타요" },
  { kind: "action" as const, text: "웃는다" },
];

test("TC6. 문제 줄이 있으면 한 번 다시 번역하고, 나은 쪽을 쓴다", async () => {
  const seen: TranslationRequest[] = [];
  const llm = stubLlm(
    [
      ["1호線に乗ります", "笑う"],
      ["1号線に乗ります", "笑う"],
    ],
    seen,
  );
  const outcome = await startTranslation(
    llm,
    env,
    { segments, l1: "ja", persona: { name: "덕수쌤" } },
    new AbortController().signal,
  );
  expect(outcome).toEqual({ status: "ok", lines: ["1号線に乗ります", "笑う"], retried: true });
  expect(seen).toHaveLength(2);
  expect(seen[0]?.glossary).toEqual({ characterName: "덕수쌤", characterGender: "male" });
});

test("TC7. 다시 해도 문자 체계가 섞인 줄은 번역을 숨기고(빈 줄), 성별 어미만 틀린 줄은 남긴다", async () => {
  const mixed = stubLlm([
    ["1호線に乗ります", "笑う"],
    ["1호線です", "笑う"],
  ]);
  expect(
    await startTranslation(mixed, env, { segments, l1: "ja" }, new AbortController().signal),
  ).toEqual({ status: "ok", lines: ["", "笑う"], retried: true, hidden: 1 });
  const thai = stubLlm([
    ["ขึ้นสาย 1 ค่ะ", "ยิ้ม"],
    ["ขึ้นสาย 1 ค่ะ", "ยิ้ม"],
  ]);
  expect(
    await startTranslation(
      thai,
      env,
      { segments, l1: "th", persona: { name: "한도윤" } },
      new AbortController().signal,
    ),
  ).toEqual({ status: "ok", lines: ["ขึ้นสาย 1 ค่ะ", "ยิ้ม"], retried: true });
});

test("TC8. 문제 없는 번역은 다시 부르지 않는다", async () => {
  const seen: TranslationRequest[] = [];
  const llm = stubLlm([["ขึ้นสาย 1 ครับ", "ยิ้ม"]], seen);
  expect(
    await startTranslation(
      llm,
      env,
      { segments, l1: "th", persona: { name: "한도윤" } },
      new AbortController().signal,
    ),
  ).toEqual({ status: "ok", lines: ["ขึ้นสาย 1 ครับ", "ยิ้ม"] });
  expect(seen).toHaveLength(1);
});
