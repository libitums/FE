// ElevenLabs TTS(ADR-0146 메신저 음성 · ADR-0193 미션 음성 공용) — PCM을 받아 소리 크기를 맞춘 mp3로(ADR-0220).
// 주입한 `fetch` 하나로 나간다 — 테스트는 가짜 fetch를 넣는다(실제 유료 호출 없음). 키는 헤더에만 싣고 로그 · 오류 글에 넣지 않는다.

import { ELEVEN_URL, EngineError, type Fetch, retryableStatus } from "./companion-media-engines.ts";
import { normalizedSpeechMp3, type SpeechLoudness, speechPcmFormat } from "./speech-mp3.ts";

/** 합성 음성 한 개 — 크기를 맞춘 mp3와 맞춘 기록(ADR-0220). */
export type SpeechAudio = { readonly bytes: Uint8Array; readonly loudness: SpeechLoudness };

/**
 * `POST /v1/text-to-speech/{voice}` — PCM(`pcm_24000`, 16비트 모노)을 받아 소리 크기를 −16 LUFS · 표본 피크 −2.5 dBFS로 맞추고
 * mp3(24kHz 모노 64kbps)로 싼다(`speech-mp3.ts`, ADR-0220). 날것 mp3는 번들 음성보다 10 dB 안팎 작게 들렸다.
 * `voice_settings.speed`는 보내지 않는다 — ElevenLabs 문서상 eleven_v3는 받지 않는다(lab과 같다). 0.85배 재생은 앱이 한다.
 * 크기 맞추기 · 인코딩 실패는 다시 해도 같으므로 다시 하지 않는 오류(`retryable: false`)다.
 */
export async function elevenSpeech(
  fetchImpl: Fetch,
  apiKey: string,
  input: { readonly voiceId: string; readonly model: string; readonly text: string },
  timeoutMs: number,
): Promise<SpeechAudio> {
  let response: Response;
  try {
    response = await fetchImpl(
      `${ELEVEN_URL}/text-to-speech/${encodeURIComponent(input.voiceId)}?output_format=${speechPcmFormat}`,
      {
        method: "POST",
        headers: { "xi-api-key": apiKey, "Content-Type": "application/json" },
        body: JSON.stringify({ text: input.text, model_id: input.model }),
        signal: AbortSignal.timeout(timeoutMs),
      },
    );
  } catch (error) {
    throw new EngineError(`ElevenLabs connection failed: ${(error as Error).name}`, true);
  }
  if (response.status !== 200) {
    const body = (await response.text().catch(() => "")).slice(0, 200);
    throw new EngineError(
      `ElevenLabs ${response.status}: ${body}`,
      retryableStatus(response.status),
      false,
      response.status,
    );
  }
  const pcm = new Uint8Array(await response.arrayBuffer());
  if (pcm.length < 2) throw new EngineError("ElevenLabs: empty audio", true);
  try {
    const { mp3, loudness } = normalizedSpeechMp3(pcm);
    return { bytes: mp3, loudness };
  } catch (error) {
    throw new EngineError(`ElevenLabs: audio processing failed: ${(error as Error).name}`, false);
  }
}
