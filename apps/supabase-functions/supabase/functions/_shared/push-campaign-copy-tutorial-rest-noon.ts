// 튜토리얼 나머지(S3 · RP) 점심 문구(ADR-0208 개정 ⟨2026-11-29 문구⟩) — 세그먼트 `tutorial-rest`. 7번째는 공통 문구(`push-campaign-copy-tutorial.ts`)입니다.
// 방향 A 이야기 장면 · B 작게 · C 풀이 죽은 Duru를 번갈아 놓았습니다(배열 순서 = 시안 3절). 언어 순서는 `COPY_LANGS`.

import { copyOf } from "./push-campaign-copy-shared.ts";
import type { Copy } from "./push-campaign-types.ts";

export const tutorialRestNoon: Copy[] = [
  // A1
  copyOf(
    [
      '"Your Korean is so good!" 😊',
      "{name}, Koreans often say it after one 안녕하세요. Learn what to say back.",
    ],
    [
      '"Tiếng Hàn của bạn giỏi quá!" 😊',
      "{name}, người Hàn hay nói vậy chỉ sau một câu 안녕하세요. Học cách đáp lại nhé.",
    ],
    [
      '"Bahasa Koreamu bagus sekali!" 😊',
      "{name}, orang Korea sering bilang begitu setelah satu 안녕하세요. Pelajari cara membalasnya.",
    ],
    [
      '"Bahasa Korea anda bagus sekali!" 😊',
      "{name}, orang Korea selalu berkata begitu selepas satu 안녕하세요. Belajar cara membalasnya.",
    ],
    [
      '"¡Qué bien hablas coreano!" 😊',
      "{name}, en Corea te lo dicen tras un solo 안녕하세요. Aprende qué responder.",
    ],
    [
      "「韓国語がお上手ですね！」😊",
      "{name}さん、안녕하세요の一言でよく言われるほめ言葉です。返し方を覚えましょう。",
    ],
    ["「你的韓語說得真好！」😊", "{name}，只說一句 안녕하세요，韓國人就常這樣誇你。來學怎麼回應。"],
  ),
  // B1
  copyOf(
    [
      "Steps left in the tutorial: {steps} 🏁",
      "{name}, finish them and Episode 1 opens: your first day in Seoul.",
    ],
    [
      "Phần hướng dẫn còn {steps} bước 🏁",
      "{name}, xong là mở Episode 1: ngày đầu tiên của bạn ở Seoul.",
    ],
    [
      "Langkah tersisa di tutorial: {steps} 🏁",
      "{name}, selesaikan dan Episode 1 terbuka: hari pertamamu di Seoul.",
    ],
    [
      "Langkah berbaki dalam tutorial: {steps} 🏁",
      "{name}, habiskan dan Episode 1 dibuka: hari pertama anda di Seoul.",
    ],
    [
      "Pasos que faltan del tutorial: {steps} 🏁",
      "{name}, termínalos y se abre el Episode 1: tu primer día en Seúl.",
    ],
    [
      "チュートリアル残り{steps}ステップ 🏁",
      "{name}さん、終えるとEpisode 1が開きます。ソウルでの最初の日です。",
    ],
    ["新手教學還剩 {steps} 步 🏁", "{name}，完成後就開啟 Episode 1：你在首爾的第一天。"],
  ),
  // C1
  copyOf(
    [
      "Duru can see Incheon from here 🥺",
      "{name}, the plane is almost down. Duru wants to land with you.",
    ],
    ["Duru đã thấy Incheon rồi 🥺", "{name}, máy bay sắp hạ cánh. Duru muốn hạ cánh cùng bạn."],
    [
      "Duru sudah bisa melihat Incheon 🥺",
      "{name}, pesawat hampir mendarat. Duru ingin mendarat bersamamu.",
    ],
    [
      "Duru sudah nampak Incheon 🥺",
      "{name}, pesawat hampir mendarat. Duru mahu mendarat bersama anda.",
    ],
    [
      "Duru ya ve Incheon desde aquí 🥺",
      "{name}, el avión casi aterriza. Duru quiere aterrizar contigo.",
    ],
    [
      "Duruにはもう仁川が見えています 🥺",
      "{name}さん、飛行機はもうすぐ着陸です。Duruはあなたと一緒に降りたいです。",
    ],
    ["Duru 已經看得到仁川了 🥺", "{name}，飛機就快降落了。Duru 想和你一起落地。"],
  ),
  // A2
  copyOf(
    [
      "Almost landing in Incheon 🛬",
      "{name}, answer the flight attendant out loud and your trip to Korea begins.",
    ],
    [
      "Sắp hạ cánh xuống Incheon 🛬",
      "{name}, trả lời tiếp viên thành tiếng và chuyến đi Hàn Quốc sẽ bắt đầu.",
    ],
    [
      "Sebentar lagi mendarat di Incheon 🛬",
      "{name}, jawab pramugari dengan suaramu, dan perjalananmu ke Korea dimulai.",
    ],
    [
      "Hampir mendarat di Incheon 🛬",
      "{name}, jawab pramugari dengan suara anda dan perjalanan anda ke Korea bermula.",
    ],
    [
      "Casi aterrizas en Incheon 🛬",
      "{name}, respóndele a la azafata en voz alta y tu viaje a Corea empieza.",
    ],
    [
      "まもなく仁川に着陸します 🛬",
      "{name}さん、客室乗務員に声に出して答えれば、韓国の旅が始まります。",
    ],
    ["即將降落仁川 🛬", "{name}，開口回答空服員，你的韓國之旅就開始了。"],
  ),
  // B2
  copyOf(
    [
      "The finish line is close 🏁",
      "{name}, a few questions and a short role-play with the flight attendant. That's all.",
    ],
    [
      "Sắp về đích rồi 🏁",
      "{name}, vài câu hỏi và một màn nhập vai ngắn với tiếp viên. Chỉ vậy thôi.",
    ],
    [
      "Garis finis sudah dekat 🏁",
      "{name}, beberapa soal dan bermain peran singkat dengan pramugari. Itu saja.",
    ],
    [
      "Garisan penamat sudah dekat 🏁",
      "{name}, beberapa soalan dan main peranan pendek dengan pramugari. Itu sahaja.",
    ],
    [
      "La meta está cerca 🏁",
      "{name}, unas preguntas y un juego de rol corto con la azafata. Nada más.",
    ],
    [
      "ゴールはもうすぐ 🏁",
      "{name}さん、問題がいくつかと、客室乗務員との短いロールプレイ。それだけです。",
    ],
    ["終點就在眼前 🏁", "{name}，幾道題，加上和空服員的簡短角色扮演。就這樣。"],
  ),
  // C2
  copyOf(
    [
      "Duru is so close to Korea 😢",
      "{name}, steps left in the tutorial: {steps}. Then Seoul, together.",
    ],
    [
      "Duru đã ở rất gần Hàn Quốc 😢",
      "{name}, phần hướng dẫn còn {steps} bước. Rồi cùng nhau đến Seoul.",
    ],
    [
      "Duru sudah dekat sekali dengan Korea 😢",
      "{name}, langkah tersisa di tutorial: {steps}. Lalu ke Seoul, bersama.",
    ],
    [
      "Duru sudah sangat dekat dengan Korea 😢",
      "{name}, langkah berbaki dalam tutorial: {steps}. Kemudian ke Seoul, bersama-sama.",
    ],
    [
      "Duru está muy cerca de Corea 😢",
      "{name}, pasos que faltan del tutorial: {steps}. Después, Seúl, juntos.",
    ],
    [
      "Duruは韓国のすぐそばまで来ています 😢",
      "{name}さん、チュートリアル残り{steps}ステップ。その後は一緒にソウルへ。",
    ],
    ["Duru 離韓國好近了 😢", "{name}，新手教學還剩 {steps} 步。接著一起去首爾。"],
  ),
];
