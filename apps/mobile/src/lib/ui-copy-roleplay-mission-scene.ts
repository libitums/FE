// 롤플레이 미션 대화 화면 안 A(장면 몰입형 · 말하기 우선, 2026-11-29 사용자 결정)에서 더한 문구 — 마이크 중심 단추 줄 · 작은 HUD ·
// 목표 토스트 · 대화 기록 시트. 영어가 정본(시안 Cazfs5rByU5HgruphBd9CH)이고 나머지 언어는 번역 초안입니다 — 원어민 검수 필요.
// 미션 화면만 이 파일을 import하므로(`ui-copy-roleplay-mission-tables.ts`를 거침) 스위치가 꺼진 release 번들에서 함께 빠집니다.

export type MissionSceneCopy = {
  /** 큰 마이크 아래 이름 — 말하기 · 녹음 중. */
  readonly tapToSpeak: string;
  readonly tapToStop: string;
  /** 「글로 쓰기 모드」를 여는 단추의 보이는 이름과 낭독 이름. */
  readonly type: string;
  readonly typeSpoken: string;
  /** 글로 쓰기 모드의 왼쪽 마이크 — 말하기로 돌아가기(낭독). */
  readonly speakInstead: string;
  /** 힌트 단추의 보이는 이름과 낭독(남은 수 · 감점). */
  readonly hint: string;
  readonly hintSpoken: (left: number) => string;
  /** 받아 적은 글 확인 줄의 고치기(글로 쓰기 모드로). */
  readonly edit: string;
  /** 대화 기록 시트 — 제목 · 닫기 · HUD 단추 낭독(줄 수). */
  readonly conversation: string;
  readonly close: string;
  readonly conversationSpoken: (lines: number) => string;
  /** HUD 아래 「Next · 목표」. */
  readonly next: string;
  /** 목표 토스트의 머리표. */
  readonly goalDone: string;
  /** HUD 목표 알약(⌄)의 낭독 — 누르면 목표 시트(⑭)가 열립니다. */
  readonly openGoals: (done: number, required: number) => string;
  /** 목표 시트(⑭ · ⑮) — 남은 힌트 칩 · 구획 머리 · 다음 목표 낭독 · 필수 완료 띠 · 아래 안내 · 끝내기. */
  readonly hintsLeft: (left: number) => string;
  readonly requiredSection: string;
  readonly optionalSection: string;
  readonly nextGoalSpoken: (label: string) => string;
  readonly requiredComplete: string;
  readonly requiredCompleteBody: string;
  readonly goalsNote: string;
  readonly finishReport: string;
};

export const missionSceneEn: MissionSceneCopy = {
  tapToSpeak: "Tap to speak",
  tapToStop: "Tap to stop",
  type: "Type",
  typeSpoken: "Type instead",
  speakInstead: "Speak instead",
  hint: "Hint",
  hintSpoken: (left) => `Hint, ${String(left)} left, minus 5 points`,
  edit: "Edit",
  conversation: "Conversation",
  close: "Close",
  conversationSpoken: (lines) => `Conversation log, ${String(lines)} lines`,
  next: "Next",
  goalDone: "GOAL DONE",
  openGoals: (done, required) => `Open goals, ${String(done)} of ${String(required)} required done`,
  hintsLeft: (left) => (left === 1 ? "1 hint left" : `${String(left)} hints left`),
  requiredSection: "REQUIRED",
  optionalSection: "OPTIONAL · BONUS",
  nextGoalSpoken: (label) => `${label}, next goal, not done`,
  requiredComplete: "Required complete",
  requiredCompleteBody: "Keep talking for the bonus goals, or finish now.",
  goalsNote: "Finish the required goals to complete the mission. Optional goals add bonus points.",
  finishReport: "Finish and see report",
};

export const missionSceneEs: MissionSceneCopy = {
  tapToSpeak: "Toca para hablar",
  tapToStop: "Toca para parar",
  type: "Escribir",
  typeSpoken: "Escribir en su lugar",
  speakInstead: "Hablar en su lugar",
  hint: "Pista",
  hintSpoken: (left) => `Pista, quedan ${String(left)}, menos 5 puntos`,
  edit: "Editar",
  conversation: "Conversación",
  close: "Cerrar",
  conversationSpoken: (lines) => `Historial de la conversación, ${String(lines)} líneas`,
  next: "Siguiente",
  goalDone: "OBJETIVO CUMPLIDO",
  openGoals: (done, required) =>
    `Abrir objetivos, ${String(done)} de ${String(required)} obligatorios cumplidos`,
  hintsLeft: (left) => (left === 1 ? "Queda 1 pista" : `Quedan ${String(left)} pistas`),
  requiredSection: "OBLIGATORIOS",
  optionalSection: "OPCIONALES · EXTRA",
  nextGoalSpoken: (label) => `${label}, siguiente objetivo, sin cumplir`,
  requiredComplete: "Obligatorios cumplidos",
  requiredCompleteBody: "Sigue hablando para los objetivos extra o termina ahora.",
  goalsNote:
    "Cumple los objetivos obligatorios para completar la misión. Los opcionales suman puntos extra.",
  finishReport: "Terminar y ver el informe",
};

