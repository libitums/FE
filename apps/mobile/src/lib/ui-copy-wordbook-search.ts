// My words 검색 칸 · 예문 듣기 문구(ADR-0214 D4)입니다 — 더보기 문구 파일들이 300줄 가까이라 여덟 언어를 이 한 곳에 두고 각 언어
// 표가 `...wordbookExtraCopy.<언어>`로 꽂습니다.

import type { MoreCopy, WordbookSearchCopy } from "./ui-copy-more.contract";

type SearchLanguage = "en" | "es" | "id" | "ja" | "vi" | "th" | "my" | "zh-TW";

const wordbookSearchCopy: Readonly<Record<SearchLanguage, WordbookSearchCopy>> = {
  en: { placeholder: "Search words", clear: "Clear search", noMatch: "No matching words" },
  es: {
    placeholder: "Buscar palabras",
    clear: "Borrar búsqueda",
    noMatch: "No hay palabras que coincidan",
  },
  id: { placeholder: "Cari kata", clear: "Hapus pencarian", noMatch: "Tidak ada kata yang cocok" },
  ja: { placeholder: "単語を検索", clear: "検索をクリア", noMatch: "一致する単語はありません" },
  vi: { placeholder: "Tìm từ", clear: "Xóa tìm kiếm", noMatch: "Không có từ nào phù hợp" },
  th: { placeholder: "ค้นหาคำ", clear: "ล้างการค้นหา", noMatch: "ไม่พบคำที่ตรงกัน" },
  my: {
    placeholder: "စကားလုံး ရှာရန်",
    clear: "ရှာထားတာ ဖျက်ရန်",
    noMatch: "ကိုက်ညီတဲ့ စကားလုံး မရှိပါ",
  },
  "zh-TW": { placeholder: "搜尋單字", clear: "清除搜尋", noMatch: "沒有符合的單字" },
};

/** 단어 자세히 예문 옆 스피커 「Play example」(ADR-0214 D4, 사용자 채택 2026-11-29). */
const playExampleCopy: Readonly<Record<SearchLanguage, string>> = {
  en: "Play example",
  es: "Reproducir ejemplo",
  id: "Putar contoh kalimat",
  ja: "例文を再生",
  vi: "Phát câu ví dụ",
  th: "เล่นประโยคตัวอย่าง",
  my: "ဥပမာဝါကျ ဖွင့်ရန်",
  "zh-TW": "播放例句",
};

type WordbookExtraCopy = Pick<MoreCopy["wordbook"], "search" | "playExample">;

function extraOf(language: SearchLanguage): WordbookExtraCopy {
  return { search: wordbookSearchCopy[language], playExample: playExampleCopy[language] };
}

export const wordbookExtraCopy: Readonly<Record<SearchLanguage, WordbookExtraCopy>> = {
  en: extraOf("en"),
  es: extraOf("es"),
  id: extraOf("id"),
  ja: extraOf("ja"),
  vi: extraOf("vi"),
  th: extraOf("th"),
  my: extraOf("my"),
  "zh-TW": extraOf("zh-TW"),
};
