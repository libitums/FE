# ADR-0220 — 서버 합성 음성(미션 상대역 · 메신저 음성 메시지)의 소리 크기 맞추기

- 상태: **채택 — 서버 구현, PR(머지 전) · 함수 미배포 · 앱 변경 없음.** 사용자 승인 2026-11-30: 「미션 음성 · 메신저 음성 메시지 둘 다 고친다」.
- 날짜: 2026-11-30.
- 다루는 축: 서버가 그 자리에서 합성하는 음성(ElevenLabs TTS)의 소리 크기 · 피크 · 파일 형식 · 캐시 판.
- 이어받는 결정: [ADR-0146](0146-companion-snapshot-voice.md)(메신저 음성 `companion-voice` — ElevenLabs 1회 → `companion-media/<user_id>/<media_id>.mp3`),
  [ADR-0193](0193-companion-mission.md)(미션 음성 `mission-tts` — 공유 캐시 `mission-tts/…`, 지연 예산 0.6초 · 429와 시간 초과는 다시 하지 않음).

## 맥락

- 미션 상대역 음성이 번들 롤플레이 음성보다 **10 ~ 12 dB 작게** 들렸다(사용자 보고 · 조사로 확인).
- 번들 음성은 만들 때 후처리한다(`duru-audio/scripts/post.py`): ffmpeg `ebur128`로 재고 **−16 LUFS**로 게인, `alimiter limit=0.84`(≈ −1.5 dBTP).
- 서버 합성은 ElevenLabs `mp3_44100_128`을 **손대지 않고** 올렸다(`elevenSpeech` → `uploadMedia`). 날것 짧은 대사는 −22 LUFS 안팎(번들 원본 344개
  평균 −22.1, 최저 −36), 피크는 높게는 −0.4 dBFS라 **피크만 보고 올리면 +9 dB 안팎에서 막힌다** — 리미터가 있어야 짧고 조용한 대사가 목표에 닿는다.
- 미션 음성 캐시 경로(`mission-tts/<모델>/<음성>/<sha256>.mp3`)에는 처리 판이 없어, 고쳐도 이미 만든 작은 파일을 계속 서명해 준다.
- 사용자 다수가 저사양 기기 · 데이터 예산이 빠듯한 환경이다 — 파일은 작을수록 좋다.

## 결정

**D1. PCM으로 받아 서버(TS)에서 맞추고 mp3로 다시 싼다(안 A).** `elevenSpeech`는 `output_format=pcm_24000`(16비트 모노, 전 요금제)을 청하고
`speech-mp3.ts`가 크기를 맞춘 뒤 mp3로 인코딩한다. 앱이 받는 형식(`audio/mpeg`)은 그대로라 **앱 변경이 없다**.

- 인코더: `@breezystack/lamejs` 1.2.7(LAME 순수 JS 이식, ESM, wasm · 네이티브 없음 — Edge Runtime(Deno)과 Node 테스트에서 같은 코드). 함수 4개
  (`companion-voice` · `companion-snapshot` · `mission-tts` · `mission-stt`)의 `deno.json`에 `npm:` 지정자를 넣었다(FI1이 지킨다).
- 출력: **24kHz 모노 64kbps mp3**(MPEG-2 Layer III). 예전 44.1kHz 128kbps의 절반 크기 — 번들 원본 344개 기준 평균 20.3 kB → 10.1 kB.
  iOS AVPlayer · Android MediaPlayer/ExoPlayer 모두 MPEG-2 Layer III(22.05 · 24kHz)를 재생한다. 0.85배 재생도 앱이 그대로 한다.

**D2. 순수 함수 `audio-loudness.ts`(단위 테스트 AL1 ~ AL10).**

- 크기 재기: ITU-R BS.1770 통합 라우드니스 — K 가중 2단(표본율마다 계수), 400ms 블록 75% 겹침, 절대 −70 · 상대 −10 LU 게이트. 400ms보다 짧으면 블록 하나.
- 게인: 목표 **−16 LUFS** − 잰 값. 올리는 쪽만 **+18 dB 상한**(조용한 잡음을 끝없이 키우지 않음). 게이트 아래(무음) · 빈 입력은 손대지 않는다.
- 리미터: 미리 보기 피크 리미터(attack 3ms · release 50ms). 표본마다 「천장을 지키는 게인」의 뒤→앞 attack, 앞→뒤 release 두 줄 — 결과는 천장을 넘지
  않는다. 리미터가 크기를 깎으면 모자란 만큼 게인을 더 올려 최대 3번.
- 천장: 표본 피크 **−2.5 dBFS**. mp3 인코딩 · 표본 사이 피크로 오르는 몫을 남겨 트루 피크 −1.5 dBTP 안쪽(D4 실측: −2 dBFS면 344개 중 1개가 −1.2 dBTP).

**D3. 처리 판 `speechAudioVersion = "v2"`.** 미션 공유 캐시는 `mission-tts/v2/<모델>/<음성>/<sha256>.mp3` — 옛 날것 파일을 더는 서명하지 않는다.
메신저 음성은 파일 이름이 매번 새 media id라 다시 쓸 일이 없고, 판은 `meta.loudness.version`에 남는다. 맞춘 기록(입력 · 출력 LUFS, 게인, 피크, 처리 ms)은
미션 음성 호출 기록(`companion_mission_voice_finish`의 `p_meta.loudness`)과 메신저 음성 `meta.loudness`에 남는다.

