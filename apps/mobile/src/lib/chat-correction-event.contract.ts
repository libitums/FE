// 교정 카드 「Send corrected」(고친 문장 다시 보내기)의 제품 사용 이벤트입니다(ADR-0129 개정 2026-11-30) — PostHog만(Airbridge로 보내지
// 않음). 타입만 둡니다. 공통 속성(`surface` · `daysSinceFirstOpen`)은 `companion-event.contract.ts`의 묶음과 같은 규약으로 붙습니다 — 보내는
// 자리는 `emitCompanionEvent`입니다. 값은 문자열뿐입니다. 글 · 이름 · 단어는 싣지 않습니다.

type Common = {
  readonly surface: "chat";
  readonly daysSinceFirstOpen: string;
  readonly characterId: string;
};

/**
 * `tapped`: 다시 보낼 수 있는 카드의 단추를 누름(보내기 관문 전, 연타의 둘째는 내지 않음) — `kind`는 카드 종류. 관문 결과는
 * `chat_message_sent` · `chat_coins_short`가 따로 말합니다. `completed`: 서버 방에서 그 턴이 끝남(턴마다 한 번 — Not sent를 다시 보내면 또) —
 * `outcome` sent · not_latest(409) · no_coins · not_sent · failed.
 */
export type ChatCorrectionEvent =
  | (Common & {
      readonly name: "chat_correction_resend_tapped";
      readonly kind: "correction" | "better" | "l1_to_ko";
    })
  | (Common & {
      readonly name: "chat_correction_resend_completed";
      readonly outcome: "sent" | "not_latest" | "no_coins" | "not_sent" | "failed";
    });
