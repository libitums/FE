import { afterAll, afterEach, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@lynx-js/react/testing-library";

import { clearLessonSpeakingSkip } from "../../lib/lesson-speaking-skip";
import { stubSpeechHost } from "../../lib/speech-host.test-support";
import { SpeakWordActivity } from "./SpeakWordActivity";

// `ui` 계층(QA F5-5): Android의 「Open Settings」는 앱 정보 첫 화면까지만 엽니다 — 권한 화면으로 바로 가는 공개 경로가
// 없습니다. 그래서 Android 마이크 거부 시트는 거기서 누를 길(Permissions → Microphone, 허용)을 적습니다. iOS는 설정이
// 앱 화면을 바로 열고 그 안에 마이크 스위치가 있어 기존 문구 그대로입니다(SpeakWordActivity.mic-denied).

// 호스트 globalProps의 앱 버전(Android) — 테스트 렌더러는 첫 렌더의 globalProps를 붙들어 두므로 파일 처음에 한 번 둡니다.
const globals = lynx as unknown as { __globalProps: unknown };
const before = globals.__globalProps;
globals.__globalProps = { appVersion: { platform: "android", name: "1.7.3", build: 32 } };

afterAll(() => {
  globals.__globalProps = before;
});

afterEach(() => {
  cleanup();
  clearLessonSpeakingSkip();
  vi.unstubAllGlobals();
});

test("USW-DA1. Android 마이크 거부 시트는 앱 정보에서 누를 길을 적는다", () => {
  stubSpeechHost({ answerStatus: true, storage: new Map(), microphone: "denied" });
  render(
    <SpeakWordActivity
      questions={[
        {
          pictureUrl: "https://cdn/card.jpg",
          meaning: "card",
          answers: ["카드"],
          romanization: null,
        },
      ]}
      onExit={() => {}}
      onFinish={() => {}}
      mic={{ lessonKey: "ep-01:L2" }}
    />,
  );
  fireEvent(screen.getByTestId("speak-word-picture-image"), new window.Event("bindEvent:load"));

  const sheet = screen.getByTestId("mic-permission-sheet");
  expect(sheet).toHaveAttribute("data-denied", "microphone");
  expect(sheet.textContent).toContain("Microphone is off");
  expect(sheet.textContent).toContain(
    "In Settings, tap Permissions → Microphone and allow it, then come back — we'll check again.",
  );
});
