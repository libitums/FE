import { afterEach, expect, test, vi } from "vitest";
import { act, fireEvent, render, screen } from "@lynx-js/react/testing-library";
import { cleanup } from "@lynx-js/react/testing-library";

import { App } from "./App";
import { legacyPassedRecord } from "./test-helpers/progress-seed";
import { learningProgressSnapshotFrom } from "./learning-progress";
import { resetPushWiringForTests } from "./push-wiring";
import { setRoleplayMissionForTest } from "./roleplay-mission-wiring";
import { authSessionStorageKey, serializeAuthSession } from "../lib/auth-session";
import { entrySplashDurationMs } from "../lib/entry-flow";
import { learningItemGuideSeenStorageKey } from "../lib/learning-item-guide";
import { allLearningItemGuidesSeenValue } from "../lib/learning-item-guide.test-support";
import { missionListFixture } from "../screens/roleplay-mission/mission-fixture";
import {
  createFakeMissionSource,
  type FakeMissionOptions,
} from "../screens/roleplay-mission/mission-fake-source";
import { createFakeAudioDevice } from "../screens/roleplay-mission/mission-fake-voice";
import {
  id,
  maybe,
  tapButton,
  tapDialogAction,
  tapRound,
  typeInto,
} from "../screens/roleplay-mission/mission-ui.test-support";
import { contentNotFoundResponse, isContentRequest } from "./test-helpers/content-requests";

// 롤플레이 미션(ADR-0193)을 App 한 트리에서 봅니다 — 스위치 · 목록 항목 · 미리보기 → 대화 → 성공 카드 · 끝내기 → 채점 →
// 리포트 → 다시 하기 / 목록, 그만두기(필수 전 · 성공 뒤), 채점 실패 → 다시 시도, 채점 대기 판, 음성 한 턴. 출처 · 기기 음성은
// 가짜(계약 fixture)이고 대역은 경계뿐입니다 — `StorageModule` · `fetch`.

