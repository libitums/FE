// 롤플레이 미션 녹음의 호스트 접점입니다 — `MissionRecorderModule`(시작 · 멈춤 · 버리기 · 올리기)을 감쌉니다. 접점은 모듈마다
// 파일 하나입니다(ADR-0017 D3). 녹음은 16kHz mono 16-bit PCM WAV(계약 `mission-voice.ts`)이고 30초에 호스트가 저절로 멈춥니다.
// 소리 바이트는 JS를 지나지 않습니다 — 호스트가 파일에서 바로 `mission-stt`로 올리고(multipart), 올린 뒤 파일을 지웁니다.
// 권한은 묻지 않습니다(허용된 때만 녹음) — 묻기는 기존 마이크 권한 흐름(`speech-recognition.ts`, #709)이 맡습니다.
// 모듈이 없는 환경(Explorer · 테스트 · 옛 호스트)에서는 `missionRecorder()`가 null입니다. 던지지 않습니다.

/** 녹음 중 눈금(약 0.1초마다) — 지난 초와 입력 레벨(0 ~ 1). */
export const missionRecorderTickEventName = "missionRecorderTick";
/** 30초 상한에 닿아 호스트가 저절로 멈췄습니다. */
export const missionRecorderLimitEventName = "missionRecorderLimit";

type Payload = Readonly<Record<string, unknown>>;

interface MissionRecorderModule {
  start(callback: (payload: unknown) => void): void;
  stop(callback: (payload: unknown) => void): void;
  cancel(): void;
  upload(
    path: string,
    url: string,
    headers: Readonly<Record<string, string>>,
    fields: Readonly<Record<string, string>>,
    callback: (payload: unknown) => void,
  ): void;
}

export type RecorderStart = "started" | "denied" | "busy" | "failed";
export type RecorderClip = { readonly path: string; readonly seconds: number };
export type RecorderUpload =
  | { readonly kind: "response"; readonly status: number; readonly body: string }
  | { readonly kind: "network" }
  | { readonly kind: "invalid" };

/** 호스트 녹음기 — 결선 · 기기 포트가 이 모양에만 기댑니다(테스트는 가짜를 넣습니다). */
export type MissionRecorder = {
  readonly start: () => Promise<RecorderStart>;
  readonly stop: () => Promise<RecorderClip | null>;
  readonly cancel: () => void;
  readonly upload: (
    path: string,
    url: string,
    headers: Readonly<Record<string, string>>,
    fields: Readonly<Record<string, string>>,
  ) => Promise<RecorderUpload>;
  /** 눈금 · 상한 이벤트를 듣습니다. 돌려받은 함수가 걷습니다. */
  readonly listen: (
    onTick: (seconds: number, level: number) => void,
    onLimit: () => void,
  ) => () => void;
};

const recordOf = (value: unknown): Payload =>
  typeof value === "object" && value !== null ? (value as Payload) : {};

const numberOf = (value: unknown): number | null => {
  const number = typeof value === "string" ? Number(value) : value;
  return typeof number === "number" && Number.isFinite(number) ? number : null;
};

/** `start` 콜백 값 → 결과. 모르는 값은 실패. */
export function recorderStartOf(payload: unknown): RecorderStart {
  const status = recordOf(payload).status;
  return status === "started" || status === "denied" || status === "busy" ? status : "failed";
}

/** `stop` 콜백 값 → 파일 · 길이. 녹음이 없었거나 실패면 null. */
export function recorderClipOf(payload: unknown): RecorderClip | null {
  const record = recordOf(payload);
  const seconds = numberOf(record.seconds);
  return record.status === "ok" &&
    typeof record.path === "string" &&
    record.path !== "" &&
    seconds !== null
    ? { path: record.path, seconds }
    : null;
}

/** `upload` 콜백 값 → 응답(상태 · 본문) · 연결 실패 · 잘못된 요청. */
export function recorderUploadOf(payload: unknown): RecorderUpload {
  const record = recordOf(payload);
  if (record.result === "response") {
    const status = numberOf(record.status);
    if (status !== null)
      return { kind: "response", status, body: typeof record.body === "string" ? record.body : "" };
  }
  return record.result === "invalid" ? { kind: "invalid" } : { kind: "network" };
}

function nativeModule(): MissionRecorderModule | null {
  try {
    if (typeof NativeModules === "undefined" || NativeModules === null) return null;
    const module = (NativeModules as Record<string, unknown>)["MissionRecorderModule"] as
      | MissionRecorderModule
      | null
      | undefined;
    return typeof module?.start === "function" ? module : null;
  } catch {
    return null;
  }
}

type GlobalEventEmitter = {
  addListener: (name: string, listener: (...args: unknown[]) => void) => void;
  removeListener: (name: string, listener: (...args: unknown[]) => void) => void;
};

function listenHost(onTick: (seconds: number, level: number) => void, onLimit: () => void) {
  try {
    const emitter = lynx.getJSModule("GlobalEventEmitter") as unknown as GlobalEventEmitter;
    const tick = (...args: unknown[]): void => {
      const seconds = numberOf(args[0]);
      const level = numberOf(args[1]);
      if (seconds !== null) onTick(seconds, Math.min(1, Math.max(0, level ?? 0)));
    };
    const limit = (): void => onLimit();
    emitter.addListener(missionRecorderTickEventName, tick);
    emitter.addListener(missionRecorderLimitEventName, limit);
    return () => {
      emitter.removeListener(missionRecorderTickEventName, tick);
      emitter.removeListener(missionRecorderLimitEventName, limit);
    };
  } catch {
    return () => undefined;
  }
}

/** 호스트 메서드 하나를 약속으로 — 콜백 값을 읽고, 호스트가 던지면 `failed`. */
function call<T>(
  run: (done: (payload: unknown) => void) => void,
  of: (payload: unknown) => T,
  failed: T,
): Promise<T> {
  return new Promise<T>((resolve) => {
    try {
      run((payload) => resolve(of(payload)));
    } catch {
      resolve(failed);
    }
  });
}

/** 호스트 녹음기. 모듈이 없으면 null. background 스레드에서만 부릅니다. */
export function missionRecorder(): MissionRecorder | null {
  const host = nativeModule();
  if (host === null) return null;
  return {
    start: () => call((done) => host.start(done), recorderStartOf, "failed" as RecorderStart),
    stop: () => call((done) => host.stop(done), recorderClipOf, null),
    cancel: () => {
      try {
        host.cancel();
      } catch {
        // 지우지 못한 파일은 다음 녹음 시작 때 호스트가 정리합니다.
      }
    },
    upload: (path, url, headers, fields) =>
      call((done) => host.upload(path, url, headers, fields, done), recorderUploadOf, {
        kind: "invalid",
      } as RecorderUpload),
    listen: listenHost,
  };
}
