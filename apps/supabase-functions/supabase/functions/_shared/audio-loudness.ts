// 합성 음성의 소리 크기 맞추기(ADR-0220) — 순수 함수만. 바깥 호출 · 인코더 없음.
//
// 번들 롤플레이 음성은 −16 LUFS + 리미터(−1.5 dBTP 안팎)로 후처리돼 있다(`duru-audio/scripts/post.py`). 서버가 바로 합성한
// ElevenLabs 음성은 손대지 않아 10 dB 안팎 작게 들렸다. 여기서 같은 기준으로 맞춘다:
// 1) 크기 재기 — ITU-R BS.1770 통합 라우드니스(K 가중 2단 필터 · 400ms 블록 75% 겹침 · 절대 −70 · 상대 −10 LU 게이트).
//    400ms보다 짧은 소리는 전체를 블록 하나로 잰다.
// 2) 게인 — 목표 − 잰 값. 위로는 `maxGainDb`까지만(조용한 잡음을 끝없이 키우지 않는다). 무음(게이트 아래)은 손대지 않는다.
// 3) 리미터 — 미리 보기(look-ahead) 피크 리미터. 표본마다 「천장을 넘지 않을 게인」을 구하고, 뒤에서 앞으로 부드럽게
//    내려가는 attack, 앞에서 뒤로 돌아오는 release를 씌운다. 두 줄 모두 필요한 게인 이하만 고르므로 결과는 천장을 넘지 않는다.
//    리미터가 크기를 깎으면 모자란 만큼 게인을 더 올려 한 번 더 한다(최대 `passes`번).
// 천장은 표본 피크 −2.5 dBFS — mp3 인코딩 · 표본 사이 피크로 1 dB 안팎 오를 몫을 남겨 트루 피크 −1.5 dBFS 안쪽을 노린다
// (번들 원본 344개 실측: −2 dBFS면 1개가 −1.2 dBTP, −2.5면 최대 −1.5 dBTP — ADR-0220).

export type LoudnessOptions = {
  /** 목표 통합 라우드니스(LUFS). */
  readonly targetLufs: number;
  /** 표본 피크 천장(dBFS). */
  readonly ceilingDbfs: number;
  /** 올리는 게인 상한(dB). 내리는 쪽은 제한하지 않는다. */
  readonly maxGainDb: number;
  /** 리미터 attack(미리 보기) · release 시간(ms). */
  readonly attackMs: number;
  readonly releaseMs: number;
  /** 리미터가 깎은 만큼 게인을 다시 올려 보는 횟수 상한(첫 회 포함). */
  readonly passes: number;
};

export const defaultLoudness: LoudnessOptions = {
  targetLufs: -16,
  ceilingDbfs: -2.5,
  maxGainDb: 18,
  attackMs: 3,
  releaseMs: 50,
  passes: 3,
};

/** 이보다 조용하면(BS.1770 절대 게이트) 소리가 없다고 보고 게인을 주지 않는다. */
export const silenceLufs = -70;

export type LoudnessResult = {
  readonly samples: Float32Array;
  /** 적용한 게인(dB, 리미터 전). 무음 · 빈 입력은 0. */
  readonly gainDb: number;
  /** 입력 · 출력 통합 라우드니스(LUFS). 무음은 -Infinity. */
  readonly inputLufs: number;
  readonly outputLufs: number;
  /** 출력 표본 피크(dBFS). 무음은 -Infinity. */
  readonly peakDbfs: number;
};

export const dbToGain = (db: number) => Math.pow(10, db / 20);
const toDb = (linear: number) => (linear > 0 ? 20 * Math.log10(linear) : -Infinity);

// ------------------------------------------------------------------ PCM 바꾸기

/** 부호 있는 16비트 리틀 엔디언 PCM(ElevenLabs `pcm_*`) → −1..1 실수. 홀수 바이트의 마지막 한 바이트는 버린다. */
export function pcm16ToFloat(bytes: Uint8Array): Float32Array {
  const count = bytes.length >> 1;
  const view = new DataView(bytes.buffer, bytes.byteOffset, count * 2);
  const out = new Float32Array(count);
  for (let i = 0; i < count; i++) out[i] = view.getInt16(i * 2, true) / 32768;
  return out;
}

