import { afterEach, expect, test, vi } from "vitest";
import { cleanup, render, screen } from "@lynx-js/react/testing-library";

import { storyRowOf } from "./friend-stories";
import { friendStoriesTestIds as ids } from "./friend-stories.contract";
import { HOUR_MS, STORY_NOW, story } from "./friend-stories.test-support";
import { FriendStoriesRow } from "./FriendStoriesRow";
import { suggestedFriendsOf } from "./suggested-friends";
import { catalogOf, friend, general, room } from "./suggested-friends.test-support";

// `ui` 계층(FS-UI49, QA I2-5 · F1-18): 이야기에서 아직 못 만난(잠긴) 인물의 스토리 칸은 「New」가 아니라 만날 회차다.
// 줄이 잠긴 인물까지 「New」로 세어 채팅 새 기능 모달(「1 of 5 friends met」 · Ep N)과 맞지 않았다.

afterEach(cleanup);

function mount() {
  const catalog = catalogOf([
    friend("m", { name: "미나", unlockEpisode: 3 }),
    general("g", { name: "다은" }),
  ]);
  const rooms = [room("m", false), room("g", false)];
  const row = storyRowOf({
    stories: [
      story("m", { postedAt: STORY_NOW - 1 * HOUR_MS }),
      story("g", { postedAt: STORY_NOW - 2 * HOUR_MS }),
    ],
    rooms,
    suggested: suggestedFriendsOf({ catalog, rooms, earlyAccess: false, now: STORY_NOW }),
    seen: new Set<string>(),
    now: STORY_NOW,
  });
  const noop = vi.fn();
  render(
    <FriendStoriesRow
      row={row}
      now={STORY_NOW}
      onOpenFriend={noop}
      onOpenUnmet={noop}
      onOpenSuggested={noop}
      onWatchAll={noop}
      onFindFriends={noop}
    />,
  );
}

test("FS-UI49. 잠긴 인물은 「Ep. 3」(회색) · 낭독 「만날 회차」, 지금 추가할 수 있는 인물은 「New」 그대로 — 고리는 둘 다 점선", () => {
  mount();
  const locked = screen.getByTestId(ids.unmet("m"));
  expect(locked.textContent).toContain("Ep. 3");
  expect(locked.textContent).not.toContain("New");
  expect(locked.getAttribute("accessibility-label")).toBe("미나's story, Meet in Episode 3");
  expect(locked.querySelector(".story-caption-brand")).toBeNull();
  expect(locked.querySelector("view")?.getAttribute("class")).toContain("story-ring-unmet");

  const addable = screen.getByTestId(ids.unmet("g"));
  expect(addable.textContent).toContain("New");
  expect(addable.getAttribute("accessibility-label")).toBe("다은's story, new friend");
  expect(addable.querySelector(".story-caption-brand")).not.toBeNull();
});
