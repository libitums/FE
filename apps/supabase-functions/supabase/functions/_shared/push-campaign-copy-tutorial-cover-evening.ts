// 튜토리얼 표지(`intro` 전) 저녁 문구(ADR-0208 개정 ⟨2026-11-29 문구⟩) — 세그먼트 `tutorial-cover`. 쉰 지 7일째 저녁은 공통 「멈춘다」 알림입니다.
// 방향 A 이야기 장면 · B 작게 · C 풀이 죽은 Duru를 번갈아 놓았습니다(배열 순서 = 시안 3절). 언어 순서는 `COPY_LANGS`.

import { copyOf } from "./push-campaign-copy-shared.ts";
import type { Copy } from "./push-campaign-types.ts";

export const tutorialCoverEvening: Copy[] = [
  // A1
  copyOf(
    [
      "Who held out that umbrella? ☂️",
      "{name}, a rainy alley, a stranger, a dream on the way to Korea. Your story starts here.",
    ],
    [
      "Ai đã chìa chiếc ô ấy ra? ☂️",
      "{name}, một con hẻm mưa, một người lạ, một giấc mơ trên đường đến Hàn Quốc. Câu chuyện bắt đầu từ đây.",
    ],
    [
      "Siapa yang mengulurkan payung itu? ☂️",
      "{name}, gang yang hujan, orang asing, mimpi dalam perjalanan ke Korea. Ceritamu dimulai di sini.",
    ],
    [
      "Siapa yang menghulurkan payung itu? ☂️",
      "{name}, lorong yang hujan, orang asing, mimpi dalam perjalanan ke Korea. Cerita anda bermula di sini.",
    ],
    [
      "¿Quién te ofreció ese paraguas? ☂️",
      "{name}, un callejón con lluvia, un desconocido, un sueño camino a Corea. Tu historia empieza aquí.",
    ],
    [
      "傘を差し出したのは誰？☂️",
      "{name}さん、雨の路地、知らない誰か、韓国へ向かう途中の夢。ストーリーはここから始まります。",
    ],
    [
      "遞出那把傘的人是誰？☂️",
      "{name}，下雨的巷子、陌生人、飛往韓國途中的一場夢。你的故事從這裡開始。",
    ],
  ),
  // B1
  copyOf(
    [
      "Your first story is free 🎟️",
      "{name}, no ticket needed for the tutorial. Watch the first scenes before bed?",
    ],
    [
      "Câu chuyện đầu tiên miễn phí 🎟️",
      "{name}, phần hướng dẫn không cần vé. Xem vài cảnh đầu trước khi ngủ nhé?",
    ],
    [
      "Cerita pertamamu gratis 🎟️",
      "{name}, tutorial tidak perlu tiket. Tonton adegan pertamanya sebelum tidur?",
    ],
    [
      "Cerita pertama anda percuma 🎟️",
      "{name}, tutorial tidak memerlukan tiket. Tonton babak pertama sebelum tidur?",
    ],
    [
      "Tu primera historia es gratis 🎟️",
      "{name}, el tutorial no usa boletos. ¿Ves las primeras escenas antes de dormir?",
    ],
    [
      "最初のストーリーは無料です 🎟️",
      "{name}さん、チュートリアルにチケットはいりません。寝る前に最初のシーンだけ見ませんか。",
    ],
    ["第一個故事免費 🎟️", "{name}，新手教學不用票券。睡前看看開頭幾個場景？"],
  ),
  // C1
  copyOf(
    [
      "Duru waited at the gate all day 🥺",
      "{name}, your story starts on the plane to Incheon. Board with Duru tonight?",
    ],
    [
      "Duru đã đợi ở cửa ra máy bay cả ngày 🥺",
      "{name}, câu chuyện bắt đầu trên chuyến bay đến Incheon. Tối nay lên máy bay cùng Duru nhé?",
    ],
    [
      "Duru menunggu di gerbang seharian 🥺",
      "{name}, ceritamu dimulai di pesawat ke Incheon. Naik bersama Duru malam ini?",
    ],
    [
      "Duru menunggu di pintu berlepas sepanjang hari 🥺",
      "{name}, cerita anda bermula di dalam pesawat ke Incheon. Naik bersama Duru malam ini?",
    ],
    [
      "Duru esperó en la puerta de embarque todo el día 🥺",
      "{name}, tu historia empieza en el avión a Incheon. ¿Embarcas con Duru esta noche?",
    ],
    [
      "Duruは一日中搭乗口で待っていました 🥺",
      "{name}さん、ストーリーは仁川行きの飛行機から始まります。今夜、Duruと一緒に乗りませんか。",
    ],
    ["Duru 在登機口等了一整天 🥺", "{name}，你的故事從飛往仁川的班機開始。今晚和 Duru 一起登機？"],
  ),
  // A2
  copyOf(
    [
      '"Next time…" Who said that? 🌙',
      "{name}, a night alley in Seoul and a voice you can't place. Your story starts there.",
    ],
    [
      '"Lần sau nhé…" Ai đã nói vậy? 🌙',
      "{name}, một con hẻm đêm ở Seoul và một giọng nói không rõ của ai. Câu chuyện bắt đầu từ đó.",
    ],
    [
      '"Lain kali…" Siapa yang bilang? 🌙',
      "{name}, gang malam di Seoul dan suara yang tak kamu kenali. Ceritamu dimulai dari sana.",
    ],
    [
      '"Lain kali…" Siapa yang berkata begitu? 🌙',
      "{name}, lorong malam di Seoul dan suara yang tidak anda kenali. Cerita anda bermula di situ.",
    ],
    [
      '"La próxima vez…" ¿Quién lo dijo? 🌙',
      "{name}, un callejón de Seúl de noche y una voz que no reconoces. Ahí empieza tu historia.",
    ],
    [
      "「また今度…」と言ったのは誰？🌙",
      "{name}さん、夜のソウルの路地と、誰のものか分からない声。ストーリーはそこから始まります。",
    ],
    ["「下次再…」是誰說的？🌙", "{name}，首爾夜晚的巷子，和一個認不出的聲音。你的故事從那裡開始。"],
  ),
  // B2
  copyOf(
    [
      "You already know 대박 and 화이팅 😉",
      "{name}, that's where your story starts. A few scenes, then your first real word.",
    ],
    [
      "Bạn đã biết 대박 và 화이팅 rồi 😉",
      "{name}, câu chuyện bắt đầu từ đó. Vài cảnh, rồi đến từ thật đầu tiên.",
    ],
    [
      "Kamu sudah tahu 대박 dan 화이팅 😉",
      "{name}, ceritamu dimulai dari situ. Beberapa adegan, lalu kata sungguhan pertamamu.",
    ],
    [
      "Anda sudah tahu 대박 dan 화이팅 😉",
      "{name}, cerita anda bermula di situ. Beberapa babak, kemudian perkataan pertama anda.",
    ],
    [
      "Ya conoces 대박 y 화이팅 😉",
      "{name}, ahí empieza tu historia. Unas escenas y luego tu primera palabra de verdad.",
    ],
    [
      "대박と화이팅はもう知っていますね 😉",
      "{name}さん、ストーリーはそこから始まります。数シーンの後、最初の言葉へ。",
    ],
    [
      "你已經知道 대박 和 화이팅 了 😉",
      "{name}，故事就從這裡開始。看完幾個場景，學第一個真正的詞。",
    ],
  ),
  // C2
  copyOf(
    [
      "Duru keeps dreaming of Seoul 🌙",
      "{name}, night ramen, a rainy alley, lights on the river. Come see the dream.",
    ],
    [
      "Duru cứ mơ về Seoul 🌙",
      "{name}, mì đêm, con hẻm mưa, ánh đèn trên sông. Đến xem giấc mơ ấy nhé.",
    ],
    [
      "Duru terus memimpikan Seoul 🌙",
      "{name}, ramyeon tengah malam, gang yang hujan, lampu di sungai. Ayo lihat mimpinya.",
    ],
    [
      "Duru asyik bermimpi tentang Seoul 🌙",
      "{name}, ramyeon tengah malam, lorong yang hujan, lampu di sungai. Mari lihat mimpi itu.",
    ],
    [
      "Duru no deja de soñar con Seúl 🌙",
      "{name}, ramen de noche, un callejón con lluvia, luces en el río. Ven a ver el sueño.",
    ],
    [
      "Duruはソウルの夢ばかり見ています 🌙",
      "{name}さん、夜のラーメン、雨の路地、川に揺れる灯り。その夢を見に来ませんか。",
    ],
    ["Duru 一直夢見首爾 🌙", "{name}，深夜的泡麵、下雨的巷子、河上的燈光。來看看這場夢吧。"],
  ),
];
