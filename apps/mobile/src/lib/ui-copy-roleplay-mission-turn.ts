// 롤플레이 미션 대화 화면의 차례 띠(시안 C, 사용자 결정 2026-11-30) 문구 — 단추 줄 위 짙은 띠의 상태 글 · 남은 수, 마이크 낭독의
// 「마지막 턴」, 내 차례로 바뀔 때의 낭독. 영어가 정본(시안 XW61d8PfLpYhUaDQ4XnUeV 문구 표)이고 나머지 언어는 번역 초안입니다 —
// 원어민 검수 필요. 「{n} turns left」 · 「Out of turns」는 미션 문구 표의 `turnsLeft` · `ended.turn_limit`을 그대로 씁니다.
// 미션 화면만 이 파일을 import하므로(`ui-copy-roleplay-mission-tables.ts`를 거침) 스위치가 꺼진 release 번들에서 함께 빠집니다.

import { n } from "./ui-copy-en-plural";

export type MissionTurnCopy = {
  /** 띠 왼쪽 — 내 차례 · 남은 턴이 1일 때의 내 차례. */
  readonly yourTurn: string;
  readonly yourLastTurn: string;
  /** 띠 왼쪽 — 상대 목소리가 나오는 중 · 답을 기다리는 중(보이는 글, 말줄임표 포함). */
  readonly talking: (name: string) => string;
  readonly thinking: (name: string) => string;
  /** 띠 오른쪽 짧은 남은 수 — 낭독은 `turnsLeft`. */
  readonly left: (count: number) => string;
  /** 마이크 낭독 「Speak, last turn」의 뒤 몫(남은 1). */
  readonly lastTurnSpoken: string;
  /** 내 차례로 바뀔 때 한 번 낭독. */
  readonly yourTurnAnnounce: (count: number) => string;
  readonly lastTurnAnnounce: string;
};

export const missionTurnEn: MissionTurnCopy = {
  yourTurn: "Your turn",
  yourLastTurn: "Your last turn",
  talking: (name) => `${name} is talking…`,
  thinking: (name) => `${name} is thinking…`,
  left: (count) => `${String(count)} left`,
  lastTurnSpoken: "last turn",
  yourTurnAnnounce: (count) => `Your turn. ${n(count, "turn", "turns")} left.`,
  lastTurnAnnounce: "Your turn. Last turn.",
};

export const missionTurnEs: MissionTurnCopy = {
  yourTurn: "Tu turno",
  yourLastTurn: "Tu último turno",
  talking: (name) => `${name} está hablando…`,
  thinking: (name) => `${name} está pensando…`,
  left: (count) => (count === 1 ? "Queda 1" : `Quedan ${String(count)}`),
  lastTurnSpoken: "último turno",
  yourTurnAnnounce: (count) =>
    count === 1 ? "Tu turno. Queda 1 turno." : `Tu turno. Quedan ${String(count)} turnos.`,
  lastTurnAnnounce: "Tu turno. Último turno.",
};

export const missionTurnJa: MissionTurnCopy = {
  yourTurn: "あなたの番",
  yourLastTurn: "最後のターン",
  talking: (name) => `${name}が話しています…`,
  thinking: (name) => `${name}が考えています…`,
  left: (count) => `残り${String(count)}`,
  lastTurnSpoken: "最後のターン",
  yourTurnAnnounce: (count) => `あなたの番です。残り${String(count)}ターン。`,
  lastTurnAnnounce: "あなたの番です。最後のターンです。",
};

export const missionTurnId: MissionTurnCopy = {
  yourTurn: "Giliranmu",
  yourLastTurn: "Giliran terakhirmu",
  talking: (name) => `${name} sedang bicara…`,
  thinking: (name) => `${name} sedang berpikir…`,
  left: (count) => `Sisa ${String(count)}`,
  lastTurnSpoken: "giliran terakhir",
  yourTurnAnnounce: (count) => `Giliranmu. Sisa ${String(count)} giliran.`,
  lastTurnAnnounce: "Giliranmu. Giliran terakhir.",
};

export const missionTurnVi: MissionTurnCopy = {
  yourTurn: "Đến lượt bạn",
  yourLastTurn: "Lượt cuối của bạn",
  talking: (name) => `${name} đang nói…`,
  thinking: (name) => `${name} đang suy nghĩ…`,
  left: (count) => `Còn ${String(count)}`,
  lastTurnSpoken: "lượt cuối",
  yourTurnAnnounce: (count) => `Đến lượt bạn. Còn ${String(count)} lượt.`,
  lastTurnAnnounce: "Đến lượt bạn. Lượt cuối.",
};

export const missionTurnTh: MissionTurnCopy = {
  yourTurn: "ตาคุณ",
  yourLastTurn: "ตาสุดท้ายของคุณ",
  talking: (name) => `${name}กำลังพูด…`,
  thinking: (name) => `${name}กำลังคิด…`,
  left: (count) => `เหลือ ${String(count)}`,
  lastTurnSpoken: "ตาสุดท้าย",
  yourTurnAnnounce: (count) => `ตาคุณแล้ว เหลือ ${String(count)} ตา`,
  lastTurnAnnounce: "ตาคุณแล้ว ตาสุดท้าย",
};

export const missionTurnMy: MissionTurnCopy = {
  yourTurn: "သင့်အလှည့်",
  yourLastTurn: "သင့် နောက်ဆုံးအလှည့်",
  talking: (name) => `${name} ပြောနေသည်…`,
  thinking: (name) => `${name} စဉ်းစားနေသည်…`,
  left: (count) => `${String(count)} ကျန်`,
  lastTurnSpoken: "နောက်ဆုံးအလှည့်",
  yourTurnAnnounce: (count) => `သင့်အလှည့်။ ${String(count)} ကြိမ် ကျန်သည်။`,
  lastTurnAnnounce: "သင့်အလှည့်။ နောက်ဆုံးအလှည့်။",
};

export const missionTurnZhTw: MissionTurnCopy = {
  yourTurn: "輪到你了",
  yourLastTurn: "你的最後一回合",
  talking: (name) => `${name}正在說話…`,
  thinking: (name) => `${name}正在思考…`,
  left: (count) => `剩 ${String(count)}`,
  lastTurnSpoken: "最後一回合",
  yourTurnAnnounce: (count) => `輪到你了。剩 ${String(count)} 回合。`,
  lastTurnAnnounce: "輪到你了。最後一回合。",
};
