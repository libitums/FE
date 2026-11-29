// 보상 모달 문구(처음은 가입 보상 ADR-0174 — 카드 · 가입 창 문구는 2026-11-29 걷어냄) — 여덟 언어를 한 파일에 두고 각 언어 표가 자기 몫을 꽂습니다
// (`ui-copy-streak-reward.ts`와 같은 방식). 엽전은 영어 표만 「Yeopjeon」, 번역 표의 수 · 단위는 코인 번역어(ADR-0116 2026-11-29 개정).

import type { EntryLanguage } from "./entry-language";
import { clock12, clock24, clock24Padded, type WelcomeGiftEnd } from "./welcome-gift-time";

export type SignupRewardCopy = {
  /** 첫날 무제한 시작 안내(ADR-0186 개정 5)의 위 알약 — `WELCOME GIFT`. */
  readonly tag: string;
  /** 금액 줄의 낭독 — `+100 Yeopjeon`. */
  readonly amountSpoken: (amount: number) => string;
  /** 엽전 보상(푸시 보상)의 보조문. */
  readonly bodyNew: string;
  readonly gotIt: string;
  /** 푸시 캠페인 보상 모달(ADR-0175) — 위 알약 · 제목. */
  readonly pushTag: string;
  readonly pushTitle: string;
  /** 무제한 티켓 보상의 금액 줄 — `24h` · `1h`. */
  readonly hoursShort: (hours: number) => string;
  /** 시작 안내 보조문 — 첫날 무제한이 끝나는 기기 시각(오늘 · 내일 + 시:분, 언어별 시계 관례). */
  readonly unlimitedUntil: (end: WelcomeGiftEnd) => string;
  /** Chat Plus 첫 구독 보너스 모달(ADR-0196) — 위 알약 · 제목(요금제 이름은 모든 언어에서 영어) · 보조문. */
  readonly subscriberTag: string;
  readonly subscriberTitle: string;
  readonly subscriberBody: string;
};

const en: SignupRewardCopy = {
  tag: "WELCOME GIFT",
  amountSpoken: (amount) => `+${amount} Yeopjeon`,
  bodyNew: "Use Yeopjeon to chat with the friends you meet.",
  gotIt: "Got it",
  pushTag: "GIFT",
  pushTitle: "Your gift is here!",
  unlimitedUntil: (end) => {
    const clock = clock12(end.hours, end.minutes);
    const day = end.day === "today" ? "today" : "tomorrow";
    return `Every lesson is free until ${day}, ${clock.hour}:${clock.minutes} ${clock.pm ? "PM" : "AM"}.`;
  },
  hoursShort: (hours) => `${hours}h`,
  subscriberTag: "SUBSCRIBER GIFT",
  subscriberTitle: "Welcome to Chat Plus!",
  subscriberBody: "A one-time thank-you for subscribing. Use Yeopjeon to chat with your friends.",
};

const es: SignupRewardCopy = {
  tag: "REGALO DE BIENVENIDA",
  amountSpoken: (amount) => `+${amount} monedas`,
  bodyNew: "Usa las monedas para chatear con los amigos que conozcas.",
  gotIt: "Entendido",
  pushTag: "REGALO",
  pushTitle: "¡Aquí está tu regalo!",
  // 24시간 표기, 1시만 「a la」.
  unlimitedUntil: (end) =>
    `Todas las lecciones son gratis hasta ${end.day === "today" ? "hoy" : "mañana"} ${end.hours === 1 ? "a la" : "a las"} ${clock24(end.hours, end.minutes)}.`,
  hoursShort: (hours) => `${hours} h`,
  subscriberTag: "REGALO PARA SUSCRIPTORES",
  subscriberTitle: "¡Te damos la bienvenida a Chat Plus!",
  subscriberBody: "Un regalo único por suscribirte. Usa las monedas para chatear con tus amigos.",
};

const id: SignupRewardCopy = {
  tag: "HADIAH SELAMAT DATANG",
  amountSpoken: (amount) => `+${amount} koin`,
  bodyNew: "Pakai koin untuk mengobrol dengan teman yang kamu temui.",
  gotIt: "Mengerti",
  pushTag: "HADIAH",
  pushTitle: "Hadiahmu sudah datang!",
  // 24시간 · 점 구분 · 두 자리 시(`pukul 09.05`).
  unlimitedUntil: (end) =>
    `Semua pelajaran gratis sampai ${end.day === "today" ? "hari ini" : "besok"} pukul ${clock24Padded(end.hours, end.minutes, ".")}.`,
  hoursShort: (hours) => `${hours} jam`,
  subscriberTag: "HADIAH PELANGGAN",
  subscriberTitle: "Selamat datang di Chat Plus!",
  subscriberBody:
    "Hadiah sekali sebagai terima kasih karena sudah berlangganan. Pakai koin untuk mengobrol dengan teman-temanmu.",
};

const ja: SignupRewardCopy = {
  tag: "ウェルカムギフト",
  amountSpoken: (amount) => `コイン+${amount}枚`,
  bodyNew: "コインを使って、出会った友だちとチャットしましょう。",
  gotIt: "わかりました",
  pushTag: "ギフト",
  pushTitle: "ギフトが届きました！",
  unlimitedUntil: (end) =>
    `${end.day === "today" ? "今日" : "明日"}${clock24(end.hours, end.minutes)}まで、すべてのレッスンが無料です。`,
  hoursShort: (hours) => `${hours}時間`,
  subscriberTag: "サブスク特典",
  subscriberTitle: "Chat Plusへようこそ！",
  subscriberBody:
    "ご登録ありがとうございます。一度だけの特典です。コインを使って友だちとチャットしましょう。",
};