/** −1..1 실수 → 16비트 정수. 범위를 넘는 값은 잘라 감싸기(wrap-around) 잡음을 막는다. */
export function floatToPcm16(samples: Float32Array): Int16Array {
  const out = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    const v = Math.round((samples[i] ?? 0) * 32768);
    out[i] = v > 32767 ? 32767 : v < -32768 ? -32768 : v;
  }
  return out;
}

// ------------------------------------------------------------------ 크기 재기(BS.1770)

type Biquad = readonly [b0: number, b1: number, b2: number, a1: number, a2: number];

/** K 가중 필터 두 단(고역 선반 + 고역 통과) — 표본율마다 계수를 다시 구한다(libebur128 · pyloudnorm과 같은 식). */
export function kWeighting(sampleRate: number): readonly [Biquad, Biquad] {
  const shelfK = Math.tan((Math.PI * 1681.974450955533) / sampleRate);
  const shelfQ = 0.7071752369554196;
  const vh = Math.pow(10, 3.999843853973347 / 20);
  const vb = Math.pow(vh, 0.4996667741545416);
  const s0 = 1 + shelfK / shelfQ + shelfK * shelfK;
  const shelf: Biquad = [
    (vh + (vb * shelfK) / shelfQ + shelfK * shelfK) / s0,
    (2 * (shelfK * shelfK - vh)) / s0,
    (vh - (vb * shelfK) / shelfQ + shelfK * shelfK) / s0,
    (2 * (shelfK * shelfK - 1)) / s0,
    (1 - shelfK / shelfQ + shelfK * shelfK) / s0,
  ];
  const passK = Math.tan((Math.PI * 38.13547087602444) / sampleRate);
  const passQ = 0.5003270373238773;
  const p0 = 1 + passK / passQ + passK * passK;
  const pass: Biquad = [
    1,
    -2,
    1,
    (2 * (passK * passK - 1)) / p0,
    (1 - passK / passQ + passK * passK) / p0,
  ];
  return [shelf, pass];
}

function filter(input: Float32Array, [b0, b1, b2, a1, a2]: Biquad): Float64Array {
  const out = new Float64Array(input.length);
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  for (let i = 0; i < input.length; i++) {
    const x = input[i] ?? 0;
    const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
    out[i] = y;
  }
  return out;
}

const blockLufs = (meanSquare: number) =>
  meanSquare > 0 ? -0.691 + 10 * Math.log10(meanSquare) : -Infinity;

/** 모노 통합 라우드니스(LUFS). 빈 입력 · 게이트를 넘는 블록이 없으면 -Infinity. */
export function integratedLoudness(samples: Float32Array, sampleRate: number): number {
  if (samples.length === 0 || !(sampleRate > 0)) return -Infinity;
  const [shelf, pass] = kWeighting(sampleRate);
  const weighted = filter(Float32Array.from(filter(samples, shelf)), pass);
  // 누적 제곱합으로 블록 평균을 O(1)에.
  const cumulative = new Float64Array(weighted.length + 1);
  for (let i = 0; i < weighted.length; i++) {
    const w = weighted[i] ?? 0;
    cumulative[i + 1] = (cumulative[i] ?? 0) + w * w;
  }
  const blockLen = Math.round(sampleRate * 0.4);
  const step = Math.round(sampleRate * 0.1);
  const blocks: number[] = [];
  if (weighted.length <= blockLen) {
    blocks.push((cumulative[weighted.length] ?? 0) / weighted.length);
  } else {
    for (let start = 0; start + blockLen <= weighted.length; start += step) {
      blocks.push(((cumulative[start + blockLen] ?? 0) - (cumulative[start] ?? 0)) / blockLen);
    }
  }
  const aboveAbsolute = blocks.filter((ms) => blockLufs(ms) > silenceLufs);
  if (aboveAbsolute.length === 0) return -Infinity;
  const mean = (list: number[]) => list.reduce((sum, v) => sum + v, 0) / list.length;
  const relativeGate = blockLufs(mean(aboveAbsolute)) - 10;
  const gated = aboveAbsolute.filter((ms) => blockLufs(ms) > relativeGate);
  return blockLufs(mean(gated.length === 0 ? aboveAbsolute : gated));
}

