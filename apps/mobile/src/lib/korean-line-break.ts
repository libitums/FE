// 한국어 어절 줄바꿈(`word-break: keep-all`)을 걸어도 되는 글인지 가리는 순수 함수입니다(QA F2-6 · I2-8 — 「안녕하세/요」).
// keep-all은 한국어를 띄어쓰기에서만 접지만, 띄어쓰기 없는 문자(한자 · 가나 · 태국어 · 라오어 · 크메르어 · 미얀마어)에서는 끊을 자리를
// 없앱니다 — 그런 글이 하나라도 섞인 묶음에는 걸지 않습니다.

const HANGUL = /[가-힣ㄱ-ㆎ]/;
const UNSPACED_SCRIPT = /[぀-ヿ㐀-鿿豈-﫿฀-໿က-႟ក-៿]/;

/**
 * 묶음에 한글 글이 하나라도 있고 띄어쓰기 없는 문자가 하나도 없는가. 라틴 글처럼 띄어쓰기로 끊는 글은 keep-all이어도 그대로라
 * 섞여도 됩니다(리뷰). 빈 묶음은 거짓입니다.
 */
export function keepsKoreanWords(texts: readonly string[]): boolean {
  return (
    texts.some((text) => HANGUL.test(text)) && !texts.some((text) => UNSPACED_SCRIPT.test(text))
  );
}
