import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@lynx-js/react/testing-library";

import { StoryCallScreen } from "./StoryCallScreen";
import { storyCallTestIds as ids, type StoryCallView } from "./story-call.contract";

// `ui` 계층: 통화 단추(QA I6-1 · I6-2) — 대사 면 탭은 다음 줄, Previous는 앞 줄, Pause는 멈춤 · 이어 가기, Mute는 대사
// 소리 끄기, End는 끊김 화면. 넷 다 낭독되는 단추입니다. 진행 규칙은 unit(`story-call-player`)이 집니다.

const audio = vi.hoisted(() => ({
  playAudio: vi.fn<(source: string, onFinished: () => void) => string>(),
  stopAudio: vi.fn<() => void>(),
}));
vi.mock("../../lib/audio", () => audio);
const { playAudio, stopAudio } = audio;

const voiced = "https://cdn/audio/u02/int-1.m4a";
const call: StoryCallView = {
  counterpart: "게스트하우스",
  counterpartAvatarUrl: null,
  backgroundUrl: null,
  lines: [
    {
      kind: "caller",
      label: "게스트하우스",
      text: { ko: "여보세요.", en: "Hello." },
      audioSource: voiced,
      holdMs: 3000,
    },
    {
      kind: "self",
      label: "",
      text: { ko: "네, 맞아요.", en: "Yes, that's right." },
      audioSource: null,
      holdMs: 3000,
    },
    {
      kind: "caller",
      label: "게스트하우스",
      text: { ko: "천천히 와요.", en: "Take your time." },
      audioSource: voiced,
      holdMs: 3000,
    },
  ],
  end: { ko: "뚝.", en: "Click." },
};

beforeEach(() => {
  vi.useFakeTimers();
  playAudio.mockReset();
  stopAudio.mockReset();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const wait = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });
const text = () => screen.getByTestId(ids.lineText).textContent;
const tap = (testId: string) =>
  act(() => {
    fireEvent.tap(screen.getByTestId(testId), {});
  });

function mount() {
  render(
    <StoryCallScreen
      insets={{ top: 0, bottom: 0, left: 0, right: 0 }}
      call={call}
      onComplete={vi.fn<() => void>()}
      onExit={vi.fn<() => void>()}
    />,
  );
  tap(ids.answer);
  wait(1200);
}

test("SCC1. 대사 면을 누르면 시간 · 소리를 기다리지 않고 다음 줄, 마지막 줄에서 누르면 끊김이다", () => {
  mount();
  expect(text()).toBe("여보세요.");
  tap(ids.next);
  expect(text()).toBe("네, 맞아요.");
  tap(ids.next);
  tap(ids.next);
  expect(screen.getByTestId(ids.ended).textContent).toContain("Call ended");
});

test("SCC2. 소리 줄은 시간이 지나도 소리가 끝날 때까지 머문다", () => {
  mount();
  wait(5000);
  expect(text()).toBe("여보세요.");
  act(() => playAudio.mock.calls[0]?.[1]());
  expect(text()).toBe("네, 맞아요.");
});

test("SCC3. Previous는 한 줄 앞으로 — 그 줄의 소리를 다시 튼다", () => {
  mount();
  tap(ids.next);
  tap(ids.previous);
  expect(text()).toBe("여보세요.");
  expect(playAudio).toHaveBeenCalledTimes(2);
});

test("SCC4. Pause는 줄 · 시계 · 소리를 세우고 Resume으로 바뀌며, Resume이면 다시 간다", () => {
  mount();
  tap(ids.next);
  tap(ids.pause);
  expect(screen.getByTestId(ids.pause).getAttribute("accessibility-label")).toBe("Resume");
  const clock = screen.getByTestId(ids.clock).textContent;
  wait(10000);
  expect(text()).toBe("네, 맞아요.");
  expect(screen.getByTestId(ids.clock).textContent).toBe(clock);
  tap(ids.pause);
  expect(screen.getByTestId(ids.pause).getAttribute("accessibility-label")).toBe("Pause");
  wait(3000);
  expect(text()).toBe("천천히 와요.");
});

test("SCC5. Mute는 대사 소리를 끄고(다음 소리 줄도 조용) Unmute로 바뀐다", () => {
  mount();
  expect(playAudio).toHaveBeenCalledTimes(1);
  tap(ids.mute);
  expect(stopAudio).toHaveBeenCalled();
  expect(screen.getByTestId(ids.mute).getAttribute("accessibility-label")).toBe("Unmute");
  tap(ids.next);
  tap(ids.next);
  expect(text()).toBe("천천히 와요.");
  expect(playAudio).toHaveBeenCalledTimes(1);
  // 끈 채로는 소리를 기다리지 않고 시간만으로 넘어갑니다.
  wait(3000);
  expect(screen.getByTestId(ids.ended)).toBeTruthy();
});

test("SCC6. End는 남은 줄 없이 끊김 화면 — 소리를 멈춘다", () => {
  mount();
  tap(ids.end);
  expect(screen.getByTestId(ids.ended).textContent).toContain("Call ended");
  expect(screen.getByTestId(ids.endText).textContent).toBe("뚝.");
  expect(stopAudio).toHaveBeenCalled();
});

test("SCC7. 단추 넷은 낭독되는 단추이고, 대사 면은 대사를 읽은 뒤 「Next line」인 단추다", () => {
  mount();
  const labels = [ids.previous, ids.pause, ids.mute, ids.end, ids.next].map((id) => {
    const node = screen.getByTestId(id);
    expect(node.getAttribute("accessibility-traits")).toBe("button");
    return node.getAttribute("accessibility-label");
  });
  expect(labels).toEqual([
    "Previous",
    "Pause",
    "Mute",
    "End",
    "게스트하우스: 여보세요. Hello. Next line",
  ]);
});