export const missionSceneJa: MissionSceneCopy = {
  tapToSpeak: "タップして話す",
  tapToStop: "タップして止める",
  type: "入力",
  typeSpoken: "文字で入力する",
  speakInstead: "声で話す",
  hint: "ヒント",
  hintSpoken: (left) => `ヒント、残り${String(left)}回、5点減点`,
  edit: "編集",
  conversation: "会話",
  close: "閉じる",
  conversationSpoken: (lines) => `会話の記録、${String(lines)}行`,
  next: "次",
  goalDone: "目標達成",
  openGoals: (done, required) => `目標を開く、必須${String(required)}個のうち${String(done)}個達成`,
  hintsLeft: (left) => `ヒント残り${String(left)}回`,
  requiredSection: "必須",
  optionalSection: "任意 · ボーナス",
  nextGoalSpoken: (label) => `${label}、次の目標、未達成`,
  requiredComplete: "必須の目標を達成",
  requiredCompleteBody: "会話を続けてボーナス目標に挑戦するか、今すぐ終えましょう。",
  goalsNote: "必須の目標を達成するとミッション完了です。任意の目標はボーナス点になります。",
  finishReport: "終えてレポートを見る",
};

export const missionSceneId: MissionSceneCopy = {
  tapToSpeak: "Ketuk untuk bicara",
  tapToStop: "Ketuk untuk berhenti",
  type: "Ketik",
  typeSpoken: "Ketik saja",
  speakInstead: "Bicara saja",
  hint: "Petunjuk",
  hintSpoken: (left) => `Petunjuk, sisa ${String(left)}, minus 5 poin`,
  edit: "Ubah",
  conversation: "Percakapan",
  close: "Tutup",
  conversationSpoken: (lines) => `Riwayat percakapan, ${String(lines)} baris`,
  next: "Berikutnya",
  goalDone: "TUJUAN TERCAPAI",
  openGoals: (done, required) =>
    `Buka tujuan, ${String(done)} dari ${String(required)} tujuan wajib selesai`,
  hintsLeft: (left) => `Sisa ${String(left)} petunjuk`,
  requiredSection: "WAJIB",
  optionalSection: "PILIHAN · BONUS",
  nextGoalSpoken: (label) => `${label}, tujuan berikutnya, belum selesai`,
  requiredComplete: "Tujuan wajib selesai",
  requiredCompleteBody: "Lanjutkan mengobrol untuk tujuan bonus, atau selesai sekarang.",
  goalsNote: "Selesaikan tujuan wajib untuk menuntaskan misi. Tujuan pilihan menambah poin bonus.",
  finishReport: "Selesai dan lihat laporan",
};

export const missionSceneVi: MissionSceneCopy = {
  tapToSpeak: "Chạm để nói",
  tapToStop: "Chạm để dừng",
  type: "Gõ chữ",
  typeSpoken: "Gõ chữ thay vì nói",
  speakInstead: "Nói thay vì gõ",
  hint: "Gợi ý",
  hintSpoken: (left) => `Gợi ý, còn ${String(left)}, trừ 5 điểm`,
  edit: "Sửa",
  conversation: "Cuộc trò chuyện",
  close: "Đóng",
  conversationSpoken: (lines) => `Lịch sử trò chuyện, ${String(lines)} dòng`,
  next: "Tiếp theo",
  goalDone: "ĐÃ ĐẠT MỤC TIÊU",
  openGoals: (done, required) =>
    `Mở mục tiêu, đã xong ${String(done)} trên ${String(required)} mục tiêu bắt buộc`,
  hintsLeft: (left) => `Còn ${String(left)} gợi ý`,
  requiredSection: "BẮT BUỘC",
  optionalSection: "TÙY CHỌN · THƯỞNG",
  nextGoalSpoken: (label) => `${label}, mục tiêu tiếp theo, chưa xong`,
  requiredComplete: "Đã xong mục tiêu bắt buộc",
  requiredCompleteBody: "Tiếp tục trò chuyện để làm mục tiêu thưởng, hoặc kết thúc ngay.",
  goalsNote:
    "Hoàn thành các mục tiêu bắt buộc để xong nhiệm vụ. Mục tiêu tùy chọn được cộng điểm thưởng.",
  finishReport: "Kết thúc và xem báo cáo",
};

