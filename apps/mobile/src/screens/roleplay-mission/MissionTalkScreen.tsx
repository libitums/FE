import { useEffect, useState } from "@lynx-js/react";
import type { ReactNode } from "@lynx-js/react";

import { MicPermissionSheet } from "../../components/mic-permission/MicPermissionSheet";
import { lightStatusBarIcons } from "../../lib/status-bar-icons";
import { useUiCopy } from "../../lib/ui-copy";
import { useMissionCopy } from "../../lib/ui-copy-roleplay-mission-tables";
import { useScreenBack } from "../../lib/use-back-handler";
import { missionMicMode, missionMicUsable } from "./mission-mic";
import { coverSceneArtOf, sceneLinesOf } from "./mission-scene";
import { canAskHint, canFinishMission } from "./mission-session";
import { missionTestIds as ids } from "./mission-test-ids";
import { MissionComposer } from "./MissionComposer";
import { MissionFeedbackCard } from "./MissionFeedbackCard";
import { MissionHud } from "./MissionHud";
import { MissionMicBar } from "./MissionMicBar";
import {
  MissionGoalToast,
  MissionMyLine,
  MissionSceneArtLayer,
  MissionStatus,
} from "./MissionSceneParts";
import { MissionGoalsSheet } from "./MissionGoalsSheet";
import { MissionLogSheet } from "./MissionSheets";
import { MissionSubtitle } from "./MissionSubtitle";
import { MissionHintCard, MissionSuccessCard } from "./MissionTalkCards";
import type { MissionTalkScreenProps } from "./roleplay-mission.contract";
import { toggleMissionReplay, useMissionAutoPlay } from "./use-mission-autoplay";
import { useMissionMic } from "./use-mission-mic";
import { useMissionTurn } from "./use-mission-turn";
import { MissionTurnBand } from "./MissionTurnBand";
import { missionHeardCheck, missionVoiceNote } from "./mission-voice-note";
import { MissionQuitDialog } from "./MissionQuitDialog";
import { useGoalToast } from "./use-goal-toast";

import "./roleplay-mission-scene.css";

type Typing = { readonly text: string; readonly key: number; readonly voice: boolean };

/**
 * 미션 대화 — 안 A 장면 몰입형 · 말하기 우선(2026-11-29 사용자 결정, 시안 Cazfs5rByU5HgruphBd9CH a01~a13). 장면 그림을 전면에 깔고
 * 상대를 위 절반에, 계산대 위에 자막 상자(이름표 · 한국어 · 번역 · 다시 듣기 / 입력 중 점)와 직전 내 말 한 줄을 둡니다. 위는 작은
 * HUD(목표 점 → 체크리스트 시트 · 남은 턴 · Next · 대화 기록), 아래는 큰 마이크 + Hint + Type. 글 칸은 「글로 쓰기 모드」에서만
 * 섭니다. 힌트 · 교정 · 성공 카드는 단추 줄 위에 떠 있고, 대화 전체는 기록 시트(자동 재생 토글 포함)에서 봅니다. 그만두기 · 끝 · 채점 ·
 * 보내지 못한 글 · 마이크 권한은 #705 그대로입니다.
 */
