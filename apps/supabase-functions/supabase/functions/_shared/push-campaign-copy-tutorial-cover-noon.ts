// 튜토리얼 표지(`intro` 전) 점심 문구(ADR-0208 개정 ⟨2026-11-29 문구⟩) — 세그먼트 `tutorial-cover`. 7번째는 공통 문구(`push-campaign-copy-tutorial.ts`)입니다.
// 방향 A 이야기 장면 · B 작게 · C 풀이 죽은 Duru를 번갈아 놓았습니다(배열 순서 = 시안 3절). 언어 순서는 `COPY_LANGS`.

import { copyOf } from "./push-campaign-copy-shared.ts";
import type { Copy } from "./push-campaign-types.ts";

export const tutorialCoverNoon: Copy[] = [
  // A1
  copyOf(
    [
      "Your seat to Korea is waiting ✈️",
      "{name}, your Korean story starts on a plane to Incheon. Come take your seat.",
    ],
    [
      "Chỗ ngồi đến Hàn Quốc đang chờ bạn ✈️",
      "{name}, câu chuyện tiếng Hàn của bạn bắt đầu trên chuyến bay đến Incheon. Lên máy bay nhé.",
    ],
    [
      "Kursimu ke Korea sudah menunggu ✈️",
      "{name}, cerita Korea-mu dimulai di pesawat menuju Incheon. Ayo duduk di kursimu.",
    ],
    [
      "Tempat duduk anda ke Korea sedang menunggu ✈️",
      "{name}, cerita Korea anda bermula di dalam pesawat ke Incheon. Mari ambil tempat duduk anda.",
    ],
    [
      "Tu asiento a Corea te espera ✈️",
      "{name}, tu historia en coreano empieza en un avión rumbo a Incheon. Ven a sentarte.",
    ],
    [
      "韓国行きの座席が待っています ✈️",
      "{name}さん、韓国語のストーリーは仁川行きの飛行機から始まります。席についてみませんか。",
    ],
    ["飛往韓國的座位在等你 ✈️", "{name}，你的韓語故事從飛往仁川的班機上開始。來入座吧。"],
  ),
  // B1
  copyOf(
    [
      "Your first story is a short one 📖",
      "{name}, a few scenes on a plane to Korea. Tap through them on your lunch break.",
    ],
    [
      "Câu chuyện đầu tiên rất ngắn 📖",
      "{name}, vài cảnh trên chuyến bay đến Hàn Quốc. Xem hết trong giờ nghỉ trưa nhé.",
    ],
    [
      "Cerita pertamamu singkat saja 📖",
      "{name}, beberapa adegan di pesawat menuju Korea. Lihat saat istirahat makan siang.",
    ],
    [
      "Cerita pertama anda pendek sahaja 📖",
      "{name}, beberapa babak di dalam pesawat ke Korea. Tonton semasa rehat tengah hari.",
    ],
    [
      "Tu primera historia es cortita 📖",
      "{name}, unas pocas escenas en un avión a Corea. Míralas en tu hora de almuerzo.",
    ],
    [
      "最初のストーリーは短めです 📖",
      "{name}さん、韓国行きの機内の数シーンだけ。お昼休みにどうですか。",
    ],
    ["第一個故事很短 📖", "{name}，只是飛往韓國班機上的幾個場景。午休時看看吧。"],
  ),
  // C1
  copyOf(
    [
      "Duru saved you a window seat 🥺",
      "{name}, the plane to Korea is waiting. Duru doesn't want to fly alone.",
    ],
    [
      "Duru đã giữ cho bạn ghế cạnh cửa sổ 🥺",
      "{name}, chuyến bay đến Hàn Quốc đang chờ. Duru không muốn bay một mình.",
    ],
    [
      "Duru menyimpan kursi dekat jendela untukmu 🥺",
      "{name}, pesawat ke Korea sudah menunggu. Duru tidak mau terbang sendirian.",
    ],
    [
      "Duru simpan tempat duduk tepi tingkap untuk anda 🥺",
      "{name}, pesawat ke Korea sedang menunggu. Duru tidak mahu terbang seorang diri.",
    ],
    [
      "Duru te guardó la ventanilla 🥺",
      "{name}, el avión a Corea te espera. Duru no quiere volar solo.",
    ],
    [
      "Duruが窓側の席をとっておきました 🥺",
      "{name}さん、韓国行きの飛行機が待っています。Duruはひとりで飛びたくありません。",
    ],
    ["Duru 幫你留了靠窗的位子 🥺", "{name}，飛往韓國的班機在等你。Duru 不想一個人飛。"],
  ),
  // A2
  copyOf(
    [
      "Ramen, gimbap and a rainy alley 🌧️",
      "{name}, your first story opens with a dream of Seoul at night. Where does it go?",
    ],
    [
      "Mì cay, cơm nắm và con hẻm mưa 🌧️",
      "{name}, câu chuyện đầu tiên mở ra bằng một giấc mơ về Seoul ban đêm. Rồi sẽ ra sao?",
    ],
    [
      "Ramyeon, gimbap, dan gang yang hujan 🌧️",
      "{name}, cerita pertamamu dibuka dengan mimpi tentang Seoul di malam hari. Lalu apa?",
    ],
    [
      "Ramyeon, gimbap dan lorong yang hujan 🌧️",
      "{name}, cerita pertama anda bermula dengan mimpi tentang Seoul pada waktu malam. Apa seterusnya?",
    ],
    [
      "Ramen, gimbap y un callejón con lluvia 🌧️",
      "{name}, tu primera historia empieza con un sueño de Seúl de noche. ¿Adónde te lleva?",
    ],
    [
      "ラーメン、三角キンパ、雨の路地 🌧️",
      "{name}さん、最初のストーリーは夜のソウルの夢から始まります。続きはどうなるでしょう。",
    ],
    [
      "泡麵、三角飯糰和下雨的巷子 🌧️",
      "{name}，你的第一個故事從一場首爾夜晚的夢開始。接下來會怎樣？",
    ],
  ),
  // B2
  copyOf(
    [
      "Start with zero Korean 🙌",
      "{name}, no Korean needed. Your very first word comes right after the story.",
    ],
    [
      "Bắt đầu khi chưa biết tiếng Hàn 🙌",
      "{name}, không cần biết tiếng Hàn. Từ đầu tiên đến ngay sau câu chuyện.",
    ],
    [
      "Mulai tanpa bisa bahasa Korea 🙌",
      "{name}, tidak perlu bisa bahasa Korea. Kata pertamamu muncul tepat setelah ceritanya.",
    ],
    [
      "Mula tanpa tahu bahasa Korea 🙌",
      "{name}, tidak perlu tahu bahasa Korea. Perkataan pertama anda datang sejurus selepas cerita.",
    ],
    [
      "Empieza sin saber coreano 🙌",
      "{name}, no necesitas saber coreano. Tu primera palabra llega justo después de la historia.",
    ],
    [
      "韓国語ゼロからで大丈夫 🙌",
      "{name}さん、韓国語は知らなくて大丈夫。最初の言葉はストーリーのすぐ後です。",
    ],
    ["零韓語也能開始 🙌", "{name}，完全不會韓語也沒關係。故事一結束，就學第一個詞。"],
  ),
  // C2
  copyOf(
    [
      "Duru packed for Korea already 🧳",
      "{name}, a week in Korea starts with one short story. Coming along?",
    ],
    [
      "Duru đã xếp hành lý đi Hàn Quốc rồi 🧳",
      "{name}, một tuần ở Hàn Quốc bắt đầu bằng một câu chuyện ngắn. Đi cùng nhé?",
    ],
    [
      "Duru sudah berkemas ke Korea 🧳",
      "{name}, seminggu di Korea dimulai dengan satu cerita singkat. Ikut, yuk?",
    ],
    [
      "Duru sudah berkemas ke Korea 🧳",
      "{name}, seminggu di Korea bermula dengan satu cerita pendek. Mahu ikut?",
    ],
    [
      "Duru ya hizo la maleta para Corea 🧳",
      "{name}, una semana en Corea empieza con una historia corta. ¿Vienes?",
    ],
    [
      "Duruはもう韓国への荷造りを終えました 🧳",
      "{name}さん、韓国での一週間は短いストーリー1つから始まります。一緒に行きませんか。",
    ],
    ["Duru 已經打包好去韓國了 🧳", "{name}，韓國的一週從一個短短的故事開始。一起去嗎？"],
  ),
];
