import { afterEach, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@lynx-js/react/testing-library";

import { App } from "./App";
import { resetPushWiringForTests } from "./push-wiring";
import { contentNotFoundResponse, isContentRequest } from "./test-helpers/content-requests";
import {
  continueLearnerName,
  chooseLearnerCountry,
  passLearnerBirthYear,
} from "./test-helpers/learner-signup";
import { authSessionStorageKey, serializeAuthSession } from "../lib/auth-session";
import { entrySplashDurationMs } from "../lib/entry-flow";
import { learnerProfileCacheKey } from "../lib/learner-profile-cache";
import { signupPendingKey } from "../lib/signup-pending";
import { systemBackEventName } from "../lib/system-back";

// `integration` 계층(QA F1-1 · F1-2): 로그인한 새 회원이 ① 이름에서 뒤로를 눌러도 로그인 화면으로 가지 않고, 가입을 끝내지 않은 채
// 앱을 다시 켜면 맵이 아니라 빠진 단계(① 이름 · ③ 언어 선택)부터 다시 엽니다. 대역은 경계뿐입니다 — 저장소 · 웹 인증
// (`NativeModules`)과 Supabase(`fetch`). 다시 켜기는 같은 저장소를 든 새 App 렌더입니다.

const sub = "resume-user";
const otherSub = "other-user";
type Profile = { readonly name: string; readonly countryCode: string };
type Server = { profile: Profile | null; profileLoad: "ok" | "offline" };

function jwtFor(user: string): string {
  return `e30.${btoa(JSON.stringify({ sub: user })).replace(/=+$/, "")}.sig`;
}
const sessionBody = (user: string): string =>
  JSON.stringify({
    access_token: jwtFor(user),
    refresh_token: `refresh-${user}`,
    expires_in: 3600,
    token_type: "bearer",
    user: { id: user },
  });
const reply = (status: number, body = "") => Promise.resolve({ status, text: async () => body });

function stubHost(store: Map<string, string>, server: Server, user = sub): void {
  vi.stubGlobal("NativeModules", {
    StorageModule: {
      get: (key: string) => store.get(key) ?? null,
      set: (key: string, value: string) => void store.set(key, value),
      remove: (key: string) => void store.delete(key),
    },
    WebAuthenticationModule: {
      randomBytes: () => "7418dfb49799e0254ffa607dd8adbbba16d4254d69d6bff05b58055853848d79",
      start: (_args: unknown, callback: (payload: unknown) => void) =>
        callback({ status: "completed", callbackUrl: "duru://auth-callback?code=abc" }),
    },
  });
  vi.stubEnv("PUBLIC_SUPABASE_URL", "https://test.supabase.co");
  vi.stubEnv("PUBLIC_SUPABASE_ANON_KEY", "test-anon-key");
  vi.stubGlobal("fetch", (url: string, init?: { body?: string }) => {
    if (url.includes("grant_type=")) return reply(200, sessionBody(user));
    if (isContentRequest(url)) return Promise.resolve(contentNotFoundResponse());
    const name = url.split("/rest/v1/rpc/")[1] ?? url;
    if (name === "load_learning_progress") return reply(200, "null");
    if (name === "load_learner_profile") {
      if (server.profileLoad === "offline") return Promise.reject(new Error("offline"));
      return reply(200, JSON.stringify(server.profile));
    }
    if (name === "save_learner_profile") {
      const body = JSON.parse(init?.body ?? "{}") as Record<string, unknown>;
      server.profile = {
        name: String(body["p_name"]),
        countryCode: String(body["p_country_code"]),
      };
      return reply(204);
    }
    return reply(204);
  });
}

async function flush(): Promise<void> {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(0);
  });
}

/** 앱을 켜고 스플래시를 지납니다. 같은 `store`를 넘기면 「다시 켜기」입니다. */
async function launch(store: Map<string, string>, server: Server, user = sub): Promise<void> {
  stubHost(store, server, user);
  vi.useFakeTimers();
  render(<App />);
  act(() => {
    vi.advanceTimersByTime(entrySplashDurationMs);
  });
  await flush();
  await flush();
}

function quit(): void {
  cleanup();
  resetPushWiringForTests();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
}

afterEach(quit);

const tapButtonIn = (id: string): void =>
  void fireEvent.tap(within(screen.getByTestId(id)).getByTestId("ui-lynx-button"), {});
const present = (id: string): boolean => screen.queryByTestId(id) !== null;

async function signUpWithGoogle(): Promise<void> {
  tapButtonIn("onboarding-screen-start");
  tapButtonIn("login-screen-method-google");
  await flush();
  await flush();
  expect(present("learner-name-screen")).toBe(true);
}

function pressSystemBack(): void {
  act(() => {
    lynx.getJSModule("GlobalEventEmitter").emit(systemBackEventName, ["back-1"]);
  });
}

async function finishFromLanguageSelect(): Promise<void> {
  tapButtonIn("language-select-screen-next");
  passLearnerBirthYear(1990);
  tapButtonIn("journey-entry-screen-story");
  await flush();
}

