// 방 UI 상태 + 출처 호출 훅입니다(messenger-chat-ui spec §3.2 · §6.2 · §11). 리듀서에 출처 호출 · 초점 호출 ·
// 정착 타이머 · 접근성 초점 복귀 · 겹침 뒤로가기를 한곳에서 잇습니다. 출처 호출은 이 훅만 합니다.

import { useCallback, useEffect, useReducer, useRef, useState } from "@lynx-js/react";

import type { KeyboardDockEdges } from "../../lib/keyboard-dock";
import { screenHeightFrom } from "../../lib/learning-density";
import { useLayerBack } from "../../lib/use-back-handler";
import {
  blurPhoneInput,
  clearPhoneInput,
  focusPhoneInput,
  restoreAccessibilityFocus,
} from "./chat-input-focus";
import { CHAT_PLACEHOLDERS } from "./chat-placeholders";
import { focusOriginOf, type ChatFocusOrigin } from "./chat-overlay-focus";
import {
  chatRoomReducer,
  initialChatRoomState,
  overlayParent,
  type ChatOverlay,
  type ChatRoomAction,
  type ChatRoomState,
} from "./chat-room-state";
import { canSend } from "./chat-rules";
import type {
  ChatBirthYear,
  ChatPreferences,
  ChatSendOptions,
  ChatSource,
  ChatThread,
} from "./chat-source.contract";
import type { ChatKeyboardHeights } from "./keyboard-height";
import { keyboardPlanFor, type KeyboardPlan } from "./keyboard-plan";
import type { KeyboardHeightStore, KoreanKeyboardProbe } from "./keyboard-ports";
import { originTestId } from "./chat-focus-origins";
import { messengerChatTestIds as ids } from "./messenger-chat.contract";
import { useChatSnapshot, useChatThread } from "./use-chat-source";
import { useEntryBirthYear } from "./use-entry-birth-year";
import { usePhoneKeyboardHeight } from "./use-phone-keyboard-height";

export type UseChatRoomProps = {
  readonly roomId: string;
  readonly source: ChatSource;
  readonly keyboardProbe: KoreanKeyboardProbe;
  readonly keyboardHeightStore: KeyboardHeightStore;
  readonly edges: KeyboardDockEdges;
  readonly onExit: () => void;
  /** 보내기 관문입니다(턴 · 엽전). 거짓이면 글을 그대로 두고 아무것도 보내지 않습니다. 기본은 늘 참. */
  readonly authorizeSend?: (idea: boolean) => boolean; // idea = 답장 보기(아이디어)로 보냄
  /** 비회원(ADR-0166) — 방을 열 때 생년을 묻지 않습니다(2026-11-20). */
  readonly guest?: boolean;
  /** 입력 줄의 글을 보낼 때 한 번 꺼내는 선택 칸(친구 스토리 인용, ADR-0178 D5 — 꺼내면 띠가 떨어짐). 답장 보기에는 싣지 않습니다. */
  readonly takeSendOptions?: () => ChatSendOptions | undefined;
};

export type ChatRoomApi = {
  readonly state: ChatRoomState;
  readonly plan: KeyboardPlan;
  readonly thread: ChatThread | null;
  readonly birthYear: ChatBirthYear;
  readonly preferences: ChatPreferences;
  /** 휴대폰 키보드 자리 높이 · 학습 키보드와 보기 판 높이(QA I1-8)입니다. */
  readonly keyboardHeights: ChatKeyboardHeights;
  /** 입력 칸이 잰 휴대폰 키보드 높이(pt/dp)를 받습니다(`usePhoneKeyboardHeight`). */
  readonly measureKeyboard: (height: number) => void;
  readonly dispatch: (action: ChatRoomAction) => void;
  /** `ideaIndex` = 답장 보기의 자리 — 출처가 칩 탭 표시를 싣습니다(ADR-0210 D1). */
  readonly send: (idea?: string, ideaIndex?: number) => void;
};

/** 뒤 화면의 accessibility-elements-hidden이 풀린 다음 프레임에 초점을 보냅니다(a11y C1). 한 프레임은 16 ms입니다. */
const NEXT_FRAME_MS = 16;

function screenHeight(): number {
  return screenHeightFrom(typeof SystemInfo === "undefined" ? undefined : SystemInfo);
}

