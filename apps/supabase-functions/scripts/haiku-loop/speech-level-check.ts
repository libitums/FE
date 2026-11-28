// 말 단계 대략 판정(하니스 전용, ADR-0218) — 말풍선 문장 끝 꼴을 세어 해요체 · 반말을 가린다. 최종 판정은 Opus 채점이다.

type Segment = { kind: string; text: string };

const politeEnd = /(요|니다|니까|세요|죠|십시오)$/;
const banmalEnd =
  /(어|아|야|지|냐|니|자|래|게|네|다|까|해|돼|줘|봐|군|걸|데|대|든|라|구|겠|나|와|쟤)$/;
const interjection =
  /^(네|예|아|오|와|헐|대박|응|음|어|아니|그래|진짜|정말|우와|아이고|저런|에이|흠)$/;

/** 말풍선 말에서 문장 끝 꼴을 센다 — 따옴표 안(가르치는 예문)은 뺀다. */
export function endings(segments: readonly Segment[]): { polite: number; banmal: number } {
  let polite = 0;
  let banmal = 0;
  for (const segment of segments) {
    if (segment.kind !== "speech") continue;
    const spoken = segment.text.replace(/'[^']*'|"[^"]*"|「[^」]*」|‘[^’]*’|“[^”]*”/g, "");
    for (const sentence of spoken.split(/(?<=[.!?？！~…])\s+|\n/)) {
      const end = sentence
        .replace(/[\s.!?？！~…,'"()\]\[]+$/u, "")
        .replace(/[\p{Extended_Pictographic}‍️]+$/u, "")
        .replace(/(ㅎ|ㅋ|ㅠ|ㅜ)+$/u, "")
        .replace(/[\s.!?？！~…,]+$/u, "");
      if (!/[가-힣]$/.test(end)) continue;
      const last = end.split(/\s+/).pop() ?? "";
      if (politeEnd.test(last)) polite += 1;
      else if (last.length >= 2 && banmalEnd.test(last) && !interjection.test(last)) banmal += 1;
    }
  }
  return { polite, banmal };
}

/** 기대 말 단계와 견준 코드 판정 — ok · mixed(섞임) · wrong(반대 단계) · unknown(꼴로 알 수 없음). */
export function judgeLevel(segments: readonly Segment[], expect: "polite" | "banmal") {
  const { polite, banmal } = endings(segments);
  if (polite === 0 && banmal === 0) return "unknown";
  const want = expect === "polite" ? polite : banmal;
  const other = expect === "polite" ? banmal : polite;
  if (other === 0) return "ok";
  return want === 0 ? "wrong" : "mixed";
}
