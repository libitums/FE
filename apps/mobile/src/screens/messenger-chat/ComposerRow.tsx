import type { ReactNode } from "@lynx-js/react";
import { useState } from "@lynx-js/react";

import arrowUp from "@libitums/icons/lynx/arrow-up";
import light from "@libitums/icons/lynx/light";
import { color } from "@libitums/design-tokens";
import { resolveReducedMotion, useMotion } from "@libitums/ui-lynx/motion";

import { useUiCopy } from "../../lib/ui-copy";
import { PHONE_INPUT_ELEMENT_ID } from "./chat-input-id";
import { CHAT_PLACEHOLDERS } from "./chat-placeholders";
import type { ChatRoomState } from "./chat-room-state";
import { SLOP_BULB, SLOP_ROUND } from "./hit-slop";
import { phoneKeyboardHeightOf, type PhoneFocus } from "./keyboard-height";
import { messengerChatTestIds as ids } from "./messenger-chat.contract";
import { CoinSendButton } from "./ChatTurns";
import type { SendCost } from "./chat-turns.contract";

import "./messenger-chat.css";

export type IdeasBulbButtonProps = {
  readonly disabled: boolean;
  /** 보기 패널이 열려 있으면 면이 짙어집니다. */
  readonly open?: boolean;
  readonly onTap: () => void;
};
export type SendButtonProps = { readonly enabled: boolean; readonly onTap: () => void };
export type ComposerFieldProps = {
  readonly state: ChatRoomState;
  readonly onPhoneInput: (value: string) => void;
  readonly onPhoneFocus: (focus: PhoneFocus) => void;
  readonly onConfirm: () => void;
  /** 키보드가 닫혀 있거나 답장 보기 판이 열려 있을 때 입력 칸을 누르면 키보드를 엽니다. */
  readonly onOpenKeyboard: () => void;
  /** 휴대폰 키보드가 올라오거나 높이가 바뀌면 그 높이(pt/dp)를 알립니다. 내려가면 0입니다. */
  readonly onPhoneKeyboardHeight?: (height: number) => void;
  /** 첫 인사를 기다리는 동안 잠긴 칸의 글(ADR-0139 개정 2026-11-27) — 있으면 키보드를 열지 않고 이 글을 보이고 읽습니다. */
  readonly locked?: string | null;
};
export type ComposerRowProps = ComposerFieldProps & {
  readonly ideasDisabled: boolean;
  readonly sendEnabled: boolean;
  /** free면 화살표 보내기, coin이면 엽전 가격이 붙은 보내기(T4). */
  readonly sendCost: SendCost;
  readonly onIdeas: () => void;
  readonly onSend: () => void;
};

type NativeInputEvent = { readonly detail: { readonly value: string } };

// 입력 줄 — 입력 칸(왼쪽 안에 전구)과 보내기. 칸 안은 학습 키보드 · 보기 모드의 글 표시와 늘 마운트된 <input>이 겹칩니다.
export function ComposerRow({
  state,
  ideasDisabled,
  sendEnabled,
  sendCost,
  onIdeas,
  onSend,
  onPhoneInput,
  onPhoneFocus,
  onConfirm,
  onOpenKeyboard,
  onPhoneKeyboardHeight,
  locked = null,
}: ComposerRowProps): ReactNode {
  const phoneFocused = state.keyboard === "phone" && state.phoneFocus === "focused";
  return (
    <view className="messenger-chat-composer" data-testid={ids.composer}>
      <view
        className={
          phoneFocused
            ? "messenger-chat-composer-pill messenger-chat-composer-pill-focused"
            : "messenger-chat-composer-pill"
        }
        data-focused={phoneFocused ? "true" : "false"}
      >
        <IdeasBulbButton
          disabled={ideasDisabled}
          open={state.slot.kind === "ideas"}
          onTap={onIdeas}
        />
        <ComposerField
          state={state}
          onPhoneInput={onPhoneInput}
          onPhoneFocus={onPhoneFocus}
          onConfirm={onConfirm}
          onOpenKeyboard={onOpenKeyboard}
          onPhoneKeyboardHeight={onPhoneKeyboardHeight}
          locked={locked}
        />
      </view>
      {sendCost.kind === "coin" ? (
        <CoinSendButton
          price={sendCost.price}
          enabled={sendEnabled}
          short={sendCost.short}
          onTap={onSend}
        />
      ) : (
        <SendButton enabled={sendEnabled} onTap={onSend} />
      )}
    </view>
  );
}

export function IdeasBulbButton({ disabled, open, onTap }: IdeasBulbButtonProps): ReactNode {
  const copy = useUiCopy().messengerChat.composer;
  const classes = ["messenger-chat-bulb"];
  if (open === true) classes.push("messenger-chat-bulb-open");
  if (disabled) classes.push("messenger-chat-bulb-disabled");
  return (
    <view
      className={classes.join(" ")}
      id={ids.ideasButton}
      data-testid={ids.ideasButton}
      data-open={open === true ? "true" : "false"}
      data-disabled={disabled ? "true" : "false"}
      hit-slop={SLOP_BULB}
      accessibility-element={true}
      accessibility-traits={disabled ? "disabled" : "button"}
      accessibility-label={open === true ? copy.ideasOpen : copy.ideas}
      bindtap={
        disabled
          ? undefined
          : () => {
              "background only";
              onTap();
            }
      }
    >
      <svg
        className="messenger-chat-icon-xs"
        content={light}
        current-color={color.fg["neutral-muted"]}
      />
    </view>
  );
}