export function useChatRoom({
  roomId,
  source,
  keyboardProbe,
  keyboardHeightStore,
  edges,
  onExit,
  authorizeSend,
  guest = false,
  takeSendOptions,
}: UseChatRoomProps): ChatRoomApi {
  // 키보드 규칙은 마운트 때 한 번만 읽습니다(앞으로 나올 때 다시 읽기는 2단계).
  const [plan] = useState(() => keyboardPlanFor("chat", keyboardProbe.presence()));
  const [state, rawDispatch] = useReducer(chatRoomReducer, plan, initialChatRoomState);
  // 휴대폰 입력을 비우지 못했을 때 입력 칸을 다시 마운트하기 위한 덧셈입니다(리듀서의 epoch과 더해 key가 됩니다).
  const [remount, setRemount] = useState(0);
  const thread = useChatThread(source, roomId);
  const { birthYear, preferences } = useChatSnapshot(source);
  // 서버가 방 도중에 입력을 막을 수 있습니다(ADR-0125).
  const blocked = thread !== null && thread.inputBlock !== null;

  const stateRef = useRef(state);
  stateRef.current = state;
  const exitRef = useRef(onExit);
  exitRef.current = onExit;
  const authorizeRef = useRef(authorizeSend);
  authorizeRef.current = authorizeSend;
  const takeOptionsRef = useRef(takeSendOptions);
  takeOptionsRef.current = takeSendOptions;

  // 방이 열리면 안 읽은 수가 0이 되고, 나가면 이 방을 「열린 방」에서 풉니다(리뷰 #1).
  useEffect(() => {
    source.openRoom(roomId);
    return () => source.closeRoom(roomId);
  }, [source, roomId]);

  useEntryBirthYear(source, roomId, guest, rawDispatch, birthYear, state.overlay); // 생년 시트(ADR-0125) — 비회원은 묻지 않음

  // 휴대폰 입력 초점은 입력 칸이 켜진 상태(user-interaction-enabled)가 그려진 **뒤** 다음 프레임에 보냅니다(리뷰 #2 · #3).
  // 그리기 전에 부르면 아직 꺼진 입력 칸이라 무시되고, 다시 마운트 직전 칸에는 초점이 가 버립니다.
  const focusWanted = useRef(false);
  const focusTimer = useRef<unknown>(null);
  useEffect(
    () => () => {
      if (focusTimer.current !== null) clearTimeout(focusTimer.current as number);
    },
    [],
  );

  // 열려 있던 방이 출처에서 사라지면(다른 곳에서 지움) 한 번만 나갑니다.
  const exited = useRef(false);
  const gone = thread === null;
  useEffect(() => {
    if (!gone || exited.current) return;
    exited.current = true;
    exitRef.current();
  }, [gone]);

  const dispatch = useCallback((action: ChatRoomAction) => {
    const current = stateRef.current;
    const phone = current.keyboard === "phone";
    switch (action.type) {
      case "switch-keyboard":
        if (action.to !== current.keyboard) {
          if (action.to === "phone") focusWanted.current = true;
          else blurPhoneInput();
        }
        break;
      case "open-keyboard":
        if (phone && current.slot.kind === "closed") focusWanted.current = true;
        break;
      case "close-keyboard":
      case "open-ideas":
      case "open-overlay":
        // 휴대폰 키보드가 보기 패널 · 모달을 덮지 않게 먼저 내립니다(키보드를 접을 때도 내립니다).
        if (phone) blurPhoneInput();
        break;
      case "type-myself":
        if (phone && current.slot.kind === "ideas") focusWanted.current = true;
        break;
      default:
        break;
    }
    rawDispatch(action);
  }, []);

  function sendTurn(idea?: string, ideaIndex?: number) {
    const current = stateRef.current;
    if (idea !== undefined && current.slot.kind !== "ideas") return; // 판이 이미 접힘 — 같은 렌더의 연속 탭
    if (!canSend(idea ?? current.text)) return;
    if (authorizeRef.current !== undefined && !authorizeRef.current(idea !== undefined)) return;
    const options =
      idea === undefined
        ? takeOptionsRef.current?.()
        : ideaIndex === undefined
          ? undefined
          : { suggestion: { index: ideaIndex } }; // 칩 탭 표시(ADR-0210 D1)
    try {
      if (options === undefined) source.sendText(roomId, idea ?? current.text);
      else source.sendText(roomId, idea ?? current.text, options); // 스토리 인용(ADR-0178 D5)
    } catch {} // 던져도 입력 칸 비우기가 끊기지 않게 합니다(device-findings-1 D5).
    // `stateRef`는 렌더 때만 갱신되므로, 같은 렌더 안의 연속 탭이 다시 보내지 않게 바로 맞춥니다(리뷰 P3-1).
    stateRef.current =
      idea !== undefined ? { ...current, slot: { kind: "closed" } } : { ...current, text: "" };
    if (idea !== undefined) return rawDispatch({ type: "idea-sent" }); // 답장 보기: 입력 칸을 거치지 않음
    rawDispatch({ type: "sent" });
    if (current.keyboard !== "phone") return;
    // 입력 칸을 비웁니다. 못 비우면 새로 마운트하고, 새 칸이 그려진 뒤 다시 초점을 줍니다(키보드가 열려 있었을 때만).
    clearPhoneInput(() => {
      if (current.slot.kind !== "closed") focusWanted.current = true;
      setRemount((count) => count + 1);
    });
  }
  const send = useCallback(
    (idea?: string, ideaIndex?: number) => sendTurn(idea, ideaIndex),
    [source, roomId],
  );

  const phoneReady = state.keyboard === "phone" && state.slot.kind === "keyboard";
  useEffect(() => {
    if (!focusWanted.current) return;
    focusWanted.current = false;
    if (!phoneReady) return;
    if (focusTimer.current !== null) clearTimeout(focusTimer.current as number);
    focusTimer.current = setTimeout(() => {
      focusTimer.current = null;
      focusPhoneInput();
    }, NEXT_FRAME_MS);
  }, [phoneReady, state.inputEpoch, remount]);

  // 학습 키보드를 깔아 둔 채 휴대폰 키보드가 올라오면 자리를 비웁니다 — focus 뒤 정착 시간만큼 기다립니다.
  const settling = state.underlay === "learning" && state.phoneFocus === "focused";
  useEffect(() => {
    if (!settling) return;
    const handle = setTimeout(
      () => rawDispatch({ type: "underlay-settled" }),
      CHAT_PLACEHOLDERS.timing.underlaySettleMs,
    );
    return () => clearTimeout(handle);
  }, [settling]);

  // 겹침이 닫히면(부모로 돌아가면) 접근성 초점을 연 자리로 돌립니다. 다른 겹침으로 바뀌는 것은 닫힘이 아닙니다.
  // 「…」 메뉴가 열리면 첫 항목으로 초점을 보냅니다(a11y M7). 둘 다 다음 프레임에 부릅니다(a11y C1).
  const previousOverlay = useRef<ChatOverlay>(state.overlay);
  useEffect(() => {
    const previous = previousOverlay.current;
    previousOverlay.current = state.overlay;
    if (previous === state.overlay) return;
    // Android는 사라진 시트 단추의 초점을 숨은 <input>으로 옮겨 키보드를 띄웁니다(ADR-0125 · 0126) — 닫힌 다음 프레임에 내립니다(휴대폰
    // 모드 제외). 비우기처럼 부모(사이드바)까지 한꺼번에 닫히면 휴대폰 모드여도 내리고 사이드바를 연 자리로 돌립니다(2026-11-17).
    const parent = overlayParent(previous);
    const dismissed = parent.kind !== "none" && state.overlay.kind === "none";
    const closed = previous.kind !== "none" && (state.overlay.kind === parent.kind || dismissed);
    const blurOnClose = closed && (dismissed || stateRef.current.keyboard !== "phone");
    let call: (() => void) | null = null;
    if (closed) {
      const origin = focusOriginOf(dismissed ? parent : previous);
      if (origin !== null) call = () => restoreAccessibilityFocus(originTestId[origin]);
    } else if (previous.kind === "none" && state.overlay.kind === "more-menu") {
      // 추천 답변이 꺼졌으면 첫 항목은 Report입니다(ADR-0126 · 0129).
      const first = source.snapshot().preferences.replyIdeas ? "ideas" : "report";
      call = () => restoreAccessibilityFocus(ids.moreItem(first));
    }
    const restore = call;
    if (restore === null && !blurOnClose) return;
    const handle = setTimeout(() => {
      if (blurOnClose) blurPhoneInput();
      restore?.();
    }, NEXT_FRAME_MS);
    return () => clearTimeout(handle);
  }, [state.overlay]);

  // 시스템 뒤로가기의 단 하나뿐인 주인(리뷰 #8): 겹침 → 열린 키보드 · 보기 패널 → (화면의 뒤로가기) 방 나가기.
  const overlayOpen = state.overlay.kind !== "none";
  const slotOpen = state.slot.kind !== "closed" && !blocked;
  // 입력이 막히면(서버가 방 도중에 막을 수 있다) 열려 있던 키보드 · 보기 판 · 「…」 메뉴를 접습니다 — 독은 상태 줄만 남아
  // 보이지 않는 자리가 뒤로가기를 먹거나 막힌 방 위에 메뉴가 떠 있지 않게요(ADR-0125, 리뷰 W1).
  useEffect(() => {
    if (!blocked) return;
    if (stateRef.current.overlay.kind === "more-menu") rawDispatch({ type: "close-overlay" });
    if (stateRef.current.slot.kind !== "closed") dispatch({ type: "close-keyboard" });
  }, [blocked, dispatch]);

  // 방을 열자마자 뜬 생년 시트는 뒤로가면 답하지 않은 채 방을 나갑니다 — 다음에 다시 묻습니다.
  const askingOnEntry = state.overlay.kind === "birth-year" && state.overlay.from === "room";
  useLayerBack(
    askingOnEntry
      ? () => {
          "background only";
          rawDispatch({ type: "close-overlay" });
          exitRef.current();
        }
      : overlayOpen
        ? () => {
            "background only";
            rawDispatch({ type: "close-overlay" });
          }
        : slotOpen
          ? () => {
              "background only";
              dispatch({ type: "close-keyboard" });
            }
          : null,
  );

  const keyboard = usePhoneKeyboardHeight(keyboardHeightStore, screenHeight(), edges.bottom);

  return {
    state: remount === 0 ? state : { ...state, inputEpoch: state.inputEpoch + remount },
    plan,
    thread,
    birthYear,
    preferences,
    keyboardHeights: { height: keyboard.height, panel: keyboard.panel },
    measureKeyboard: keyboard.measure,
    dispatch,
    send,
  };
}
