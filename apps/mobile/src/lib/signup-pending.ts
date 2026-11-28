// 가입 흐름 진행 표식입니다(QA F1-1). 새 회원이 ① 이름에 들어설 때 그 계정 id를 적고, ④ 출생 연도를 저장하면(필수 프로필이 다
// 참) 지웁니다 — 다시 켰을 때 ③ 언어 선택 · ④ 출생 연도를 건너뛰고 맵으로 가지 않게 합니다. 값은 계정 id 하나뿐입니다. 읽기 · 쓰기는
// 저장소 예외를 삼킵니다(읽기 실패 = 없음).

import { getItem, removeItem, setItem } from "./storage";

export const signupPendingKey = "libitum.entry.signup-pending";

export function readSignupPending(): string | null {
  "background only";
  try {
    const value = getItem(signupPendingKey);
    return value === null || value === "" ? null : value;
  } catch {
    return null;
  }
}

export function markSignupPending(userId: string): void {
  "background only";
  try {
    setItem(signupPendingKey, userId);
  } catch {
    // 적지 못하면 이번 가입만 표식 없이 갑니다 — 이름 · 나라 판정은 서버로도 섭니다.
  }
}

export function clearSignupPending(): void {
  "background only";
  try {
    removeItem(signupPendingKey);
  } catch {
    // 지우기 실패는 다음 입장이 다시 지웁니다.
  }
}
