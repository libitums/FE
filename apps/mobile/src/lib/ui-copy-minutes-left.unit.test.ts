import { expect, test } from "vitest";

import { uiCopyFor } from "./ui-copy";

// `unit` 계층(WH-U10, ADR-0186 개정 5): 첫날 무제한이 1시간이 되어 남은 시간 판은 분 단위다 — 여덟 언어 모두 자기 말로,
// 영어 · 스페인어는 1분 단수, 「0」은 나오지 않는다(판이 올림).

const expected = {
  en: ["43 minutes left", "1 minute left", "43 of 60 minutes"],
  es: ["Quedan 43 minutos", "Queda 1 minuto", "43 de 60 minutos"],
  id: ["43 menit lagi", "1 menit lagi", "43 dari 60 menit"],
  ja: ["残り43分", "残り1分", "60分中43分"],
  my: ["43 မိနစ် ကျန်", "1 မိနစ် ကျန်", "43/60 မိနစ်"],
  th: ["เหลือ 43 นาที", "เหลือ 1 นาที", "43/60 นาที"],
  vi: ["Còn 43 phút", "Còn 1 phút", "43/60 phút"],
  "zh-TW": ["剩下43分鐘", "剩下1分鐘", "剩下43分鐘，共60分鐘"],
} as const;

test.each(Object.entries(expected))(
  "WH-U10 %s — 남은 분 · 단수 · N of 60",
  (language, [many, one, of]) => {
    const m = uiCopyFor(language as keyof typeof expected).tickets.unlimitedModal;
    expect(m.minutesLeft(43)).toBe(many);
    expect(m.minutesLeft(1)).toBe(one);
    expect(m.minuteProgress(43, 60)).toBe(of);
  },
);
