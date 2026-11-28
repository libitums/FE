import { useGlobalProps } from "@lynx-js/react";

import { fontScaleFrom, isLargeText } from "./viewport-metrics";

/** 호스트가 보낸 글자 배율로 큰 글자 배치를 쓰는가를 냅니다(`isLargeText`). 배율을 모르면 거짓입니다. */
export function useLargeText(): boolean {
  return isLargeText(fontScaleFrom(useGlobalProps()));
}
