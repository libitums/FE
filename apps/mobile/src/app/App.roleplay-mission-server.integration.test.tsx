import { afterEach, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render } from "@lynx-js/react/testing-library";

import { App } from "./App";
import { legacyPassedRecord } from "./test-helpers/progress-seed";
import { learningProgressSnapshotFrom } from "./learning-progress";
import { resetPushWiringForTests } from "./push-wiring";
import { missionHostDevice, missionServerSource } from "./roleplay-mission-host";
import { MISSION_END_HOLD_MS } from "../screens/roleplay-mission/use-mission-session";
import { setRoleplayMissionForTest } from "./roleplay-mission-wiring";
import { authSessionStorageKey, serializeAuthSession } from "../lib/auth-session";
import { entrySplashDurationMs } from "../lib/entry-flow";
import { learningItemGuideSeenStorageKey } from "../lib/learning-item-guide";
import { allLearningItemGuidesSeenValue } from "../lib/learning-item-guide.test-support";
import {
  missionListFixture,
  missionReportFixture,
  missionStartFixture,
} from "../screens/roleplay-mission/mission-fixture";
import {
  id,
  maybe,
  tapButton,
  typeInto,
} from "../screens/roleplay-mission/mission-ui.test-support";
import { contentNotFoundResponse, isContentRequest } from "./test-helpers/content-requests";

// `integration` 계층(MS-I1 ~): 서버 출처(`missionServerSource`) · 호스트 녹음(`missionHostDevice`)을 App 한 트리에서 봅니다.
// 대역은 경계뿐 — `fetch`(미션 RPC · 함수 응답, 계약 fixture), 호스트 모듈(`ChatStreamModule` SSE · `MissionRecorderModule` ·
// `SpeechRecognitionModule` 권한 · `StorageModule`). 운영 서버는 부르지 않습니다.

