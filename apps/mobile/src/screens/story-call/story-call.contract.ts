// 전화 막간 화면의 계약입니다(ADR-0088 D6) — 표시 모델 · props · 문구 · 테스트 id.

import type { SafeAreaInsets } from "../../lib/safe-area";
import type { ChoiceRomanization } from "../../lib/session-options";

export type StoryCallText = {
  readonly ko: string;
  /** 콘텐츠 로마자(채움 끝) — 없거나 비면 화면이 변환한 읽기로 채웁니다(ADR-0188). */
  readonly roman?: string;
  readonly en: string;
};

export type StoryCallLineView = {
  /** 상대 · 나 · 배경 소리(안내 방송 등). */
  readonly kind: "caller" | "self" | "background";
  /** 상대는 이름, 배경 소리는 「안내 방송」 같은 이름, 나는 빈 문자열. */
  readonly label: string;
  readonly text: StoryCallText;
  /** 그 줄의 소리 — 녹음이 없거나 해석하지 못하면 `null`. */
  readonly audioSource: string | null;
  /** 가운데 머무는 시간 — 글 읽는 시간과 소리 길이 + 틈 중 긴 쪽(소리가 없으면 읽는 시간). 소리가 끝나기도 기다립니다. */
  readonly holdMs: number;
};

export type StoryCallView = {
  readonly counterpart: string;
  /** 콘텐츠 `profiles`의 그림 — 없거나 해석하지 못하면 `null`(이니셜). */
  readonly counterpartAvatarUrl: string | null;
  readonly backgroundUrl: string | null;
  readonly lines: readonly [StoryCallLineView, ...StoryCallLineView[]];
  /** `call_end` 지문 — 없으면 끊김 화면에 지문을 그리지 않습니다. */
  readonly end: StoryCallText | null;
};

export type StoryCallScreenProps = {
  readonly insets: SafeAreaInsets;
  readonly call: StoryCallView;
  /** 끊김 화면의 「Finish story」 — 한 번만 부릅니다. */
  readonly onComplete: () => void;
  readonly onExit: () => void;
  /** 로마자 스위치(ADR-0188) — 없으면 `"hidden"`(이 변경 전 모양). 앱은 세션 옵션에서 넘깁니다. */
  readonly romanization?: ChoiceRomanization;
};

export type StoryCallCopy = {
  readonly incoming: string;
  readonly answer: string;
  readonly connecting: string;
  readonly callEnded: (clock: string) => string;
  readonly me: string;
  /** 통화 단추(QA I6-2) — 앞 줄 · 멈춤 · 이어 가기 · 대사 소리 끄기 · 켜기 · 끊기. */
  readonly previous: string;
  readonly pause: string;
  readonly resume: string;
  readonly mute: string;
  readonly unmute: string;
  readonly end: string;
  /** 대사 면 낭독 이름 — 누르면 다음 줄입니다. */
  readonly nextLine: string;
  readonly back: string;
  readonly finish: string;
};

export const storyCallTestIds = {
  screen: "story-call-screen",
  incoming: "story-call-incoming",
  answer: "story-call-answer",
  active: "story-call-active",
  clock: "story-call-clock",
  photo: "story-call-photo",
  line: "story-call-line",
  next: "story-call-next",
  previous: "story-call-previous",
  pause: "story-call-pause",
  mute: "story-call-mute",
  end: "story-call-end",
  lineLabel: "story-call-line-label",
  lineText: "story-call-line-text",
  ended: "story-call-ended",
  endText: "story-call-end-text",
  finish: "story-call-finish",
  back: "story-call-back",
} as const;
