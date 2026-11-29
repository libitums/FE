// 롤플레이 미션 한 route의 흐름입니다 — 미리보기 → 대화 → (채점) → 리포트, 다시 하기는 미리보기로. 단계는 판의 상태
// (`MissionPhase`)가 정하고 route는 하나입니다(대본형 롤플레이와 같은 방식). 뒤로가기 · 그만두기 · 목록으로는 롤플레이 목록으로 나갑니다.
// 목록에 이 미션의 채점 대기 판(`pendingReports`, ADR-0193)이 있으면 열 때 곧장 채점해 리포트를 보입니다(`mission-finish`).

import { useEffect, useRef, useState } from "@lynx-js/react";
import type { ReactNode } from "@lynx-js/react";

import type { SafeAreaInsets } from "../lib/safe-area";
import { useScreenBack } from "../lib/use-back-handler";
import { missionCardOf } from "../screens/roleplay-mission/mission-model";
import { missionSceneArtOf } from "../screens/roleplay-mission/mission-scene";
import { MissionLoadFailed } from "../screens/roleplay-mission/MissionLoadFailed";
import { MissionPreviewScreen } from "../screens/roleplay-mission/MissionPreviewScreen";
import { MissionReportScreen } from "../screens/roleplay-mission/MissionReportScreen";
import { MissionTalkScreen } from "../screens/roleplay-mission/MissionTalkScreen";
import type { MissionAudioDevice } from "../screens/roleplay-mission/mission-voice.contract";
import type {
  MissionCard,
  MissionList,
  MissionSource,
  MissionVoicePorts,
} from "../screens/roleplay-mission/roleplay-mission.contract";
import { useMissionSession } from "../screens/roleplay-mission/use-mission-session";

export type RoleplayMissionFlowProps = {
  readonly insets: SafeAreaInsets;
  readonly card: MissionCard;
  readonly source: MissionSource;
  readonly voice: MissionVoicePorts;
  /** 이 미션의 채점 대기 판 — 있으면 미리보기 대신 채점 → 리포트로 엽니다. */
  readonly pendingConversationId: string | null;
  readonly onExit: () => void;
  /** 리포트를 받았습니다 — 목록의 최고 기록을 다시 읽습니다. */
  readonly onReport: () => void;
};

export function RoleplayMissionFlow({
  insets,
  card,
  source,
  voice,
  pendingConversationId,
  onExit,
  onReport,
}: RoleplayMissionFlowProps): ReactNode {
  const session = useMissionSession(source, card.item.id);
  const { state } = session;
  useEffect(() => {
    if (pendingConversationId !== null) session.openPending(pendingConversationId);
  }, []);
  // 채점 실패 화면에서 다시 시도한 채점은 리포트 화면 위에서 기다립니다(대화로 돌아가지 않음).
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    if (state.phase === "abandoned") onExit();
    if (state.phase === "report") onReport();
    if (state.phase !== "grading") setRetrying(false);
  }, [state.phase]);

  switch (state.phase) {
    case "preview":
    case "starting":
      return (
        <MissionPreviewScreen
          insets={insets}
          card={card}
          starting={state.phase === "starting"}
          startError={state.startError}
          onStart={session.start}
          onExit={onExit}
        />
      );
    case "report":
    case "grading-failed":
      return (
        <MissionReportScreen
          insets={insets}
          card={card}
          report={state.report}
          gradingFailure={state.gradingFailure}
          grading={false}
          onRetryGrading={() => {
            setRetrying(true);
            session.retryGrading();
          }}
          onPlayAgain={session.reset}
          onExit={onExit}
        />
      );
    case "grading":
      // 채점 실패 뒤 다시 시도 · 채점 대기 판(대화 없이 곧장 채점)은 리포트 화면 위에서 기다립니다.
      if (retrying || state.lines.length === 0) {
        return (
          <MissionReportScreen
            insets={insets}
            card={card}
            report={null}
            gradingFailure={null}
            grading
            onRetryGrading={() => undefined}
            onPlayAgain={session.reset}
            onExit={onExit}
          />
        );
      }
      break;
    case "talking":
    case "awaiting":
    case "ended":
    case "abandoned":
      break;
  }
  return (
    <MissionTalkScreen
      insets={insets}
      card={card}
      state={state}
      onSend={session.send}
      onHint={session.hint}
      onDismissHint={session.dismissHint}
      onQuit={session.quit}
      onKeepGoing={session.keepGoing}
      onFinish={session.finish}
      voice={voice}
    />
  );
}