function base64Url(value: unknown): string {
  return btoa(JSON.stringify(value)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
const accessToken = `${base64Url({ alg: "none" })}.${base64Url({
  sub: "u",
  app_metadata: { provider: "google", providers: ["google"] },
})}.sig`;
const refreshed = JSON.stringify({
  access_token: accessToken,
  refresh_token: "refreshed",
  expires_in: 3600,
  token_type: "bearer",
  user: { id: "u" },
});

const u01Complete = ["intro", "S1", "S2", "S3", "S4", "S5", "S6", "S7", "S8", "CULT", "RP"];
// 테스트 번들에는 에피소드 1 ~ 3만 있어, 가짜가 돌리는 6화 미션을 1화 구획에 붙인 목록을 씁니다(미션 값은 계약 fixture 그대로).
const cafe = missionListFixture.missions[1];
if (cafe === undefined) throw new Error("fixture");
const testList = { ...missionListFixture, missions: [{ ...cafe, episodeId: "u01-water" }] };
const store = new Map<string, string>();

async function flush(): Promise<void> {
  for (let i = 0; i < 4; i += 1) {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
  }
}

/** 기기 재생 끝 — 기본은 다음 마이크로태스크(짧은 말). 실제 길이를 볼 때는 가짜 기기 기본값(1.2초 타이머)을 씁니다. */
type PlaybackPace = "instant" | "timed";

async function boot(
  mission: FakeMissionOptions | null,
  playback: PlaybackPace = "instant",
): Promise<void> {
  setRoleplayMissionForTest(
    mission === null
      ? null
      : {
          enabled: true,
          source: createFakeMissionSource({
            schedule: (task) => void Promise.resolve().then(task),
            list: testList,
            ...mission,
          }),
          device: createFakeAudioDevice(
            playback === "instant" ? { schedule: (task) => void Promise.resolve().then(task) } : {},
          ),
        },
  );
  store.clear();
  store.set(
    authSessionStorageKey,
    serializeAuthSession({ accessToken: "a", refreshToken: "r", expiresAt: 4_102_444_800_000 }),
  );
  store.set(learningItemGuideSeenStorageKey, allLearningItemGuidesSeenValue);
  vi.stubGlobal("NativeModules", {
    StorageModule: {
      get: (key: string) => store.get(key) ?? null,
      set: (key: string, value: string) => void store.set(key, value),
      remove: (key: string) => void store.delete(key),
    },
  });
  vi.stubEnv("PUBLIC_SUPABASE_URL", "https://test.supabase.co");
  vi.stubEnv("PUBLIC_SUPABASE_ANON_KEY", "test-anon-key");
  const body = JSON.stringify(
    learningProgressSnapshotFrom({
      legacyTutorial: legacyPassedRecord,
      catalogProgress: { "u01-water": u01Complete },
    }),
  );
  vi.stubGlobal("fetch", async (url: string) => {
    if (isContentRequest(url)) return contentNotFoundResponse();
    if (url.includes("grant_type=refresh_token"))
      return { status: 200, text: async () => refreshed };
    const name = url.split("/rest/v1/rpc/")[1] ?? url;
    if (name === "load_learning_progress") return { status: 200, text: async () => body };
    if (name === "learning_streak" || name === "record_learning_days") {
      return { status: 200, text: async () => "0" };
    }
    return { status: 204, text: async () => "" };
  });
  vi.useFakeTimers();
  render(<App />);
  act(() => {
    vi.advanceTimersByTime(entrySplashDurationMs);
  });
  await flush();
  fireEvent.tap(screen.getByTestId("ui-lynx-bottom-navigator-item-roleplay"), {});
  await flush();
}

afterEach(() => {
  cleanup();
  setRoleplayMissionForTest(null);
  resetPushWiringForTests();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

async function say(text: string): Promise<void> {
  // 말하기 우선(안 A) — 글은 Type을 눌러 여는 글로 쓰기 모드에서 씁니다.
  fireEvent.tap(id("roleplay-mission-type-button"), {});
  typeInto("roleplay-mission-input", text);
  fireEvent.tap(id("roleplay-mission-send"), {});
  await flush();
  await flush();
}

async function openAndStart(): Promise<void> {
  fireEvent.tap(id("roleplay-list-item-mission-u06-cafe"), {});
  await flush();
  tapButton("roleplay-mission-preview-start");
  await flush();
}

test("[MI1] 스위치가 꺼져 있으면 목록에 미션 항목이 없다 — 대본형 항목은 그대로", async () => {
  await boot(null);
  expect(id("roleplay-list-item-story-u01-water")).toBeInTheDocument();
  expect(id("roleplay-list-section-row-u01-water").children).toHaveLength(1);
  expect(maybe("roleplay-list-item-mission-u06-cafe")).not.toBeInTheDocument();
  // 꺼져 있으면 대본형 둘째 줄도 지금 문구 그대로(안 L1의 「Script」는 켜졌을 때만).
  expect(id("roleplay-list-item-form-story-u01-water")).toHaveTextContent("Roleplay ·");
});

test("[MI2] 목록 → 미리보기 → 대화 세 턴 → 성공 카드 → 끝내기 → 채점 → 리포트 → 다시 하기 → 목록으로", async () => {
  await boot({});
  expect(id("roleplay-list-item-form-mission-u06-cafe")).toHaveTextContent("4 goals · Best 73");
  // 안 L1 — 미션 카드는 주황 테 · 띠 · 「MISSION」 배지, 대본형은 「Script」.
  expect(id("roleplay-list-item-decor-mission-u06-cafe")).toHaveTextContent("MISSION");
  expect(id("roleplay-list-item-form-story-u01-water")).toHaveTextContent("Script ·");
  expect(id("roleplay-list-item-mission-u06-cafe")).toHaveAttribute("data-locked", "false");
  expect(maybe("roleplay-mission-report-ready-u06-cafe")).not.toBeInTheDocument();
  expect(id("roleplay-list-item-mission-u06-cafe")).toHaveAttribute(
    "accessibility-label",
    "Order a coffee, Mission · 4 goals · Best 73",
  );
  await openAndStart();
  expect(id("roleplay-mission-talk")).toHaveAttribute("data-phase", "talking");
  expect(id("roleplay-mission-subtitle")).toHaveTextContent("반가워요. 뭐 드릴까요?");

  await say("아이스 아메리카노 한 잔 주세요.");
  expect(id("roleplay-mission-goal-dot-order")).toHaveAttribute("data-done", "true");
  expect(id("roleplay-mission-goal-toast")).toHaveTextContent("Order a drink");
  expect(id("roleplay-mission-turn-band-count")).toHaveTextContent("9 left");
  await say("가지고 가요.");
  fireEvent.tap(id("roleplay-mission-feedback-tag"), {});
  expect(id("roleplay-mission-better-card")).toHaveAttribute("data-kind", "better");
  await say("카드로 할게요.");
  expect(id("roleplay-mission-success-card")).toHaveTextContent("Mission success!");
  expect(maybe("roleplay-mission-turns-left")).not.toBeInTheDocument();
  tapButton("roleplay-mission-success-finish");
  await flush();
  await flush();

  expect(id("roleplay-mission-report-outcome")).toHaveTextContent("Mission complete");
  expect(id("roleplay-mission-report-score")).toHaveTextContent("73 points");
  expect(id("roleplay-mission-report-better")).toHaveTextContent("포장이요.");
  tapButton("roleplay-mission-report-play-again");
  expect(id("roleplay-mission-preview")).toBeInTheDocument();
  tapRound("roleplay-mission-preview-back");
  await flush();
  expect(id("roleplay-list-item-mission-u06-cafe")).toBeInTheDocument();
});

test("[MI3] 그만두기 — 확인 뒤 리포트 없이 목록으로", async () => {
  await boot({});
  await openAndStart();
  tapRound("roleplay-mission-talk-quit");
  tapDialogAction("quit");
  await flush();
  expect(maybe("roleplay-mission-report")).not.toBeInTheDocument();
  expect(id("roleplay-list-item-mission-u06-cafe")).toBeInTheDocument();
});

test("[MI4] 채점 실패 → 값을 돌려줬다는 안내 → 다시 시도 → 리포트", async () => {
  await boot({ grading: "fail-once" });
  await openAndStart();
  await say("아메리카노 주세요");
  await say("카드로 할게요");
  tapButton("roleplay-mission-success-continue");
  fireEvent.tap(id("roleplay-mission-finish-button"), {});
  await flush();
  await flush();
  expect(id("roleplay-mission-report-failed")).toHaveTextContent("We gave back what you paid");
  tapButton("roleplay-mission-report-retry-grading");
  await flush();
  expect(id("roleplay-mission-report-outcome")).toHaveTextContent("Mission complete");
});

test("[MI5] 엽전이 모자라면 미리보기에 까닭이 서고 대화로 가지 않는다", async () => {
  await boot({ start: "insufficient_credits" });
  await openAndStart();
  expect(id("roleplay-mission-preview-error")).toHaveAttribute("data-code", "insufficient_credits");
  expect(maybe("roleplay-mission-talk")).not.toBeInTheDocument();
});

test("[MI6] 성공 뒤 그만두기는 끝내기 — 채점해 리포트를 보인다", async () => {
  await boot({});
  await openAndStart();
  await say("아메리카노 주세요");
  await say("카드로 할게요");
  tapRound("roleplay-mission-talk-quit");
  expect(id("roleplay-mission-quit-dialog")).toHaveTextContent("Finish this mission?");
  tapDialogAction("quit");
  await flush();
  await flush();
  expect(id("roleplay-mission-report-outcome")).toHaveTextContent("Mission complete");
});

test("[MI7] 채점 대기 판 — 미션을 열면 미리보기 대신 채점 → 리포트, 다시 하기는 미리보기", async () => {
  await boot({ pendingReport: true });
  expect(id("roleplay-mission-report-ready-u06-cafe")).toHaveTextContent("Report ready");
  expect(id("roleplay-list-item-mission-u06-cafe")).toHaveAttribute(
    "accessibility-label",
    "Order a coffee, Mission · 4 goals · Best 73, Report ready",
  );
  fireEvent.tap(id("roleplay-list-item-mission-u06-cafe"), {});
  await flush();
  await flush();
  expect(id("roleplay-mission-report-outcome")).toHaveTextContent("Mission complete");
  tapButton("roleplay-mission-report-play-again");
  expect(id("roleplay-mission-preview")).toBeInTheDocument();
});

test("[MI8] 음성 한 턴 — 마이크로 말하면 서버가 받아 적어 바로 보내고 목표가 이뤄진다", async () => {
  await boot({});
  await openAndStart();
  fireEvent.tap(id("roleplay-mission-mic"), {});
  await flush();
  fireEvent.tap(id("roleplay-mission-mic"), {});
  await flush();
  await flush();
  await flush();
  expect(id("roleplay-mission-my-line")).toHaveTextContent("아이스 아메리카노 한 잔 주세요.");
  expect(id("roleplay-mission-goal-dot-order")).toHaveAttribute("data-done", "true");
});

test("[MI9] 채점 대기 판의 채점이 실패하면 실패 안내 → 다시 시도(채점 중) → 리포트", async () => {
  await boot({ pendingReport: true, grading: "fail-once" });
  fireEvent.tap(id("roleplay-list-item-mission-u06-cafe"), {});
  await flush();
  await flush();
  expect(id("roleplay-mission-report-failed")).toHaveTextContent("We couldn't score this");
  tapButton("roleplay-mission-report-retry-grading");
  expect(id("roleplay-mission-report-failed")).toHaveTextContent("Scoring your conversation…");
  await flush();
  await flush();
  expect(id("roleplay-mission-report-outcome")).toHaveTextContent("Mission complete");
});

test("[MI10] 차례 띠 — 상대 말을 재생하는 동안 마이크 · Type이 잠기고, 재생이 끝나면 「Your turn」으로 풀린다(답을 기다리는 동안은 thinking)", async () => {
  await boot({}, "timed");
  await openAndStart();
  expect(id("roleplay-mission-turn-band")).toHaveAttribute("data-speaker", "talking");
  expect(id("roleplay-mission-turn-band-text")).toHaveTextContent("카페 직원 is talking…");
  expect(id("roleplay-mission-mic")).toHaveAttribute("data-enabled", "false");
  expect(id("roleplay-mission-type-button")).toHaveAttribute("data-enabled", "false");
  expect(id("roleplay-mission-hint-button")).toHaveAttribute("data-enabled", "true");
  await act(async () => {
    await vi.advanceTimersByTimeAsync(1200);
  });
  await flush();
  expect(id("roleplay-mission-turn-band")).toHaveAttribute("data-speaker", "mine");
  expect(id("roleplay-mission-turn-band-text")).toHaveTextContent("Your turn");
  expect(id("roleplay-mission-turn-band-count")).toHaveTextContent("10 left");
  expect(id("roleplay-mission-mic")).toHaveAttribute("data-enabled", "true");
  fireEvent.tap(id("roleplay-mission-type-button"), {});
  typeInto("roleplay-mission-input", "아이스 아메리카노 한 잔 주세요.");
  fireEvent.tap(id("roleplay-mission-send"), {});
  expect(id("roleplay-mission-turn-band")).toHaveAttribute("data-speaker", "thinking");
  await flush();
  await flush();
  expect(id("roleplay-mission-turn-band")).toHaveAttribute("data-speaker", "talking");
  expect(id("roleplay-mission-turn-band-count")).toHaveTextContent("9 left");
  await act(async () => {
    await vi.advanceTimersByTimeAsync(1200);
  });
  await flush();
  expect(id("roleplay-mission-turn-band")).toHaveAttribute("data-speaker", "mine");
});
