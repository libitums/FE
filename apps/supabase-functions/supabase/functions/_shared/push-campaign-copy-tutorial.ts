// 튜토리얼 문구 중 하위 단계 여럿이 같이 쓰는 것(ADR-0208 개정 ⟨2026-11-29 문구⟩) — 점심 풀의 7번째 공통 문구와 복귀 문구.
// 하위 단계별 점심 · 저녁 풀은 `push-campaign-copy-tutorial-<하위 단계>-<자리>.ts`에 있고, 여기서 하위 단계마다 한 벌로 묶습니다.
// 복귀 풀은 「Duru still remembers you」 + 하위 단계에 맞는 대안 하나 — 공통 「Is this goodbye?」는 튜토리얼에서 뺐습니다(아직 관계가 없던 사이라 어색합니다).

import { copyOf } from "./push-campaign-copy-shared.ts";
import { tutorialCoverEvening } from "./push-campaign-copy-tutorial-cover-evening.ts";
import { tutorialCoverNoon } from "./push-campaign-copy-tutorial-cover-noon.ts";
import { tutorialLesson1Evening } from "./push-campaign-copy-tutorial-lesson1-evening.ts";
import { tutorialLesson1Noon } from "./push-campaign-copy-tutorial-lesson1-noon.ts";
import { tutorialLesson2Evening } from "./push-campaign-copy-tutorial-lesson2-evening.ts";
import { tutorialLesson2Noon } from "./push-campaign-copy-tutorial-lesson2-noon.ts";
import { tutorialRestEvening } from "./push-campaign-copy-tutorial-rest-evening.ts";
import { tutorialRestNoon } from "./push-campaign-copy-tutorial-rest-noon.ts";
import type { Copy, SegmentId, StageCopy } from "./push-campaign-types.ts";

/** 점심 풀의 7번째 — 네 하위 단계 모두. */
export const tutorialCommonNoonCopy: Copy = copyOf(
  [
    "Your week in Korea starts on a plane ✈️",
    "{name}, it's a story trip with real Korean lines. The tutorial is free and short.",
  ],
  [
    "Một tuần ở Hàn Quốc bắt đầu trên máy bay ✈️",
    "{name}, một chuyến đi qua câu chuyện với câu tiếng Hàn thật. Phần hướng dẫn miễn phí và ngắn.",
  ],
  [
    "Seminggu di Korea dimulai di pesawat ✈️",
    "{name}, perjalanan lewat cerita dengan kalimat Korea sungguhan. Tutorialnya gratis dan singkat.",
  ],
  [
    "Seminggu di Korea bermula di dalam pesawat ✈️",
    "{name}, perjalanan melalui cerita dengan ayat Korea sebenar. Tutorial ini percuma dan pendek.",
  ],
  [
    "Tu semana en Corea empieza en un avión ✈️",
    "{name}, un viaje en forma de historia con frases reales en coreano. El tutorial es gratis y corto.",
  ],
  [
    "韓国での一週間は機内から始まります ✈️",
    "{name}さん、本物の韓国語フレーズで進むストーリーの旅。チュートリアルは無料で短めです。",
  ],
  ["你的韓國一週從飛機上開始 ✈️", "{name}，用真實韓語台詞推進的故事旅程。新手教學免費又簡短。"],
);

/** 복귀 0번 — 네 하위 단계 모두(2026-11-27 문구 그대로). */
export const tutorialRemembersCopy: Copy = {
  en: {
    title: "Duru still remembers you 🥺",
    body: "{name}, it's been a while. Your Korean tutorial is right where you left it.",
  },
  vi: {
    title: "Duru vẫn nhớ bạn 🥺",
    body: "{name}, lâu rồi không gặp. Phần hướng dẫn tiếng Hàn vẫn ở đúng chỗ bạn dừng lại.",
  },
  id: {
    title: "Duru masih ingat kamu 🥺",
    body: "{name}, sudah lama, ya. Tutorial bahasa Koreamu masih di tempat terakhir kamu berhenti.",
  },
  ms: {
    title: "Duru masih ingat anda 🥺",
    body: "{name}, sudah lama tak jumpa. Tutorial bahasa Korea anda masih di tempat anda berhenti.",
  },
  es: {
    title: "Duru todavía te recuerda 🥺",
    body: "{name}, ha pasado un tiempo. Tu tutorial de coreano sigue donde lo dejaste.",
  },
  ja: {
    title: "Duruはまだ覚えています 🥺",
    body: "{name}さん、お久しぶりです。韓国語のチュートリアルは止めたところのままです。",
  },
  "zh-TW": {
    title: "Duru 還記得你 🥺",
    body: "{name}，好久不見。你的韓語新手教學還停在你離開的地方。",
  },
};