const base64Url = (value: unknown) =>
  btoa(JSON.stringify(value)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const accessToken = `${base64Url({ alg: "none" })}.${base64Url({ sub: "u", app_metadata: { provider: "google" } })}.sig`;
type Emitter = { emit: (name: string, args: readonly unknown[]) => void };
const emit = (name: string, args: readonly unknown[]) =>
  (lynx.getJSModule("GlobalEventEmitter") as unknown as Emitter).emit(name, args);
const cafe = missionListFixture.missions[1];
if (cafe === undefined) throw new Error("fixture");
const store = new Map<string, string>();
type Call = { url: string; body: string };
const calls: Call[] = [];
const turns: string[] = [];
const uploads: unknown[][] = [];
let startReply: { status: number; body: unknown } = { status: 200, body: missionStartFixture };
let listReply: unknown = { ...missionListFixture, missions: [{ ...cafe, episodeId: "u01-water" }] };

const allDone = {
  conversationId: missionStartFixture.conversationId,
  goals: missionStartFixture.goals.map((goal) => ({ id: goal.id, done: true })),
  turnsLeft: 9,
  ended: "goals",
  requiredDone: true,
};
const sse = (event: string, data: unknown) => `event: ${event}\ndata: ${JSON.stringify(data)}`;
const turnEvents = [
  sse("start", {
    contractVersion: 1,
    conversationId: allDone.conversationId,
    userMessageId: "11111111-1111-4111-8111-111111111111",
    assistantMessageId: "22222222-2222-4222-8222-222222222222",
    speechLevel: "polite",
  }),
  sse("delta", { segment: 0, kind: "speech", text: "네, 카드 여기 있어요." }),
  sse("mission", allDone),
  sse("done", {
    assistantMessageId: "22222222-2222-4222-8222-222222222222",
    creditsSpent: 0,
    balance: null,
  }),
];

async function flush(): Promise<void> {
  for (let i = 0; i < 4; i += 1) {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
  }
}

function hostModules() {
  return {
    StorageModule: {
      get: (key: string) => store.get(key) ?? null,
      set: (key: string, value: string) => void store.set(key, value),
      remove: (key: string) => void store.delete(key),
    },
    ChatStreamModule: {
      open: (streamId: string, _url: string, _headers: unknown, body: string) => {
        turns.push(body);
        void Promise.resolve().then(() => {
          emit("chatStreamOpen", [streamId, 200]);
          turnEvents.forEach((text, seq) => emit("chatStreamEvent", [streamId, seq, text]));
          emit("chatStreamEnd", [streamId, "complete", null]);
        });
      },
      cancel: () => undefined,
    },
    SpeechRecognitionModule: {
      getStatus: (done: (p: unknown) => void) =>
        done({ microphone: "granted", speechRecognition: "granted", recognizerAvailable: true }),
      requestPermissions: (done: (p: unknown) => void) => done({ microphone: "granted" }),
    },
    MissionRecorderModule: {
      start: (done: (p: unknown) => void) => done({ status: "started" }),
      stop: (done: (p: unknown) => void) =>
        done({ status: "ok", path: "/tmp/m/a.wav", seconds: "1.6" }),
      cancel: () => undefined,
      upload: (...args: unknown[]) => {
        uploads.push(args.slice(0, 4));
        const done = args[4] as (p: unknown) => void;
        const body = {
          text: "카드로 할게요.",
          autoSend: true,
          reason: "ok",
          words: [],
          latencyMs: 600,
          features: { confMin: 0.9, confMean: 0.95, chars: 6, hangulRatio: 1, seconds: 1.6 },
        };
        done({ result: "response", status: "200", body: JSON.stringify(body) });
      },
    },
  };
}

async function boot(): Promise<void> {
  store.clear();
  store.set(
    authSessionStorageKey,
    serializeAuthSession({ accessToken, refreshToken: "r", expiresAt: 4_102_444_800_000 }),
  );
  store.set(learningItemGuideSeenStorageKey, allLearningItemGuidesSeenValue);
  vi.stubGlobal("NativeModules", hostModules());
  vi.stubEnv("PUBLIC_SUPABASE_URL", "https://test.supabase.co");
  vi.stubEnv("PUBLIC_SUPABASE_ANON_KEY", "test-anon-key");
  const progress = JSON.stringify(
    learningProgressSnapshotFrom({
      legacyTutorial: legacyPassedRecord,
      catalogProgress: {
        "u01-water": ["intro", "S1", "S2", "S3", "S4", "S5", "S6", "S7", "S8", "CULT", "RP"],
      },
    }),
  );
  const reply = (status: number, body: unknown) => ({
    status,
    text: async () => JSON.stringify(body),
  });
  vi.stubGlobal("fetch", async (url: string, init?: { body?: string }) => {
    if (isContentRequest(url)) return contentNotFoundResponse();
    calls.push({ url, body: init?.body ?? "" });
    if (url.endsWith("/rpc/companion_list_missions")) return reply(200, listReply);
    if (url.endsWith("/functions/v1/mission-start"))
      return reply(startReply.status, startReply.body);
    if (url.endsWith("/functions/v1/mission-finish"))
      return reply(200, { status: "graded", report: missionReportFixture });
    if (url.endsWith("/functions/v1/mission-tts"))
      return reply(503, { error: "tts_unavailable", retryable: true });
    if (url.includes("grant_type=refresh_token"))
      return reply(200, {
        access_token: accessToken,
        refresh_token: "r2",
        expires_in: 3600,
        token_type: "bearer",
        user: { id: "u" },
      });
    if (url.endsWith("/rpc/load_learning_progress"))
      return { status: 200, text: async () => progress };
    if (url.endsWith("/rpc/learning_streak") || url.endsWith("/rpc/record_learning_days"))
      return { status: 200, text: async () => "0" };
    return { status: 204, text: async () => "" };
  });
  // 결선과 같은 조립 — 서버 출처 · 호스트 기기(테스트는 스위치만 켭니다).
  setRoleplayMissionForTest({
    enabled: true,
    source: missionServerSource(),
    device: missionHostDevice() ?? undefined,
  });
  vi.useFakeTimers();
  render(<App />);
  act(() => {
    vi.advanceTimersByTime(entrySplashDurationMs);
  });
  await flush();
  fireEvent.tap(id("ui-lynx-bottom-navigator-item-roleplay"), {});
  await flush();
}

afterEach(() => {
  cleanup();
  setRoleplayMissionForTest(null);
  resetPushWiringForTests();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  calls.length = 0;
  turns.length = 0;
  uploads.length = 0;
  startReply = { status: 200, body: missionStartFixture };
  listReply = { ...missionListFixture, missions: [{ ...cafe, episodeId: "u01-water" }] };
});

async function openAndStart(): Promise<void> {
  fireEvent.tap(id("roleplay-list-item-mission-u06-cafe"), {});
  await flush();
  await flush();
  tapButton("roleplay-mission-preview-start");
  await flush();
  await flush();
}

async function gradeAfterHold(): Promise<void> {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(MISSION_END_HOLD_MS);
  });
  await flush();
  await flush();
}

