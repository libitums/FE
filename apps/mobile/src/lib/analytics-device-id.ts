// 기기 분석 ID입니다(ADR-0086 D6 개정 2026-11-30) — 강제 업데이트 화면이 **저장된 사용자 ID가 없는 기기**(비회원 ·
// 로그인 전)를 실행마다 같은 사람으로 식별할 때만 씁니다. PostHog 익명 ID는 메모리에만 살아 실행마다 새것이라
// (ADR-0029 D8) 그 화면의 이벤트를 「같은 기기」로 묶을 수 없어서 저장소에 하나 둡니다.
// 계정과 무관한 기기 범위 값입니다 — 로그아웃 · 계정 삭제에도 지우지 않고, 서버 행도 없습니다.

import { getItem, setItem } from "./storage";

export const analyticsDeviceIdStorageKey = "libitum.analytics.device-id";

// 사용자 ID(Supabase UUID)와 섞이지 않게 앞에 `device-`를 붙입니다 — PostHog에서 기기 사람을 가려 볼 수 있습니다.
const DEVICE_ID_PATTERN =
  /^device-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

// UUID v4 모양입니다. Lynx에 `crypto.randomUUID`가 없어 난수로 짓습니다.
function randomUuidV4(random: () => number): string {
  let out = "";
  for (let i = 0; i < 32; i += 1) {
    let digit = Math.floor(random() * 16) % 16;
    if (i === 12) digit = 4;
    if (i === 16) digit = 8 + (digit % 4);
    out += digit.toString(16);
    if (i === 7 || i === 11 || i === 15 || i === 19) out += "-";
  }
  return out;
}

function readStoredId(): string | null {
  try {
    const raw = getItem(analyticsDeviceIdStorageKey);
    return raw !== null && DEVICE_ID_PATTERN.test(raw) ? raw : null;
  } catch {
    return null;
  }
}

/** 적힌 기기 분석 ID가 있으면 그것, 없거나 깨졌으면 새로 지어 적습니다. 던지지 않습니다 — 적지 못하면 이번 실행 값입니다. */
export function loadOrCreateAnalyticsDeviceId(random: () => number = Math.random): string {
  const stored = readStoredId();
  if (stored !== null) {
    return stored;
  }
  const created = `device-${randomUuidV4(random)}`;
  try {
    setItem(analyticsDeviceIdStorageKey, created);
  } catch {
    // 적지 못해도 이번 실행은 이 값으로 식별합니다.
  }
  return created;
}
