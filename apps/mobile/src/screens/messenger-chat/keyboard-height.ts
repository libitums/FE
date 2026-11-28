// 키보드 높이 · 슬롯 높이 · 슬롯 내용입니다(messenger-chat-ui spec §5.3).

import type { ComposerKeyboard } from "./keyboard-plan";

/** 값은 아래 바깥 인셋을 포함한 총높이(pt/dp)입니다 [추론 — 시안 Z5 260 · 기본 300]. */
export const CHAT_KEYBOARD_HEIGHTS = {
  table: [
    { belowScreenHeight: 700, height: 260 },
    { belowScreenHeight: 870, height: 300 },
  ],
  tallest: 320,
  plateMin: 200,
} as const;

export type ChatSlot =
  | { readonly kind: "closed" }
  | { readonly kind: "keyboard" }
  /** `auto` — 새 추천 답변이 와서 저절로 연 판(ADR-0137). 선 직후의 탭을 보내기로 받지 않습니다(QA I2-7). */
  | { readonly kind: "ideas"; readonly auto?: true };
export type PhoneFocus = "focused" | "blurred";
export type ChatSlotContent = "closed" | "learning-keyboard" | "phone-spacer" | "ideas";

export function resolveChatKeyboardHeight(input: {
  readonly stored: number | null;
  readonly screenHeight: number;
  readonly bottomInset: number;
}): number {
  const { stored, screenHeight, bottomInset } = input;
  const floor = CHAT_KEYBOARD_HEIGHTS.plateMin + Math.max(bottomInset, 0);
  const base =
    stored !== null && Number.isFinite(stored) && stored > 0
      ? stored
      : tableHeight(Number.isFinite(screenHeight) && screenHeight > 0 ? screenHeight : null);
  return Math.max(base, floor);
}

/**
 * 입력 칸 `keyboardheightchange`의 `height`를 레이아웃 단위(pt/dp)로 바꿉니다 — ui-lynx TextField와 같은 규칙입니다. Lynx는 화면
 * 아래 끝에서 키보드 윗변까지(Android 내비게이션 바 · iOS 홈 인디케이터 포함)를 재고, Android는 물리 픽셀이라 `pixelRatio`로
 * 나눕니다. 유한한 양수가 아니거나 `PHONE_KEYBOARD_CLOSED_MAX` 이하면 0(키보드가 내려감).
 */
export function phoneKeyboardHeightOf(
  height: unknown,
  info: { readonly platform?: string; readonly pixelRatio?: number } | undefined,
): number {
  if (typeof height !== "number" || !Number.isFinite(height) || height <= 0) return 0;
  const ratio = info?.pixelRatio ?? 0;
  const layout = info?.platform === "Android" && ratio > 0 ? Math.round(height / ratio) : height;
  // 키보드가 닫히며 오는 작은 값(Android는 0 대신 아래 내비게이션 높이 24를 보냄, 기기 로그 2026-11-17)은 내려간 것(0)입니다.
  if (layout <= PHONE_KEYBOARD_CLOSED_MAX) return 0;
  // 밀도를 못 읽어 물리 픽셀이 그대로 오는 등 어긋난 값이 방 전체를 덮지 않게 상한을 둡니다(가장 큰 휴대폰 키보드보다 넉넉히).
  return Math.min(layout, PHONE_KEYBOARD_MAX);
}

/** 이 높이(pt/dp) 이하는 키보드가 내려간 것으로 봅니다 — 이만큼 낮은 휴대폰 키보드는 없습니다(에피소드 설문 시트와 같은 값). */
export const PHONE_KEYBOARD_CLOSED_MAX = 64;

/** 휴대폰 키보드 높이 상한(pt/dp)입니다. */
export const PHONE_KEYBOARD_MAX = 480;