/** 표본 피크(dBFS). 빈 입력 · 무음은 -Infinity. */
export function peakDbfs(samples: Float32Array): number {
  let peak = 0;
  for (let i = 0; i < samples.length; i++) {
    const v = Math.abs(samples[i] ?? 0);
    if (v > peak) peak = v;
  }
  return toDb(peak);
}

// ------------------------------------------------------------------ 게인 · 리미터

/** 게인을 곱하고 미리 보기 피크 리미터를 씌운다. 결과 표본은 모두 |x| ≤ 천장. 입력은 바꾸지 않는다. */
export function gainAndLimit(
  samples: Float32Array,
  sampleRate: number,
  gainDb: number,
  options: Pick<LoudnessOptions, "ceilingDbfs" | "attackMs" | "releaseMs"> = defaultLoudness,
): Float32Array {
  const n = samples.length;
  const gain = dbToGain(gainDb);
  const ceiling = dbToGain(options.ceilingDbfs);
  // 표본마다 천장을 지키는 데 필요한 게인(≤ 1).
  const needed = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const v = Math.abs((samples[i] ?? 0) * gain);
    needed[i] = v > ceiling ? ceiling / v : 1;
  }
  const coef = (ms: number) => Math.exp(-1 / Math.max(1, (ms / 1000) * sampleRate));
  const attack = coef(options.attackMs);
  const release = coef(options.releaseMs);
  // 뒤 → 앞: 피크 앞에서 미리 내려간다(attack). 앞 → 뒤: 피크 뒤에서 천천히 돌아온다(release).
  const envelope = new Float32Array(n);
  let next = 1;
  for (let i = n - 1; i >= 0; i--) {
    next = Math.min(needed[i] ?? 1, 1 - (1 - next) * attack);
    envelope[i] = next;
  }
  const out = new Float32Array(n);
  let previous = 1;
  for (let i = 0; i < n; i++) {
    previous = Math.min(envelope[i] ?? 1, 1 - (1 - previous) * release);
    const v = (samples[i] ?? 0) * gain * previous;
    // 부동소수 반올림으로 천장을 아주 조금 넘는 값까지 막는다.
    out[i] = v > ceiling ? ceiling : v < -ceiling ? -ceiling : v;
  }
  return out;
}

/** 목표 라우드니스로 맞춘다(게인 + 리미터, 모자라면 다시). 무음 · 빈 입력은 그대로 돌려준다. */
export function normalizeLoudness(
  samples: Float32Array,
  sampleRate: number,
  options: LoudnessOptions = defaultLoudness,
): LoudnessResult {
  const inputLufs = integratedLoudness(samples, sampleRate);
  if (!(inputLufs > silenceLufs)) {
    return {
      samples,
      gainDb: 0,
      inputLufs,
      outputLufs: inputLufs,
      peakDbfs: peakDbfs(samples),
    };
  }
  let gainDb = Math.min(options.maxGainDb, options.targetLufs - inputLufs);
  let out = gainAndLimit(samples, sampleRate, gainDb, options);
  let outputLufs = integratedLoudness(out, sampleRate);
  for (let pass = 1; pass < options.passes; pass++) {
    const shortfall = options.targetLufs - outputLufs;
    if (shortfall <= 0.5 || gainDb >= options.maxGainDb) break;
    gainDb = Math.min(options.maxGainDb, gainDb + shortfall);
    out = gainAndLimit(samples, sampleRate, gainDb, options);
    outputLufs = integratedLoudness(out, sampleRate);
  }
  return { samples: out, gainDb, inputLufs, outputLufs, peakDbfs: peakDbfs(out) };
}
