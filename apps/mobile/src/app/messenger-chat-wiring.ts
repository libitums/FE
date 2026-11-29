// 메신저 탭의 결선입니다(messenger-chat-ui spec §7.1 · §11). 대화 출처는 앱 프로세스 싱글턴이고(1단계 가짜 —
// 로그아웃 · 계정 삭제와 무관), 이동 콜백은 `dispatch`를 화면 밖에 둡니다. 배경 전용 라이브러리를 값으로 가져오지 않습니다.

import { reportServerBalance, setServerBalanceListener } from "./server-balance-report";
import type { Dispatch } from "@lynx-js/react";

import {
  createFixtureChatSource,
  type FixtureChatSource,
} from "../screens/messenger-chat/chat-fixture-source";
import { loadAuthSession } from "../lib/auth-session";
import { authUserIdFrom } from "../lib/auth-user-id";
import { chatUnlimited } from "../lib/unlimited-tickets";
import { loadUiLanguage, onUiLanguageSaved } from "../lib/ui-language";
import {
  resyncCompanionL1,
  startCompanionL1Sync,
  stopCompanionL1Sync,
} from "../screens/messenger-chat/companion-l1-sync";
import type { ChatMediaHooks } from "../screens/messenger-chat/chat-media.contract";
import type { ChatRemote } from "../screens/messenger-chat/chat-remote.contract";
import { companionSeed } from "../screens/messenger-chat/companion-roster";
import { GUEST_PREVIEW_MODE, isGuestPreview, localSeedOptions } from "./guest-preview";
import type { ChatFixtureSeed, ChatSource } from "../screens/messenger-chat/chat-source.contract";
import {
  deviceBirthYearStore,
  deviceSnapshotSelfStore,
  deviceUnlockStore,
  GUEST_ACCOUNT_KEY,
  memoryBirthYearStore,
  memorySnapshotSelfStore,
  serverAccountKey,
  type UnlockStore,
} from "../screens/messenger-chat/chat-local-stores";
import { createCoinWallet, type SyncedCoinWallet } from "../screens/messenger-chat/coin-wallet";
import { TRIAL_TOTAL, type ChatTier } from "../screens/messenger-chat/free-turns";
import { createTrialStore, type TrialStore } from "../screens/messenger-chat/trial-store";
import type { EpisodeIntroEventSink } from "../screens/episode-intro/episode-intro.contract";
import { tabRootActions } from "./nav-reducer";
import { deviceReplyIdeasStore } from "../screens/messenger-chat/reply-ideas-pref";
import { deviceLastSeenStore } from "../screens/messenger-chat/chat-last-seen-store";
import type { NavAction } from "./nav-state";
import type { TestStores } from "./messenger-chat-test-stores";

export type MessengerChatWiring = {
  readonly source: ChatSource;
  /** 엽전 지갑입니다 — 번 엽전(앱의 coinCount)을 따라가고 쓴 양은 메모리입니다(spec §5.2). */
  readonly wallet: SyncedCoinWallet;
  /** 체험 인물의 체험 남은 수입니다(ADR-0155) — 서버 방은 서버 지갑이 알려 주고, 앱 안 방은 체험 20통에서 셉니다. */
  readonly trial: TrialStore;
  /** 시험 계정(무제한)이면 unlimited. */
  readonly tier: ChatTier;
  readonly now: () => number;
  /** 제품 사용 이벤트(ADR-0029 「D3 목적 구분」) — 수집하지 않으면 null. */
  readonly eventSink: EpisodeIntroEventSink;
  readonly onOpenChatRoom: (roomId: string) => void;
  readonly onExitChatRoom: () => void;
  /** 새 친구 시트의 Reply — 메신저 탭 루트로 옮겨 그 방을 엽니다(키보드 닫힘 — 방의 1단계 규칙 그대로). */
  readonly onOpenChatRoomFromNewFriend: (roomId: string) => void;
  readonly onGoToJourney: () => void;
  /** 대화 설정(ADR-0126) — 설정 탭 Chats 화면 · 기억 화면을 쌓고 내립니다. */
  readonly onOpenChatSettings: () => void;
  readonly onOpenMyStories: () => void; // 설정 › My stories(ADR-0194)
  readonly onOpenMemories: (characterId: string, name: string) => void;
  /** 인물 앨범(ADR-0150). */
  readonly onOpenAlbum: (roomId: string, name: string) => void;
  /** 방 사이드바 My profile — 설정 탭으로 옮겨 User profile을 쌓습니다(ADR-0156). */
  readonly onOpenMyProfile: () => void;
  readonly onExitChatSettingsStack: () => void;
  /** 목록이 선톡 안내를 받았습니다 — route에서 지웁니다(ADR-0127). */
  readonly onListNoticeShown: () => void;
};

