// 단어장 기록을 화면 줄로 풉니다(ADR-0169) — 기록에는 ref만 있고 글 · 뜻 · 예문 · 음성은 UI 언어로 바꾼 카탈로그(ADR-0091)에서
// 읽습니다. 그래서 UI 언어를 바꾸면 뜻도 바뀝니다. 카탈로그에서 사라진 에피소드 · 단어는 줄에서 빠집니다(기록은 남김).

import type { CatalogEntry } from "../lib/episode-catalog";
import type { LearningItem } from "../lib/episode-content.model";
import type { LocalDay } from "../lib/learning-progress.contract";
import { wordbookKeyOf, wordbookRecordsOf, wordStatusOf } from "../lib/wordbook";
import type { Wordbook, WordbookRecord, WordStatus } from "../lib/wordbook";

export type WordbookExample = {
  readonly ko: string;
  readonly roman: string;
  readonly meaning: string;
};

export type WordbookEntry = {
  readonly key: string;
  readonly record: WordbookRecord;
  readonly ko: string;
  readonly roman: string;
  readonly meaning: string;
  /** 에피소드 순서(카탈로그 `order`). */
  readonly episodeOrder: number;
  readonly episodeTitle: string;
  readonly status: WordStatus;
  readonly example: WordbookExample | null;
  /** 단어 카드의 낱말 음성 id. */
  readonly audioId: string | null;
  /** 보이는 예문의 소리 id(ADR-0214 D4 「Play example」) — 음성 정보 파일에 있을 때만, 없으면 null. */
  readonly exampleAudioId: string | null;
};

type ReadyEntry = Extract<CatalogEntry, { status: "ready" }>;
type VocabCard = Extract<LearningItem, { type: "VOCAB_CARD" }>;

function cardOf(entry: ReadyEntry, ref: string): VocabCard | null {
  for (const unit of entry.episode.units)
    for (const item of unit.items) if (item.type === "VOCAB_CARD" && item.ref === ref) return item;
  return null;
}

/**
 * `hasAudio`는 낱말 표(`words[]`)의 소리 id가 음성 정보 파일에 있는지입니다(ADR-0214 B) — 카드 없이 만난 낱말의 소리는 운영 버킷에
 * 올라간 뒤에만 켭니다. 주지 않으면 표의 소리를 쓰지 않습니다. 카드 소리는 지금처럼 묻지 않습니다.
 */
export function wordbookEntriesOf(
  book: Wordbook,
  catalog: readonly CatalogEntry[],
  today: LocalDay,
  hasAudio: (audioId: string) => boolean = () => false,
): readonly WordbookEntry[] {
  const entries: WordbookEntry[] = [];
  for (const record of wordbookRecordsOf(book)) {
    const entry = catalog.find(
      (candidate): candidate is ReadyEntry =>
        candidate.status === "ready" && candidate.id === record.episodeId,
    );
    const word = entry?.episode.words.find((candidate) => candidate.id === record.ref);
    if (entry === undefined || word === undefined) continue;
    const card = cardOf(entry, record.ref);
    // 카드가 있으면 카드 예문 · 소리가 이깁니다(지금 소리가 바뀌지 않게), 없으면 낱말 표(ADR-0214 B).
    const example = card?.example ?? word.example;
    const sameExample = card?.example?.ko === word.example?.ko;
    const tableAudio =
      word.audioUrl !== undefined && hasAudio(word.audioUrl) ? word.audioUrl : null;
    // 예문 소리는 보이는 예문과 짝입니다 — 카드 예문이면 카드 소리, 카드에 없고 글이 같으면 낱말 표 소리(ADR-0214 D4).
    const exampleAudio =
      card?.example === undefined || (card.exampleAudioUrl === undefined && sameExample)
        ? word.exampleAudioUrl
        : card.exampleAudioUrl;
    entries.push({
      key: wordbookKeyOf(record.episodeId, record.ref),
      record,
      ko: word.ko,
      roman: word.roman,
      meaning: word.glossEn,
      episodeOrder: entry.order,
      episodeTitle: entry.episode.titleEn ?? entry.title,
      status: wordStatusOf(record, today),
      example:
        example === undefined
          ? null
          : { ko: example.ko, roman: example.roman ?? "", meaning: example.en ?? "" },
      audioId: card === null ? tableAudio : (card.audioUrl ?? null),
      exampleAudioId:
        example !== undefined && exampleAudio !== undefined && hasAudio(exampleAudio)
          ? exampleAudio
          : null,
    });
  }
  return entries;
}

/** 복습 문항이 될 수 있는 줄 — 뜻이 비면 「뜻 고르기」 정답이 빈 단추라 뺍니다(ADR-0214 빈 칸). */
export function isReviewableEntry(entry: WordbookEntry): boolean {
  return entry.meaning !== "";
}

/** 카탈로그(UI 언어)에서 그 에피소드 · 단어를 찾습니다(친구 스토리 단어, ADR-0178 D4). 준비 안 됨 · 없음은 null. */
export function catalogWordOf(
  catalog: readonly CatalogEntry[],
  episodeId: string,
  ref: string,
): { readonly ko: string; readonly roman: string; readonly meaning: string } | null {
  const entry = catalog.find(
    (candidate): candidate is ReadyEntry =>
      candidate.status === "ready" && candidate.id === episodeId,
  );
  const word = entry?.episode.words.find((candidate) => candidate.id === ref);
  return word === undefined ? null : { ko: word.ko, roman: word.roman, meaning: word.glossEn };
}

/** 오답 보기 재료 — 카탈로그 모든 단어의 뜻(중복 없음, UI 언어). */
export function meaningPoolOf(catalog: readonly CatalogEntry[]): readonly string[] {
  const pool: string[] = [];
  for (const entry of catalog) {
    if (entry.status !== "ready") continue;
    for (const word of entry.episode.words)
      if (word.glossEn !== "" && pool.indexOf(word.glossEn) < 0) pool.push(word.glossEn);
  }
  return pool;
}

/** 복습 보기 셋 — 정답 뜻 + 다른 뜻 둘(재료가 모자라면 있는 만큼), 자리는 `seed`로 정합니다. */
export function reviewChoicesOf(
  answer: string,
  pool: readonly string[],
  seed: number,
): readonly string[] {
  const others = pool.filter((meaning) => meaning !== answer);
  const start = others.length === 0 ? 0 : Math.abs(seed) % others.length;
  const distractors: string[] = [];
  for (let i = 0; i < others.length && distractors.length < 2; i += 1)
    distractors.push(others[(start + i) % others.length] as string);
  const at = Math.abs(seed) % (distractors.length + 1);
  return [...distractors.slice(0, at), answer, ...distractors.slice(at)];
}
