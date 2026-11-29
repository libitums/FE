import { useEffect, useState } from "@lynx-js/react";
import type { ReactNode } from "@lynx-js/react";

import arrowUp from "@libitums/icons/lynx/arrow-up";
import mic from "@libitums/icons/lynx/mic";
import { color } from "@libitums/design-tokens";

import { useMissionCopy } from "../../lib/ui-copy-roleplay-mission-tables";
import { phoneKeyboardHeightOf } from "../messenger-chat/keyboard-height";
import { missionTestIds as ids } from "./mission-test-ids";

import "./roleplay-mission-scene.css";

export type MissionComposerProps = {
  /** 보낼 수 있는가 — 내 차례이고 남은 턴이 있을 때. 아니면 입력 · 보내기가 잠깁니다. */
  readonly enabled: boolean;
  readonly hintsLeft: number;
  readonly canHint: boolean;
  /** 이 글로 칸을 채워 엽니다(Type · 힌트 Use this · 받아 적은 글 Edit). */
  readonly initialText: string;
  readonly bottomInset: number;
  readonly onSend: (text: string) => void;
  readonly onHint: () => void;
  /** 왼쪽 마이크 — 글로 쓰기 모드를 닫고 말하기 단추 줄로 돌아갑니다. */
  readonly onSpeak: () => void;
};

type NativeInputEvent = { readonly detail: { readonly value: string } };
type KeyboardEvent = { readonly detail: { readonly height?: unknown } };

const INPUT_ELEMENT_ID = "roleplay-mission-input-field";

/** 연 순간 키보드를 올립니다 — 테스트 환경 · 요소 없음이면 조용히 무동작(부가 동작). */
function focusInput(): void {
  "background only";
  try {
    lynx.createSelectorQuery().select(`#${INPUT_ELEMENT_ID}`).invoke({ method: "focus" }).exec();
  } catch {
    // 초점을 주지 못해도 칸을 누르면 키보드가 올라옵니다.
  }
}

/**
 * 「글로 쓰기 모드」입니다(안 A ⑫ — Type · Use this · Edit을 눌렀을 때만). 장면 아래에 마이크(말하기로 돌아가기) · 글 칸 · 보내기
 * 한 줄과, 그 위 오른쪽에 작은 Hint 알약이 섭니다. 키보드가 올라오면 그 높이만큼 아래를 비웁니다(#705 입력 칸 그대로).
 */
export function MissionComposer({
  enabled,
  hintsLeft,
  canHint,
  initialText,
  bottomInset,
  onSend,
  onHint,
  onSpeak,
}: MissionComposerProps): ReactNode {
  const copy = useMissionCopy();
  const [text, setText] = useState(initialText);
  const [epoch, setEpoch] = useState(0);
  const [keyboard, setKeyboard] = useState(0);
  useEffect(() => {
    focusInput();
  }, []);

  const canSend = enabled && text.trim() !== "";
  const send = () => {
    "background only";
    if (!canSend) return;
    onSend(text);
    setText("");
    setEpoch((value) => value + 1);
  };
  const hintEnabled = canHint && enabled;

  return (
    <view
      className="mission-composer"
      data-testid={ids.composer}
      style={{ paddingBottom: `${String(Math.max(bottomInset, keyboard))}px` }}
    >
      <view className="mission-composer-tools">
        <text
          className={`mission-composer-hint${hintEnabled ? "" : " mission-bar-disabled"}`}
          data-testid={ids.hintButton}
          data-enabled={hintEnabled ? "true" : "false"}
          accessibility-traits={hintEnabled ? "button" : "disabled"}
          accessibility-label={copy.scene.hintSpoken(hintsLeft)}
          bindtap={hintEnabled ? onHint : undefined}
        >
          {copy.hint(hintsLeft)}
        </text>
      </view>
      <view className="mission-composer-row">
        <view
          className="mission-composer-round mission-composer-back"
          data-testid={ids.speakInstead}
          accessibility-element={true}
          accessibility-traits="button"
          accessibility-label={copy.scene.speakInstead}
          bindtap={onSpeak}
        >
          <svg className="mission-composer-icon" content={mic} current-color={color.white} />
        </view>
        <view className="mission-composer-pill">
          <input
            key={epoch}
            id={INPUT_ELEMENT_ID}
            className="mission-composer-input"
            data-testid={ids.input}
            default-value={text}
            placeholder={copy.placeholder}
            confirm-type="send"
            accessibility-label={copy.placeholder}
            user-interaction-enabled={enabled}
            bindinput={(event: NativeInputEvent) => {
              "background only";
              setText(event.detail.value);
            }}
            bindconfirm={send}
            {...{
              bindkeyboardheightchange: (event: KeyboardEvent) => {
                "background only";
                const info = typeof SystemInfo === "undefined" ? undefined : SystemInfo;
                setKeyboard(phoneKeyboardHeightOf(event.detail.height, info));
              },
            }}
          />
        </view>
        <view
          className={`mission-composer-round${canSend ? "" : " mission-bar-disabled"}`}
          data-testid={ids.send}
          data-enabled={canSend ? "true" : "false"}
          accessibility-element={true}
          accessibility-traits={canSend ? "button" : "disabled"}
          accessibility-label={copy.send}
          bindtap={canSend ? send : undefined}
        >
          <svg className="mission-composer-icon" content={arrowUp} current-color={color.white} />
        </view>
      </view>
    </view>
  );
}
