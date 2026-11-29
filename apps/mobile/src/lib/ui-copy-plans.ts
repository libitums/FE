// 요금제 문구(ADR-0144) — 설정 → Plans 화면 · 티켓 대화상자 카드 · 메신저 판 카드. 다섯 언어를 한 파일에 둡니다.
// 요금제 이름(Unlimited Tickets · Chat Plus · Premium)은 스토어 상품명과 같게 모든 언어에서 영어로 둡니다.
// 엽전은 영어 표만 「Yeopjeon」, 번역 표의 수 · 단위는 코인 번역어(ADR-0116 2026-11-29 개정). 혜택 숫자는 서버 표에서 오므로 문구는 함수입니다.

import { n } from "./ui-copy-en-plural";
import { planTermsCopy, type PlanTermsCopy } from "./ui-copy-plans-terms";
import { shopCopy, type ShopCopy } from "./ui-copy-shop";

export type PlanNameKey = "unlimited_tickets" | "chat_plus" | "premium";

export type PlansCopy = {
  readonly title: string;
  readonly subtitle: string;
  readonly names: Readonly<Record<PlanNameKey, string>>;
  readonly best: string;
  readonly perMonth: (price: string) => string;
  readonly perYear: (price: string) => string;
  /** 가격을 아직 못 읽었을 때(스토어 연결 전) 가격 자리. */
  readonly priceInStore: string;
  readonly monthly: string;
  readonly yearly: string;
  readonly periodLabel: string;
  /** 연간 할인 줄 — 고른 요금제의 월 ×12 대비 할인율(정수 %). 모르면 null(일반 문구). */
  readonly yearlyNote: (percent: number | null) => string;
  readonly benefit: {
    readonly unlimitedLessons: string;
    readonly freeMessages: (perDay: number) => string;
    readonly unlimitedChat: (fairUse: number | null) => string;
    readonly monthlyCoins: (coins: number) => string;
    readonly allCharacters: string;
  };
  readonly continueWith: (name: string) => string;
  readonly restore: string;
  /** 구매 · 복원을 아직 열 수 없을 때(결제 준비 중 — ADR-0144 추가 2026-11-17). */
  readonly unavailable: string;
  readonly loadFailed: string;
  readonly settingsRow: string;
  readonly settingsRowDescription: string;
  readonly goUnlimited: string;
  readonly compare: string;
  readonly selected: string;
  /** 구독 고지 · 지금 요금제 · 구독 관리(ADR-0144 2단계 후속). */
  readonly terms: PlanTermsCopy;
  /** 하나의 상점 · 구독 입구(ADR-0160). */
  readonly shop: ShopCopy;
};

