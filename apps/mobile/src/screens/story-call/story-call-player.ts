// 전화 막간의 진행 상태입니다(ADR-0088 D6 개정 ⟨QA I6-1 · I6-2⟩) — 수신 · 통화 · 끊김, 지금 줄, 멈춤 · 소리 끄기.
// 줄은 「머무는 시간이 지남」과 「그 줄의 소리가 끝남」이 둘 다 되어야 저절로 넘어갑니다. 탭 · 이전 · 끊기는 바로 옮깁니다.
// UI를 import하지 않습니다.

export type StoryCallPhase = "incoming" | "active" | "ended";

export type StoryCallPlayerState = {
  readonly phase: StoryCallPhase;
  /** 지금 줄(1부터). 0이면 「Connecting…」입니다. */
  readonly shown: number;
  /** 줄에 설 때마다 늘어납니다 — 같은 줄로 다시 서도(이전 · 다시 듣기) 소리를 처음부터 틉니다. */
  readonly take: number;
  readonly paused: boolean;
  readonly muted: boolean;
  /** 지금 줄의 머무는 시간이 지났나. */
  readonly held: boolean;
  /** 지금 줄의 소리가 끝났나(소리가 없거나 꺼 두었으면 처음부터 참). */
  readonly heard: boolean;
};

export type StoryCallPlayerAction =
  | { readonly type: "answer" }
  | { readonly type: "holdElapsed" }
  | { readonly type: "voiceFinished" }
  /** 대사 면 탭 — 다음 줄(마지막 줄이면 끊김). */
  | { readonly type: "next" }
  | { readonly type: "previous" }
  | { readonly type: "togglePause" }
  | { readonly type: "toggleMute" }
  /** 끊기 — 남은 줄 없이 끊김 화면으로. */
  | { readonly type: "end" };

export const initialStoryCallPlayer: StoryCallPlayerState = {
  phase: "incoming",
  shown: 0,
  take: 0,
  paused: false,
  muted: false,
  held: false,
  heard: true,
};

/** `voiced(n)` = n번째 줄(1부터)에 소리가 있나. */
export type StoryCallLineVoiced = (line: number) => boolean;

function goTo(
  state: StoryCallPlayerState,
  line: number,
  lineCount: number,
  voiced: StoryCallLineVoiced,
): StoryCallPlayerState {
  if (line > lineCount) return { ...state, phase: "ended", paused: false };
  return {
    ...state,
    shown: line,
    take: state.take + 1,
    held: false,
    heard: state.muted || !voiced(line),
  };
}

function advanceIfReady(
  state: StoryCallPlayerState,
  lineCount: number,
  voiced: StoryCallLineVoiced,
): StoryCallPlayerState {
  if (state.paused || !state.held || !state.heard) return state;
  return goTo(state, state.shown + 1, lineCount, voiced);
}

/** 줄 수와 줄마다 소리 유무를 묶어 리듀서를 만듭니다. */
export function storyCallPlayerReducer(lineCount: number, voiced: StoryCallLineVoiced) {
  return (state: StoryCallPlayerState, action: StoryCallPlayerAction): StoryCallPlayerState => {
    if (action.type === "answer") {
      return state.phase === "incoming" ? { ...state, phase: "active" } : state;
    }
    if (state.phase !== "active") return state;
    switch (action.type) {
      case "holdElapsed":
        return advanceIfReady({ ...state, held: true }, lineCount, voiced);
      case "voiceFinished":
        return advanceIfReady({ ...state, heard: true }, lineCount, voiced);
      case "next":
        return goTo(state, state.shown + 1, lineCount, voiced);
      case "previous":
        return goTo(state, Math.max(1, state.shown - 1), lineCount, voiced);
      case "togglePause":
        // 다시 이어 가면 그 줄을 처음부터 다시 들려 주고 머무는 시간도 새로 셉니다. 연결 중이면 연결 시간을 새로 셉니다.
        if (!state.paused) return { ...state, paused: true };
        return state.shown === 0
          ? { ...state, paused: false, held: false, take: state.take + 1 }
          : { ...goTo(state, state.shown, lineCount, voiced), paused: false };
      case "toggleMute": {
        const muted = !state.muted;
        // 끄면 소리를 기다리지 않습니다. 다시 켜면 지금 줄을 처음부터 들려 주고 그 소리를 기다립니다.
        const next = muted
          ? { ...state, muted, heard: true }
          : {
              ...state,
              muted,
              take: state.take + 1,
              heard: state.shown === 0 || !voiced(state.shown),
            };
        return advanceIfReady(next, lineCount, voiced);
      }
      case "end":
        return { ...state, phase: "ended", paused: false };
    }
  };
}

/** 저절로 넘어가는 시계를 걸어야 하나 — 통화 중 · 멈추지 않음 · 아직 머무는 중. */
export function storyCallHoldRunning(state: StoryCallPlayerState): boolean {
  return state.phase === "active" && !state.paused && !state.held;
}

/** 지금 줄의 소리를 내야 하나 — 통화 중 · 멈추지 않음 · 끄지 않음 · 줄이 섬. */
export function storyCallVoiceOn(state: StoryCallPlayerState): boolean {
  return state.phase === "active" && !state.paused && !state.muted && state.shown > 0;
}
