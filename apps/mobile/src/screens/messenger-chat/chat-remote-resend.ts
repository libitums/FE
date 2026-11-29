// 서버 방의 고친 문장 다시 보내기입니다(ADR-0129 개정 2026-11-30) — `chat-send`의 `replaces_message_id`. 옛 턴(내 글 · 그 뒤 답)과
// 그 노트 · 평가를 로그에서 빼고 고친 글을 새 턴으로 보냅니다. 서버가 받으면(start) 옛 턴은 서버에서도 숨김(hidden)이고, 확실히 못
// 받았으면 옛 턴을 되돌리며, 받았는지 모르면 보통 보내기처럼 기록 다시 읽기에 맡깁니다. 결과는 턴마다 알림 한 번. 던지지 않습니다.

import type { ChatRating, ChatResendOutcome } from "./chat-feedback.contract";
import { readyResend, resendTextOf } from "./chat-feedback-rules";
import { without } from "./chat-fixture-feedback";
import type { RoomState } from "./chat-fixture-room";
import type { ChatMediaHooks } from "./chat-media.contract";
import type { ChatMessage, ChatMyNotes } from "./chat-source.contract";
import { codeOf, type TurnOutcome } from "./companion-outcome";
import { myTextLine } from "./friend-stories";

/** 서버 메시지 id(UUID) — 아직 서버 id를 받지 못한 앱 글(`local-…`)은 바꿀 수 없습니다. */
const SERVER_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NOT_LATEST = "not_latest_message";

/** 턴이 끝난 모양 → 제품 이벤트 값. 순수. */
export function resendOutcomeOf(outcome: TurnOutcome, code: string | null): ChatResendOutcome {
  if (outcome.kind === "ok" || outcome.kind === "recover") return "sent";
  if (code === NOT_LATEST) return "not_latest";
  if (outcome.kind === "notice" && outcome.notice === "no-credits") return "no_coins";
  return outcome.kind === "unsent" ? "not_sent" : "failed";
}

/**
 * 끝난 턴 뒤 할 일 — `restore`: 옛 턴을 고친 글 앞에 되돌림(서버가 확실히 받지 않음 — 시작이 막히면 서버도 숨기기를 되돌림),
 * `retry`: Not sent로 남은 고친 글을 다시 보낼 때도 옛 글을 바꿈(409면 바꿀 글이 없어 보통 글로). 순수.
 */
export function failurePlan(
  outcome: TurnOutcome,
  code: string | null,
  accepted: boolean,
): { readonly restore: boolean; readonly retry: boolean } {
  if (accepted || outcome.kind === "ok" || outcome.kind === "recover")
    return { restore: false, retry: false };
  if (outcome.kind === "unsent") return { restore: !outcome.check, retry: code !== NOT_LATEST };
  return { restore: true, retry: false };
}

type Replacement = {
  readonly oldId: string;
  readonly lines: readonly ChatMessage[];
  readonly notes: Readonly<Record<string, ChatMyNotes>>;
  readonly ratings: Readonly<Record<string, ChatRating>>;
};

export type RemoteResendDeps = {
  readonly live: (roomId: string) => RoomState | null;
  readonly now: () => number;
  readonly uuid: () => string;
  readonly busy: (room: RoomState) => boolean;
  /** 보통 보내기와 같은 서버 턴 — 요청에 `request(localId)`가 실립니다. */
  readonly start: (room: RoomState, localId: string, text: string) => void;
  readonly hooks?: ChatMediaHooks;
};

function pick<T>(record: Readonly<Record<string, T>>, ids: ReadonlySet<string>) {
  return Object.fromEntries(Object.entries(record).filter(([id]) => ids.has(id)));
}

export function remoteResend(deps: RemoteResendDeps) {
  const replacing = new Map<string, Replacement>(); // 고친 글의 앱 id → 바꿀 옛 턴

  /** 옛 턴 가운데 로그에 없는 줄을 `beforeId` 앞(없으면 끝)에 되돌립니다 — 노트 · 평가도. */
  const restore = (room: RoomState, rep: Replacement, beforeId: string | null) => {
    const shown = new Set(room.messages.map((message) => message.id));
    const back = rep.lines.filter((message) => !shown.has(message.id));
    const at = room.messages.findIndex((message) => message.id === beforeId);
    const place = at < 0 ? room.messages.length : at;
    room.messages = [...room.messages.slice(0, place), ...back, ...room.messages.slice(place)];
    room.notes = { ...rep.notes, ...room.notes };
    room.ratings = { ...rep.ratings, ...room.ratings };
  };

  return {
    /** 턴 요청에 덧붙일 칸 — 고친 글이면 옛 내 글의 서버 id. */
    request: (localId: string): { readonly replacesMessageId?: string } => {
      const rep = replacing.get(localId);
      return rep === undefined ? {} : { replacesMessageId: rep.oldId };
    },
    /** 서버가 받음(start) — 기록 다시 읽기로 되살아난 옛 턴 줄도 뺍니다(서버는 숨겼음). */
    started: (room: RoomState, localId: string) => {
      const rep = replacing.get(localId);
      if (rep === undefined) return;
      const old = new Set(rep.lines.map((message) => message.id));
      room.messages = room.messages.filter((message) => !old.has(message.id));
    },
    ended: (room: RoomState, localId: string, myId: string, end: TurnEnd) => {
      const rep = replacing.get(localId);
      if (rep === undefined) return;
      const code = end.reason === "http-error" ? codeOf(end.detail) : null;
      const plan = failurePlan(end.outcome, code, end.accepted);
      if (plan.restore) restore(room, rep, myId);
      if (!plan.retry) replacing.delete(localId);
      const outcome = resendOutcomeOf(end.outcome, code);
      deps.hooks?.onResendSettled?.({ characterId: room.seed.counterpart.id, outcome });
    },
    /** Not sent로 남은 고친 글을 지움 — 서버는 옛 턴을 그대로 두었으니 되돌립니다. */
    discarded: (room: RoomState, localId: string) => {
      const rep = replacing.get(localId);
      if (rep === undefined) return;
      replacing.delete(localId);
      restore(room, rep, null);
    },
    /** 누르는 순간의 최신 방으로 다시 판정합니다(ADR-0129 D3) — 마지막 내 글 · 준비된 교정 · 기다리는 중 아님 · 서버 id. */
    resendCorrected: (roomId: string, messageId: string) => {
      const room = deps.live(roomId);
      if (room === null || deps.busy(room) || !SERVER_ID.test(messageId)) return;
      const correction = readyResend(
        { ...room, awaitingReply: room.pendingReplies > 0 },
        messageId,
      );
      const at = room.messages.findIndex((message) => message.id === messageId);
      if (correction === null || at < 0) return;
      const lines = room.messages.slice(at);
      const ids = new Set(lines.map((message) => message.id));
      const localId = `local-${deps.uuid()}`;
      const text = resendTextOf(correction);
      const rep = {
        oldId: messageId,
        lines,
        notes: pick(room.notes, ids),
        ratings: pick(room.ratings, ids),
      };
      replacing.set(localId, rep);
      room.messages = [...room.messages.slice(0, at), myTextLine(localId, deps.now(), text)];
      room.notes = without(room.notes, ids);
      room.ratings = without(room.ratings, ids);
      deps.start(room, localId, text);
    },
  };
}

/** 끝난 턴 — `accepted`는 서버가 start(내 글 서버 id)를 보냈는지. */
export type TurnEnd = {
  readonly outcome: TurnOutcome;
  readonly accepted: boolean;
  readonly reason: string;
  readonly detail: string | null;
};
