// 일본어 문구표 구획 — 학습 티켓(머리 칩 모달 · 티켓 없음 대화상자 · 말풍선 태그 · 결과 줄).
// 번역 초안 — 원어민 검수 필요(ADR-0098).

import type { TicketsCopy } from "../screens/tickets/tickets.contract";

export const ticketsJa: TicketsCopy = {
  ticketsLeft: (count) => `残り${String(count)}枚`,
  unlimited: "チケット無制限",
  unlimitedLine: "チケット不要 · 無制限",
  noTicketNeeded: "チケット不要",
  unlimitedModal: {
    guestPass: "ゲストパス",
    guestMessage: "このアカウントでは、すべてのレッスンと\nロールプレイが開いています。",
    gotIt: "OK",
    renewsOn: "次回更新日",
    endsOn: "終了日",
    memberSince: (date) => `${date}から利用中`,
    endsDate: (date) => `${date}に終了`,
    daysLeft: (days) => `残り${String(days)}日`,
    dayProgress: (left, total) => `${String(total)}日中${String(left)}日`,
    hoursLeft: (hours) => `残り${String(hours)}時間`,
    hourProgress: (left, total) => `${String(total)}時間中${String(left)}時間`,
    minutesLeft: (minutes) => `残り${String(minutes)}分`,
    minuteProgress: (left, total) => `${String(total)}分中${String(left)}分`,
    activeMessage: "チケットなしでどのレッスンも始められます。",
    endingMessage: "その後は、レッスンにまたチケットを使います。\n学習の記録はそのまま残ります。",
    manage: "サブスクリプションを管理",
    keep: "無制限を続ける",
    date: (d) => `${String(d.year)}年${String(d.month)}月${String(d.day)}日`,
    shortDate: (d) => `${String(d.month)}月${String(d.day)}日`,
  },
  modal: {
    title: (_count) => "残りのチケット",
    nextTicketIn: "次のチケットまで",
    slotsLabel: (available, total, nextClock) =>
      nextClock === null
        ? `チケット${String(total)}枚中${String(available)}枚が使えます`
        : `チケット${String(total)}枚中${String(available)}枚が使えます。次のチケットまで${nextClock}`,
    slotReady: "使用可",
    message: "レッスン1回につきチケットを1枚使います。\n使ったチケットは1時間で回復します。",
  },
  getMore: "チケットを1枚もらう",
  getMoreLabel: (price) => `コイン${String(price)}枚でチケットを1枚もらう`,
  moreNotice: {
    bought: "チケットを1枚追加しました。",
    short: (more) => `コインが足りません。あと${String(more)}枚必要です。`,
    full: "チケットはすでに満タンです。",
    signIn: "コインを使うにはログインしてください。",
    failed: "チケットを受け取れませんでした。もう一度お試しください。",
  },
  outOfTickets: {
    title: "チケットがありません",
    untilNext: "次のチケットまで",
    clockLabel: (clock) => `次のチケットまで${clock}`,
    message: "このレッスンを始めるにはチケットが必要です。\nチケットは1時間で1枚回復します。",
    startLesson: "レッスンを始める",
    backToMap: "マップに戻る",
  },
  startCost: "チケット1枚を使用",
};
