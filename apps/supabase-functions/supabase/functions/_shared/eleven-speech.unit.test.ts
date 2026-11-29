import { expect, test } from "vitest";

import { EngineError } from "./companion-media-engines.ts";
import { elevenSpeech } from "./eleven-speech.ts";
import { isMp3Frame, pcmBytes, quietSpeechPcm, tone } from "./speech-audio.test-support.ts";
import { normalizedSpeechMp3, speechAudioVersion } from "./speech-mp3.ts";

// ElevenLabs TTS → 크기를 맞춘 mp3(ADR-0220). 가짜 fetch만 — 실제 호출 없음.

const input = { voiceId: "voice/1", model: "eleven_v3", text: "안녕하세요" };
const fakeFetch = (reply: () => Response) => {
  const calls: { url: string; init: RequestInit | undefined }[] = [];
  const impl = (async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), init });
    return reply();
  }) as typeof fetch;
  return { calls, impl };
};

test("ES1. PCM 24kHz로 청하고 → −16 LUFS 안팎 mp3(24kHz 모노 64kbps)로 돌려준다", async () => {
  const fake = fakeFetch(() => new Response(quietSpeechPcm() as BodyInit, { status: 200 }));
  const audio = await elevenSpeech(fake.impl, "key", input, 5000);
  expect(fake.calls[0]!.url).toBe(
    "https://api.elevenlabs.io/v1/text-to-speech/voice%2F1?output_format=pcm_24000",
  );
  expect(JSON.parse(String(fake.calls[0]!.init?.body))).toEqual({
    text: "안녕하세요",
    model_id: "eleven_v3",
  });
  const headers = (fake.calls[0]!.init?.headers ?? {}) as Record<string, string>;
  expect(headers["xi-api-key"]).toBe("key");
  expect(isMp3Frame(audio.bytes)).toBe(true);
  // 1.2초 × 64kbps ≈ 9.6kB(인코더 지연 · 마지막 프레임 몫 여유).
  expect(audio.bytes.length).toBeGreaterThan(8_000);
  expect(audio.bytes.length).toBeLessThan(12_000);
  expect(audio.loudness.inputLufs).toBeCloseTo(-33, 0);
  expect(Math.abs(audio.loudness.outputLufs! - -16)).toBeLessThan(0.5);
  expect(audio.loudness.peakDbfs).toBeLessThanOrEqual(-2.5);
});

test("ES2. 벤더 오류는 그대로 — 429는 status를 실은 다시 할 수 있는 오류, 401은 다시 하지 않음, 연결 실패는 다시", async () => {
  const busy = fakeFetch(() => new Response("busy", { status: 429 }));
  await expect(elevenSpeech(busy.impl, "key", input, 5000)).rejects.toMatchObject({
    retryable: true,
    status: 429,
  });
  const denied = fakeFetch(() => new Response("no", { status: 401 }));
  await expect(elevenSpeech(denied.impl, "key", input, 5000)).rejects.toMatchObject({
    retryable: false,
    status: 401,
  });
  const down = (async () => {
    throw new TypeError("network");
  }) as typeof fetch;
  await expect(elevenSpeech(down, "key", input, 5000)).rejects.toBeInstanceOf(EngineError);
});

test("ES3. 빈 응답 · 한 바이트(표본 없음)는 「빈 음성」(다시 할 수 있음)", async () => {
  for (const body of [new Uint8Array(0), new Uint8Array([7])]) {
    const fake = fakeFetch(() => new Response(body as BodyInit, { status: 200 }));
    await expect(elevenSpeech(fake.impl, "key", input, 5000)).rejects.toMatchObject({
      message: "ElevenLabs: empty audio",
      retryable: true,
    });
  }
});

test("SM1. 무음 PCM도 mp3로 싼다(게인 0, 크기 기록은 null) · 빈 PCM은 던진다 · 처리 시간을 남긴다", () => {
  const silent = normalizedSpeechMp3(new Uint8Array(24_000 * 2));
  expect(isMp3Frame(silent.mp3)).toBe(true);
  expect(silent.loudness).toMatchObject({ gainDb: 0, inputLufs: null, outputLufs: null });
  expect(() => normalizedSpeechMp3(new Uint8Array(0))).toThrow("empty pcm");
  let clock = 0;
  const timed = normalizedSpeechMp3(pcmBytes(tone(0.5, -20)), {}, () => (clock += 7));
  expect(timed.loudness.processMs).toBe(7);
  expect(speechAudioVersion).toBe("v2");
});
