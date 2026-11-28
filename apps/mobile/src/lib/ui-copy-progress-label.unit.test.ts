import { expect, test } from "vitest";

import type { EntryLanguage } from "./entry-language";
import { uiCopyFor } from "./ui-copy";

// `unit` 계층(QA F1-9): 세션 헤더 순번은 **활동 안의 문항 순번**입니다(`learningSessionHeader`). 「Lesson 3 / 3」처럼
// 레슨이라 적으면 지도의 「Lesson n」(유닛 순번)과 겹쳐 엉뚱한 번호로 읽힙니다. 8개 언어 모두 문항으로 셉니다 — 낭독
// (`headerQuestionOf`)과 같은 낱말입니다.

const expected: Record<EntryLanguage, string> = {
  en: "Question 3 / 3",
  es: "Pregunta 3 / 3",
  id: "Soal 3 / 3",
  ja: "問題 3 / 3",
  th: "ข้อ 3 จาก 3",
  my: "မေးခွန်း 3 / 3",
  "zh-TW": "第3題，共3題",
  vi: "Câu 3 / 3",
};

test.each(Object.entries(expected))("PL1. %s 세션 헤더 순번은 문항을 센다", (language, label) => {
  expect(uiCopyFor(language as EntryLanguage).learningShell.progressLabel(3, 3)).toBe(label);
});
