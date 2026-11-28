import { describe, expect, it } from "vitest";

import {
  cssDeclaration,
  cssRuleBody,
  readCssWithoutComments,
} from "../../lib/wcag-contrast.test-support";

// `unit` 계층(QA F3-3): 다시 보내기 대화상자의 버튼 셋이 약 10px 간격으로 겹쳐 「취소」만 보이던 것.
// 앱 상자의 칸은 가로 줄용 `flex: 1 1 0`입니다. 세로로 바꾼 줄에서는 그 0이 높이가 되어, Lynx(Android · iOS 둘 다)가 칸 높이를 0으로 잡고
// 버튼(56)이 칸 밖으로 넘쳐 서로 덮었습니다. 세로 줄의 칸은 내용 높이를 따라야 합니다.

const css = readCssWithoutComments("src/screens/messenger-chat/chat-delivery.css");
const declaration = (selector: RegExp, property: string): string | undefined =>
  cssDeclaration(cssRuleBody(css, selector), property);

describe("chat-delivery.css — 다시 보내기 대화상자", () => {
  it("[UD1] 버튼 줄은 세로이고, 칸은 0 기준으로 줄지 않고 내용 높이를 따른다", () => {
    expect(declaration(/\.chat-unsent-dialog\s+\.chat-modal-actions/, "flex-direction")).toBe(
      "column",
    );
    expect(declaration(/\.chat-unsent-dialog\s+\.chat-modal-action/, "flex")).toBe("0 0 auto");
  });
});
