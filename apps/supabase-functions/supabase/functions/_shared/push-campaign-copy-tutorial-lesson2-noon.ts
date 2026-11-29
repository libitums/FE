// 튜토리얼 레슨 2(S2 전) 점심 문구(ADR-0208 개정 ⟨2026-11-29 문구⟩) — 세그먼트 `tutorial-lesson2`. 7번째는 공통 문구(`push-campaign-copy-tutorial.ts`)입니다.
// 방향 A 이야기 장면 · B 작게 · C 풀이 죽은 Duru를 번갈아 놓았습니다(배열 순서 = 시안 3절). 언어 순서는 `COPY_LANGS`.

import { copyOf } from "./push-campaign-copy-shared.ts";
import type { Copy } from "./push-campaign-types.ts";

export const tutorialLesson2Noon: Copy[] = [
  // A1
  copyOf(
    [
      "You know 안녕하세요 now ✨",
      "{name}, next: catch the flight attendant's whole question, 한국은 처음이세요?",
    ],
    [
      "Bạn đã biết 안녕하세요 rồi ✨",
      "{name}, tiếp theo: nghe trọn câu hỏi của tiếp viên, 한국은 처음이세요?",
    ],
    [
      "Kamu sudah tahu 안녕하세요 ✨",
      "{name}, berikutnya: pahami pertanyaan lengkap pramugari, 한국은 처음이세요?",
    ],
    [
      "Anda sudah tahu 안녕하세요 ✨",
      "{name}, seterusnya: fahami soalan penuh pramugari, 한국은 처음이세요?",
    ],
    [
      "Ya sabes decir 안녕하세요 ✨",
      "{name}, ahora entiende la pregunta completa de la azafata: 한국은 처음이세요?",
    ],
    [
      "안녕하세요はもう言えます ✨",
      "{name}さん、次は客室乗務員の質問「한국은 처음이세요?」を丸ごと聞き取りましょう。",
    ],
    ["你已經會說 안녕하세요 了 ✨", "{name}，接下來聽懂空服員的整句問題：한국은 처음이세요?"],
  ),
  // B1
  copyOf(
    [
      "Lesson 2 is just 2 questions ✌️",
      "{name}, fill one blank, build one sentence. Then you're halfway through the tutorial.",
    ],
    [
      "Bài 2 chỉ có 2 câu hỏi ✌️",
      "{name}, điền một chỗ trống, ghép một câu. Thế là xong nửa phần hướng dẫn.",
    ],
    [
      "Pelajaran 2 cuma 2 soal ✌️",
      "{name}, isi satu titik-titik, susun satu kalimat. Lalu kamu sudah setengah jalan tutorial.",
    ],
    [
      "Pelajaran 2 cuma 2 soalan ✌️",
      "{name}, isi satu tempat kosong, susun satu ayat. Kemudian anda sudah separuh tutorial.",
    ],
    [
      "La lección 2 son solo 2 preguntas ✌️",
      "{name}, completa un hueco y arma una frase. Y ya vas por la mitad del tutorial.",
    ],
    [
      "レッスン2は2問だけ ✌️",
      "{name}さん、空欄を1つ埋めて、文を1つ作るだけ。それでチュートリアルの半分です。",
    ],
    ["第 2 課只有 2 題 ✌️", "{name}，填一個空格、組一個句子。這樣新手教學就完成一半了。"],
  ),
  // C1
  copyOf(
    [
      "Duru remembers your 감사합니다 🥺",
      "{name}, you learned two words. Duru wants to hear a whole sentence.",
    ],
    [
      "Duru vẫn nhớ câu 감사합니다 của bạn 🥺",
      "{name}, bạn đã học hai từ. Duru muốn nghe cả một câu.",
    ],
    [
      "Duru ingat 감사합니다 darimu 🥺",
      "{name}, kamu sudah belajar dua kata. Duru ingin dengar satu kalimat utuh.",
    ],
    [
      "Duru ingat 감사합니다 daripada anda 🥺",
      "{name}, anda sudah belajar dua perkataan. Duru mahu dengar satu ayat penuh.",
    ],
    [
      "Duru recuerda tu 감사합니다 🥺",
      "{name}, ya aprendiste dos palabras. Duru quiere oír una frase entera.",
    ],
    [
      "Duruはあなたの감사합니다を覚えています 🥺",
      "{name}さん、言葉を2つ覚えましたね。Duruは文をまるごと聞きたいです。",
    ],
    ["Duru 還記得你的 감사합니다 🥺", "{name}，你已經學會兩個詞。Duru 想聽你說一整句。"],
  ),
  // A2
  copyOf(
    [
      "Hello, and then what? 🤔",
      "{name}, put 안녕하세요 into a real sentence from your story on the plane.",
    ],
    [
      "Xin chào, rồi sao nữa? 🤔",
      "{name}, đặt 안녕하세요 vào một câu thật trong câu chuyện trên máy bay nhé.",
    ],
    [
      "Halo, lalu apa? 🤔",
      "{name}, pakai 안녕하세요 dalam kalimat nyata dari ceritamu di pesawat.",
    ],
    [
      "Helo, kemudian apa? 🤔",
      "{name}, gunakan 안녕하세요 dalam ayat sebenar daripada cerita anda di dalam pesawat.",
    ],
    [
      "Hola, ¿y después qué? 🤔",
      "{name}, usa 안녕하세요 en una frase real de tu historia en el avión.",
    ],
    [
      "あいさつの次は？🤔",
      "{name}さん、機内のストーリーに出てくる本物の文で안녕하세요を使ってみましょう。",
    ],
    ["說完你好，然後呢？🤔", "{name}，把 안녕하세요 放進飛機上故事裡的一句真實對話。"],
  ),
  // B2
  copyOf(
    [
      "Halfway is 2 questions away 🏁",
      "{name}, you know 안녕하세요 and 감사합니다. Lesson 2 turns hello into a full sentence.",
    ],
    [
      "Còn 2 câu hỏi nữa là được nửa đường 🏁",
      "{name}, bạn đã biết 안녕하세요 và 감사합니다. Bài 2 biến lời chào thành một câu trọn vẹn.",
    ],
    [
      "Setengah jalan tinggal 2 soal lagi 🏁",
      "{name}, kamu sudah tahu 안녕하세요 dan 감사합니다. Pelajaran 2 mengubah sapaan jadi kalimat utuh.",
    ],
    [
      "Separuh jalan tinggal 2 soalan lagi 🏁",
      "{name}, anda sudah tahu 안녕하세요 dan 감사합니다. Pelajaran 2 menjadikan sapaan itu ayat penuh.",
    ],
    [
      "La mitad está a 2 preguntas 🏁",
      "{name}, ya sabes 안녕하세요 y 감사합니다. La lección 2 convierte el saludo en una frase.",
    ],
    [
      "あと2問で折り返し 🏁",
      "{name}さん、안녕하세요と감사합니다はもう覚えました。レッスン2ではあいさつを文にします。",
    ],
    [
      "再 2 題就過半 🏁",
      "{name}，你已經會 안녕하세요 和 감사합니다。第 2 課把問候變成完整的句子。",
    ],
  ),
  // C2
  copyOf(
    [
      "Duru wants to reach halfway with you 🥺",
      "{name}, lesson 2 is just 2 questions. Then the flight is half over.",
    ],
    [
      "Duru muốn cùng bạn đi được nửa đường 🥺",
      "{name}, bài 2 chỉ có 2 câu hỏi. Xong là chuyến bay đã qua một nửa.",
    ],
    [
      "Duru ingin sampai setengah jalan bersamamu 🥺",
      "{name}, pelajaran 2 cuma 2 soal. Setelah itu, penerbangan sudah separuh jalan.",
    ],
    [
      "Duru mahu sampai separuh jalan bersama anda 🥺",
      "{name}, pelajaran 2 cuma 2 soalan. Selepas itu, penerbangan sudah separuh jalan.",
    ],
    [
      "Duru quiere llegar a la mitad contigo 🥺",
      "{name}, la lección 2 son solo 2 preguntas. Después, ya vas por la mitad del vuelo.",
    ],
    [
      "Duruはあなたと折り返し地点に行きたい 🥺",
      "{name}さん、レッスン2は2問だけ。終わればフライトの半分です。",
    ],
    ["Duru 想和你一起走到一半 🥺", "{name}，第 2 課只有 2 題。完成後，航程就過半了。"],
  ),
];
