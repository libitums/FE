// 미션 한 판의 결선입니다 — 출처 포트(`MissionSource`)를 부르고 결과를 순수 리듀서에 넣습니다.
// 화면이 떠 있는 동안에만 결과를 올립니다(늦게 온 응답이 떠난 화면의 상태를 바꾸지 않게). 마지막 턴 · 끝내기면 채점을 스스로 부릅니다.
// 필수를 이룬 판의 그만두기는 끝내기와 같습니다(채점 · 리포트, ADR-0193). 채점 대기 판은 `openPending`으로 곧장 채점합니다.

import { useEffect, useReducer, useRef } from "@lynx-js/react";

import {
  canAbandonMission,
  canAskHint,
  canFinishMission,
  canSendMission,
  initialMissionSession,
  missionSessionReducer,
} from "./mission-session";
import type {
  MissionInputMode,
  MissionSessionState,
  MissionSource,
} from "./roleplay-mission.contract";

/** 턴으로 닫힌 판의 끝 줄을 보이는 시간(스스로 정한 기본값 — 마무리 대사 한 줄을 읽고 자동 재생이 시작될 만큼). */
export const MISSION_END_HOLD_MS = 2500;

export type MissionSessionControl = {
  readonly state: MissionSessionState;
  readonly start: () => void;
  readonly send: (text: string, inputMode: MissionInputMode, retryOf?: string) => void;
  readonly hint: () => void;
  readonly dismissHint: () => void;
  /** 「Mission success!」 카드의 Keep going — 카드만 닫습니다. */
  readonly keepGoing: () => void;
  /** 끝내기 — 필수를 이룬 열린 판을 닫고 채점합니다(`abandon` 없이). */
  readonly finish: () => void;
  /** 채점 대기 판(`pendingReports`)의 리포트를 엽니다 — 미리보기에서 곧장 채점. */
  readonly openPending: (conversationId: string) => void;
  readonly retryGrading: () => void;
  /** 그만두기 — 필수 전이면 서버에 그만둠을 알리고(응답을 기다리지 않음) 판을 닫고, 필수를 이뤘으면 끝내기입니다. */
  readonly quit: () => void;
  readonly reset: () => void;
};

export function useMissionSession(source: MissionSource, missionId: string): MissionSessionControl {
  const [state, dispatch] = useReducer(missionSessionReducer, missionId, initialMissionSession);
  // 제어 함수가 읽는 최신 상태입니다 — 같은 렌더의 함수가 다시 그리기 전에 두 번 불려도(연타 · 받아 적기 중 글 전송) 두 번째가
  // 첫째가 바꾼 상태를 보고 막히게, 리듀서에 넣는 동작을 여기에도 같은 리듀서로 바로 접습니다(리듀서는 순수합니다).
  // 렌더마다 그린 상태로도 맞춥니다 — 렌더의 상태는 그때까지 넣은 동작을 모두 접은 값입니다.
  const live = useRef(state);
  live.current = state;
  const mounted = useRef(true);
  const cancelTurn = useRef<(() => void) | null>(null);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      cancelTurn.current?.();
    };
  }, []);
  const apply = (action: Parameters<typeof dispatch>[0]) => {
    live.current = missionSessionReducer(live.current, action);
    dispatch(action);
  };
  const safe = (action: Parameters<typeof dispatch>[0]) => {
    if (mounted.current) apply(action);
  };

  const grade = (conversationId: string) => {
    const before = live.current;
    apply({ type: "grading-requested" });
    if (live.current === before) return;
    source.finish(conversationId, false).then(
      (value) => safe({ type: "finished", value }),
      () => safe({ type: "finish-failed" }),
    );
  };

  // 판이 닫히면(모든 목표 · 턴 상한 · 끝내기) 채점합니다(PRD §3.6 「자동으로」). 턴으로 닫혔으면(모든 목표 · 턴 상한) 상대역 마무리
  // 대사 · 끝 줄(「Mission complete!」 · 「Out of turns」) · 다 찬 목표를 잠깐 보인 뒤 채점합니다(QA 7, e2e RM-T7) — 끝내기는 곧장.
  useEffect(() => {
    const id = state.conversationId;
    if (state.phase !== "ended" || id === null) return;
    if (state.endReason === "finish") {
      grade(id);
      return;
    }
    const timer = setTimeout(() => {
      if (mounted.current) grade(id);
    }, MISSION_END_HOLD_MS);
    return () => clearTimeout(timer);
  }, [state.phase]);

  return {
    state,
    start: () => {
      "background only";
      if (live.current.phase !== "preview") return;
      apply({ type: "start-requested" });
      source.start(missionId).then(
        (result) =>
          safe(
            result.kind === "started"
              ? { type: "started", value: result.value }
              : { type: "start-rejected", code: result.code },
          ),
        () => safe({ type: "start-rejected", code: "network" }),
      );
    },
    send: (text, inputMode, retryOf) => {
      "background only";
      const now = live.current;
      const conversationId = now.conversationId;
      if (!canSendMission(now) || conversationId === null || text.trim() === "") return;
      apply({ type: "send", text, inputMode, ...(retryOf === undefined ? {} : { retryOf }) });
      cancelTurn.current = source.sendTurn(
        { conversationId, text: text.trim(), inputMode },
        {
          onEvent: (event, data) => safe({ type: "turn-event", event, data }),
          onEnd: () => {
            cancelTurn.current = null;
            safe({ type: "turn-closed" });
          },
        },
      );
    },
    hint: () => {
      "background only";
      const now = live.current;
      const conversationId = now.conversationId;
      if (!canAskHint(now) || conversationId === null) return;
      apply({ type: "hint-requested" });
      source.hint(conversationId).then(
        (result) =>
          safe(
            result.kind === "hint"
              ? { type: "hint-received", value: result.value }
              : { type: "hint-unavailable" },
          ),
        () => safe({ type: "hint-unavailable" }),
      );
    },
    dismissHint: () => apply({ type: "hint-dismissed" }),
    keepGoing: () => apply({ type: "continue" }),
    finish: () => {
      "background only";
      if (!canFinishMission(live.current)) return;
      apply({ type: "finish-requested" });
    },
    openPending: (conversationId) => {
      "background only";
      if (live.current.phase !== "preview") return;
      apply({ type: "pending-opened", conversationId });
      source.finish(conversationId, false).then(
        (value) => safe({ type: "finished", value }),
        () => safe({ type: "finish-failed" }),
      );
    },
    retryGrading: () => {
      "background only";
      const now = live.current;
      if (now.phase === "grading-failed" && now.conversationId !== null) grade(now.conversationId);
    },
    quit: () => {
      "background only";
      const now = live.current;
      // 끝난 판 · 채점 중 · 채점 실패 · 리포트는 이미 닫혀 채점을 기다립니다 — 그만둠을 보내지 않습니다(#705 리뷰).
      if (!canAbandonMission(now)) return;
      cancelTurn.current?.();
      cancelTurn.current = null;
      if (now.requiredDone && now.endReason === null && now.conversationId !== null) {
        apply({ type: "finish-requested" });
        return;
      }
      if (now.conversationId !== null)
        void source.finish(now.conversationId, true).catch(() => undefined);
      apply({ type: "abandoned" });
    },
    reset: () => apply({ type: "reset" }),
  };
}
