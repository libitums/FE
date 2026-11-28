// 콘텐츠의 영어 칸을 UI 언어 번역으로 바꾸는 자리입니다(ADR-0091 D2). 순수 함수뿐입니다.
//
// 화면 매핑(`englishOf` 등)은 고치지 않습니다 — 그 앞에서 에피소드 전체에 한 번 적용하면 모든 화면이 같은 번역을
// 받습니다. 화면 경로가 닿는 파일이라 `lib/episode-*`는 타입만 가져옵니다.
//
// 화자 이름(QA2-G)은 한국어로만 실려 와서, 에피소드의 `namesEn`이 영어 이름을 주고 그 영어 이름이 다시 번역표의
// 원문이 됩니다 — 영어 화면도 이름 칸만 바뀝니다.

import type { CatalogEntry } from "./episode-catalog";
import type { Episode, EpisodeTranslations } from "./episode-content.model";
import { measureTask } from "./perf-probe";
import type { UiLanguage } from "./ui-copy.contract";

/** 영어가 실리는 칸 이름입니다. 한국어 설명(`whyWrong`) · 로마자 · id는 들지 않습니다. */
const ENGLISH_KEYS: ReadonlySet<string> = new Set(["en", "glossEn", "titleEn"]);
/** 화자 이름이 실리는 칸 이름입니다 — 컷 · 이야기 줄 `speaker`, 에피소드 · 막간 `counterpart`, 전화 줄 `label`. */
const NAME_KEYS: ReadonlySet<string> = new Set(["speaker", "counterpart", "label"]);

type Table = Readonly<Record<string, string>>;

function tableOf(episode: Episode, language: UiLanguage): Table | null {
  const translations: EpisodeTranslations | undefined = episode.translations;
  if (translations === undefined || !(language in translations)) return null;
  return translations[language as keyof EpisodeTranslations] ?? null;
}

/**
 * 「한국어 이름 → 그 언어 이름」 표입니다. 이름 표가 없으면 `null`. 「나」 화자(`플레이어`)는 디코더(`namesOf`)가
 * 이미 뺐으므로 그대로 남습니다.
 */
function namesOf(episode: Episode, table: Table | null): Table | null {
  const names = episode.namesEn;
  if (names === undefined) return null;
  const out: Record<string, string> = {};
  for (const [korean, english] of Object.entries(names)) {
    out[korean] = table?.[english] ?? english;
  }
  return out;
}

function translated(node: unknown, table: Table, names: Table): unknown {
  if (Array.isArray(node)) return node.map((child) => translated(child, table, names));
  if (node === null || typeof node !== "object") return node;
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
    if (typeof value === "string" && ENGLISH_KEYS.has(key)) out[key] = table[value] ?? value;
    else if (typeof value === "string" && NAME_KEYS.has(key)) out[key] = names[value] ?? value;
    else if (value === null || typeof value !== "object") out[key] = value;
    else out[key] = translated(value, table, names);
  }
  return out;
}

/**
 * 그 언어 번역표나 이름 표가 있으면 바꾼 사본, 둘 다 없으면 같은 객체입니다. 영어는 번역표가 없어 이름 칸만
 * 바뀝니다. 입력을 바꾸지 않습니다.
 */
export function localizeEpisode(episode: Episode, language: UiLanguage): Episode {
  const table = language === "en" ? null : tableOf(episode, language);
  const names = namesOf(episode, table);
  if (table === null && names === null) return episode;
  return translated(episode, table ?? {}, names ?? {}) as Episode;
}

const memo = new WeakMap<readonly CatalogEntry[], Map<UiLanguage, readonly CatalogEntry[]>>();

/**
 * 카탈로그의 ready 항목마다 `localizeEpisode`를 적용합니다. 바뀐 항목이 없으면(영어 + 이름 표 없음 등) 같은
 * 카탈로그, 같은 (카탈로그, 언어)면 같은 결과 객체입니다 — 레슨 계획 메모가 항목 참조를 키로 씁니다.
 */
export function localizeCatalog(
  catalog: readonly CatalogEntry[],
  language: UiLanguage,
): readonly CatalogEntry[] {
  let byLanguage = memo.get(catalog);
  if (byLanguage === undefined) {
    byLanguage = new Map();
    memo.set(catalog, byLanguage);
  }
  const cached = byLanguage.get(language);
  if (cached !== undefined) return cached;
  const localized = measureTask("catalog.localize", () =>
    catalog.map((entry) => {
      if (entry.status !== "ready") return entry;
      const episode = localizeEpisode(entry.episode, language);
      return episode === entry.episode ? entry : { ...entry, episode };
    }),
  );
  const result = localized.every((entry, i) => entry === catalog[i]) ? catalog : localized;
  byLanguage.set(language, result);
  return result;
}
