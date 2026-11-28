// 다시 켠 회원의 가입 흐름 이어 열기입니다(QA F1-1 · F1-2). 세션이 살아 있어도 이름 · 나라가 비었거나 가입을 끝내지 않았으면
// 맵이 아니라 빠진 단계부터 엽니다 — 이름은 레슨 문장 · 순위에 쓰입니다. 판정은 순수, 조회 · 시간 경주는 `probeSignupResume`.

import type { Dispatch } from "@lynx-js/react";

import { loadAuthSession } from "../lib/auth-session";
import { authDisplayNameFrom } from "../lib/auth-user-id";
import { entryScreenViewedEvent } from "../lib/entry-flow";
import type { EntryEventSink } from "../lib/entry-flow";
import { readGuestLearnerProfile, readLearnerProfileCache } from "../lib/learner-profile-cache";
import { loadLearnerProfile } from "../lib/learner-profile-api";
import type { LearnerProfilePort, LearnerProfileRecord } from "../lib/learner-profile.contract";
import { readSignupPending } from "../lib/signup-pending";
import type { NavAction } from "./nav-state";
import { progressUserId } from "./pending-learning-progress";
import { syncPushDevice } from "./push-wiring";
import { profileSignalOf, returningLearnerWaitMs } from "./returning-learner";
import type { LearnerProfileLoadResult, SettledLearnerRecordSignal } from "./returning-learner";

/** 다시 열 단계 — ① 이름(이름 · 나라 없음) · ③ 언어 선택(④ 출생 연도 전에 멈춤). `null`이면 앱으로 들어갑니다. */
export type SignupResumeStep = "learner-name" | "language-select" | null;

/** `profile`은 이름 · 나라 기록, `signupPending`은 이 계정이 가입 흐름을 시작하고 ④ 출생 연도를 저장하지 않았는가입니다. */
export function signupResumeStepOf(
  profile: SettledLearnerRecordSignal,
  signupPending: boolean,
): SignupResumeStep {
  if (profile === "absent") return "learner-name";
  if (profile === "present" && signupPending) return "language-select";
  return null;
}

export type SignupResumeDeps = {
  /** 이 기기에 이 계정(또는 손님 칸)의 이름 · 나라가 있는가입니다 — 있으면 서버를 부르지 않습니다. */
  readonly cachedProfile: () => boolean;
  readonly signupPending: () => boolean;
  readonly loadProfile: () => Promise<LearnerProfileLoadResult>;
  readonly waitMs: number;
};

export function signupResumeDepsFor(userId: string): SignupResumeDeps {
  return {
    cachedProfile: () =>
      readLearnerProfileCache(userId) !== null || readGuestLearnerProfile() !== null,
    signupPending: () => readSignupPending() === userId,
    loadProfile: loadLearnerProfile,
    waitMs: returningLearnerWaitMs,
  };
}

/** 세션 갱신이 성공한 직후 부릅니다. reject하지 않습니다 — 모르면 `null`(앱으로)입니다. */
export function probeSignupResume(deps: SignupResumeDeps): Promise<SignupResumeStep> {
  const pending = deps.signupPending();
  if (deps.cachedProfile()) return Promise.resolve(signupResumeStepOf("present", pending));
  return new Promise<SignupResumeStep>((resolve) => {
    let decided = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const decide = (signal: SettledLearnerRecordSignal): void => {
      if (decided) return;
      decided = true;
      if (timer !== undefined) clearTimeout(timer);
      resolve(signupResumeStepOf(signal, pending));
    };
    timer = setTimeout(() => decide("unknown"), deps.waitMs);
    let load: Promise<LearnerProfileLoadResult>;
    try {
      load = deps.loadProfile();
    } catch {
      decide("unknown");
      return;
    }
    load.then(
      (loaded) => decide(profileSignalOf(loaded)),
      () => decide("unknown"),
    );
  });
}

export type SignupStepOpenerArgs = {
  readonly entryEventSink: EntryEventSink;
  readonly dispatch: Dispatch<NavAction>;
  readonly learnerRecord: LearnerProfileRecord | null;
  readonly learnerPort: LearnerProfilePort;
};

/**
 * 새 회원 가입 흐름의 한 단계를 엽니다 — 로그인 직후(`push`)와 다시 켠 회원(`replace` — 스플래시 자리, QA F1-1)이 함께 씁니다.
 * 이름 칸은 이 기기에 남은 값 → 소셜 로그인의 표시 이름 → 무작위 이름 순으로 미리 채웁니다(ADR-0059 D7).
 */
export function signupStepOpener({
  entryEventSink,
  dispatch,
  learnerRecord,
  learnerPort,
}: SignupStepOpenerArgs) {
  return (step: Exclude<SignupResumeStep, null>, type: "push" | "replace"): void => {
    entryEventSink?.(entryScreenViewedEvent(step));
    if (step === "language-select") {
      dispatch({ type, screen: { name: "language-select", resumed: true } });
      return;
    }
    const session = loadAuthSession();
    const initialName =
      learnerRecord?.name ??
      (session === null ? null : authDisplayNameFrom(session.accessToken)) ??
      learnerPort.randomName(null);
    dispatch({ type, screen: { name: "learner-name", initialName } });
  };
}

/** 세션 갱신이 성공한 직후(다시 켠 회원) — 빠진 단계가 있으면 스플래시 자리에 열고, 없거나 모르면 앱으로 들어갑니다. */
export async function resumeSignupOrEnterApp(args: SignupStepOpenerArgs): Promise<void> {
  const userId = progressUserId();
  const step = userId === null ? null : await probeSignupResume(signupResumeDepsFor(userId));
  if (step !== null) {
    signupStepOpener(args)(step, "replace");
    return;
  }
  args.dispatch({ type: "enterApp" });
  // 이미 허용했으면 조용히 토큰을 올립니다 — 마지막 활동 시각도 이때 갱신됩니다(ADR-0034).
  void syncPushDevice({ ask: false });
}
