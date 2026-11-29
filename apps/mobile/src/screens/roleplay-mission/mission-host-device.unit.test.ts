import { afterEach, describe, expect, test, vi } from "vitest";

import {
  missionRecorder,
  recorderClipOf,
  recorderStartOf,
  recorderUploadOf,
  type MissionRecorder,
  type RecorderStart,
} from "../../lib/mission-recorder";
import { createHostAudioDevice } from "./mission-host-device";

// `unit` 계층(MR-U1 ~): 미션 녹음 — 호스트 콜백 값 읽기, 호스트 모듈 감싸기, 기기 포트(권한 · 다시 시작 · 버리기 경합).

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("MR-U1 호스트 콜백 값", () => {
  test("시작 · 멈춤 · 올리기 값을 읽고, 모르는 값은 실패로", () => {
    expect(recorderStartOf({ status: "started" })).toBe("started");
    expect(recorderStartOf({ status: "denied" })).toBe("denied");
    expect(recorderStartOf({ status: "weird" })).toBe("failed");
    expect(recorderStartOf(null)).toBe("failed");
    expect(recorderClipOf({ status: "ok", path: "/t/a.wav", seconds: "1.25" })).toEqual({
      path: "/t/a.wav",
      seconds: 1.25,
    });
    expect(recorderClipOf({ status: "none" })).toBeNull();
    expect(recorderClipOf({ status: "ok", path: "", seconds: "1" })).toBeNull();
    expect(recorderUploadOf({ result: "response", status: "422", body: "{}" })).toEqual({
      kind: "response",
      status: 422,
      body: "{}",
    });
    expect(recorderUploadOf({ result: "invalid" })).toEqual({ kind: "invalid" });
    expect(recorderUploadOf({ result: "response" })).toEqual({ kind: "network" });
    expect(recorderUploadOf(undefined)).toEqual({ kind: "network" });
  });
});

describe("MR-U2 호스트 모듈 감싸기", () => {
  test("모듈이 없으면 null", () => {
    vi.stubGlobal("NativeModules", {});
    expect(missionRecorder()).toBeNull();
  });

  test("메서드를 그대로 부르고 콜백을 약속으로 — 던지는 호스트는 실패", async () => {
    const calls: unknown[][] = [];
    vi.stubGlobal("NativeModules", {
      MissionRecorderModule: {
        start: (done: (p: unknown) => void) => done({ status: "started" }),
        stop: (done: (p: unknown) => void) =>
          done({ status: "ok", path: "/t/a.wav", seconds: "2" }),
        cancel: () => void calls.push(["cancel"]),
        upload: (...args: unknown[]) => {
          calls.push(args.slice(0, 4));
          throw new Error("boom");
        },
      },
    });
    const recorder = missionRecorder();
    await expect(recorder?.start()).resolves.toBe("started");
    await expect(recorder?.stop()).resolves.toEqual({ path: "/t/a.wav", seconds: 2 });
    recorder?.cancel();
    await expect(
      recorder?.upload("/t/a.wav", "https://x/f", { a: "1" }, { b: "2" }),
    ).resolves.toEqual({
      kind: "invalid",
    });
    expect(calls).toEqual([["cancel"], ["/t/a.wav", "https://x/f", { a: "1" }, { b: "2" }]]);
  });
});

function fakeRecorder(starts: RecorderStart[]) {
  const log: string[] = [];
  const listeners = {
    tick: null as ((s: number, l: number) => void) | null,
    limit: null as (() => void) | null,
  };
  const recorder: MissionRecorder = {
    start: async () => {
      log.push("start");
      return starts.shift() ?? "started";
    },
    stop: async () => {
      log.push("stop");
      return { path: "/t/a.wav", seconds: 1.5 };
    },
    cancel: () => void log.push("cancel"),
    upload: async () => ({ kind: "network" }),
    listen: (onTick, onLimit) => {
      listeners.tick = onTick;
      listeners.limit = onLimit;
      log.push("listen");
      return () => {
        listeners.tick = null;
        listeners.limit = null;
        log.push("unlisten");
      };
    },
  };
  return { recorder, log, listeners };
}

const device = (recorder: MissionRecorder, mic: boolean | null) =>
  createHostAudioDevice({
    recorder,
    ensureMic: async () => mic,
    play: () => "started",
    stopPlayback: () => undefined,
  });
const listener = { onTick: vi.fn(), onLimit: vi.fn() };

describe("MR-U3 기기 포트", () => {
  test("허용 — 눈금 · 상한을 듣고 녹음, 멈추면 파일을 클립으로", async () => {
    const fake = fakeRecorder(["started"]);
    const port = device(fake.recorder, true);
    await expect(port.startRecording(listener)).resolves.toBe("started");
    fake.listeners.tick?.(0.3, 0.5);
    expect(listener.onTick).toHaveBeenCalledWith(0.3, 0.5);
    await expect(port.stopRecording()).resolves.toEqual({ uri: "/t/a.wav", seconds: 1.5 });
    expect(fake.log).toEqual(["listen", "start", "unlisten", "stop"]);
  });

  test("마이크 거부면 녹음기를 부르지 않고 denied, 조회 불가(null)면 녹음기가 판정", async () => {
    const denied = fakeRecorder([]);
    await expect(device(denied.recorder, false).startRecording(listener)).resolves.toBe("denied");
    expect(denied.log).toEqual([]);
    const unknown = fakeRecorder(["denied"]);
    await expect(device(unknown.recorder, null).startRecording(listener)).resolves.toBe("denied");
    expect(unknown.log).toEqual(["listen", "start", "unlisten"]);
  });

  test("앞 녹음이 남아 busy면 버리고 한 번만 다시, 실패는 unavailable", async () => {
    const busy = fakeRecorder(["busy", "started"]);
    await expect(device(busy.recorder, true).startRecording(listener)).resolves.toBe("started");
    expect(busy.log).toEqual(["listen", "start", "cancel", "start"]);
    const failed = fakeRecorder(["failed"]);
    await expect(device(failed.recorder, true).startRecording(listener)).resolves.toBe(
      "unavailable",
    );
  });

  test("시작을 기다리는 사이 버리면 늦게 시작된 녹음도 버린다", async () => {
    const fake = fakeRecorder(["started"]);
    const port = device(fake.recorder, true);
    const started = port.startRecording(listener);
    port.cancelRecording();
    await expect(started).resolves.toBe("unavailable");
    expect(fake.log).toEqual(["cancel"]);
  });
});
