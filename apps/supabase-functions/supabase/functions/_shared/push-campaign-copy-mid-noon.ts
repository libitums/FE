// 에피소드 중간 점심 문구 — 새로 쓴 7개(ADR-0208 개정 ⟨2026-11-29 문구 검토 · 에피소드 중간 풀⟩). 풀의 2 ~ 8번입니다(0 · 1번은 `push-campaign-copy-mid.ts`의 기존 문구).
// 방향 A 이야기 · B 작게 · C 풀이 죽은 Duru를 번갈아 놓았습니다. 이야기 내용은 모든 에피소드에 맞는 것만 씁니다 — 서울의 하루 · 실제 대화 · 끝의 롤플레이.
// 자리표시는 `{name}` · `{episode}`(영어 이름) · `{steps}`(남은 단계 수)만. 언어 순서는 `COPY_LANGS`.

import { copyOf } from "./push-campaign-copy-shared.ts";
import type { Copy } from "./push-campaign-types.ts";

export const midNoonMore: Copy[] = [
  // A — 2번
  copyOf(
    [
      "Your Seoul story paused mid-scene 🎬",
      "{name}, {episode} picks up right where you stopped. A few minutes is enough.",
    ],
    [
      "Câu chuyện ở Seoul đang dừng giữa cảnh 🎬",
      "{name}, {episode} sẽ tiếp tục đúng chỗ bạn dừng. Vài phút là đủ.",
    ],
    [
      "Ceritamu di Seoul berhenti di tengah 🎬",
      "{name}, {episode} lanjut tepat dari tempat kamu berhenti. Beberapa menit saja cukup.",
    ],
    [
      "Cerita anda di Seoul terhenti 🎬",
      "{name}, {episode} bersambung tepat di tempat anda berhenti. Beberapa minit pun cukup.",
    ],
    [
      "Tu historia en Seúl quedó en pausa 🎬",
      "{name}, {episode} sigue justo donde lo dejaste. Bastan unos minutos.",
    ],
    [
      "ストーリーが途中で止まっています 🎬",
      "{name}さん、「{episode}」は止めたところから続きます。数分で大丈夫です。",
    ],
    ["你在首爾的故事停在半途 🎬", "{name}，「{episode}」會從你停下的地方接著開始。幾分鐘就夠了。"],
  ),
  // C — 3번
  copyOf(
    [
      "Duru keeps checking the map 🥺",
      "{name}, {episode} is still unfinished there. Take one more step today?",
    ],
    [
      "Duru cứ nhìn bản đồ mãi 🥺",
      "{name}, {episode} vẫn còn dang dở trên đó. Hôm nay đi thêm một bước nhé?",
    ],
    [
      "Duru terus melihat peta 🥺",
      "{name}, {episode} masih belum selesai di sana. Satu langkah lagi hari ini?",
    ],
    [
      "Duru asyik melihat peta 🥺",
      "{name}, {episode} masih belum selesai di situ. Satu langkah lagi hari ini?",
    ],
    [
      "Duru no deja de mirar el mapa 🥺",
      "{name}, {episode} sigue sin terminar ahí. ¿Das un paso más hoy?",
    ],
    [
      "Duruは何度もマップを見ています 🥺",
      "{name}さん、マップの「{episode}」はまだ途中です。今日、もう1ステップ進みませんか。",
    ],
    ["Duru 一直盯著地圖看 🥺", "{name}，地圖上的「{episode}」還沒完成。今天再走一步好嗎？"],
  ),
  // B — 4번
  copyOf(
    [
      "The next step fits in a lunch break 🥪",
      "{name}, one step of {episode} takes a few minutes, and your progress is saved.",
    ],
    [
      "Bước tiếp theo vừa đủ giờ nghỉ trưa 🥪",
      "{name}, một bước trong {episode} chỉ mất vài phút, và tiến độ luôn được lưu.",
    ],
    [
      "Satu langkah pas untuk istirahat siang 🥪",
      "{name}, satu langkah di {episode} hanya beberapa menit, dan progresmu tersimpan.",
    ],
    [
      "Satu langkah cukup untuk waktu rehat 🥪",
      "{name}, satu langkah dalam {episode} hanya beberapa minit, dan kemajuan anda disimpan.",
    ],
    [
      "El siguiente paso cabe en tu almuerzo 🥪",
      "{name}, un paso de {episode} toma unos minutos y tu progreso queda guardado.",
    ],
    [
      "次のステップはお昼休みで十分 🥪",
      "{name}さん、「{episode}」の1ステップは数分です。進み具合は保存されます。",
    ],
    ["下一步，午休就夠了 🥪", "{name}，「{episode}」的一步只要幾分鐘，進度也會保存。"],
  ),
  // A — 5번
  copyOf(
    [
      "How does {episode} end? 🤔",
      "{name}, the ending is still ahead of you. Steps left: {steps}.",
    ],
    ["{episode} kết thúc ra sao? 🤔", "{name}, đoạn kết vẫn còn ở phía trước. Còn {steps} bước."],
    [
      "Bagaimana akhir {episode}? 🤔",
      "{name}, akhir ceritanya masih di depan. Sisa langkah: {steps}.",
    ],
    ["Apa akhir {episode}? 🤔", "{name}, pengakhirannya masih menanti. Baki langkah: {steps}."],
    [
      "¿Cómo termina {episode}? 🤔",
      "{name}, el final todavía te espera. Pasos que faltan: {steps}.",
    ],
    ["「{episode}」の結末は？🤔", "{name}さん、結末はまだこの先です。残り{steps}ステップ。"],
    ["「{episode}」的結局是什麼？🤔", "{name}，結局還在前面等你。還剩 {steps} 步。"],
  ),
  // C — 6번
  copyOf(
    [
      "Duru stopped where you stopped 🥺",
      "{name}, Duru is waiting in the middle of {episode}. Keep going together?",
    ],
    [
      "Bạn dừng ở đâu, Duru dừng ở đó 🥺",
      "{name}, Duru đang chờ giữa chừng {episode}. Cùng đi tiếp nhé?",
    ],
    [
      "Duru berhenti di tempat kamu berhenti 🥺",
      "{name}, Duru menunggu di tengah {episode}. Lanjut bersama?",
    ],
    [
      "Duru berhenti di tempat anda berhenti 🥺",
      "{name}, Duru menunggu di tengah {episode}. Sambung bersama?",
    ],
    [
      "Duru se detuvo donde tú te detuviste 🥺",
      "{name}, Duru te espera a mitad de {episode}. ¿Seguimos juntos?",
    ],
    [
      "Duruもあなたと同じ場所で止まっています 🥺",
      "{name}さん、Duruは「{episode}」の途中で待っています。一緒に続けませんか。",
    ],
    ["你停在哪裡，Duru 就停在哪裡 🥺", "{name}，Duru 在「{episode}」的中途等你。一起繼續吧？"],
  ),
  // B — 7번
  copyOf(
    [
      "Your day in Seoul isn't over yet ☀️",
      "{name}, {episode} is still going. Pick up the next step at lunch?",
    ],
    [
      "Ngày của bạn ở Seoul vẫn chưa hết ☀️",
      "{name}, {episode} vẫn đang tiếp diễn. Trưa nay học bước tiếp theo nhé?",
    ],
    [
      "Harimu di Seoul belum berakhir ☀️",
      "{name}, {episode} masih berlanjut. Ambil langkah berikutnya saat makan siang?",
    ],
    [
      "Hari anda di Seoul belum berakhir ☀️",
      "{name}, {episode} masih bersambung. Teruskan langkah seterusnya waktu makan tengah hari?",
    ],
    [
      "Tu día en Seúl aún no termina ☀️",
      "{name}, {episode} sigue en marcha. ¿Haces el siguiente paso en el almuerzo?",
    ],
    [
      "ソウルでの一日はまだ続きます ☀️",
      "{name}さん、「{episode}」はまだ続いています。お昼に次のステップをどうですか。",
    ],
    ["你在首爾的一天還沒結束 ☀️", "{name}，「{episode}」還在繼續。午餐時走下一步？"],
  ),
  // A — 8번
  copyOf(
    [
      "Your new words, in a real scene 💬",
      "{name}, {episode} puts your Korean into a real conversation. Next step?",
    ],
    [
      "Từ mới của bạn, trong một cảnh thật 💬",
      "{name}, {episode} đưa tiếng Hàn của bạn vào một cuộc trò chuyện thật. Bước tiếp nhé?",
    ],
    [
      "Kata barumu, dalam adegan nyata 💬",
      "{name}, {episode} memakai bahasa Koreamu dalam percakapan nyata. Lanjut?",
    ],
    [
      "Perkataan baharu, dalam babak sebenar 💬",
      "{name}, {episode} membawa bahasa Korea anda ke perbualan sebenar. Seterusnya?",
    ],
    [
      "Tus palabras nuevas, en una escena real 💬",
      "{name}, {episode} lleva tu coreano a una conversación real. ¿Sigues?",
    ],
    [
      "覚えた言葉が本物の場面に 💬",
      "{name}さん、「{episode}」では覚えた韓国語を本物の会話で使います。次へ進みませんか。",
    ],
    ["你學的詞，用在真實場景裡 💬", "{name}，「{episode}」會把你學的韓語放進真實對話裡。下一步？"],
  ),
];
