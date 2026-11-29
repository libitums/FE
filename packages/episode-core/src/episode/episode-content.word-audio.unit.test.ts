import { expect, test } from "vitest";

import { decodeEpisode, type Episode } from "./index";
import { minimalEpisode } from "./episode-wire.test-support";

// `unit` 계층: 낱말 표의 소리 · 예문(ADR-0214 D2 · D3) — staging 2026-11-28판이 `words[]`에 싣는 칸.

function wordOf(word: Record<string, unknown>): Episode["words"][number] | undefined {
  const result = decodeEpisode(
    minimalEpisode({
      words: [
        { id: "voca:1", ko: "이름", roman: "ireum", gloss_en: "name", role: "target", ...word },
      ],
    }),
  );
  if (!result.ok) throw new Error(`fail: ${JSON.stringify(result.errors)}`);
  return result.episode.words[0];
}

test("WA1. audio_url · example_audio_url을 audioUrl · exampleAudioUrl로 둔다", () => {
  expect(
    wordOf({ audio_url: "u03-mina/lex-voca-1-word", example_audio_url: "u03-mina/lex-voca-1-ex" }),
  ).toMatchObject({
    audioUrl: "u03-mina/lex-voca-1-word",
    exampleAudioUrl: "u03-mina/lex-voca-1-ex",
  });
});

test("WA2. example_en이 있으면 예문에 en을 싣는다(번역표가 이 칸을 바꿈)", () => {
  expect(
    wordOf({
      example_ko: "이름이 뭐예요?",
      example_roman: "ireumi mwoyeyo?",
      example_en: "What's your name?",
    })?.example,
  ).toEqual({ ko: "이름이 뭐예요?", roman: "ireumi mwoyeyo?", en: "What's your name?" });
});

test("WA3. 칸이 없거나 비면 키를 만들지 않는다(지금 운영판 모양)", () => {
  const word = wordOf({ audio_url: "", example_ko: "이름", example_roman: "ireum" });
  expect(word).not.toHaveProperty("audioUrl");
  expect(word).not.toHaveProperty("exampleAudioUrl");
  expect(word?.example).toEqual({ ko: "이름", roman: "ireum" });
});
