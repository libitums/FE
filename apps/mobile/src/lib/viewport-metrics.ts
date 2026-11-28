// 호스트가 globalProps로 보내는 글자 배율 · 화면 폭을 읽는 순수 함수입니다.
// 읽는 꼴은 `safe-area.ts` · `reduced-motion.ts`와 같습니다 — 모양이 틀리면 `null`이고 던지지 않습니다.

// `Reflect.get`을 쓰지 않습니다 — Android 메인 스레드의 globalProps에서 `not an object`를 던집니다(`app-version.ts`).
function positiveNumberAt(globalProps: unknown, key: string): number | null {
  if (typeof globalProps !== "object" || globalProps === null) return null;
  const value = (globalProps as Record<string, unknown>)[key];
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : null;
}

/** 호스트 globalProps의 `fontScale`. 유한한 양수가 아니면 `null`. 던지지 않는다. */
export function fontScaleFrom(globalProps: unknown): number | null {
  return positiveNumberAt(globalProps, "fontScale");
}

/** 호스트 globalProps의 `viewportWidth`. 유한한 양수가 아니면 `null`. 던지지 않는다. */
export function viewportWidthFrom(globalProps: unknown): number | null {
  return positiveNumberAt(globalProps, "viewportWidth");
}

/**
 * 이 배율부터 큰 글자 배치(옆으로 늘어선 것을 접어 아래로 쌓기)를 씁니다. Android 시스템 글꼴의 1.5 · 1.8 · 2.0단과
 * iOS 접근성 크기(AX1 약 1.65부터 — 호스트가 2.0에서 멈춤, ADR-0020 정정 기록 2026-11-28)가 여기 듭니다.
 */
export const largeTextFontScale = 1.5;

/** 큰 글자 배치를 쓰는가. 배율을 모르면(`null`) 쓰지 않습니다. */
export function isLargeText(fontScale: number | null): boolean {
  return fontScale !== null && fontScale >= largeTextFontScale;
}
