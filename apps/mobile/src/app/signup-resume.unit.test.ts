import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { returningLearnerWaitMs } from "./returning-learner";
import type { LearnerProfileLoadResult } from "./returning-learner";
import { probeSignupResume, signupResumeStepOf } from "./signup-resume";
import type { SignupResumeDeps, SignupResumeStep } from "./signup-resume";

// unit 계층: 다시 켠 회원이 가입 흐름을 어디서 다시 여는가(QA F1-1 · F1-2) — 순수 판정과 기기 · 서버 경주만 봅니다.

describe("signupResumeStepOf", () => {
  test("이름 · 나라가 없으면 ① 이름부터 다시 엽니다 — 가입을 끝냈는지와 무관합니다", () => {
    expect(signupResumeStepOf("absent", false)).toBe("learner-name");
    expect(signupResumeStepOf("absent", true)).toBe("learner-name");
  });

  test("이름 · 나라가 있고 가입이 덜 끝났으면 ③ 언어 선택부터 엽니다(④ 출생 연도가 그 뒤입니다)", () => {
    expect(signupResumeStepOf("present", true)).toBe("language-select");
  });

  test("이름 · 나라가 있고 가입을 끝냈으면 열지 않습니다", () => {
    expect(signupResumeStepOf("present", false)).toBeNull();
  });

  test("서버를 모르면(오프라인 · 오류) 막지 않고 앱으로 들어갑니다", () => {
    expect(signupResumeStepOf("unknown", false)).toBeNull();
    expect(signupResumeStepOf("unknown", true)).toBeNull();
  });
});

describe("probeSignupResume", () => {
  const absent: LearnerProfileLoadResult = { ok: true, record: null };
  const present: LearnerProfileLoadResult = {
    ok: true,
    record: { name: "Mina", countryCode: "KR" },
  };

  function deps(overrides: Partial<SignupResumeDeps>): SignupResumeDeps {
    return {
      cachedProfile: () => false,
      signupPending: () => false,
      loadProfile: () => Promise.resolve(absent),
      waitMs: returningLearnerWaitMs,
      ...overrides,
    };
  }

  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  test("기기에 값이 있으면 서버를 부르지 않습니다", async () => {
    const loadProfile = vi.fn<() => Promise<LearnerProfileLoadResult>>(() =>
      Promise.resolve(absent),
    );
    const step = await probeSignupResume(deps({ cachedProfile: () => true, loadProfile }));
    expect(step).toBeNull();
    expect(loadProfile).not.toHaveBeenCalled();
  });

  test("기기에 값이 있고 가입이 덜 끝났으면 언어 선택입니다", async () => {
    const step = await probeSignupResume(
      deps({ cachedProfile: () => true, signupPending: () => true }),
    );
    expect(step).toBe("language-select");
  });

  test("기기에 없고 서버에도 행이 없으면 ① 이름입니다", async () => {
    expect(await probeSignupResume(deps({}))).toBe("learner-name");
  });

  test("기기에 없어도 서버에 행이 있으면 열지 않습니다", async () => {
    expect(
      await probeSignupResume(deps({ loadProfile: () => Promise.resolve(present) })),
    ).toBeNull();
  });

  test("서버 실패 · reject · 동기 throw는 모름 — 열지 않습니다", async () => {
    expect(
      await probeSignupResume(deps({ loadProfile: () => Promise.resolve({ ok: false }) })),
    ).toBeNull();
    expect(
      await probeSignupResume(deps({ loadProfile: () => Promise.reject(new Error("offline")) })),
    ).toBeNull();
    expect(
      await probeSignupResume(
        deps({
          loadProfile: () => {
            throw new Error("sync");
          },
        }),
      ),
    ).toBeNull();
  });

  test("서버가 기다리는 시간 안에 답하지 않으면 열지 않습니다", async () => {
    const settled: (SignupResumeStep | "pending")[] = ["pending"];
    void probeSignupResume(deps({ loadProfile: () => new Promise(() => undefined) })).then(
      (step) => {
        settled[0] = step;
      },
    );
    await vi.advanceTimersByTimeAsync(returningLearnerWaitMs - 1);
    expect(settled[0]).toBe("pending");
    await vi.advanceTimersByTimeAsync(1);
    expect(settled[0]).toBeNull();
  });
});
