// 진입 흐름의 언어 어휘 자리입니다. 순수 함수뿐입니다.
//
// 라벨 표는 export하지 않습니다 — 표를 내보내면 다음 사람이 직접 색인해 자기
// 답을 짓습니다(`session-options.ts` · `screens/notifications/notifications.ts` 선례).

// 2026-09-21 디자인 반영으로 목록이 English · Vietnamese · Spanish ·
// Japanese로 바뀌었고 2026-11-03 Indonesian이 더해졌습니다. 2026-11-04 스페인어 · 일본어까지 열어 다섯 모두 고를 수 있습니다(`isEntryLanguageAvailable`).
// 옛 목록(ko · en · ja · vi)을 대체합니다. 영어 라벨은 디자인 자리 글 「Intermediate English」가 #98에서 그대로
// 옮겨져 있던 것을 2026-11-29 「English」로 바로잡았습니다(QA F1-4).
export type EntryLanguage = "en" | "vi" | "id" | "es" | "ja" | "th" | "my" | "zh-TW";
export type EntryLanguageLabel =
  | "English"
  | "Vietnamese"
  | "Indonesian"
  | "Spanish"
  | "Japanese"
  | "Thai · ภาษาไทย"
  | "Burmese · မြန်မာ"
  | "Traditional Chinese · 繁體中文";

// 목록의 렌더 순서입니다. 2026-11-24 대만 중국어(번체, zh-TW)를 끝에 더했습니다(ADR-0185). 2026-11-18 태국어 · 미얀마어를 끝에 더했고(ADR-0158), 2026-11-20부터 두 언어도 화면 문구 표가 있습니다(ADR-0158 개정).
export const entryLanguages: readonly EntryLanguage[] = [
  "en",
  "vi",
  "id",
  "es",
  "ja",
  "th",
  "my",
  "zh-TW",
];

// `entryLanguages[0]`과 같은 값이어야 한다는 성질을 unit이 단언합니다 — 리터럴이
// 아니라 「목록의 첫 항목」이라는 성질입니다.
export const initialEntryLanguage: EntryLanguage = "en";

// `default` 없는 switch입니다 — 언어가 늘면 TS2366으로 섭니다.
export function entryLanguageLabel(language: EntryLanguage): EntryLanguageLabel {
  switch (language) {
    case "en": {
      return "English";
    }
    case "vi": {
      return "Vietnamese";
    }
    case "id": {
      return "Indonesian";
    }
    case "es": {
      return "Spanish";
    }
    case "ja": {
      return "Japanese";
    }
    case "th": {
      return "Thai · ภาษาไทย";
    }
    case "my": {
      return "Burmese · မြန်မာ";
    }
    case "zh-TW": {
      return "Traditional Chinese · 繁體中文";
    }
  }
}

// 지금 고를 수 있는 언어인가입니다. 영어 · 베트남어(ADR-0091 D4) · 인도네시아어(ADR-0093) · 스페인어(ADR-0097) ·
// 일본어(ADR-0098) · 태국어 · 미얀마어(ADR-0158) · 대만 중국어(ADR-0185) 모두 열려 있습니다. 목록에 고를 수 없는 언어를 다시 둘 때를 위해 판정은 남깁니다.
export function isEntryLanguageAvailable(language: EntryLanguage): boolean {
  switch (language) {
    case "en":
    case "vi":
    case "id":
    case "es":
    case "ja":
    case "th":
    case "my":
    case "zh-TW": {
      return true;
    }
  }
}
