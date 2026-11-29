// 에피소드 중간 저녁 문구 — 새로 쓴 6개(ADR-0208 개정 ⟨2026-11-29 문구 검토 · 에피소드 중간 풀⟩). 풀의 2 ~ 7번입니다(0 · 1번은 `push-campaign-copy-mid.ts`의 기존 문구).
// 방향 A 이야기 · B 작게 · C 풀이 죽은 Duru를 번갈아 놓았습니다. 이야기 내용은 모든 에피소드에 맞는 것만 씁니다 — 멈춘 대화 · 남은 장면 · 끝의 롤플레이(말하기 또는 낱말 조각).
// 자리표시는 `{name}` · `{episode}`(영어 이름) · `{steps}`(남은 단계 수)만. 언어 순서는 `COPY_LANGS`.

import { copyOf } from "./push-campaign-copy-shared.ts";
import type { Copy } from "./push-campaign-types.ts";

export const midEveningMore: Copy[] = [
  // A — 2번
  copyOf(
    [
      "Someone is waiting for your reply 💬",
      "{name}, the conversation in {episode} is on pause. Pick it up tonight?",
    ],
    [
      "Có người đang chờ bạn trả lời 💬",
      "{name}, cuộc trò chuyện trong {episode} đang tạm dừng. Tối nay nói tiếp nhé?",
    ],
    [
      "Ada yang menunggu balasanmu 💬",
      "{name}, percakapan di {episode} sedang terjeda. Lanjutkan malam ini?",
    ],
    [
      "Ada orang menunggu jawapan anda 💬",
      "{name}, perbualan dalam {episode} sedang terhenti. Sambung malam ini?",
    ],
    [
      "Alguien espera tu respuesta 💬",
      "{name}, la conversación de {episode} está en pausa. ¿La retomas esta noche?",
    ],
    [
      "あなたの返事を待っている人がいます 💬",
      "{name}さん、「{episode}」の会話が止まったままです。今夜続けませんか。",
    ],
    ["有人在等你回話 💬", "{name}，「{episode}」裡的對話暫停了。今晚接著聊？"],
  ),
  // B — 3번
  copyOf(
    [
      "A few minutes before bed? 🌙",
      "{name}, no need to finish {episode} tonight. Just the next step.",
    ],
    [
      "Vài phút trước khi ngủ nhé? 🌙",
      "{name}, không cần học xong {episode} tối nay. Chỉ bước tiếp theo thôi.",
    ],
    [
      "Beberapa menit sebelum tidur? 🌙",
      "{name}, tidak perlu menyelesaikan {episode} malam ini. Cukup langkah berikutnya.",
    ],
    [
      "Beberapa minit sebelum tidur? 🌙",
      "{name}, tidak perlu habiskan {episode} malam ini. Cukup langkah seterusnya.",
    ],
    [
      "¿Unos minutos antes de dormir? 🌙",
      "{name}, no hace falta terminar {episode} esta noche. Solo el siguiente paso.",
    ],
    [
      "寝る前に数分だけどうですか 🌙",
      "{name}さん、今夜「{episode}」を終わらせなくて大丈夫。次のステップだけで十分です。",
    ],
    ["睡前花幾分鐘？🌙", "{name}，今晚不用把「{episode}」學完。只走下一步就好。"],
  ),
  // C — 4번
  copyOf(
    [
      "Duru waited up for you 🥺",
      "{name}, {episode} is right where you left it. One lesson together tonight?",
    ],
    [
      "Duru đã thức chờ bạn 🥺",
      "{name}, {episode} vẫn ở đúng chỗ bạn dừng. Tối nay cùng học một bài nhé?",
    ],
    [
      "Duru begadang menunggumu 🥺",
      "{name}, {episode} masih di tempat kamu berhenti. Satu pelajaran bersama malam ini?",
    ],
    [
      "Duru berjaga menunggu anda 🥺",
      "{name}, {episode} masih di tempat anda berhenti. Satu pelajaran bersama malam ini?",
    ],
    [
      "Duru se quedó despierto esperándote 🥺",
      "{name}, {episode} sigue donde lo dejaste. ¿Una lección juntos esta noche?",
    ],
    [
      "Duruは寝ないで待っていました 🥺",
      "{name}さん、「{episode}」は止めたところのままです。今夜一緒にレッスンを1つどうですか。",
    ],
    ["Duru 熬夜等你 🥺", "{name}，「{episode}」還停在你離開的地方。今晚一起上一課？"],
  ),
  // A — 5번
  copyOf(
    [
      "Your roleplay waits at the end 🎭",
      "{name}, {episode} ends with you speaking your part, by voice or word pieces.",
    ],
    [
      "Phần nhập vai đang chờ ở cuối 🎭",
      "{name}, {episode} kết thúc bằng phần bạn tự nói, bằng giọng hoặc bằng mảnh từ.",
    ],
    [
      "Bermain peran menunggu di akhir 🎭",
      "{name}, {episode} diakhiri dengan giliranmu bicara, lewat suara atau potongan kata.",
    ],
    [
      "Main peranan menanti di penghujung 🎭",
      "{name}, di akhir {episode}, anda bercakap dengan suara atau kepingan perkataan.",
    ],
    [
      "Tu juego de rol te espera al final 🎭",
      "{name}, {episode} termina con tu parte del diálogo, con tu voz o con piezas de palabras.",
    ],
    [
      "最後にロールプレイが待っています 🎭",
      "{name}さん、「{episode}」の最後はあなたが話す番。声でも単語のピースでも大丈夫です。",
    ],
    ["角色扮演在最後等你 🎭", "{name}，「{episode}」最後輪到你開口，用說的或用詞塊排都可以。"],
  ),
  // C — 6번
  copyOf(
    [
      "Duru keeps replaying the last scene 🥺",
      "{name}, Duru wonders what happens next in {episode}. Find out tonight?",
    ],
    [
      "Duru cứ xem lại cảnh vừa rồi 🥺",
      "{name}, Duru tò mò không biết {episode} tiếp theo ra sao. Tối nay cùng xem nhé?",
    ],
    [
      "Duru terus mengulang adegan tadi 🥺",
      "{name}, Duru penasaran kelanjutan {episode}. Cari tahu malam ini?",
    ],
    [
      "Duru asyik mengulang babak tadi 🥺",
      "{name}, Duru tertanya-tanya apa seterusnya dalam {episode}. Ketahui malam ini?",
    ],
    [
      "Duru repite la última escena 🥺",
      "{name}, Duru se pregunta qué pasa después en {episode}. ¿Lo descubres esta noche?",
    ],
    [
      "Duruは前の場面を見返しています 🥺",
      "{name}さん、Duruは「{episode}」の続きが気になっています。今夜確かめませんか。",
    ],
    ["Duru 一直重看上一幕 🥺", "{name}，Duru 好想知道「{episode}」接下來會怎樣。今晚一起看？"],
  ),
  // A — 7번
  copyOf(
    [
      "What happens next in Seoul? 🌙",
      "{name}, {episode} has more scenes before it ends. Steps left: {steps}.",
    ],
    [
      "Ở Seoul rồi sẽ ra sao? 🌙",
      "{name}, {episode} vẫn còn cảnh trước khi kết thúc. Còn {steps} bước.",
    ],
    [
      "Apa yang terjadi berikutnya di Seoul? 🌙",
      "{name}, {episode} masih punya adegan sebelum berakhir. Sisa langkah: {steps}.",
    ],
    [
      "Apa seterusnya di Seoul? 🌙",
      "{name}, {episode} masih ada babak sebelum berakhir. Baki langkah: {steps}.",
    ],
    [
      "¿Qué pasa después en Seúl? 🌙",
      "{name}, a {episode} aún le quedan escenas. Pasos que faltan: {steps}.",
    ],
    [
      "ソウルでこの後どうなる？🌙",
      "{name}さん、「{episode}」にはまだ場面が残っています。残り{steps}ステップ。",
    ],
    ["首爾接下來會發生什麼？🌙", "{name}，「{episode}」結束前還有場景。還剩 {steps} 步。"],
  ),
];
