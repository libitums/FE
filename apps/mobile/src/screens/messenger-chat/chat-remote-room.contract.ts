// 서버 모드 출처(`chat-fixture-remote.ts`)가 받는 의존입니다(ADR-0137) — 그 파일의 줄 수 한도로 따로 둡니다.

import type { RoomState } from "./chat-fixture-room";
import type { ChatMediaHooks } from "./chat-media.contract";
import type { RemotePullDeps } from "./chat-remote-pull";
import type { ChatRemote } from "./chat-remote.contract";

export type RemoteRoomDeps = {
  readonly remote: ChatRemote;
  readonly live: (roomId: string) => RoomState | null;
  readonly changed: (room: RoomState) => void;
  readonly now: () => number;
  readonly openRoomId: () => string | null;
  readonly schedule: (room: RoomState, ms: number, fn: () => void) => void;
  readonly uuid: () => string;
  readonly mediaHooks?: ChatMediaHooks; // 사진 · 음성(ADR-0146)
  readonly preview?: readonly string[]; // 만들 때 기록을 미리 읽을 방(다시 켠 뒤 목록 미리보기)
  readonly roomIds?: () => readonly string[]; // 목록 맞추기가 볼 방 — 없으면 미리 읽을 방
  readonly seen?: RemotePullDeps["seen"]; // 본 마지막 인물 메시지(ADR-0213 개정) — 기록을 읽으면 그 뒤 인물 메시지 수로 안 읽음
};
