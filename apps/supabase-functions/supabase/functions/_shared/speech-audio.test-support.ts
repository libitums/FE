// 테스트용 합성 음성 — ElevenLabs `pcm_24000`(16비트 모노 리틀 엔디언) 모양의 사인파 · 판별 도우미. 실제 호출 없음.

/** 주파수 · 피크 크기(dBFS) · 길이(초)의 사인파 실수 표본. */
export function tone(seconds: number, peakDbfs: number, hz = 1000, sampleRate = 24_000) {
  const amplitude = Math.pow(10, peakDbfs / 20);
  const out = new Float32Array(Math.round(seconds * sampleRate));
  for (let i = 0; i < out.length; i++)
    out[i] = amplitude * Math.sin((2 * Math.PI * hz * i) / sampleRate);
  return out;
}

/** 실수 표본 → 16비트 리틀 엔디언 바이트(가짜 ElevenLabs 응답 본문). */
export function pcmBytes(samples: Float32Array): Uint8Array {
  const out = new Uint8Array(samples.length * 2);
  const view = new DataView(out.buffer);
  for (let i = 0; i < samples.length; i++) {
    const v = Math.max(-32768, Math.min(32767, Math.round((samples[i] ?? 0) * 32768)));
    view.setInt16(i * 2, v, true);
  }
  return out;
}

/** 조용한 말소리 흉내(1kHz −30 dBFS 1.2초) — 날것 ElevenLabs 짧은 대사처럼 목표보다 10 dB 넘게 작다. */
export const quietSpeechPcm = () => pcmBytes(tone(1.2, -30));

/** MPEG 오디오 프레임 동기(11비트 1)로 시작하는가 — ID3 머리 없이 바로 프레임이 오는 lamejs 출력. */
export const isMp3Frame = (bytes: Uint8Array) =>
  bytes.length > 2 && bytes[0] === 0xff && ((bytes[1] ?? 0) & 0xe0) === 0xe0;
