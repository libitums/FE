// My words 검색 칸(ADR-0214 D4) — 문항에서 만난 낱말까지 들어 300개 가까이 되는 단어장을 한국어 · 로마자 · 뜻으로 찾습니다.
// 돋보기는 꾸밈이고 칸 이름은 자리표시 글과 같습니다. 글이 있으면 오른쪽에 지우기 단추가 섭니다 — 칸은 `key`를 바꿔 다시 마운트해
// 비웁니다(default-value ""). 키보드가 덮는 높이는 바텀 메뉴 위 목록이라 따로 올리지 않습니다.

import { useState } from "@lynx-js/react";
import type { ReactNode } from "@lynx-js/react";

import { color } from "@libitums/design-tokens";
import cross from "@libitums/icons/lynx/cross";
import search from "@libitums/icons/lynx/search";

import type { WordbookSearchCopy } from "../../lib/ui-copy-more.contract";
import { wordbookTestIds as ids } from "./wordbook.contract";

import "./wordbook-search.css";

type NativeInputEvent = { readonly detail: { readonly value: string } };

const SLOP = { top: "8px", bottom: "8px", left: "8px", right: "8px" } as const;

export function WordbookSearch({
  query,
  copy,
  onQuery,
}: {
  readonly query: string;
  readonly copy: WordbookSearchCopy;
  readonly onQuery: (query: string) => void;
}): ReactNode {
  // 지울 때마다 칸을 새로 그립니다 — 입력 칸은 값을 밖에서 비울 수 없습니다(default-value만).
  const [generation, setGeneration] = useState(0);
  return (
    <view className="wordbook-search">
      <svg
        className="wordbook-search-icon"
        content={search}
        current-color={color.fg["neutral-muted"]}
      />
      <input
        key={`search-${generation}`}
        className="wordbook-search-input"
        data-testid={ids.search}
        default-value=""
        placeholder={copy.placeholder}
        confirm-type="search"
        accessibility-element={true}
        accessibility-label={copy.placeholder}
        bindinput={(event: NativeInputEvent) => {
          "background only";
          // Android는 키보드가 내려가며 같은 글을 한 번 더 보냅니다 — 바뀐 때만 알립니다.
          if (event.detail.value !== query) onQuery(event.detail.value);
        }}
      />
      {query === "" ? null : (
        <view
          className="wordbook-search-clear"
          data-testid={ids.searchClear}
          hit-slop={SLOP}
          accessibility-element={true}
          accessibility-label={copy.clear}
          accessibility-traits="button"
          flatten={false}
          bindtap={() => {
            "background only";
            setGeneration((value) => value + 1);
            onQuery("");
          }}
        >
          <svg
            className="wordbook-search-clear-icon"
            content={cross}
            current-color={color.fg["neutral-muted"]}
          />
        </view>
      )}
    </view>
  );
}
