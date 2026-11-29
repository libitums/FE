// My words 검색 칸 문구(ADR-0214 D4)입니다 — 더보기 문구 파일들이 300줄 가까이라 여덟 언어를 이 한 곳에 두고 각 언어 표가 꽂습니다.

import type { WordbookSearchCopy } from "./ui-copy-more.contract";

type SearchLanguage = "en" | "es" | "id" | "ja" | "vi" | "th" | "my" | "zh-TW";

export const wordbookSearchCopy: Readonly<Record<SearchLanguage, WordbookSearchCopy>> = {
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