export function MissionTalkScreen({
  insets,
  card,
  state,
  onSend,
  onHint,
  onDismissHint,
  onQuit,
  onKeepGoing,
  onFinish,
  voice: ports,
}: MissionTalkScreenProps): ReactNode {
  const copy = useUiCopy();
  const mission = useMissionCopy();
  const [confirming, setConfirming] = useState(false);
  const [sheet, setSheet] = useState<"log" | "goals" | null>(null);
  // 확신이 낮아 확인을 부탁하는 받아 적은 글 — Send(voice로 보냄) · Edit(글로 쓰기 모드) · Try again(다시 녹음).
  const [heard, setHeard] = useState<string | null>(null);
  const [typing, setTyping] = useState<Typing | null>(null);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const mic = useMissionMic(ports, state.conversationId);
  const { voice } = mic;
  const toast = useGoalToast(state.goals, mission);
  const autoPlay = useMissionAutoPlay(voice, state.lines);
  // 차례 띠 · 마이크 잠금(시안 C, 2026-11-30) — 상대가 말하는/생각하는 동안 마이크 · 글 보내기는 잠깁니다.
  const turn = useMissionTurn(state, voice.state.playback, autoPlay.pending, mission);
  const { enabled } = turn;
  const { theirs, mine } = sceneLinesOf(state.lines);

  const openTyping = (text: string, viaVoice: boolean) =>
    setTyping((value) => ({ text, key: (value?.key ?? 0) + 1, voice: viaVoice }));
  const tapMic = () => {
    "background only";
    // 확인을 부탁하던 글은 새로 말하면 버립니다 — 실패 안내 옆에 앞 턴의 글이 남지 않게(QA 13).
    if (heard !== null && voice.state.rec === "idle") setHeard(null);
    mic.tap((decision) => {
      if (decision.kind === "send") {
        setHeard(null);
        onSend(decision.text, "voice");
        return;
      }
      setHeard(decision.text);
    });
  };
  const askQuit = () => {
    "background only";
    voice.cancelRecording();
    voice.stopPlayback();
    setSheet(null);
    setConfirming(true);
  };
  useScreenBack(
    confirming ? () => setConfirming(false) : sheet !== null ? () => setSheet(null) : askQuit,
  );

  // 판이 끝나거나 답을 기다리는 동안에는 녹음을 버립니다(마이크 잠금, 문서 §6.1).
  useEffect(() => {
    if (!enabled && voice.state.rec === "recording") voice.cancelRecording();
  }, [enabled]);
  // 다음 내 말이 오면 펼친 교정은 접습니다(지난 교정은 대화 기록에서).
  useEffect(() => {
    setFeedbackOpen(false);
  }, [mine?.id]);

  const name = state.counterpartLabel || card.item.counterpartLabel;
  const replay = (messageId: string) => toggleMissionReplay(voice, messageId);
  const canFinish = canFinishMission(state);
  const endedLabel = state.endReason === null ? null : mission.ended[state.endReason];
  const grading = state.phase === "grading";
  const check = missionHeardCheck(heard, voice.state, mission);
  // 떠 있는 카드는 한 번에 하나 — 힌트 > 펼친 교정 > 성공(작은 화면에서 장면이 가려지지 않게, QA 15).
  const feedback = feedbackOpen && mine !== null && !mine.failed ? mine.correction : null;
  const successShown =
    state.successPrompt === "shown" &&
    state.endReason === null &&
    state.hint === null &&
    feedback === null;
  const floating = state.hint !== null || feedback !== null || successShown;

  return (
    <view
      className="mission-talk-screen"
      data-testid={ids.talk}
      data-statusbar={lightStatusBarIcons}
      data-phase={state.phase}
    >
      <MissionSceneArtLayer art={card.scene ?? coverSceneArtOf(card.imageUrl)} />
      <view
        className={`mission-stage${floating || check !== null || typing !== null ? "" : " mission-stage-open"}`}
        style={{ paddingTop: `${String(insets.top)}px` }}
        accessibility-elements-hidden={confirming || sheet !== null}
      >
        <MissionHud
          goals={state.goals}
          endedLabel={endedLabel}
          logLines={state.lines.length}
          onFinish={canFinish && state.successPrompt === "dismissed" ? onFinish : null}
          finishEnabled={canFinish}
          onQuit={askQuit}
          onLog={() => setSheet("log")}
          onGoals={() => setSheet("goals")}
          hideNext={toast !== null}
        />
        {toast === null ? null : <MissionGoalToast goal={toast} />}
        <view className="mission-stage-gap" />
        {mine === null ? null : (
          <MissionMyLine
            line={mine}
            feedbackOpen={feedback !== null}
            onToggleFeedback={() => setFeedbackOpen((value) => !value)}
            onRetry={onSend}
          />
        )}
        <MissionSubtitle
          name={name}
          theirs={theirs}
          streaming={(state.turn?.bubbles ?? []).map((bubble) => bubble.ko)}
          typing={state.phase === "awaiting"}
          playback={voice.state.playback}
          compact={floating || check !== null || typing !== null}
          dim={voice.state.rec === "recording"}
          speaking={turn.theirTurn}
          onReplay={replay}
        />
        {endedLabel === null || grading ? null : (
          <MissionStatus grading={false} title={endedLabel} body={null} />
        )}
        {state.hint === null ? null : (
          <MissionHintCard
            hint={state.hint}
            listening={voice.state.playback.key === "hint"}
            onListen={
              state.hint.hintNo === undefined
                ? null
                : () => {
                    const hintNo = state.hint?.hintNo;
                    if (hintNo !== undefined) voice.play("hint", { kind: "hint", hint_no: hintNo });
                  }
            }
            onUse={() => {
              openTyping(state.hint?.ko ?? "", false);
              setHeard(null);
              voice.clearCheck();
              onDismissHint();
            }}
            onClose={onDismissHint}
          />
        )}
        {feedback === null || mine === null || state.hint !== null ? null : (
          <view className="mission-floating" bindtap={() => setFeedbackOpen(false)}>
            <MissionFeedbackCard original={mine.ko} correction={feedback} />
          </view>
        )}
        {successShown ? (
          <MissionSuccessCard canFinish={canFinish} onKeepGoing={onKeepGoing} onFinish={onFinish} />
        ) : null}
        {turn.band === null ? null : (
          <MissionTurnBand band={turn.band} name={name} reducedMotion={turn.reducedMotion} />
        )}
        {typing === null ? (
          <MissionMicBar
            enabled={enabled}
            locked={turn.theirTurn}
            glow={turn.band?.speaker === "mine"}
            reducedMotion={turn.reducedMotion}
            turnsSpoken={turn.turnsSpoken}
            micMode={missionMicMode(voice.state)}
            transcribing={voice.state.rec === "transcribing"}
            micUsable={missionMicUsable(voice.state)}
            hintsLeft={state.hintsLeft}
            canHint={canAskHint(state)}
            note={missionVoiceNote(voice.state, mission, copy)}
            heard={heard === null || check === null ? null : { text: heard, check }}
            bottomInset={insets.bottom}
            onMic={tapMic}
            onHint={onHint}
            onType={() => {
              voice.stopPlayback();
              openTyping("", false);
            }}
            onHeardSend={() => {
              if (heard !== null) onSend(heard, "voice");
              setHeard(null);
              voice.clearCheck();
            }}
            onHeardEdit={() => {
              openTyping(heard ?? "", true);
              setHeard(null);
              voice.clearCheck();
            }}
          />
        ) : (
          <MissionComposer
            key={typing.key}
            enabled={enabled}
            hintsLeft={state.hintsLeft}
            canHint={canAskHint(state)}
            initialText={typing.text}
            bottomInset={insets.bottom}
            onSend={(text) => {
              onSend(text, typing.voice ? "voice" : "text");
              setTyping(null);
            }}
            onHint={onHint}
            onSpeak={() => setTyping(null)}
          />
        )}
      </view>
      {grading ? (
        <MissionStatus grading={true} title={mission.ended.finish} body={mission.grading} />
      ) : null}
      {sheet === "log" ? (
        <MissionLogSheet
          lines={state.lines}
          avatar={{ name, imageUrl: null }}
          playback={voice.state.playback}
          autoPlay={autoPlay.on}
          onToggleAutoPlay={autoPlay.toggle}
          onReplay={replay}
          onSend={onSend}
          onClose={() => setSheet(null)}
        />
      ) : null}
      {sheet === "goals" ? (
        <MissionGoalsSheet
          title={card.item.title.en}
          goals={state.goals}
          turnsLeft={state.turnsLeft}
          hintsLeft={state.hintsLeft}
          requiredDone={state.requiredDone}
          onFinish={
            state.requiredDone && state.endReason === null
              ? () => {
                  setSheet(null);
                  onFinish();
                }
              : null
          }
          finishEnabled={canFinish}
          onClose={() => setSheet(null)}
        />
      ) : null}
      <MicPermissionSheet mic={mic.permission} />
      {confirming ? (
        <MissionQuitDialog
          requiredDone={state.requiredDone}
          onClose={() => setConfirming(false)}
          onQuit={onQuit}
        />
      ) : null}
    </view>
  );
}
