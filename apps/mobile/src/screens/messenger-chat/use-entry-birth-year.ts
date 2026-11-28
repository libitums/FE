// 방을 열 때의 생년 묻기입니다(ADR-0125) — `useChatRoom`에서 떼어 냈습니다(300줄). 비회원은 묻지 않습니다(ADR-0166, 2026-11-20).

import { useEffect } from "@lynx-js/react";

import type { ChatOverlay, ChatRoomAction } from "./chat-room-state";
import { asksBirthYearOnEntry } from "./guest-gate";
import type { ChatBirthYear, ChatSource } from "./chat-source.contract";

/** 생년을 아직 묻지 않았으면 첫 대화 전에 묻습니다. 방을 열 때 한 번만 봅니다. */
export function useEntryBirthYear(
  source: ChatSource,
  roomId: string,
  guest: boolean,
  dispatch: (action: ChatRoomAction) => void,
  birthYear: ChatBirthYear,
  overlay: ChatOverlay,
): void {
  useEffect(() => {
    if (!asksBirthYearOnEntry(source.snapshot().birthYear.kind, guest)) return;
    dispatch({
      type: "open-overlay",
      overlay: { kind: "birth-year", selected: null, from: "room" },
    });
    // 방을 열 때 한 번 — 비회원 여부는 방 key(`roomId:access`)에 들어 있어 바뀌면 방이 새로 섭니다. dispatch는 리듀서의 것이라 고정입니다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, roomId]);

  // 방을 연 뒤 생년이 정해지면(다른 기기에서 답한 값이 서버 프로필에서 늦게 옴) 고르기 전의 입장 시트를 접습니다 —
  // 이미 답한 사람에게 다시 묻지 않습니다(QA I1-10). 학습자가 연도를 골라 둔 시트는 그대로 둡니다(Continue가 정합니다).
  const answered = birthYear.kind === "set";
  const entrySheetUntouched =
    overlay.kind === "birth-year" && overlay.from === "room" && overlay.selected === null;
  useEffect(() => {
    if (answered && entrySheetUntouched) dispatch({ type: "close-overlay" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answered, entrySheetUntouched]);
}