const vi: SignupRewardCopy = {
  tag: "QUÀ CHÀO MỪNG",
  amountSpoken: (amount) => `+${amount} xu`,
  bodyNew: "Dùng xu để trò chuyện với những người bạn đã gặp.",
  gotIt: "Đã hiểu",
  pushTag: "QUÀ TẶNG",
  pushTitle: "Quà của bạn đây!",
  unlimitedUntil: (end) =>
    `Mọi bài học đều miễn phí đến ${clock24(end.hours, end.minutes)} ${end.day === "today" ? "hôm nay" : "ngày mai"}.`,
  hoursShort: (hours) => `${hours} giờ`,
  subscriberTag: "QUÀ CHO NGƯỜI ĐĂNG KÝ",
  subscriberTitle: "Chào mừng bạn đến với Chat Plus!",
  subscriberBody: "Món quà một lần để cảm ơn bạn đã đăng ký. Dùng xu để trò chuyện với bạn bè nhé.",
};

const th: SignupRewardCopy = {
  tag: "ของขวัญต้อนรับ",
  amountSpoken: (amount) => `+${amount} เหรียญ`,
  bodyNew: "ใช้เหรียญแชทกับเพื่อนๆ ที่คุณได้พบ",
  gotIt: "เข้าใจแล้ว",
  pushTag: "ของขวัญ",
  pushTitle: "ของขวัญของคุณมาแล้ว!",
  unlimitedUntil: (end) =>
    `เรียนได้ฟรีทุกบทเรียนจนถึง${end.day === "today" ? "วันนี้" : "พรุ่งนี้"} เวลา ${clock24(end.hours, end.minutes)} น.`,
  hoursShort: (hours) => `${hours} ชม.`,
  subscriberTag: "ของขวัญสำหรับสมาชิก",
  subscriberTitle: "ยินดีต้อนรับสู่ Chat Plus!",
  subscriberBody: "ของขวัญครั้งเดียวเพื่อขอบคุณที่สมัครสมาชิก ใช้เหรียญแชทกับเพื่อนๆ ของคุณได้เลย",
};

const my: SignupRewardCopy = {
  tag: "ကြိုဆိုလက်ဆောင်",
  amountSpoken: (amount) => `+${amount} ဒင်္ဂါး`,
  bodyNew: "တွေ့ဆုံခဲ့သော သူငယ်ချင်းများနှင့် ချတ်ရန် ဒင်္ဂါး ကို အသုံးပြုပါ။",
  gotIt: "နားလည်ပြီ",
  pushTag: "လက်ဆောင်",
  pushTitle: "သင့်လက်ဆောင် ရောက်ပါပြီ!",
  // 줄 칸이 좁아 Android가 음절 가운데서 줄을 바꾸므로(기기 확인 2026-11-25) 「만난」을 빼고 한 줄에 서게 짧게.
  // 12시간 — 오전 「နံနက်」 · 오후 「ညနေ」를 시각 앞에.
  unlimitedUntil: (end) => {
    const clock = clock12(end.hours, end.minutes);
    const day = end.day === "today" ? "ယနေ့" : "မနက်ဖြန်";
    return `${day} ${clock.pm ? "ညနေ" : "နံနက်"} ${clock.hour}:${clock.minutes} အထိ သင်ခန်းစာအားလုံး အခမဲ့ဖြစ်ပါသည်။`;
  },
  hoursShort: (hours) => `${hours} နာရီ`,
  subscriberTag: "စာရင်းသွင်းသူ လက်ဆောင်",
  subscriberTitle: "Chat Plus မှ ကြိုဆိုပါတယ်!",
  subscriberBody:
    "စာရင်းသွင်းသည့်အတွက် ကျေးဇူးတင်သော တစ်ကြိမ်တည်း လက်ဆောင်ဖြစ်ပါသည်။ သူငယ်ချင်းများနှင့် ချတ်ရန် ဒင်္ဂါး ကို အသုံးပြုပါ။",
};

// 대만 중국어(번체) — 번역 초안, 원어민 검수 필요(ADR-0185).
const zhTw: SignupRewardCopy = {
  tag: "歡迎禮",
  amountSpoken: (amount) => `+${amount}枚錢幣`,
  bodyNew: "用錢幣和你認識的朋友聊天吧。",
  gotIt: "知道了",
  pushTag: "禮物",
  pushTitle: "你的禮物到了！",
  // 12시간 — 「上午 · 下午」를 시각 앞에.
  unlimitedUntil: (end) => {
    const clock = clock12(end.hours, end.minutes);
    const day = end.day === "today" ? "今天" : "明天";
    return `${day}${clock.pm ? "下午" : "上午"}${clock.hour}:${clock.minutes}前，所有課程都免費。`;
  },
  hoursShort: (hours) => `${hours}小時`,
  subscriberTag: "訂閱禮",
  subscriberTitle: "歡迎加入 Chat Plus！",
  subscriberBody: "感謝你訂閱，這份禮物只送一次。用錢幣和朋友聊天吧。",
};

export const signupRewardCopy: Readonly<Record<EntryLanguage, SignupRewardCopy>> = {
  en,
  es,
  id,
  ja,
  vi,
  th,
  my,
  "zh-TW": zhTw,
};
