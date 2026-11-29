// 저절로 열린 답장 보기 판의 첫 탭 막기입니다(QA I2-7). 순수.
// 학습 키보드로 보낸 뒤 키보드가 열린 채 답이 오면, 보기 판이 같은 자리 · 같은 높이로 키보드를 바꿔 끼웁니다(ADR-0137 자동 판).
// 다음 글자를 치던 손가락이 그 자리의 보기를 누르면 확인 없이 보내졌습니다 — 판이 선 직후의 탭은 보내기로 받지 않습니다.
// 보기를 누르면 바로 보내는 것(2026-11-17 사용자 결정)과 직접 연 판(전구)은 그대로입니다.

/** 저절로 선 판이 탭을 받기 시작하기까지의 시간(ms) — 바뀐 화면을 보고 보기를 고르기까지 걸리는 시간보다 짧게 잡습니다. */
export const AUTO_IDEAS_TAP_GUARD_MS = 700;

export function ideaTapAllowed(input: {
  /** 저절로 열린 판인가. */
  readonly guard: boolean;
  /** 판이 선 시각(ms) — 아직 모르면 null. */
  readonly shownAt: number | null;
  readonly now: number;
}): boolean {
  if (!input.guard) return true;
  if (input.shownAt === null) return false;
  return input.now - input.shownAt >= AUTO_IDEAS_TAP_GUARD_MS;
}