test("[SR1] ① 이름에서 뒤로를 눌러도 로그인 화면으로 가지 않는다 — 뒤로 버튼이 없고 시스템 뒤로는 삼킨다", async () => {
  await launch(new Map(), { profile: null, profileLoad: "ok" });
  await signUpWithGoogle();

  expect(present("learner-name-screen-back")).toBe(false);
  pressSystemBack();

  expect(present("learner-name-screen")).toBe(true);
  expect(present("login-screen-method-google")).toBe(false);
});

test("[SR2] ① 이름에서 앱을 닫고 다시 켜면 맵이 아니라 ① 이름부터 열리고, 끝까지 지나면 다음 실행은 맵이다", async () => {
  const store = new Map<string, string>();
  const server: Server = { profile: null, profileLoad: "ok" };
  await launch(store, server);
  await signUpWithGoogle();
  quit();

  await launch(store, server);
  expect(present("journey-map-screen")).toBe(false);
  expect(present("learner-name-screen")).toBe(true);
  expect(present("learner-name-screen-back")).toBe(false);

  continueLearnerName();
  chooseLearnerCountry("KR");
  await flush();
  expect(present("language-select-screen-title")).toBe(true);
  await finishFromLanguageSelect();
  expect(present("journey-map-screen")).toBe(true);
  expect(store.has(signupPendingKey)).toBe(false);
  quit();

  await launch(store, server);
  expect(present("journey-map-screen")).toBe(true);
});

test("[SR3] 이름 · 나라를 저장한 뒤(③ 언어 선택 · ④ 출생 연도 전) 앱을 닫고 다시 켜면 ③ 언어 선택부터 열린다", async () => {
  const store = new Map<string, string>();
  const server: Server = { profile: null, profileLoad: "ok" };
  await launch(store, server);
  await signUpWithGoogle();
  continueLearnerName();
  chooseLearnerCountry("KR");
  await flush();
  expect(present("language-select-screen-title")).toBe(true);
  quit();

  await launch(store, server);
  expect(present("journey-map-screen")).toBe(false);
  expect(present("language-select-screen-title")).toBe(true);
  // 앞 단계가 스택에 없어 뒤로 버튼이 없습니다.
  expect(
    within(screen.getByTestId("language-select-screen-header")).queryByTestId(
      "ui-lynx-round-button",
    ),
  ).toBeNull();

  await finishFromLanguageSelect();
  expect(present("journey-map-screen")).toBe(true);
});

test("[SR3b] ④ 출생 연도를 저장한 뒤(여정 입구에서) 앱을 닫고 다시 켜면 맵이다 — 필수 프로필이 다 찼다", async () => {
  const store = new Map<string, string>();
  const server: Server = { profile: null, profileLoad: "ok" };
  await launch(store, server);
  await signUpWithGoogle();
  continueLearnerName();
  chooseLearnerCountry("KR");
  await flush();
  tapButtonIn("language-select-screen-next");
  passLearnerBirthYear(1990);
  expect(present("journey-entry-screen-story")).toBe(true);
  expect(store.has(signupPendingKey)).toBe(false);
  quit();

  await launch(store, server);
  expect(present("journey-map-screen")).toBe(true);
});

test("[SR4] 가입 흐름을 지나지 않은 옛 회원도 서버에 이름 · 나라가 없으면 다시 켤 때 ① 이름이 선다", async () => {
  const store = new Map<string, string>([
    [
      authSessionStorageKey,
      serializeAuthSession({
        accessToken: jwtFor(sub),
        refreshToken: "r",
        expiresAt: 4_102_444_800_000,
      }),
    ],
  ]);
  await launch(store, { profile: null, profileLoad: "ok" });
  expect(present("learner-name-screen")).toBe(true);
});

test("[SR5] 이름 · 나라가 기기나 서버에 있으면, 또는 서버를 모르면(오프라인) 막지 않고 맵으로 간다", async () => {
  const session = serializeAuthSession({
    accessToken: jwtFor(sub),
    refreshToken: "r",
    expiresAt: 4_102_444_800_000,
  });
  await launch(new Map([[authSessionStorageKey, session]]), {
    profile: { name: "Mina", countryCode: "KR" },
    profileLoad: "ok",
  });
  expect(present("journey-map-screen")).toBe(true);
  quit();

  const cached = new Map([
    [authSessionStorageKey, session],
    [
      learnerProfileCacheKey(sub),
      JSON.stringify({ v: 1, name: "Mina", countryCode: "KR", sync: "synced" }),
    ],
  ]);
  await launch(cached, { profile: null, profileLoad: "offline" });
  expect(present("journey-map-screen")).toBe(true);
  quit();

  await launch(new Map([[authSessionStorageKey, session]]), {
    profile: null,
    profileLoad: "offline",
  });
  expect(present("journey-map-screen")).toBe(true);
});

test("[SR6] 가입 중 표식은 그 계정의 것만 읽는다 — 다른 계정으로 다시 켜면 언어 선택을 열지 않는다", async () => {
  const session = serializeAuthSession({
    accessToken: jwtFor(otherSub),
    refreshToken: "r",
    expiresAt: 4_102_444_800_000,
  });
  const store = new Map([
    [authSessionStorageKey, session],
    [signupPendingKey, sub],
  ]);
  await launch(store, { profile: { name: "Leo", countryCode: "DE" }, profileLoad: "ok" }, otherSub);
  expect(present("journey-map-screen")).toBe(true);
});
