import type { ReactNode } from "@lynx-js/react";

export type ButtonVariant = "neutral" | "brand" | "outline" | "subtle" | "text";
export type ButtonSize = "s" | "m" | "l" | "xl";
export type ButtonWidth = "hug" | "fill";
export type IconPosition = "leading" | "trailing";

export type ButtonProps = {
  label: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  width?: ButtonWidth;
  disabled?: boolean;
  loading?: boolean;
  icon?: string;
  iconPosition?: IconPosition;
  bindtap?: () => void;
  /**
   * surface 안, 라벨 · 아이콘 아래에 깔리는 층(예: 진행 채움). surface 모양으로 잘리고 접근성 트리 밖입니다.
   * 층의 모양 · 움직임은 소비자가 정합니다.
   */
  underlay?: ReactNode;
};

export type ButtonContract = {
  className: string;
  traits: "button" | "disabled";
  /** loading이면 "hidden" — 라벨 · 아이콘을 흐름에 둔 채 보이지 않게 한다(폭 · 높이 유지). */
  contentVisibility: "visible" | "hidden";
};

import { color } from "@libitums/design-tokens";

import { motionClassName, type Motion } from "../motion/motion.contract";

export function getButtonContract(
  props: ButtonProps,
  contextMotion: Motion = "standard",
): ButtonContract {
  const variant = props.variant ?? "neutral";
  const size = props.size ?? "m";
  const width = props.width ?? "hug";
  return {
    className: [
      "ui-lynx-button",
      `ui-lynx-button-${variant}`,
      `ui-lynx-button-${size}`,
      `ui-lynx-button-${width}`,
      props.disabled ? "ui-lynx-button-disabled" : undefined,
      props.loading ? "ui-lynx-button-loading" : undefined,
      props.underlay === undefined ? undefined : "ui-lynx-button-underlaid",
      motionClassName("ui-lynx-button", contextMotion),
    ]
      .filter((value): value is string => value !== undefined)
      .join(" "),
    traits: props.disabled ? "disabled" : "button",
    contentVisibility: props.loading ? "hidden" : "visible",
  };
}
/** reduced에서 neutral · brand만 눌림 막을 갖습니다. 나머지 variant는 눌림 때 색이 바뀝니다. */
export function hasPressedShade(variant: ButtonVariant | undefined, motion: Motion): boolean {
  return (
    motion === "reduced" && (variant === undefined || variant === "neutral" || variant === "brand")
  );
}

export function getButtonIconColor(props: ButtonProps): string {
  if (props.disabled)
    return props.variant === "subtle" || props.variant === "text"
      ? color.gray[300]
      : color.fg.disabled;
  switch (props.variant ?? "neutral") {
    case "neutral":
      return color.gray[50];
    case "brand":
      return color.white;
    case "outline":
    case "subtle":
      return color.fg["neutral-muted"];
    case "text":
      return color.fg.brand;
  }
}
