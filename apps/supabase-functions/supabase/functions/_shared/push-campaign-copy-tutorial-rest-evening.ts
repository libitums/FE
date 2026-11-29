// 튜토리얼 나머지(S3 · RP) 저녁 문구(ADR-0208 개정 ⟨2026-11-29 문구⟩) — 세그먼트 `tutorial-rest`. 쉰 지 7일째 저녁은 공통 「멈춘다」 알림입니다.
// 방향 A 이야기 장면 · B 작게 · C 풀이 죽은 Duru를 번갈아 놓았습니다(배열 순서 = 시안 3절). 언어 순서는 `COPY_LANGS`.

import { copyOf } from "./push-campaign-copy-shared.ts";
import type { Copy } from "./push-campaign-types.ts";

export const tutorialRestEvening: Copy[] = [
  // A1
  copyOf(
    [
      "Say it out loud this time 🎙️",
      "{name}, answer the flight attendant in Korean, with your voice or with word tiles.",
    ],
    [
      "Lần này hãy nói thành tiếng 🎙️",
      "{name}, trả lời tiếp viên bằng tiếng Hàn, bằng giọng nói hoặc bằng thẻ từ.",
    ],
    [
      "Kali ini, ucapkan dengan suaramu 🎙️",
      "{name}, jawab pramugari dalam bahasa Korea, dengan suara atau dengan ubin kata.",
    ],
    [
      "Kali ini, sebut dengan suara anda 🎙️",
      "{name}, jawab pramugari dalam bahasa Korea, dengan suara atau dengan jubin perkataan.",
    ],
    [
      "Esta vez, dilo en voz alta 🎙️",
      "{name}, respóndele a la azafata en coreano, con tu voz o con fichas de palabras.",
    ],
    [
      "今度は声に出して 🎙️",
      "{name}さん、客室乗務員に韓国語で答えましょう。声でも、単語カードでも大丈夫です。",
    ],
    ["這次開口說說看 🎙️", "{name}，用韓語回答空服員，用說的或用字卡排都可以。"],
  ),
  // B1
  copyOf(
    [
      "Land in Korea tonight 🛬",
      "{name}, the last part of the tutorial is short. Finish it and the plane lands.",
    ],
    [
      "Hạ cánh xuống Hàn Quốc tối nay 🛬",
      "{name}, phần cuối của hướng dẫn rất ngắn. Hoàn thành là máy bay hạ cánh.",
    ],
    [
      "Mendarat di Korea malam ini 🛬",
      "{name}, bagian akhir tutorial itu singkat. Selesaikan, dan pesawat pun mendarat.",
    ],
    [
      "Mendarat di Korea malam ini 🛬",
      "{name}, bahagian akhir tutorial ini pendek. Habiskan dan pesawat akan mendarat.",
    ],
    [
      "Aterriza en Corea esta noche 🛬",
      "{name}, la última parte del tutorial es corta. Termínala y el avión aterriza.",
    ],
    [
      "今夜、韓国に着陸しよう 🛬",
      "{name}さん、チュートリアルの最後は短めです。終えると飛行機が着陸します。",
    ],
    ["今晚降落韓國 🛬", "{name}，新手教學的最後一段很短。完成它，飛機就降落了。"],
  ),
  // C1
  copyOf(
    [
      "Duru is waiting by the exit 🥺",
      "{name}, one last chat with the flight attendant and your trip begins.",
    ],
    [
      "Duru đang đợi ở cửa ra 🥺",
      "{name}, một cuộc trò chuyện cuối với tiếp viên là chuyến đi bắt đầu.",
    ],
    [
      "Duru menunggu di pintu keluar 🥺",
      "{name}, satu obrolan terakhir dengan pramugari, dan perjalananmu dimulai.",
    ],
    [
      "Duru menunggu di pintu keluar 🥺",
      "{name}, satu perbualan terakhir dengan pramugari dan perjalanan anda bermula.",
    ],
    [
      "Duru te espera en la salida 🥺",
      "{name}, una última charla con la azafata y tu viaje empieza.",
    ],
    ["Duruは出口で待っています 🥺", "{name}さん、客室乗務員と最後に少し話せば、旅が始まります。"],
    ["Duru 在出口等你 🥺", "{name}，和空服員聊完最後一段，你的旅程就開始了。"],
  ),
  // A2
  copyOf(
    [
      "Next stop: Ikseon-dong 🏠",
      "{name}, finish the tutorial and land in Incheon. Your guesthouse in Seoul is next.",
    ],
    [
      "Điểm đến tiếp theo: Ikseon-dong 🏠",
      "{name}, hoàn thành phần hướng dẫn để hạ cánh xuống Incheon. Tiếp theo là nhà nghỉ ở Seoul.",
    ],
    [
      "Pemberhentian berikutnya: Ikseon-dong 🏠",
      "{name}, selesaikan tutorial dan mendarat di Incheon. Berikutnya, penginapanmu di Seoul.",
    ],
    [
      "Destinasi seterusnya: Ikseon-dong 🏠",
      "{name}, habiskan tutorial dan mendarat di Incheon. Seterusnya, rumah tumpangan anda di Seoul.",
    ],
    [
      "Próxima parada: Ikseon-dong 🏠",
      "{name}, termina el tutorial y aterriza en Incheon. Después, tu alojamiento en Seúl.",
    ],
    [
      "次の行き先は益善洞 🏠",
      "{name}さん、チュートリアルを終えて仁川に着陸しましょう。次はソウルの宿です。",
    ],
    ["下一站：益善洞 🏠", "{name}，完成新手教學，在仁川降落。接下來是首爾的民宿。"],
  ),
  // B2
  copyOf(
    [
      "Finish the tutorial tonight? 🌙",
      "{name}, steps left: {steps}. After that, Episode 1 is waiting on your map.",
    ],
    [
      "Hoàn thành phần hướng dẫn tối nay? 🌙",
      "{name}, còn {steps} bước. Sau đó, Episode 1 đang chờ trên bản đồ.",
    ],
    [
      "Selesaikan tutorial malam ini? 🌙",
      "{name}, langkah tersisa: {steps}. Setelah itu, Episode 1 menunggu di peta.",
    ],
    [
      "Habiskan tutorial malam ini? 🌙",
      "{name}, langkah berbaki: {steps}. Selepas itu, Episode 1 menunggu di peta.",
    ],
    [
      "¿Terminas el tutorial esta noche? 🌙",
      "{name}, pasos que faltan: {steps}. Después, el Episode 1 te espera en el mapa.",
    ],
    [
      "今夜チュートリアルを終えませんか 🌙",
      "{name}さん、残り{steps}ステップ。その後はEpisode 1がマップで待っています。",
    ],
    ["今晚完成新手教學？🌙", "{name}，還剩 {steps} 步。接著 Episode 1 就在地圖上等你。"],
  ),
  // C2
  copyOf(
    [
      "Duru wants to hear your Korean 🎙️",
      "{name}, answer the flight attendant out loud. Duru is cheering for you.",
    ],
    [
      "Duru muốn nghe bạn nói tiếng Hàn 🎙️",
      "{name}, hãy trả lời tiếp viên thành tiếng. Duru đang cổ vũ bạn.",
    ],
    [
      "Duru ingin mendengar bahasa Koreamu 🎙️",
      "{name}, jawab pramugari dengan suaramu. Duru mendukungmu.",
    ],
    [
      "Duru mahu dengar bahasa Korea anda 🎙️",
      "{name}, jawab pramugari dengan suara anda. Duru menyokong anda.",
    ],
    [
      "Duru quiere oír tu coreano 🎙️",
      "{name}, respóndele a la azafata en voz alta. Duru te está animando.",
    ],
    [
      "Duruはあなたの韓国語が聞きたい 🎙️",
      "{name}さん、客室乗務員に声に出して答えましょう。Duruが応援しています。",
    ],
    ["Duru 想聽你說韓語 🎙️", "{name}，開口回答空服員吧。Duru 在幫你加油。"],
  ),
];