type ImageUrlOf = (relativePath: string) => string | null;

let singleton: FixtureChatSource | null = null;
let singletonKey = ""; // 출처 모드 — fixture · guest-preview · server:<id>, 바뀌면 출처를 새로(계정 전환 · 시험 표시)
/** 서버 사진 · 음성의 바깥 알림(ADR-0146 「앱 연결」) — 앱 세션이 등록합니다(머리 엽전 칩 · 제품 이벤트). 출처는 이 등록부를 부릅니다. */
let mediaHooks: ChatMediaHooks | null = null;
/** 서버 모드의 원격 포트입니다(ADR-0137). 앱 진입점이 끼우고, 테스트는 끼우지 않아 늘 가짜 출처입니다. */
let remoteFactory: (() => ChatRemote) | null = null;
let latestImageUrlOf: ImageUrlOf | null = null;
let walletSingleton: SyncedCoinWallet | null = null;
let trialSingleton: TrialStore | null = null;
/** 테스트가 끼우는 메모리 저장 · 가짜 시계입니다(앱은 기기 저장 · `Date.now`). */
let storeOverride: TestStores | null = null;

/** 해금 기록 저장입니다 — 앱은 지금 계정(출처 키)의 기기 저장, 테스트는 메모리(spec §7.2). */
export function messengerUnlockStore(): UnlockStore {
  return storeOverride?.unlock ?? deviceUnlockStore(sourceKey());
}

const clockNow = (): number => (storeOverride?.now ?? Date.now)();

/** 이미 만들어진 대화 출처입니다(없으면 null) — 해금 확정이 출처에도 알릴 때 씁니다. */
export function currentMessengerChatSource(): FixtureChatSource | null {
  return singleton;
}

/** 테스트 전용: 해금 저장 · 무료 수 원장 저장 · 시계를 끼웁니다. `resetMessengerChatSourceForTests` 뒤에 부릅니다. */
export function setMessengerChatStoresForTests(stores: TestStores): void {
  storeOverride = stores;
}

/**
 * 앱 프로세스 지갑입니다. 렌더 중에는 읽기만 합니다 — 번 엽전을 맞추는 일은 효과(`use-messenger-wallet-sync`)가 합니다
 * (spec §8: 렌더 중 `syncEarned`는 구독자를 렌더 중에 흔들었습니다).
 */
export function messengerChatWallet(earned = 0): SyncedCoinWallet {
  walletSingleton ??= createCoinWallet({ earned });
  return walletSingleton;
}

/**
 * 세션이 내려갈 때 지갑을 버립니다(리뷰 P2-2). 로그아웃 · 계정 전환은 `AppSession`이 새로 서는 일이라, 쓴 양이 남으면
 * 다음 계정의 잔액이 앞 계정의 소비만큼 줄어 보입니다. 지갑 객체는 그대로 두고 쓴 양만 비웁니다 — 새 세션은 첫 렌더에서
 * 이미 이 객체를 쥐기 때문입니다(새 세션 렌더가 앞 세션 해제 효과보다 먼저 지납니다).
 */
export function resetMessengerChatWallet(): void {
  walletSingleton?.resetSpent();
}

/** 체험 남은 수 — 서버 방은 서버 지갑을 읽기 전까지 모름(null), 앱 안 방(가짜 출처)은 체험 20통에서 셉니다. */
function messengerChatTrial(): TrialStore {
  trialSingleton ??= createTrialStore(
    storeOverride?.trial !== undefined
      ? storeOverride.trial
      : sourceKey() === "fixture"
        ? TRIAL_TOTAL
        : null,
  );
  return trialSingleton;
}

/** 테스트만 씁니다 — 다음에 만들 출처의 씨앗입니다(없으면 앱 기본 씨앗). */
let testSeed: ChatFixtureSeed | undefined;

/** 앱 세션이 서버 사진 · 음성 알림을 등록합니다(null = 해제). 출처를 새로 만들지 않습니다. */
export function setMessengerMediaHooks(hooks: ChatMediaHooks | null): void {
  mediaHooks = hooks;
  setServerBalanceListener(hooks?.onBalance ?? null);
}

