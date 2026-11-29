// 합성 음성 PCM → 소리 크기 맞추기(`audio-loudness.ts`) → mp3(ADR-0220).
// ElevenLabs에 `pcm_24000`(16비트 모노)을 받아 여기서 맞추고 mp3로 다시 싼다. 인코더는 LAME의 순수 JS 이식(`@breezystack/lamejs`,
// wasm · 네이티브 없음 — Edge Runtime · Node 테스트에서 같은 코드가 돈다). 앱이 받는 형식(audio/mpeg)은 그대로다.

import { Mp3Encoder } from "@breezystack/lamejs";

import {
  defaultLoudness,
  floatToPcm16,
  type LoudnessOptions,
  normalizeLoudness,
  pcm16ToFloat,
} from "./audio-loudness.ts";

/** ElevenLabs에 청하는 PCM 형식 · 표본율. 44.1kHz PCM은 상위 요금제만 받으므로 24kHz(전 요금제)로 받는다. */
export const speechPcmFormat = "pcm_24000";
export const speechSampleRate = 24_000;
/** 24kHz 모노 64kbps — 말소리에 충분하고, 예전 44.1kHz 128kbps의 절반 크기(데이터 예산). */
export const speechMp3Kbps = 64;

/**
 * 후처리 판. 크기 맞추기 · 인코딩 설정이 바뀌면 올린다 — 미션 공유 캐시 경로(`mission-tts/<판>/…`)의 맨 앞 칸이고,
 * 메신저 음성은 `meta.loudness.version`에 남는다. `v1`은 이 처리 전의 날것 mp3(경로에 판 칸이 없던 때).
 */
export const speechAudioVersion = "v2";

const frameSamples = 1152;

/** 16비트 모노 PCM → mp3 바이트. */
export function encodeMp3(pcm: Int16Array, sampleRate: number, kbps: number): Uint8Array {
  const encoder = new Mp3Encoder(1, sampleRate, kbps);
  const chunks: Uint8Array[] = [];
  for (let start = 0; start < pcm.length; start += frameSamples) {
    const chunk = encoder.encodeBuffer(pcm.subarray(start, start + frameSamples));
    if (chunk.length > 0) chunks.push(chunk);
  }
  const tail = encoder.flush();
  if (tail.length > 0) chunks.push(tail);
  const out = new Uint8Array(chunks.reduce((sum, chunk) => sum + chunk.length, 0));
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

export type SpeechLoudness = {
  readonly gainDb: number;
  readonly inputLufs: number | null;
  readonly outputLufs: number | null;
  readonly peakDbfs: number | null;
  /** 맞추기 + 인코딩에 쓴 시간(ms) — 기록용. */
  readonly processMs: number;
};

const finiteOrNull = (value: number) =>
  Number.isFinite(value) ? Math.round(value * 10) / 10 : null;

/** ElevenLabs PCM 바이트 → 크기를 맞춘 mp3. 빈 PCM은 던진다(호출하는 쪽이 「빈 음성」으로 다룬다). */
export function normalizedSpeechMp3(
  pcmBytes: Uint8Array,
  options: { readonly sampleRate?: number; readonly loudness?: LoudnessOptions } = {},
  nowMs: () => number = () => performance.now(),
): { mp3: Uint8Array; loudness: SpeechLoudness } {
  const started = nowMs();
  const sampleRate = options.sampleRate ?? speechSampleRate;
  const samples = pcm16ToFloat(pcmBytes);
  if (samples.length === 0) throw new Error("empty pcm");
  const result = normalizeLoudness(samples, sampleRate, options.loudness ?? defaultLoudness);
  const mp3 = encodeMp3(floatToPcm16(result.samples), sampleRate, speechMp3Kbps);
  return {
    mp3,
    loudness: {
      gainDb: Math.round(result.gainDb * 10) / 10,
      inputLufs: finiteOrNull(result.inputLufs),
      outputLufs: finiteOrNull(result.outputLufs),
      peakDbfs: finiteOrNull(result.peakDbfs),
      processMs: Math.round(nowMs() - started),
    },
  };
}
