import { useEffect, useRef } from "@lynx-js/react";
import type { ReactNode } from "@lynx-js/react";

import keyboard from "@libitums/icons/lynx/keyboard";
import { color } from "@libitums/design-tokens";

import { ChatReplyOption } from "../../components/chat/ChatReplyOption";
import { useUiCopy } from "../../lib/ui-copy";
import type { ChatReplyIdea } from "./chat-source.contract";
import { SLOP_SMALL } from "./hit-slop";
import { ideaTapAllowed } from "./idea-tap-guard";
import { messengerChatTestIds as ids } from "./messenger-chat.contract";

import "./messenger-chat.css";

export type ReplyIdeasPanelProps = {
  readonly quote: string | null;
  readonly ideas: readonly ChatReplyIdea[];
  /** 보기를 누르면 그 글을 바로 보냅니다(2026-11-17 — 입력 칸을 채우지 않습니다). */
  readonly onSend: (index: number) => void;
  readonly onTypeMyself: () => void;
  /** 저절로 연 판(ADR-0137) — 선 직후 잠깐(`AUTO_IDEAS_TAP_GUARD_MS`)의 보기 탭은 보내지 않습니다(QA I2-7). 없으면 거짓. */
  readonly guardFirstTap?: boolean;
  /** 판 아래에 더할 안전 영역입니다(슬롯 높이가 이 인셋을 포함합니다). 없으면 0. */
  readonly bottomInset?: number;
  /**
   * 판 높이(px)입니다 — 슬롯 높이를 그대로 받습니다. 기기에서 부모 flex 높이에 기대면(퍼센트 기준) 보기 목록이 내용 높이로 풀려
   * 슬롯 밖으로 넘쳤습니다(device-findings-1 D7). 없으면 부모 flex에 맡깁니다.
   */
  readonly height?: number;
};

// 답장 보기 판 — 위에 상대의 마지막 글 인용과 「Type myself」, 아래에 보기 셋(한국어 · 로마자 · 영어).
// 스크롤 칸의 높이를 px로 정합니다. Lynx scroll-view는 flex 기준(1 1 0px)만으로는 높이가 정해지지 않아
// 내용 높이로 자라 버려(device-findings-1 D7 — SE에서 셋째 보기가 화면 밖으로 잘리고 스크롤도 안 됨),
// 판 높이에서 위 여백 12 · 머리 32 · 사이 8 · 아래 여백(inset + 8)을 뺀 값을 직접 줍니다.
export function ideasScrollHeight(panelHeight: number, bottomInset: number): number {
  return Math.max(0, panelHeight - 12 - 32 - 8 - (bottomInset + 8));
}

// 보기를 탭하면 그 글을 바로 보냅니다(2026-11-17 — 예전에는 입력 칸만 채웠습니다). 슬롯 높이 안에서 세로로 스크롤됩니다.
export function ReplyIdeasPanel({
  quote,
  ideas,
  onSend,
  onTypeMyself,
  guardFirstTap = false,
  bottomInset,
  height,
}: ReplyIdeasPanelProps): ReactNode {
  const copy = useUiCopy().messengerChat.ideas;
  // 판이 선 시각 — 키보드 자리에 판이 바꿔 끼워진 직후, 글자를 치던 손가락의 탭이 보기를 보내지 않게 합니다(QA I2-7).
  const shownAt = useRef<number | null>(null);
  useEffect(() => {
    shownAt.current = Date.now();
  }, []);
  const pick = (index: number) => {
    if (!ideaTapAllowed({ guard: guardFirstTap, shownAt: shownAt.current, now: Date.now() }))
      return;
    onSend(index);
  };
  return (
    <view
      className="messenger-chat-ideas"
      data-testid={ids.ideasPanel}
      style={{
        paddingBottom: `${(bottomInset ?? 0) + 8}px`,
        ...(height === undefined ? {} : { height: `${height}px` }),
      }}
    >
      <view className="messenger-chat-ideas-head">
        {quote === null ? (
          <view className="messenger-chat-ideas-spacer" />
        ) : (
          <text className="messenger-chat-ideas-quote" data-testid={ids.ideasQuote}>
            {copy.quote(quote)}
          </text>
        )}
        <view
          className="messenger-chat-ideas-myself"
          data-testid={ids.ideasTypeMyself}
          hit-slop={SLOP_SMALL}
          accessibility-element={true}
          accessibility-traits="button"
          accessibility-label={copy.typeMyself}
          bindtap={() => {
            "background only";
            onTypeMyself();
          }}
        >
          <svg
            className="messenger-chat-icon-xs"
            content={keyboard}
            current-color={color.fg.neutral}
          />
          <text className="messenger-chat-ideas-myself-label" accessibility-element={false}>
            {copy.typeMyself}
          </text>
        </view>
      </view>
      <scroll-view
        className="messenger-chat-ideas-scroll"
        style={
          height === undefined
            ? undefined
            : { height: `${ideasScrollHeight(height, bottomInset ?? 0)}px` }
        }
        scroll-orientation="vertical"
        scroll-bar-enable={false}
      >
        <view className="messenger-chat-ideas-list">
          {ideas.map((idea, index) => (
            <ChatReplyOption
              key={`${index}:${idea.ko}`}
              primary={idea.ko}
              // 서버 추천 답변은 로마자가 없습니다(ADR-0137) — 빈 줄은 그리지 않습니다.
              lines={[idea.roman, idea.en].filter((line) => line !== "")}
              state="idle"
              action={copy.send}
              testId={ids.idea(index)}
              onPick={() => pick(index)}
            />
          ))}
        </view>
      </scroll-view>
    </view>
  );
}