/** 구매 뒤 다시 읽은 서버 지갑 잔액을 머리 엽전 칩에 알립니다(ADR-0144 2단계) — 자리는 `server-balance-report.ts`입니다. */
export { reportServerBalance };

/** 출처에 넘기는 알림 — 부를 때마다 지금 등록된 것을 봅니다(출처는 앱 프로세스 싱글턴, 세션은 바뀜). */
const forwardedMediaHooks: ChatMediaHooks = {
  onBalance: (balance) => mediaHooks?.onBalance?.(balance),
  // 체험 남은 수(ADR-0155)는 세션이 아니라 이 결선의 체험 저장이 받습니다.
  onTrialRemaining: (remaining) => messengerChatTrial().set(remaining),
  onSettled: (settled) => mediaHooks?.onSettled?.(settled),
  onResendSettled: (settled) => mediaHooks?.onResendSettled?.(settled), // 다시 보내기(ADR-0129 개정)
};

/** 앱 진입점이 서버 포트를 끼웁니다(ADR-0137). null이면 가짜 출처만 씁니다. */
export function setMessengerChatRemote(factory: (() => ChatRemote) | null): void {
  remoteFactory = factory;
}

/** 로그인한 회원이면 서버 모드(사용자마다), 아니면 가짜 — 2026-11-17부터 시험 계정이 아니어도 엽니다(ADR-0128). */
export function sourceKey(): string {
  if (remoteFactory === null || testSeed !== undefined) return GUEST_ACCOUNT_KEY;
  const token = loadAuthSession()?.accessToken;
  const userId = token === undefined ? null : authUserIdFrom(token);
  return userId === null ? GUEST_ACCOUNT_KEY : serverAccountKey(userId);
}

/**
 * 앱이 쓰는 대화 출처입니다. 처음 부를 때 만들고 이후 같은 것을 돌려줍니다.
 *
 * 그림 해석기는 **부를 때마다 최신으로 갈아 끼웁니다**. 앱은 에피소드 콘텐츠가 읽히기 전 첫 렌더에서(`noEpisodeContent`의
 * `() => null`) 결선을 한 번 지나므로, 처음 받은 해석기를 쥐면 아바타 그림이 영영 풀리지 않습니다(device-findings-1 D3).
 */
export function messengerChatSource(imageUrlOf: ImageUrlOf): ChatSource {
  const replaced = latestImageUrlOf !== null && latestImageUrlOf !== imageUrlOf;
  latestImageUrlOf = imageUrlOf;
  const key = sourceKey();
  // 비회원 미리보기(ADR-0166) — 회원과 같은 인물 방을 서버 없이. 회원 · 테스트 씨앗과 출처를 나눠 계정이 바뀌면 새로 만듭니다.
  const guest = key === GUEST_ACCOUNT_KEY && testSeed === undefined && isGuestPreview();
  const mode = guest ? GUEST_PREVIEW_MODE : key;
  if (singleton !== null && mode !== singletonKey) {
    singleton.dispose();
    singleton = null;
    stopCompanionL1Sync(); // 서버 방의 학습자 언어 맞추기(2026-11-17) — 출처와 같이 멈춥니다
    trialSingleton = null; // 체험 수는 계정마다 — 새 출처의 지갑 읽기가 다시 채웁니다
  }
  if (singleton === null) {
    singletonKey = mode;
    const remote = key === "fixture" || remoteFactory === null ? null : remoteFactory();
    // 번역 · 교정 설명이 학습자 화면 언어로 오게 서버 프로필 l1을 맞춥니다(가짜 방은 할 일 없음). 방에 들어갈 때 다시(QA R-1).
    startCompanionL1Sync(remote?.profile, loadUiLanguage, onUiLanguageSaved);
    singleton = createFixtureChatSource({
      imageUrlOf: (relativePath) => latestImageUrlOf?.(relativePath) ?? null,
      onRoomOpen: resyncCompanionL1,
      unlocked: [...messengerUnlockStore().read()],
      // 사진 속 내 모습(ADR-0150) — 계정마다 기기에 적습니다. 테스트는 메모리.
      selfStore: storeOverride === null ? deviceSnapshotSelfStore(key) : memorySnapshotSelfStore(),
      // 생년(ADR-0125) — 계정마다 기기에 적고 서버 방이면 서버 프로필과 맞춥니다. 테스트 씨앗은 씨앗의 생년 그대로.
      birthYearStore:
        storeOverride === null && testSeed === undefined
          ? deviceBirthYearStore(key)
          : memoryBirthYearStore(),
      // 추천 답변 칩 설정(ADR-0156) — 계정마다 기기에 적고 서버 방이면 서버 프로필과 맞춥니다. 테스트는 메모리.
      ...(storeOverride === null && testSeed === undefined
        ? { replyIdeasStore: deviceReplyIdeasStore(key) }
        : {}),
      ...(remote === null
        ? localSeedOptions(testSeed, guest)
        : // 다시 켠 뒤 목록 미리보기 — 열린 방의 서버 기록을 미리 읽습니다(2026-11-17).
          // 본 마지막 인물 메시지(ADR-0213 개정) — 앱이 꺼진 사이 온 선톡 · 반응을 다시 켤 때 안 읽음으로 셉니다(계정마다).
          {
            ...{
              seed: companionSeed(),
              remote,
              mediaHooks: forwardedMediaHooks,
              previewOnStart: true,
            },
            ...(storeOverride === null ? { lastSeen: deviceLastSeenStore(key) } : {}),
          }),
    });
  } else if (replaced) {
    singleton.refreshImages();
  }
  return singleton;
}