function tableHeight(screenHeight: number | null): number {
  const { table, tallest } = CHAT_KEYBOARD_HEIGHTS;
  if (screenHeight === null) return table[0].height;
  const row = table.find((entry) => screenHeight < entry.belowScreenHeight);
  return row === undefined ? tallest : row.height;
}

/**
 * 학습 키보드 · 보기 판이 차지할 수 있는 화면 높이의 몫(아래 인셋 제외)입니다. 휴대폰 키보드에서 잰 높이(툴바 · 추천 줄 포함)를
 * 그대로 쓰면 기능 줄 · 입력 줄 · 토글과 합쳐 대화가 화면의 4분의 1로 줄었습니다(QA I1-8). 휴대폰 키보드 자리는 이 몫을 받지
 * 않습니다 — 시스템 키보드 높이는 앱이 줄일 수 없습니다.
 */
export const CHAT_PANEL_SCREEN_SHARE = 0.28;

/** 키보드 자리의 두 높이 — `height`는 휴대폰 키보드 자리, `panel`은 학습 키보드 · 보기 판(`chatPanelHeight`)입니다. */
export type ChatKeyboardHeights = { readonly height: number; readonly panel: number };

/**
 * 학습 키보드 · 보기 판 높이 — 키보드 높이를 화면 몫(`CHAT_PANEL_SCREEN_SHARE` + 아래 인셋)에서 자릅니다. 몫이 판 하한(키 40 네 줄,
 * `plateMin` + 인셋)보다 작으면 하한입니다. 화면 높이를 모르면 자르지 않습니다.
 */
export function chatPanelHeight(input: {
  readonly height: number;
  readonly screenHeight: number;
  readonly bottomInset: number;
}): number {
  const { height, screenHeight } = input;
  if (!Number.isFinite(screenHeight) || screenHeight <= 0) return height;
  const inset = Math.max(input.bottomInset, 0);
  const cap = Math.max(
    CHAT_KEYBOARD_HEIGHTS.plateMin + inset,
    Math.round(screenHeight * CHAT_PANEL_SCREEN_SHARE) + inset,
  );
  return Math.min(height, cap);
}

export function chatKeyboardSlotHeight(input: {
  readonly keyboard: ComposerKeyboard;
  readonly slot: ChatSlot;
  readonly phoneFocus: PhoneFocus;
  readonly underlay: "none" | "learning";
  readonly heights: ChatKeyboardHeights;
  readonly bottomInset: number;
}): number {
  const { keyboard, slot, phoneFocus, underlay, bottomInset } = input;
  const { height, panel } = input.heights;
  // 닫힌 자리는 바닥 인셋만 남습니다(방은 키보드가 닫힌 채 열립니다).
  if (slot.kind === "closed") return bottomInset;
  // 보기 판 · 학습 키보드는 화면 몫에서 자른 높이입니다(QA I1-8).
  if (slot.kind === "ideas" || keyboard === "learning") return panel;
  // 휴대폰: 학습 키보드를 깔아 둔 동안(바꾸는 중)은 뛰지 않게 자리를 지키고, 그 뒤에는 키보드가 내려가 있으면(blurred)
  // 토글이 있어도 빈 자리를 남기지 않습니다(리뷰 #5).
  if (underlay === "learning") return height;
  return phoneFocus === "focused" ? height : bottomInset;
}

// ChatRoomState를 가져오면 chat-room-state와 순환하므로 읽는 세 칸을 같은 모양으로 적습니다
// (Pick<ChatRoomState, "keyboard" | "underlay" | "slot">과 구조가 같아 그대로 넘어갑니다).
export function chatSlotContent(state: {
  readonly keyboard: ComposerKeyboard;
  readonly underlay: "none" | "learning";
  readonly slot: ChatSlot;
}): ChatSlotContent {
  if (state.slot.kind === "closed") return "closed";
  if (state.slot.kind === "ideas") return "ideas";
  if (state.keyboard === "learning" || state.underlay === "learning") return "learning-keyboard";
  return "phone-spacer";
}