/** 복귀 — 표지에서 멈춘 사람. */
export const tutorialSeatSavedCopy: Copy = copyOf(
  [
    "Your seat to Korea is still saved ✈️",
    "{name}, your story is still parked on the plane to Incheon. It's free to start.",
  ],
  [
    "Chỗ ngồi đến Hàn Quốc vẫn được giữ ✈️",
    "{name}, câu chuyện của bạn vẫn đang chờ trên chuyến bay đến Incheon. Bắt đầu miễn phí.",
  ],
  [
    "Kursimu ke Korea masih disimpan ✈️",
    "{name}, ceritamu masih menunggu di pesawat menuju Incheon. Gratis untuk memulai.",
  ],
  [
    "Tempat duduk anda ke Korea masih disimpan ✈️",
    "{name}, cerita anda masih menunggu di dalam pesawat ke Incheon. Percuma untuk bermula.",
  ],
  [
    "Tu asiento a Corea sigue reservado ✈️",
    "{name}, tu historia sigue esperando en el avión a Incheon. Empezar es gratis.",
  ],
  [
    "韓国行きの座席はまだとってあります ✈️",
    "{name}さん、ストーリーは仁川行きの飛行機で待っています。無料で始められます。",
  ],
  ["飛往韓國的座位還幫你留著 ✈️", "{name}，你的故事還停在飛往仁川的班機上。免費就能開始。"],
);

/** 복귀 — 레슨 1 · 레슨 2 · 나머지에서 멈춘 사람(승무원의 「한국은 처음이세요?」). */
export const tutorialAttendantQuestionCopy: Copy = copyOf(
  [
    "The flight attendant still has a question 🛫",
    '{name}, "Is this your first time in Korea?" Your answer is two words away.',
  ],
  [
    "Tiếp viên vẫn còn một câu hỏi 🛫",
    '{name}, "Đây là lần đầu bạn đến Hàn Quốc?" Chỉ cần hai từ là bạn trả lời được.',
  ],
  [
    "Pramugari masih punya pertanyaan 🛫",
    '{name}, "Pertama kali ke Korea?" Jawabanmu tinggal dua kata lagi.',
  ],
  [
    "Pramugari masih ada soalan 🛫",
    '{name}, "Kali pertama ke Korea?" Jawapan anda hanya dua perkataan lagi.',
  ],
  [
    "La azafata aún tiene una pregunta 🛫",
    '{name}, "¿Es tu primera vez en Corea?" Tu respuesta está a dos palabras.',
  ],
  [
    "客室乗務員からまだ質問があります 🛫",
    "{name}さん、「韓国は初めてですか？」答えまであと2語です。",
  ],
  ["空服員還有一個問題 🛫", "{name}，「第一次來韓國嗎？」再兩個詞，你就能回答。"],
);

const poolOf = (noon: Copy[], evening: Copy[], winback: Copy): StageCopy => ({
  noon: [...noon, tutorialCommonNoonCopy],
  evening,
  winback: [tutorialRemembersCopy, winback],
});

/** 하위 단계마다 점심 7 · 저녁 6 · 복귀 2. 복귀는 몇 번째 복귀인지로 번갈아 갑니다. */
export const tutorialCopyBySegment: Record<Extract<SegmentId, `tutorial-${string}`>, StageCopy> = {
  "tutorial-cover": poolOf(tutorialCoverNoon, tutorialCoverEvening, tutorialSeatSavedCopy),
  "tutorial-lesson1": poolOf(
    tutorialLesson1Noon,
    tutorialLesson1Evening,
    tutorialAttendantQuestionCopy,
  ),
  "tutorial-lesson2": poolOf(
    tutorialLesson2Noon,
    tutorialLesson2Evening,
    tutorialAttendantQuestionCopy,
  ),
  "tutorial-rest": poolOf(tutorialRestNoon, tutorialRestEvening, tutorialAttendantQuestionCopy),
};