export const plansCopy: Readonly<Record<"en" | "es" | "id" | "ja" | "vi", PlansCopy>> = {
  en: {
    title: "Plans",
    subtitle: "Learn and chat without limits",
    names: { unlimited_tickets: "Unlimited Tickets", chat_plus: "Chat Plus", premium: "Premium" },
    best: "BEST",
    perMonth: (price) => `${price} / month`,
    perYear: (price) => `${price} / year`,
    priceInStore: "Price shown in the store",
    monthly: "Monthly",
    yearly: "Yearly",
    periodLabel: "Billing period",
    yearlyNote: (percent) =>
      percent === null ? "Yearly: pay less per month" : `Yearly: save ${percent}%`,
    benefit: {
      unlimitedLessons: "Unlimited lessons, no waiting",
      freeMessages: (perDay) => `${n(perDay, "free message", "free messages")} a day`,
      unlimitedChat: (fairUse) =>
        fairUse === null ? "Unlimited chat" : `Unlimited chat (fair use ${fairUse} a day)`,
      monthlyCoins: (coins) => `+${coins} Yeopjeon every month`,
      allCharacters: "Chat with every character",
    },
    continueWith: (name) => `Continue with ${name}`,
    restore: "Restore purchases",
    unavailable: "Payments are coming soon — we'll let you know when they're ready.",
    loadFailed: "Couldn't load plans. Check your connection and try again.",
    settingsRow: "Plans",
    settingsRowDescription: "Unlimited Tickets · Chat Plus · Premium",
    goUnlimited: "Go unlimited",
    compare: "Compare plans",
    selected: "Selected",
    terms: planTermsCopy.en,
    shop: shopCopy.en,
  },
  es: {
    title: "Planes",
    subtitle: "Aprende y chatea sin límites",
    names: { unlimited_tickets: "Unlimited Tickets", chat_plus: "Chat Plus", premium: "Premium" },
    best: "MEJOR",
    perMonth: (price) => `${price} / mes`,
    perYear: (price) => `${price} / año`,
    priceInStore: "Precio en la tienda",
    monthly: "Mensual",
    yearly: "Anual",
    periodLabel: "Periodo de pago",
    yearlyNote: (percent) =>
      percent === null ? "Anual: pagas menos al mes" : `Anual: ahorra un ${percent}%`,
    benefit: {
      unlimitedLessons: "Lecciones ilimitadas, sin esperar",
      freeMessages: (perDay) =>
        perDay === 1 ? "1 mensaje gratis al día" : `${perDay} mensajes gratis al día`,
      unlimitedChat: (fairUse) =>
        fairUse === null ? "Chat ilimitado" : `Chat ilimitado (uso justo: ${fairUse} al día)`,
      monthlyCoins: (coins) => `+${coins} monedas cada mes`,
      allCharacters: "Chatea con todos los personajes",
    },
    continueWith: (name) => `Continuar con ${name}`,
    restore: "Restaurar compras",
    unavailable: "Los pagos llegarán pronto. Te avisaremos cuando estén listos.",
    loadFailed: "No se pudieron cargar los planes. Revisa tu conexión e inténtalo de nuevo.",
    settingsRow: "Planes",
    settingsRowDescription: "Unlimited Tickets · Chat Plus · Premium",
    goUnlimited: "Pasar a ilimitado",
    compare: "Comparar planes",
    selected: "Seleccionado",
    terms: planTermsCopy.es,
    shop: shopCopy.es,
  },
  id: {
    title: "Paket",
    subtitle: "Belajar dan ngobrol tanpa batas",
    names: { unlimited_tickets: "Unlimited Tickets", chat_plus: "Chat Plus", premium: "Premium" },
    best: "TERBAIK",
    perMonth: (price) => `${price} / bulan`,
    perYear: (price) => `${price} / tahun`,
    priceInStore: "Harga ada di toko",
    monthly: "Bulanan",
    yearly: "Tahunan",
    periodLabel: "Periode tagihan",
    yearlyNote: (percent) =>
      percent === null ? "Tahunan: lebih hemat per bulan" : `Tahunan: hemat ${percent}%`,
    benefit: {
      unlimitedLessons: "Pelajaran tanpa batas, tanpa menunggu",
      freeMessages: (perDay) => `${perDay} pesan gratis per hari`,
      unlimitedChat: (fairUse) =>
        fairUse === null
          ? "Chat tanpa batas"
          : `Chat tanpa batas (pemakaian wajar ${fairUse} per hari)`,
      monthlyCoins: (coins) => `+${coins} koin setiap bulan`,
      allCharacters: "Chat dengan semua karakter",
    },
    continueWith: (name) => `Lanjut dengan ${name}`,
    restore: "Pulihkan pembelian",
    unavailable: "Pembayaran segera hadir. Kami akan kabari kalau sudah siap.",
    loadFailed: "Paket tidak bisa dimuat. Periksa koneksimu lalu coba lagi.",
    settingsRow: "Paket",
    settingsRowDescription: "Unlimited Tickets · Chat Plus · Premium",
    goUnlimited: "Jadi tanpa batas",
    compare: "Bandingkan paket",
    selected: "Dipilih",
    terms: planTermsCopy.id,
    shop: shopCopy.id,
  },
  ja: {
    title: "プラン",
    subtitle: "学びもチャットも無制限に",
    names: { unlimited_tickets: "Unlimited Tickets", chat_plus: "Chat Plus", premium: "Premium" },
    best: "おすすめ",
    perMonth: (price) => `${price} / 月`,
    perYear: (price) => `${price} / 年`,
    priceInStore: "価格はストアで表示されます",
    monthly: "月払い",
    yearly: "年払い",
    periodLabel: "支払い期間",
    yearlyNote: (percent) =>
      percent === null ? "年払い：月あたりがお得" : `年払い：${percent}%お得`,
    benefit: {
      unlimitedLessons: "レッスン無制限、待ち時間なし",
      freeMessages: (perDay) => `1日${perDay}通まで無料`,
      unlimitedChat: (fairUse) =>
        fairUse === null ? "チャット無制限" : `チャット無制限（1日${fairUse}通まで）`,
      monthlyCoins: (coins) => `毎月コイン+${coins}枚`,
      allCharacters: "すべてのキャラクターとチャット",
    },
    continueWith: (name) => `${name}で続ける`,
    restore: "購入を復元",
    unavailable: "お支払いはもうすぐ始まります。準備ができたらお知らせします。",
    loadFailed: "プランを読み込めませんでした。接続を確認して、もう一度お試しください。",
    settingsRow: "プラン",
    settingsRowDescription: "Unlimited Tickets · Chat Plus · Premium",
    goUnlimited: "無制限にする",
    compare: "プランを比較",
    selected: "選択中",
    terms: planTermsCopy.ja,
    shop: shopCopy.ja,
  },
  vi: {
    title: "Gói",
    subtitle: "Học và trò chuyện không giới hạn",
    names: { unlimited_tickets: "Unlimited Tickets", chat_plus: "Chat Plus", premium: "Premium" },
    best: "TỐT NHẤT",
    perMonth: (price) => `${price} / tháng`,
    perYear: (price) => `${price} / năm`,
    priceInStore: "Giá hiển thị trong cửa hàng",
    monthly: "Hằng tháng",
    yearly: "Hằng năm",
    periodLabel: "Kỳ thanh toán",
    yearlyNote: (percent) =>
      percent === null ? "Hằng năm: rẻ hơn mỗi tháng" : `Hằng năm: tiết kiệm ${percent}%`,
    benefit: {
      unlimitedLessons: "Bài học không giới hạn, không phải chờ",
      freeMessages: (perDay) => `${perDay} tin nhắn miễn phí mỗi ngày`,
      unlimitedChat: (fairUse) =>
        fairUse === null
          ? "Trò chuyện không giới hạn"
          : `Trò chuyện không giới hạn (dùng hợp lý ${fairUse} tin/ngày)`,
      monthlyCoins: (coins) => `+${coins} xu mỗi tháng`,
      allCharacters: "Trò chuyện với mọi nhân vật",
    },
    continueWith: (name) => `Tiếp tục với ${name}`,
    restore: "Khôi phục giao dịch",
    unavailable: "Tính năng thanh toán sắp ra mắt. Chúng mình sẽ báo bạn khi sẵn sàng nhé.",
    loadFailed: "Không tải được các gói. Hãy kiểm tra kết nối rồi thử lại.",
    settingsRow: "Gói",
    settingsRowDescription: "Unlimited Tickets · Chat Plus · Premium",
    goUnlimited: "Dùng không giới hạn",
    compare: "So sánh các gói",
    selected: "Đã chọn",
    terms: planTermsCopy.vi,
    shop: shopCopy.vi,
  },
};