export type RoleplayMissionRouteProps = Omit<
  RoleplayMissionFlowProps,
  "card" | "voice" | "pendingConversationId"
> & {
  readonly missionId: string;
  /** 기기 녹음 · 재생(호스트 모듈 자리 — 지금은 가짜). */
  readonly device: MissionAudioDevice;
  readonly imageUrlOf: (episodeId: string) => string | null;
  readonly ordinalOf: (episodeId: string) => number | null;
  /** 콘텐츠 그림 경로(`content/images/…`) → 주소 — 대화 화면의 장면 그림(`missionSceneArtOf`: 서버 `sceneArt` → 앱 표). 없으면 표지 그림으로 대체. */
  readonly contentImageUrlOf?: (path: string) => string | null;
};

/** route 입구 — 출처에서 목록을 읽어 미션 칸을 만든 뒤 흐름을 세웁니다. 읽는 동안은 짙은 바탕만 둡니다. */
export function RoleplayMissionRoute(props: RoleplayMissionRouteProps): ReactNode {
  const { missionId, imageUrlOf, ordinalOf, contentImageUrlOf, source, device, ...rest } = props;
  const [list, setList] = useState<MissionList | null>(null);
  // 처음 읽은 채점 대기 판 — 리포트 뒤 목록을 다시 읽어도 흐름이 다시 열리지 않게 처음 값만 씁니다.
  const [pendingAtOpen, setPendingAtOpen] = useState<string | null | undefined>(undefined);
  // 처음 읽기에 실패했는가 — 까닭과 다시 시도 · 목록으로(`MissionLoadFailed`, 2026-11-30 서버 출처).
  const [loadFailed, setLoadFailed] = useState(false);
  const alive = useRef(true);
  const load = () => {
    source.list().then(
      (value) => {
        if (!alive.current) return;
        setList(value);
        setPendingAtOpen(
          (prev) =>
            prev ??
            value.pendingReports?.find((entry) => entry.missionId === missionId)?.conversationId ??
            null,
        );
      },
      // 리포트 뒤 다시 읽기의 실패는 그대로 둡니다 — 이미 연 흐름은 옛 칸으로 이어 갑니다.
      () => {
        if (alive.current) setLoadFailed(true);
      },
    );
  };
  useEffect(() => {
    alive.current = true;
    load();
    return () => {
      alive.current = false;
    };
  }, [source]);
  const listed = list === null ? null : missionCardOf(list, missionId, imageUrlOf, ordinalOf);
  const card =
    listed === null || contentImageUrlOf === undefined
      ? listed
      : {
          ...listed,
          scene: missionSceneArtOf(missionId, contentImageUrlOf, listed.item.sceneArt),
        };
  // 읽는 동안에도 뒤로가기는 목록으로 — 짙은 바탕에는 보이는 닫기가 없습니다.
  useScreenBack(card === null && !loadFailed ? rest.onExit : null);
  // 목록은 읽었는데 이 미션이 없으면(서버에서 꺼짐) 갇히지 않게 목록으로 나갑니다.
  const stuck = list !== null && card === null;
  // 최신 나가기를 ref로 읽습니다 — 갇힌 순간 한 번만 나가고, 렌더마다 새로 오는 콜백 때문에 다시 부르지 않습니다.
  const exit = useRef(rest.onExit);
  exit.current = rest.onExit;
  useEffect(() => {
    if (stuck) exit.current();
  }, [stuck]);
  if (card === null && list === null && loadFailed) {
    return (
      <MissionLoadFailed
        insets={rest.insets}
        onRetry={() => {
          setLoadFailed(false);
          load();
        }}
        onExit={rest.onExit}
      />
    );
  }
  if (card === null) {
    return (
      <view className="roleplay-story-screen-backdrop" data-testid="roleplay-mission-loading" />
    );
  }
  return (
    <RoleplayMissionFlow
      {...rest}
      // 리포트를 받으면 이 route의 칸(최고 기록)도 다시 읽습니다 — Play again 뒤 미리보기가 옛 「Best」를 보이지 않게(QA 4).
      onReport={() => {
        rest.onReport();
        load();
      }}
      source={source}
      card={card}
      voice={{ device, transcribe: source.transcribe, speak: source.speak }}
      pendingConversationId={pendingAtOpen ?? null}
    />
  );
}
