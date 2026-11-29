import { afterEach, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@lynx-js/react/testing-library";

import { clearLessonSpeakingSkip } from "../../lib/lesson-speaking-skip";
import { stubSpeechHost } from "../../lib/speech-host.test-support";
import type { SpeechHostOptions } from "../../lib/speech-host.test-support";
import { tapSpeakWordPrimary } from "./speak-word-controls.test-support";
import { SpeakWordActivity } from "./SpeakWordActivity";

// `ui` 계층: 거부 시트가 거부된 권한을 이름합니다(QA I4-1, ADR-0206 개정) — iOS는 마이크와 음성 인식이 따로입니다.

afterEach(() => {
  cleanup();
  clearLessonSpeakingSkip();
  vi.unstubAllGlobals();
});

function mount(host: SpeechHostOptions) {
  const speech = stubSpeechHost({ answerStatus: true, storage: new Map(), ...host });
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
  return speech;
}

const sheet = () => screen.queryByTestId("mic-permission-sheet");
const sheetText = () => sheet()?.textContent ?? "";
const foreground = () =>
  act(() => {
    lynx.getJSModule("GlobalEventEmitter").emit("contentSyncOpportunity", []);
  });

test("USW-D1. 음성 인식만 거부면 거부 시트가 음성 인식을 켜라고 한다(마이크 안내가 아님)", () => {
  mount({ speechRecognition: "denied" });

  expect(sheet()).toHaveAttribute("data-denied", "speech");
  expect(sheetText()).toContain("Speech recognition is off");
  expect(sheetText()).toContain("Turn on Speech Recognition for Duru in Settings");
  expect(sheetText()).not.toContain("Microphone is off");
});

test("USW-D2. 둘 다 거부면 둘 다 켜라고 한다", () => {
  mount({ microphone: "denied", speechRecognition: "denied" });

  expect(sheet()).toHaveAttribute("data-denied", "both");
  expect(sheetText()).toContain("Microphone and speech recognition are off");
});

test("USW-D3. 처음 말하기에서 마이크를 거부하면 음성 인식은 묻지 않고 마이크 거부 시트가 선다", () => {
  const speech = mount({
    microphone: "not-determined",
    speechRecognition: "not-determined",
    onAsk: "denied",
    storage: new Map([["libitum.mic-primer-seen", "1"]]),
  });

  tapSpeakWordPrimary();

  expect(speech.calls.request).toBe(1);
  expect(speech.permissions.speechRecognition).toBe("not-determined");
  expect(sheet()).toHaveAttribute("data-denied", "microphone");
  expect(sheetText()).toContain("Microphone is off");
});

test("USW-D4. 마이크를 켜고 돌아오면(인식은 아직 미요청) 시트가 닫히고 마이크를 누를 때 인식을 묻는다", () => {
  const speech = mount({ microphone: "denied", speechRecognition: "not-determined" });
  expect(sheet()).toHaveAttribute("data-denied", "microphone");

  speech.permissions.microphone = "granted";
  foreground();

  expect(sheet()).not.toBeInTheDocument();
  expect(screen.getByTestId("speak-word-content")).toHaveAttribute("data-phase", "ready");
});
