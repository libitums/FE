// 키보드가 선 뒤 Send(와 그 위 입력칸)를 스크롤 아래 끝으로 끌어옵니다(QA I6-3). 부르는 때는 키보드 자리의
// `layoutchange`입니다 — 자리가 높이를 가진 뒤라야 줄어든 스크롤 기준으로 옮겨집니다(`speak-word-hint-scroll.ts`와 같은 방식).
// `invoke`는 ID 선택자만 받습니다.

/** Send 상자의 id입니다. */
export const feedbackSendAnchorId = "feedback-screen-send";

/** Send를 화면 아래 끝까지 끌어옵니다. 못 옮겨도 던지지 않습니다 — 손으로 올려 볼 수 있습니다. */
export function revealFeedbackSend(): void {
  "background only";
  try {
    lynx
      .createSelectorQuery()
      .select(`#${feedbackSendAnchorId}`)
      .invoke({
        method: "scrollIntoView",
        params: { scrollIntoViewOptions: { block: "end", behavior: "smooth" } },
      })
      .exec();
  } catch {
    // 못 옮겨도 손으로 올려 볼 수 있습니다.
  }
}