const bodyOf = (path: string) =>
  JSON.parse(calls.find((call) => call.url.endsWith(path))?.body ?? "null") as unknown;

test("[MS-I1] 서버 목록 → 시작(mission-start) → 글 한 턴(chat-send + conversation_id) → 모든 목표 → 채점(mission-finish) → 리포트", async () => {
  await boot();
  await openAndStart();
  expect(bodyOf("/mission-start")).toEqual({ contract_version: 1, mission_id: "u06-cafe" });
  expect(id("roleplay-mission-subtitle")).toHaveTextContent(missionStartFixture.opening.ko);
  fireEvent.tap(id("roleplay-mission-type-button"), {});
  typeInto("roleplay-mission-input", "아메리카노 주세요");
  fireEvent.tap(id("roleplay-mission-send"), {});
  await flush();
  expect(JSON.parse(turns[0] ?? "null")).toMatchObject({
    conversation_id: missionStartFixture.conversationId,
    text: "아메리카노 주세요",
    input_mode: "text",
  });
  expect(id("roleplay-mission-goal-dot-order")).toHaveAttribute("data-done", "true");
  await gradeAfterHold();
  expect(bodyOf("/mission-finish")).toEqual({
    contract_version: 1,
    conversation_id: missionStartFixture.conversationId,
  });
  expect(id("roleplay-mission-report-score")).toHaveTextContent(
    `${String(missionReportFixture.totalScore)} points`,
  );
});

test("[MS-I2] 시작 거절(402 insufficient_credits)은 미리보기의 까닭으로, 빈 목록(시험 계정 아님)은 항목 없음", async () => {
  startReply = { status: 402, body: { error: "insufficient_credits", retryable: false } };
  await boot();
  await openAndStart();
  expect(id("roleplay-mission-preview-error")).toHaveAttribute("data-code", "insufficient_credits");
  expect(maybe("roleplay-mission-talk")).not.toBeInTheDocument();
  cleanup();
  listReply = { missions: [], price: { freeLeft: 0, cost: 0, balance: null } };
  await boot();
  expect(maybe("roleplay-list-item-mission-u06-cafe")).not.toBeInTheDocument();
});

test("[MS-I3] 음성 한 턴 — 호스트 녹음 → mission-stt로 올림(multipart) → 바로 보냄(input_mode voice)", async () => {
  await boot();
  await openAndStart();
  fireEvent.tap(id("roleplay-mission-mic"), {});
  await flush();
  emit("missionRecorderTick", [0.8, 0.4]);
  fireEvent.tap(id("roleplay-mission-mic"), {});
  await flush();
  await flush();
  expect(uploads[0]).toEqual([
    "/tmp/m/a.wav",
    "https://test.supabase.co/functions/v1/mission-stt",
    { apikey: "test-anon-key", Authorization: `Bearer ${accessToken}` },
    { contract_version: "1", conversation_id: missionStartFixture.conversationId },
  ]);
  expect(JSON.parse(turns[0] ?? "null")).toMatchObject({
    text: "카드로 할게요.",
    input_mode: "voice",
  });
});