// 입력 칸 — 학습 키보드 · 보기 모드에서는 글 표시가 보이고 <input>은 투명 · 터치 없음 · 낭독 숨김(숨은 입력),
// 휴대폰 키보드 모드에서는 <input>이 보이고 글 표시가 빠집니다. <input>은 늘 마운트되어 있어 초점을 바로 줄 수 있습니다.
// 휴대폰 밖에서 글이 바뀌면(epoch) <input>을 default-value로 다시 마운트해 넣습니다.
export function ComposerField({
  state,
  onPhoneInput,
  onPhoneFocus,
  onConfirm,
  onOpenKeyboard,
  onPhoneKeyboardHeight,
  locked = null,
}: ComposerFieldProps): ReactNode {
  const copy = useUiCopy().messengerChat.composer;
  const phoneActive = state.keyboard === "phone" && state.slot.kind === "keyboard";
  const empty = state.text === "";
  const hint = locked ?? copy.placeholder;
  const caret = <view className="messenger-chat-caret" accessibility-elements-hidden={true} />;
  // 실제 키보드 높이(툴바 · 추천 줄 포함)로 자리를 맞춥니다. `keyboardheightchange`는 @lynx-js/types의 input 속성에 없어
  // ui-lynx TextField처럼 펼침으로 겁니다.
  const keyboardProps =
    onPhoneKeyboardHeight === undefined
      ? {}
      : {
          bindkeyboardheightchange: (event: { readonly detail: { readonly height?: unknown } }) => {
            "background only";
            const info = typeof SystemInfo === "undefined" ? undefined : SystemInfo;
            onPhoneKeyboardHeight(phoneKeyboardHeightOf(event.detail.height, info));
          },
        };
  return (
    <view
      className="messenger-chat-field"
      data-testid={ids.field}
      data-keyboard={state.keyboard}
      data-locked={locked === null ? "false" : "true"}
      // 키보드 자리가 닫혔거나 답장 보기 판이 열렸을 때 칸을 누르면 키보드를 엽니다 — 판이면 접고 엽니다(QA I2-7).
      bindtap={
        state.slot.kind !== "keyboard" && locked === null
          ? () => {
              "background only";
              onOpenKeyboard();
            }
          : undefined
      }
    >
      <view
        className={`messenger-chat-display${phoneActive ? " messenger-chat-display-off" : ""}`}
        data-testid={ids.display}
        accessibility-element={!phoneActive}
        accessibility-label={hint}
        accessibility-traits={locked === null ? undefined : "disabled"}
        accessibility-value={empty ? undefined : state.text}
      >
        {empty && locked === null ? caret : null}
        <text
          className={`messenger-chat-display-text${empty ? " messenger-chat-display-placeholder" : ""}`}
          accessibility-element={false}
        >
          {empty ? hint : state.text}
        </text>
        {empty ? null : caret}
      </view>
      <input
        key={state.inputEpoch}
        id={PHONE_INPUT_ELEMENT_ID}
        className={`messenger-chat-phone-input${phoneActive ? "" : " messenger-chat-phone-input-off"}`}
        data-testid={ids.input}
        default-value={state.text}
        placeholder={copy.placeholder}
        maxlength={CHAT_PLACEHOLDERS.messageMaxLength}
        confirm-type="send"
        confirm-enter={true}
        accessibility-element={phoneActive}
        accessibility-label={copy.placeholder}
        accessibility-elements-hidden={phoneActive ? undefined : true}
        user-interaction-enabled={phoneActive}
        // Android는 꺼진 칸도 누르면 초점을 받아 휴대폰 키보드를 띄웠습니다(기기 확인) — 잠긴 동안은 입력 자체를 끕니다.
        disabled={locked !== null}
        bindinput={(event: NativeInputEvent) => {
          "background only";
          onPhoneInput(event.detail.value);
        }}
        bindfocus={() => {
          "background only";
          onPhoneFocus("focused");
        }}
        bindblur={() => {
          "background only";
          onPhoneFocus("blurred");
        }}
        bindconfirm={() => {
          "background only";
          onConfirm();
        }}
        {...keyboardProps}
      />
    </view>
  );
}

export function SendButton({ enabled, onTap }: SendButtonProps): ReactNode {
  const copy = useUiCopy().messengerChat.composer;
  const reduced = resolveReducedMotion(undefined, useMotion());
  // 누를 때마다 바뀌는 수 — 홀짝으로 같은 움직임의 두 클래스를 번갈아 붙여 연달아 눌러도 다시 돕니다.
  const [bumps, setBumps] = useState(0);
  const bump = bumps === 0 || reduced ? "" : ` messenger-chat-send-bump-${bumps % 2}`;
  return (
    <view
      className={
        (enabled ? "messenger-chat-send" : "messenger-chat-send messenger-chat-send-disabled") +
        bump
      }
      id={ids.send}
      data-testid={ids.send}
      data-enabled={enabled ? "true" : "false"}
      hit-slop={SLOP_ROUND}
      accessibility-element={true}
      accessibility-traits={enabled ? "button" : "disabled"}
      accessibility-label={copy.send}
      bindtap={
        enabled
          ? () => {
              "background only";
              setBumps((n) => n + 1);
              onTap();
            }
          : undefined
      }
    >
      <svg
        className="messenger-chat-icon-sm"
        content={arrowUp}
        current-color={enabled ? color.white : color.fg["neutral-subtlest"]}
      />
    </view>
  );
}
