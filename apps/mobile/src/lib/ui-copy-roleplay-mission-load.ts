// 롤플레이 미션 route의 「불러오기 실패」 문구(2026-11-30, 서버 출처) — 미션 칸을 읽지 못했을 때 목록으로 말없이 돌아가던 것을
// 까닭 · 다시 시도로 바꿨습니다. 단추는 리포트의 「다시 시도」 · 「목록으로」 문구를 그대로 씁니다. 영어 밖은 번역 초안(원어민 검수 필요).

import type { UiLanguage } from "./ui-copy.contract";

export type MissionLoadCopy = { readonly title: string; readonly body: string };

export const missionLoadCopy: Readonly<Record<UiLanguage, MissionLoadCopy>> = {
  en: { title: "Couldn't open this mission", body: "Check your connection and try again." },
  es: {
    title: "No se pudo abrir esta misión",
    body: "Revisa tu conexión e inténtalo de nuevo.",
  },
  ja: { title: "ミッションを開けませんでした", body: "接続を確認して、もう一度お試しください。" },
  id: { title: "Misi ini tidak bisa dibuka", body: "Periksa koneksimu, lalu coba lagi." },
  vi: { title: "Không mở được nhiệm vụ này", body: "Hãy kiểm tra kết nối rồi thử lại." },
  th: { title: "เปิดภารกิจนี้ไม่ได้", body: "ตรวจสอบการเชื่อมต่อ แล้วลองอีกครั้ง" },
  my: {
    title: "ဤမစ်ရှင်ကို ဖွင့်၍မရပါ",
    body: "အင်တာနက်ချိတ်ဆက်မှုကို စစ်ဆေးပြီး ထပ်စမ်းကြည့်ပါ။",
  },
  "zh-TW": { title: "無法開啟這個任務", body: "請檢查網路連線後再試一次。" },
};