**D4. 실측(2026-11-30, 로컬 Apple M5 Pro — ElevenLabs는 부르지 않았다).** 입력은 `duru-audio/build/raw`의 날것 ElevenLabs 테이크 344개(0.33 ~ 5.2초, 평균 1.2초)를
ffmpeg로 24kHz 16비트 PCM으로 풀어 `pcm_24000` 응답을 흉내 냈다. 결과 mp3는 ffmpeg `ebur128=peak=true`로 따로 쟀다.

| | 날것(mp3 44.1k 128k) | 맞춘 뒤(mp3 24k 64k) |
| --- | --- | --- |
| 통합 라우드니스(ffmpeg, 400ms 이상 342개) | 평균 −22.1 LUFS | 평균 **−16.7**, 범위 −19.7 ~ −15.7 (−19.7은 +18 dB 상한에 걸린 1개) |
| 트루 피크 | 최대 −0.4 dBTP | 최대 **−1.5 dBTP**, 평균 −3.1 |
| 파일 크기 | 평균 20.3 kB | 평균 **10.1 kB** |

- ffmpeg 값이 자체 측정(−16.0)보다 0.6 dB 안팎 낮다 — 24kHz mp3의 고역 손실과 ffmpeg의 48kHz 재표본 차이. 「대략 맞춤」 범위라 목표를 보정하지 않았다.
- 처리 시간(크기 맞추기 + 인코딩, JIT가 데워진 뒤, 소리 길이별): Node 22 — 1초 9ms · 3초 25ms · 5초 41ms · 10초 82ms · 20초 160ms · 30초 245ms.
  Deno 2.5(Edge Runtime과 같은 V8 · `npm:` 지정자, 미션 `deno.json`으로 실행) — 1초 13ms · 3초 23ms · 5초 35ms · 10초 69ms · 30초 269ms. 모듈 불러오기 30ms(첫 기동 한 번).
  **소리 1초당 8 ~ 9 ms CPU** — 미션 대사(한두 문장, 3초 안팎)는 25ms 안팎이다. Edge CPU가 로컬보다 2 ~ 3배 느려도 75ms 안팎으로, 지연 예산 0.6초 ·
  Edge CPU 한도(요청당 2초) 안이다. ElevenLabs에서 받는 바이트는 PCM이라 3배(초당 48 kB)지만 데이터센터 사이라 지연에 거의 보이지 않는다.

**D5. 오류.** 벤더 오류 · 재시도 규칙은 그대로다(연결 실패 · 5xx만 한 번 다시, 429 · 시간 초과는 다시 하지 않음). 2바이트 미만 PCM은 「빈 음성」(다시 할 수 있음),
크기 맞추기 · 인코딩 실패는 다시 해도 같으므로 다시 하지 않는 엔진 오류다 — 미션은 `tts_unavailable`(조용히 글자만), 메신저는 `engine_failed`.

## 버린 대안

- **B. PCM을 WAV로 그대로 준다.** 인코더가 필요 없지만 24kHz 16비트 모노는 초당 48 kB(384kbps) — 지금 mp3의 3배, 새 mp3의 6배다. 데이터 예산에 맞지 않고,
  앱 쪽 MIME · 재생 확인(호스트 모듈 두 개)이 따라온다.
- **C. mp3를 그대로 받아 wasm 디코더로 풀고 다시 인코딩.** 디코더 · 인코더 둘이 필요하고, 손실 압축을 두 번 거친다. A보다 얻는 것이 없다.
- **mp3 `global_gain` 칸만 고치기(mp3gain 방식).** 다시 인코딩하지 않지만 1.5 dB 단위 게인뿐이고 리미터가 없어 피크가 높은 대사는 +9 dB 안팎에서 막힌다.
  크기를 재려면 어차피 디코더가 있어야 한다.
- **`pcm_44100`.** ElevenLabs 상위 요금제에서만 받는다. 말소리는 24kHz(12kHz 대역)로 충분하다.
- **wasm LAME(`wasm-media-encoders` 등).** 속도는 낫겠지만 Edge 번들에 wasm 불러오기가 늘고, 순수 JS로도 D4처럼 예산 안이다.

## 대가

- 인코더 패키지 하나(LGPL-3.0 — 서버에서만 돌고 배포물에 들어가지 않는다)가 함수 4개 번들에 들어간다. `companion-snapshot` · `mission-stt`는 TTS를 부르지 않지만
  공용 모듈(`companion-media-handler` · `mission-voice-vendor`)을 거쳐 함께 실린다(불러오기 30ms 안팎).
- 음질: 128kbps 44.1kHz → 64kbps 24kHz. 말소리 대역(≈ 12kHz까지)은 남지만 아주 높은 치찰음 대역은 잘린다.
- 옛 미션 캐시 파일(`mission-tts/<모델>/…`)은 버킷에 남는다(고아 정리 제외 경로). 지우지 않아도 동작에는 상관없다.
- 이미 보낸 메신저 음성 메시지(옛 날것 파일)는 그대로 작다 — 새로 만드는 것부터 맞는다.

## 재검토 조건

- Edge 로그의 `loudness.processMs`가 미션 대사에서 150ms를 넘거나, CPU 한도 오류가 한 번이라도 나면 → wasm 인코더 또는 비트레이트 재검토.
- 사용자가 미션 · 메신저 음성이 여전히 작거나 크다고 보고하면 → 목표 LUFS · 천장(번들 `post.py`와 함께) 재검토.
- ElevenLabs가 응답 라우드니스 옵션을 내놓으면 → 서버 처리를 걷어낼지 본다.
