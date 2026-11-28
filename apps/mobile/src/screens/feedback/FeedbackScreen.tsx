import { useState } from "@lynx-js/react";
import type { ReactNode } from "@lynx-js/react";

import arrowLeft03 from "@libitums/icons/lynx/arrow-left-03";
import { Button } from "@libitums/ui-lynx/button";
import { OptionSelector } from "@libitums/ui-lynx/option-selector";
import { Fog } from "@libitums/ui-lynx/fog";
import { RoundButton } from "@libitums/ui-lynx/round-button";
import { TextField } from "@libitums/ui-lynx/text-field";

import { announce } from "../../lib/accessibility";
import { feedbackMessageMaxLength, feedbackRatings } from "../../lib/feedback-api";
import type { FeedbackRating } from "../../lib/feedback.contract";
import { useUiCopy } from "../../lib/ui-copy";
import { useScreenBack } from "../../lib/use-back-handler";

import type { FeedbackScreenProps, FeedbackStatus } from "./feedback.contract";
import { feedbackKeyboardSpace, sessionFeedbackDraft } from "./feedback-draft";
import { feedbackSendAnchorId, revealFeedbackSend } from "./feedback-scroll";

import "./feedback-screen.css";

// 머리(나가기 · 제목)는 프로필 화면과 같은 모양입니다. 흐름: 별점(필수, 1~5) → 글(선택, 500자) → 보내기.
// 보내면 폼 대신 감사 문구가 서고 낭독합니다. 실패하면 폼이 남고 실패 문구를 읽어 줍니다.
// 쓰던 별점 · 글은 초안(`draft`)에 바로 남아 나갔다 와도 이어 쓰고, 보내기에 성공하면 비웁니다(QA I6-3).
// 키보드가 서면 그 높이만큼 스크롤 아래를 비우고 Send를 키보드 위로 끌어옵니다 — 호스트가 화면을 줄이지 않습니다.
export function FeedbackScreen({
  onSubmit,
  onExit,
  draft = sessionFeedbackDraft,
  bottomInset = 0,
}: FeedbackScreenProps): ReactNode {
  const copy = useUiCopy();
  // 시스템 뒤로가기 = 보이는 나가기와 같은 함수입니다.
  useScreenBack(onExit);
  const [initialDraft] = useState(() => draft.read());
  const [rating, setRating] = useState<FeedbackRating | null>(initialDraft.rating);
  const [message, setMessage] = useState(initialDraft.message);
  const [status, setStatus] = useState<FeedbackStatus>("editing");
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const keyboardSpace = feedbackKeyboardSpace(keyboardHeight, bottomInset);
  const chooseRating = (next: FeedbackRating): void => {
    setRating(next);
    // 렌더 시점 상태가 아니라 보관함의 최신 값에 덧씁니다 — 이벤트가 연달아 와도 다른 쪽 값이 낡지 않습니다.
    draft.write({ ...draft.read(), rating: next });
  };
  const typeMessage = (next: string): void => {
    setMessage(next);
    draft.write({ ...draft.read(), message: next });
  };

  const handleSend = async (): Promise<void> => {
    "background only";
    if (rating === null || status === "sending") return;
    setStatus("sending");
    let ok = false;
    try {
      ok = await onSubmit(rating, message);
    } catch {
      // 예외도 전송 실패로 처리해 입력을 유지하고 다시 보낼 수 있게 합니다.
    }
    if (ok) draft.clear();
    setStatus(ok ? "sent" : "failed");
    announce(ok ? copy.feedback.sent : copy.feedback.failed);
  };

  return (
    <view className="feedback-screen">
      <view className="feedback-screen-header">
        <view className="feedback-screen-exit" data-testid="feedback-screen-exit">
          <RoundButton
            accessibilityLabel={copy.common.backToSettings}
            icon={arrowLeft03}
            variant="neutral"
            size="xl"
            bindtap={onExit}
          />
        </view>
        <text
          className="feedback-screen-title"
          data-testid="feedback-screen-title"
          accessibility-traits="header"
        >
          {copy.feedback.title}
        </text>
      </view>

      <scroll-view
        className="feedback-screen-scroll"
        data-testid="feedback-screen-scroll"
        scroll-orientation="vertical"
        scroll-bar-enable={false}
      >
        {status === "sent" ? (
          <view className="feedback-screen-body">
            <text className="feedback-screen-sent" data-testid="feedback-screen-sent">
              {copy.feedback.sent}
            </text>
          </view>
        ) : (
          <view className="feedback-screen-body">
            <text className="feedback-screen-question">{copy.feedback.ratingQuestion}</text>
            <view data-testid="feedback-screen-rating">
              <OptionSelector
                groupLabel={copy.feedback.ratingQuestion}
                options={feedbackRatings.map((value) => ({
                  id: String(value),
                  label: `${value} · ${copy.feedback.ratingOption[value]}`,
                }))}
                selectedIds={rating === null ? [] : [String(rating)]}
                selection="single"
                commit="immediate"
                variant="outlined"
                size="s"
                onChange={(ids) => {
                  const next = feedbackRatings.find((value) => String(value) === ids[0]);
                  if (next !== undefined) chooseRating(next);
                }}
              />
            </view>
            <view data-testid="feedback-screen-message">
              <TextField
                label={copy.feedback.messageLabel}
                accessibilityLabel={copy.feedback.messageLabel}
                availability={status === "sending" ? "read-only" : "enabled"}
                counter={{ maxLength: feedbackMessageMaxLength }}
                defaultValue={initialDraft.message === "" ? undefined : initialDraft.message}
                bindinput={typeMessage}
                bindkeyboardheightchange={setKeyboardHeight}
              />
            </view>
            {status === "failed" ? (
              <text className="feedback-screen-failed" data-testid="feedback-screen-failed">
                {copy.feedback.failed}
              </text>
            ) : null}
            <view id={feedbackSendAnchorId} data-testid="feedback-screen-send">
              <Button
                label={copy.feedback.send}
                variant="brand"
                size="xl"
                width="fill"
                disabled={rating === null}
                loading={status === "sending"}
                bindtap={() => void handleSend()}
              />
            </view>
          </view>
        )}
      </scroll-view>
      {keyboardSpace > 0 ? (
        <view
          data-testid="feedback-screen-keyboard"
          style={{ height: `${keyboardSpace}px`, flexShrink: 0 }}
          bindlayoutchange={revealFeedbackSend}
        />
      ) : null}
      <view
        className="feedback-screen-fog"
        data-testid="feedback-screen-fog"
        user-interaction-enabled={false}
      >
        <Fog direction="bottom" size="full" color="surface-default" />
      </view>
    </view>
  );
}