export const missionSceneTh: MissionSceneCopy = {
  tapToSpeak: "แตะเพื่อพูด",
  tapToStop: "แตะเพื่อหยุด",
  type: "พิมพ์",
  typeSpoken: "พิมพ์แทน",
  speakInstead: "พูดแทน",
  hint: "คำใบ้",
  hintSpoken: (left) => `คำใบ้ เหลือ ${String(left)} ครั้ง หัก 5 คะแนน`,
  edit: "แก้ไข",
  conversation: "บทสนทนา",
  close: "ปิด",
  conversationSpoken: (lines) => `ประวัติบทสนทนา ${String(lines)} บรรทัด`,
  next: "ถัดไป",
  goalDone: "ทำเป้าหมายสำเร็จ",
  openGoals: (done, required) =>
    `เปิดเป้าหมาย ทำสำเร็จ ${String(done)} จาก ${String(required)} ข้อที่จำเป็น`,
  hintsLeft: (left) => `เหลือคำใบ้ ${String(left)} ครั้ง`,
  requiredSection: "จำเป็น",
  optionalSection: "เลือกทำ · โบนัส",
  nextGoalSpoken: (label) => `${label} เป้าหมายถัดไป ยังไม่สำเร็จ`,
  requiredComplete: "ทำเป้าหมายที่จำเป็นครบแล้ว",
  requiredCompleteBody: "คุยต่อเพื่อทำเป้าหมายโบนัส หรือจบตอนนี้ก็ได้",
  goalsNote: "ทำเป้าหมายที่จำเป็นให้ครบเพื่อจบภารกิจ เป้าหมายเลือกทำจะได้คะแนนโบนัส",
  finishReport: "จบและดูรายงาน",
};

export const missionSceneMy: MissionSceneCopy = {
  tapToSpeak: "ပြောရန် နှိပ်ပါ",
  tapToStop: "ရပ်ရန် နှိပ်ပါ",
  type: "စာရိုက်ရန်",
  typeSpoken: "ပြောမည့်အစား စာရိုက်ရန်",
  speakInstead: "စာရိုက်မည့်အစား ပြောရန်",
  hint: "အရိပ်အမြွက်",
  hintSpoken: (left) => `အရိပ်အမြွက်၊ ${String(left)} ခု ကျန်၊ 5 မှတ် နုတ်မည်`,
  edit: "ပြင်ရန်",
  conversation: "စကားပြော",
  close: "ပိတ်ရန်",
  conversationSpoken: (lines) => `စကားပြော မှတ်တမ်း၊ ${String(lines)} ကြောင်း`,
  next: "နောက်တစ်ခု",
  goalDone: "ပန်းတိုင် ပြီးပြီ",
  openGoals: (done, required) =>
    `ပန်းတိုင်များ ဖွင့်ရန်၊ မဖြစ်မနေ ${String(required)} ခုအနက် ${String(done)} ခု ပြီးပြီ`,
  hintsLeft: (left) => `အရိပ်အမြွက် ${String(left)} ခု ကျန်`,
  requiredSection: "မဖြစ်မနေ",
  optionalSection: "ရွေးချယ်နိုင် · ဆုမှတ်",
  nextGoalSpoken: (label) => `${label}၊ နောက်ပန်းတိုင်၊ မပြီးသေး`,
  requiredComplete: "မဖြစ်မနေ ပန်းတိုင်များ ပြီးပြီ",
  requiredCompleteBody: "ဆုမှတ် ပန်းတိုင်များအတွက် ဆက်ပြောပါ၊ သို့မဟုတ် ယခု အဆုံးသတ်ပါ။",
  goalsNote:
    "မစ်ရှင် ပြီးမြောက်ရန် မဖြစ်မနေ ပန်းတိုင်များကို ပြီးအောင်လုပ်ပါ။ ရွေးချယ်နိုင်သော ပန်းတိုင်များက ဆုမှတ် ပေါင်းပေးသည်။",
  finishReport: "အဆုံးသတ်ပြီး အစီရင်ခံစာ ကြည့်ရန်",
};

export const missionSceneZhTw: MissionSceneCopy = {
  tapToSpeak: "點一下說話",
  tapToStop: "點一下停止",
  type: "打字",
  typeSpoken: "改用打字",
  speakInstead: "改用說話",
  hint: "提示",
  hintSpoken: (left) => `提示，剩 ${String(left)} 次，扣 5 分`,
  edit: "編輯",
  conversation: "對話",
  close: "關閉",
  conversationSpoken: (lines) => `對話紀錄，${String(lines)} 句`,
  next: "下一個",
  goalDone: "目標達成",
  openGoals: (done, required) => `打開目標，必要目標完成 ${String(done)}/${String(required)}`,
  hintsLeft: (left) => `剩 ${String(left)} 次提示`,
  requiredSection: "必要",
  optionalSection: "選擇 · 加分",
  nextGoalSpoken: (label) => `${label}，下一個目標，未完成`,
  requiredComplete: "必要目標已完成",
  requiredCompleteBody: "繼續聊天挑戰加分目標，或現在結束。",
  goalsNote: "完成必要目標即可完成任務。選擇目標可以加分。",
  finishReport: "結束並查看報告",
};
