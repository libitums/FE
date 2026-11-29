// 튜토리얼 레슨 1(S1 전) 점심 문구(ADR-0208 개정 ⟨2026-11-29 문구⟩) — 세그먼트 `tutorial-lesson1`. 7번째는 공통 문구(`push-campaign-copy-tutorial.ts`)입니다.
// 방향 A 이야기 장면 · B 작게 · C 풀이 죽은 Duru를 번갈아 놓았습니다(배열 순서 = 시안 3절). 언어 순서는 `COPY_LANGS`.

import { copyOf } from "./push-campaign-copy-shared.ts";
import type { Copy } from "./push-campaign-types.ts";

export const tutorialLesson1Noon: Copy[] = [
  // A1
  copyOf(
    [
      "The flight attendant is waiting ✈️",
      "{name}, she asked if it's your first time in Korea. Learn to say hello back.",
    ],
    [
      "Tiếp viên đang chờ bạn ✈️",
      "{name}, cô ấy hỏi đây có phải lần đầu bạn đến Hàn Quốc. Học cách chào lại nhé.",
    ],
    [
      "Pramugarinya sedang menunggu ✈️",
      "{name}, dia bertanya apakah ini pertama kalinya kamu ke Korea. Ayo belajar membalas sapaannya.",
    ],
    [
      "Pramugari sedang menunggu ✈️",
      "{name}, dia bertanya sama ada ini kali pertama anda ke Korea. Mari belajar membalas sapaannya.",
    ],
    [
      "La azafata te está esperando ✈️",
      "{name}, te preguntó si es tu primera vez en Corea. Aprende a devolverle el saludo.",
    ],
    [
      "客室乗務員が待っています ✈️",
      "{name}さん、「韓国は初めてですか？」と聞かれました。あいさつの返し方を覚えましょう。",
    ],
    ["空服員在等你 ✈️", "{name}，她問你是不是第一次來韓國。來學怎麼回她一聲你好。"],
  ),
  // B1
  copyOf(
    [
      "Two words. That's lesson 1 ✌️",
      "{name}, 안녕하세요 and 감사합니다, five quick questions, and you know both.",
    ],
    [
      "Hai từ. Đó là bài 1 ✌️",
      "{name}, 안녕하세요 và 감사합니다, năm câu hỏi nhanh là bạn thuộc cả hai.",
    ],
    [
      "Dua kata. Itulah pelajaran 1 ✌️",
      "{name}, 안녕하세요 dan 감사합니다, lima soal cepat, dan kamu hafal keduanya.",
    ],
    [
      "Dua perkataan. Itulah pelajaran 1 ✌️",
      "{name}, 안녕하세요 dan 감사합니다, lima soalan pantas, dan anda tahu kedua-duanya.",
    ],
    [
      "Dos palabras. Eso es la lección 1 ✌️",
      "{name}, 안녕하세요 y 감사합니다: cinco preguntas rápidas y te sabes las dos.",
    ],
    [
      "言葉は2つ。それがレッスン1 ✌️",
      "{name}さん、안녕하세요と감사합니다。5つの短い問題で2つとも覚えられます。",
    ],
    ["兩個詞，就是第 1 課 ✌️", "{name}，안녕하세요 和 감사합니다，五題快問快答就都學會。"],
  ),
  // C1
  copyOf(
    [
      "Duru can't answer for you 🥺",
      "{name}, the flight attendant said 안녕하세요. Learn how to say it back?",
    ],
    [
      "Duru không trả lời thay bạn được 🥺",
      "{name}, tiếp viên đã nói 안녕하세요. Học cách chào lại nhé?",
    ],
    [
      "Duru tidak bisa menjawab untukmu 🥺",
      "{name}, pramugari bilang 안녕하세요. Mau belajar membalasnya?",
    ],
    [
      "Duru tidak boleh jawab untuk anda 🥺",
      "{name}, pramugari berkata 안녕하세요. Mahu belajar membalasnya?",
    ],
    [
      "Duru no puede responder por ti 🥺",
      "{name}, la azafata te dijo 안녕하세요. ¿Aprendes a responderle?",
    ],
    [
      "Duruが代わりに答えることはできません 🥺",
      "{name}さん、客室乗務員に안녕하세요と言われました。返し方を覚えませんか。",
    ],
    ["Duru 沒辦法替你回答 🥺", "{name}，空服員對你說了 안녕하세요。來學怎麼回她？"],
  ),
  // A2
  copyOf(
    [
      "Answer before the plane lands 🛬",
      "{name}, two words get you through your first Korean chat: 안녕하세요 and 감사합니다.",
    ],
    [
      "Trả lời trước khi máy bay hạ cánh 🛬",
      "{name}, hai từ giúp bạn qua cuộc trò chuyện tiếng Hàn đầu tiên: 안녕하세요 và 감사합니다.",
    ],
    [
      "Jawab sebelum pesawat mendarat 🛬",
      "{name}, dua kata untuk obrolan Korea pertamamu: 안녕하세요 dan 감사합니다.",
    ],
    [
      "Jawab sebelum pesawat mendarat 🛬",
      "{name}, dua perkataan untuk perbualan Korea pertama anda: 안녕하세요 dan 감사합니다.",
    ],
    [
      "Responde antes de aterrizar 🛬",
      "{name}, dos palabras bastan para tu primera charla en coreano: 안녕하세요 y 감사합니다.",
    ],
    [
      "着陸する前に答えましょう 🛬",
      "{name}さん、初めての韓国語の会話は2つの言葉で乗り切れます。안녕하세요と감사합니다です。",
    ],
    ["飛機降落前回答她 🛬", "{name}，兩個詞就能撐過你的第一段韓語對話：안녕하세요 和 감사합니다。"],
  ),
  // B2
  copyOf(
    [
      "Lesson 1 fits in a lunch break 🥪",
      "{name}, it's five short questions. Your first Korean word is in the first one.",
    ],
    [
      "Bài 1 vừa đủ cho giờ nghỉ trưa 🥪",
      "{name}, chỉ năm câu hỏi ngắn. Từ tiếng Hàn đầu tiên ở ngay câu đầu.",
    ],
    [
      "Pelajaran 1 cukup untuk istirahat siang 🥪",
      "{name}, hanya lima soal singkat. Kata Korea pertamamu ada di soal pertama.",
    ],
    [
      "Pelajaran 1 muat dalam rehat tengah hari 🥪",
      "{name}, hanya lima soalan pendek. Perkataan Korea pertama anda ada dalam soalan pertama.",
    ],
    [
      "La lección 1 cabe en tu almuerzo 🥪",
      "{name}, son cinco preguntas cortas. Tu primera palabra en coreano está en la primera.",
    ],
    [
      "レッスン1はお昼休みで終わります 🥪",
      "{name}さん、短い問題が5つだけ。最初の韓国語は1問目に出てきます。",
    ],
    ["第 1 課，午休就能上完 🥪", "{name}，只有五道短題。你的第一個韓語詞就在第一題。"],
  ),
  // C2
  copyOf(
    [
      "Duru is practicing 안녕하세요 alone 🥺",
      "{name}, it's more fun with you. Two words, one short lesson.",
    ],
    ["Duru đang tập 안녕하세요 một mình 🥺", "{name}, có bạn sẽ vui hơn. Hai từ, một bài ngắn."],
    [
      "Duru berlatih 안녕하세요 sendirian 🥺",
      "{name}, lebih seru kalau bersamamu. Dua kata, satu pelajaran singkat.",
    ],
    [
      "Duru berlatih 안녕하세요 seorang diri 🥺",
      "{name}, lebih seronok bersama anda. Dua perkataan, satu pelajaran pendek.",
    ],
    [
      "Duru practica 안녕하세요 solo 🥺",
      "{name}, es más divertido contigo. Dos palabras, una lección corta.",
    ],
    [
      "Duruはひとりで안녕하세요を練習中 🥺",
      "{name}さん、一緒のほうが楽しいです。言葉2つ、短いレッスン1つ。",
    ],
    ["Duru 一個人在練 안녕하세요 🥺", "{name}，和你一起比較好玩。兩個詞，一堂短課。"],
  ),
];
