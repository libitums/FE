// My words 목록의 한 줄(ADR-0169) — 재생 단추 · 줄 단추(한국어 · 로마자 · 뜻 · 에피소드 · 상태 칩) · 별. 셋은 서로 형제입니다
// (단추 안 단추 금지, 접근성 감사 C2). `WordbookScreen.tsx`에서 옮겼습니다(검색 칸이 더해져 300줄을 넘지 않게).

import type { ReactNode } from "@lynx-js/react";

import { color } from "@libitums/design-tokens";
import volume from "@libitums/icons/lynx/volume";

import type { WordbookEntry } from "../../app/wordbook-entries";
import { WordStarButton } from "../../components/WordStarButton";
import { useUiCopy } from "../../lib/ui-copy";
import { wordbookTestIds as ids, type WordbookScreenProps } from "./wordbook.contract";

export function WordbookRow({
  index,
  entry,
  large,
  sound,
  onOpen,
  onToggleStar,
}: {
  readonly index: number;
  readonly entry: WordbookEntry;
  readonly large: boolean;
  readonly sound: WordbookScreenProps["sound"];
  readonly onOpen: (entry: WordbookEntry) => void;
  readonly onToggleStar: WordbookScreenProps["onToggleStar"];
}): ReactNode {
  const copy = useUiCopy().more.wordbook;
  const source = sound.sourceOf(entry);
  const episode = copy.episodeShort(entry.episodeOrder);
  // 재생 단추는 줄 단추 밖 형제입니다 — 단추 안 단추는 iOS에서 묶이고 Android에서 닿지 않습니다(접근성 감사 C2).
  return (
    <view className={large ? "wordbook-row wordbook-row-large" : "wordbook-row"}>
      <view
        className={source === null ? "wordbook-play wordbook-play-off" : "wordbook-play"}
        data-testid={ids.rowPlay(index)}
        accessibility-element={true}
        accessibility-label={`${copy.play}, ${entry.ko}`}
        accessibility-traits={source === null ? "disabled" : "button"}
        flatten={false}
        bindtap={() => {
          "background only";
          if (source !== null) sound.play(source, false);
        }}
      >
        <svg
          className="wordbook-play-icon"
          content={volume}
          current-color={source === null ? color.fg.disabled : color.brand.strong}
        />
      </view>
      <view
        className="wordbook-row-body"
        data-testid={ids.row(index)}
        accessibility-element={true}
        accessibility-label={`${entry.ko}, ${entry.roman}, ${entry.meaning}, ${episode}, ${copy.status[entry.status]}`}
        accessibility-traits="button"
        flatten={false}
        bindtap={() => {
          "background only";
          onOpen(entry);
        }}
      >
        <view className="wordbook-row-text">
          <view className="wordbook-row-top">
            <text className="wordbook-row-ko">{entry.ko}</text>
            <text className="wordbook-row-roman">{entry.roman}</text>
          </view>
          {/* 뜻이 빈 낱말(낱말 표의 빈 칸, ADR-0214)은 에피소드만 — 앞에 「 · 」가 남지 않게. */}
          <text className="wordbook-row-meaning">
            {entry.meaning === "" ? episode : `${entry.meaning} · ${episode}`}
          </text>
        </view>
        <view className={`wordbook-chip wordbook-chip-${entry.status}`}>
          <text className="wordbook-chip-label">{copy.status[entry.status]}</text>
        </view>
      </view>
      {/* 별은 재생 단추처럼 줄 단추 밖 형제입니다(접근성 감사 C2). 누르는 자리 44의 안쪽 여백만큼 줄 여백 · 간격에 겹칩니다. */}
      <view className="wordbook-row-star">
        <WordStarButton
          word={entry.ko}
          starred={entry.record.starred === true}
          onToggle={(starred) => onToggleStar(entry, starred)}
          testId={ids.rowStar(index)}
        />
      </view>
    </view>
  );
}
