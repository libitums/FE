import { afterEach, expect, test, vi } from "vitest";
import { cleanup, fireEvent, screen } from "@lynx-js/react/testing-library";

import { App } from "./App";
import { legacyPassedSeed } from "./test-helpers/progress-seed";
import { renderSignedInApp, signedInBootSession } from "./test-helpers/signed-in-app";
import { manifestTextOf } from "../lib/audio-manifest.test-support";
import { authSessionStorageKey, serializeAuthSession } from "../lib/auth-session";
import { bundledCatalogInput } from "../lib/episode-bundled";
import { CONTENT_AUDIO_MANIFEST_KEY } from "../lib/episode-cache";
import { buildEpisodeCatalog } from "../lib/episode-catalog";
import { learningItemGuideSeenStorageKey } from "../lib/learning-item-guide";
import { allLearningItemGuidesSeenValue } from "../lib/learning-item-guide.test-support";
import { emptyWordbook, saveWordbook, withCardsSeen } from "../lib/wordbook";

// `integration` 계층: 단어 자세히 「Play example」(ADR-0214 D4) — 기기 단어장 · 받아 둔 음성 정보 파일 → 콘텐츠 로더 → 더보기 결선
// → 단어 자세히 → 재생 모듈. 경계 대역은 저장소 · 오디오 모듈뿐입니다(주소는 실제 해석기가 만듭니다).

const bucketAudio = (id: string) =>
  `https://test.supabase.co/storage/v1/object/public/content/audio/${id}.m4a`;

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

/** 실제 내장 카탈로그에서 예문 · 예문 소리가 있는 첫 voca 단어 카드. */
function cardWithExampleAudio(): {
  readonly episodeId: string;
  readonly ref: string;
  readonly exampleAudioId: string;
} {
  const catalog = buildEpisodeCatalog({
    bundled: bundledCatalogInput,
    cache: { manifest: null, episodes: {} },
  });
  for (const entry of catalog) {
    if (entry.status !== "ready") continue;
    for (const unit of entry.episode.units)
      for (const item of unit.items) {
        if (item.type !== "VOCAB_CARD" || item.example === undefined) continue;
        const ref = item.ref ?? "";
        const audio = item.exampleAudioUrl;
        if (ref.indexOf("voca:") !== 0 || audio === undefined) continue;
        if (entry.episode.words.some((word) => word.id === ref))
          return { episodeId: entry.id, ref, exampleAudioId: audio };
      }
  }
  throw new Error("no vocab card with example audio in bundled catalog");
}

async function boot(withManifest: boolean) {
  const card = cardWithExampleAudio();
  const store = new Map<string, string>();
  store.set(authSessionStorageKey, serializeAuthSession(signedInBootSession));
  store.set(learningItemGuideSeenStorageKey, allLearningItemGuidesSeenValue);
  if (withManifest)
    store.set(
      CONTENT_AUDIO_MANIFEST_KEY,
      manifestTextOf({ [card.exampleAudioId]: { duration_ms: 1500, speech_end_ms: 1400 } }),
    );
  const storageModule = {
    get: (key: string) => store.get(key) ?? null,
    set: (key: string, value: string) => void store.set(key, value),
    remove: (key: string) => void store.delete(key),
  };
  const play = vi.fn<(source: string, done: (result: unknown) => void) => void>();
  vi.stubGlobal("NativeModules", {
    StorageModule: storageModule,
    AudioPlaybackModule: { play, stop: vi.fn<() => void>() },
  });
  saveWordbook("guest", withCardsSeen(emptyWordbook, card.episodeId, [card.ref], "2026-11-29"));
  await renderSignedInApp(<App progressSeed={legacyPassedSeed} />, { storageModule });
  fireEvent.tap(screen.getByTestId("ui-lynx-bottom-navigator-item-more"), {});
  fireEvent.tap(screen.getByTestId("more-menu-row-wordbook"), { eventType: "catchEvent" });
  fireEvent.tap(screen.getByTestId("wordbook-row-0"), {});
  return { card, play };
}

test("WPI1. 예문 소리가 음성 정보 파일에 있으면 「Play example」 — 누르면 그 예문 소리를 버킷 주소로 재생", async () => {
  const { card, play } = await boot(true);
  const button = screen.getByTestId("wordbook-play-example");
  expect(button).toHaveAttribute("accessibility-label", "Play example");
  fireEvent.tap(button, {});
  expect(play.mock.calls.map((call) => call[0])).toContain(bucketAudio(card.exampleAudioId));
});

test("WPI2. 음성 정보 파일에 없으면 예문은 보이되 단추는 없다", async () => {
  await boot(false);
  expect(screen.getByTestId("wordbook-word").textContent).toContain("From your story");
  expect(screen.queryByTestId("wordbook-play-example")).not.toBeInTheDocument();
});