/** 테스트가 케이스 사이에 출처를 처음 씨앗으로 되돌립니다. `seed`를 주면 다음 출처가 그 씨앗에서 시작합니다. */
export function resetMessengerChatSourceForTests(seed?: ChatFixtureSeed): void {
  singleton?.dispose();
  singleton = null;
  stopCompanionL1Sync();
  singletonKey = "";
  latestImageUrlOf = null;
  walletSingleton = null;
  trialSingleton = null;
  storeOverride = null;
  testSeed = seed;
}

export type MessengerChatWiringArgs = {
  readonly dispatch: Dispatch<NavAction>;
  readonly imageUrlOf: (relativePath: string) => string | null;
  /** 앱의 보유 엽전입니다(ADR-0116). 아직 모르면 생략합니다. */
  readonly coinCount?: number;
  readonly eventSink?: EpisodeIntroEventSink;
};

export function messengerChatWiring(args: MessengerChatWiringArgs): {
  readonly messengerChat: MessengerChatWiring;
} {
  return {
    messengerChat: {
      source: messengerChatSource(args.imageUrlOf),
      wallet: messengerChatWallet(args.coinCount ?? 0),
      trial: messengerChatTrial(),
      tier: storeOverride?.tier ?? (chatUnlimited() ? "unlimited" : "free"),
      now: clockNow,
      eventSink: args.eventSink ?? null,
      onOpenChatRoom: (roomId) => {
        args.dispatch({ type: "push", screen: { name: "messenger-chat", roomId } });
      },
      onExitChatRoom: () => args.dispatch({ type: "back" }),
      onOpenChatRoomFromNewFriend: (roomId) => {
        for (const action of tabRootActions("messenger")) args.dispatch(action);
        args.dispatch({ type: "push", screen: { name: "messenger-chat", roomId } });
      },
      onGoToJourney: () => {
        // 메신저 스택부터 루트로 접습니다 — 쌓인 방 자리에 접근 안내가 대신 서 있었다면(ADR-0128 리뷰 W1) 접지 않을 때 메신저 탭을
        // 다시 누를 때마다 탭 바 없는 같은 안내가 섭니다. 목록(루트)에서 부르면 아무것도 바꾸지 않습니다.
        args.dispatch({ type: "backToRoot" });
        for (const action of tabRootActions("journey")) args.dispatch(action);
      },
      onOpenChatSettings: () => {
        args.dispatch({ type: "push", screen: { name: "chat-settings" } });
      },
      onOpenMyStories: () => args.dispatch({ type: "push", screen: { name: "my-stories" } }),
      onOpenMemories: (characterId, name) => {
        args.dispatch({
          type: "push",
          screen: { name: "chat-memories", characterId, characterName: name },
        });
      },
      onOpenAlbum: (roomId, name) => {
        args.dispatch({
          type: "push",
          screen: { name: "chat-album", roomId, characterName: name },
        });
      },
      // 지금(메신저) 스택에 쌓습니다 — 설정 탭으로 옮겨 쌓으면 뒤로가 설정 첫 화면에 닿아 방으로 돌아오지 못했습니다.
      onOpenMyProfile: () => {
        args.dispatch({ type: "push", screen: { name: "profile" } });
      },
      onExitChatSettingsStack: () => args.dispatch({ type: "back" }),
      onListNoticeShown: () => {
        args.dispatch({ type: "setListNotice", notice: null });
      },
    },
  };
}
