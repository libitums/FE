import { expect, test } from "vitest";

import {
  defaultLoudness,
  floatToPcm16,
  gainAndLimit,
  integratedLoudness,
  normalizeLoudness,
  pcm16ToFloat,
  peakDbfs,
} from "./audio-loudness.ts";
import { pcmBytes, tone } from "./speech-audio.test-support.ts";

// 소리 크기 맞추기(ADR-0220) — 사인파 · 펄스로 잰 값과 리미터 천장을 본다.

const ceiling = Math.pow(10, defaultLoudness.ceilingDbfs / 20);
const maxAbs = (samples: Float32Array) => samples.reduce((m, v) => Math.max(m, Math.abs(v)), 0);

test("AL1. PCM 바꾸기 — 16비트 리틀 엔디언 왕복 · 홀수 바이트는 버림 · 범위 밖은 잘라 감싸기를 막음", () => {
  const source = Float32Array.from([0, 0.5, -0.5, 32767 / 32768, -1]);
  const back = pcm16ToFloat(pcmBytes(source));
  expect([...back]).toEqual([...source]);
  expect(pcm16ToFloat(new Uint8Array([1, 0, 9])).length).toBe(1);
  expect(pcm16ToFloat(new Uint8Array([])).length).toBe(0);
  expect([...floatToPcm16(Float32Array.from([1.5, -1.5, 1, -1, 0.25]))]).toEqual([
    32767, -32768, 32767, -32768, 8192,
  ]);
});

test("AL2. 통합 라우드니스 — 1kHz 사인 피크 −20 dBFS ≈ −23 LUFS(BS.1770: 전 범위 사인 −3.01), 표본율과 무관", () => {
  expect(integratedLoudness(tone(3, -20), 24_000)).toBeCloseTo(-23.0, 0);
  expect(integratedLoudness(tone(3, -20, 1000, 48_000), 48_000)).toBeCloseTo(-23.0, 0);
  expect(integratedLoudness(tone(3, -10), 24_000)).toBeCloseTo(-13.0, 0);
  // 400ms보다 짧아도 블록 하나로 잰다.
  expect(integratedLoudness(tone(0.2, -20), 24_000)).toBeCloseTo(-23.0, 0);
});

test("AL3. 게이트 — 말 사이 무음은 평균을 끌어내리지 않음(상대 게이트), 빈 입력 · 무음은 -Infinity", () => {
  const speech = tone(1, -20);
  const withGap = new Float32Array(24_000 * 6);
  withGap.set(speech, 0);
  withGap.set(speech, 24_000 * 5);
  // 게이트가 없으면 −23 − 10·log10(3) ≈ −27.8. 소리 가장자리에 걸친 블록만 조금 섞인다.
  const gated = integratedLoudness(withGap, 24_000);
  expect(gated).toBeGreaterThan(-24.2);
  expect(gated).toBeLessThan(-22.8);
  expect(integratedLoudness(new Float32Array(0), 24_000)).toBe(-Infinity);
  expect(integratedLoudness(new Float32Array(24_000), 24_000)).toBe(-Infinity);
  expect(integratedLoudness(tone(1, -90), 24_000)).toBe(-Infinity);
});

test("AL4. 조용한 짧은 대사(≈ −33 LUFS) → −16 LUFS ±0.5 · 피크 천장(−2.5 dBFS) 이하", () => {
  const result = normalizeLoudness(tone(1.2, -30), 24_000);
  expect(result.inputLufs).toBeCloseTo(-33, 0);
  expect(result.gainDb).toBeCloseTo(17, 0);
  expect(Math.abs(result.outputLufs - -16)).toBeLessThan(0.5);
  expect(result.peakDbfs).toBeLessThanOrEqual(defaultLoudness.ceilingDbfs + 1e-6);
});

test("AL5. 큰 소리는 줄인다 — 피크 −1 dBFS 사인(≈ −4 LUFS) → −16 LUFS, 리미터 개입 없음", () => {
  const result = normalizeLoudness(tone(1, -1), 24_000);
  expect(result.gainDb).toBeCloseTo(-12, 0);
  expect(result.outputLufs).toBeCloseTo(-16, 0);
  expect(result.peakDbfs).toBeCloseTo(-13, 0);
});

test("AL6. 게인 상한 — 아주 작은 소리(≈ −63 LUFS)는 +18 dB까지만(잡음을 끝없이 키우지 않음)", () => {
  const result = normalizeLoudness(tone(1, -60), 24_000);
  expect(result.gainDb).toBe(defaultLoudness.maxGainDb);
  expect(result.outputLufs).toBeCloseTo(-63 + 18, 0);
});

test("AL7. 무음 · 빈 입력 · 게이트 아래는 손대지 않음(게인 0, 같은 표본)", () => {
  const silence = new Float32Array(2400);
  const result = normalizeLoudness(silence, 24_000);
  expect(result).toMatchObject({ gainDb: 0, inputLufs: -Infinity, outputLufs: -Infinity });
  expect(result.samples).toBe(silence);
  const empty = normalizeLoudness(new Float32Array(0), 24_000);
  expect(empty.samples.length).toBe(0);
  expect(empty.gainDb).toBe(0);
});

test("AL8. 리미터 — 피크가 센 소리(조용한 사인 + 클릭)도 천장을 넘지 않고, 모자란 크기는 다시 올려 목표 가까이", () => {
  const spiky = tone(2, -30);
  for (let i = 6000; i < spiky.length; i += 12_000) spiky[i] = 0.6;
  const single = normalizeLoudness(spiky, 24_000, { ...defaultLoudness, passes: 1 });
  const full = normalizeLoudness(spiky, 24_000);
  expect(maxAbs(full.samples)).toBeLessThanOrEqual(ceiling);
  expect(maxAbs(single.samples)).toBeLessThanOrEqual(ceiling);
  expect(Math.abs(full.outputLufs - -16)).toBeLessThanOrEqual(Math.abs(single.outputLufs - -16));
  expect(Math.abs(full.outputLufs - -16)).toBeLessThan(1);
});

test("AL9. 리미터 — 큰 게인(+30 dB)의 잡음도 모든 표본이 천장 이하 · 피크에서 먼 곳은 게인이 1로 돌아옴", () => {
  let seed = 7;
  const noise = Float32Array.from({ length: 24_000 }, () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return (seed / 2147483648 - 0.5) * 0.2;
  });
  expect(maxAbs(gainAndLimit(noise, 24_000, 30))).toBeLessThanOrEqual(ceiling);
  // 한 번의 클릭 뒤 0.5초 지점은 원래 크기(게인 0 dB) 그대로.
  const quiet = tone(1, -40);
  quiet[100] = 1;
  const limited = gainAndLimit(quiet, 24_000, 0);
  expect(limited[100]).toBeCloseTo(ceiling, 6);
  expect(limited[12_000]).toBeCloseTo(quiet[12_000]!, 6);
  // 입력은 바꾸지 않는다.
  expect(quiet[100]).toBe(1);
});

test("AL10. 아주 짧은 입력(표본 하나 · 10ms)도 던지지 않고 천장을 지킨다", () => {
  const one = normalizeLoudness(Float32Array.from([0.9]), 24_000);
  expect(maxAbs(one.samples)).toBeLessThanOrEqual(ceiling);
  const short = normalizeLoudness(tone(0.01, -30), 24_000);
  expect(short.outputLufs).toBeGreaterThan(-17);
  expect(peakDbfs(short.samples)).toBeLessThanOrEqual(defaultLoudness.ceilingDbfs + 1e-6);
  expect(peakDbfs(new Float32Array(3))).toBe(-Infinity);
});
