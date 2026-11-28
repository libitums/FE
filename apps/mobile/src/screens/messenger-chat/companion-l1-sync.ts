// 학습자 언어(L1) 맞추기입니다(2026-11-17) — 서버 방은 앱 화면 언어를 서버 프로필 `l1`로 보냅니다. 서버는 캐릭터 답 번역 · 교정
// 설명 · 추천 답변 뜻을 이 언어로 만들고, 비어 있으면 영어로 만듭니다(`chat-send-translate.ts`). 출처를 만들 때 한 번, 화면
// 언어를 바꿀 때마다 맞추고, 같은 언어는 다시 보내지 않습니다. 못 맞췄으면 다음 기회에 같은 언어도 다시 보냅니다.
// 서버 l1은 계정에 하나라 다른 기기가 바꿀 수 있습니다(QA R-1, 2026-11-28) — 방에 들어갈 때 · 앱이 앞으로 올 때(`resync`) 같은
// 언어도 다시 맞춥니다. `syncL1`이 서버 값을 읽어 같으면 쓰지 않습니다. 같은 언어가 아직 가는 중이면 겹쳐 보내지 않습니다.

import type { ChatProfileRemote } from "./chat-remote.contract";

export type CompanionL1Sync = { readonly stop: () => void; readonly resync: () => void };

export function companionL1Sync(
  profile: Pick<ChatProfileRemote, "syncL1"> | undefined,
  current: () => string,
  subscribe: (listener: (language: string) => void) => () => void,
): CompanionL1Sync {
  const sync = profile?.syncL1;
  if (sync === undefined) return { stop: () => undefined, resync: () => undefined };
  let sent: string | null = null;
  let flying = 0;
  const send = (l1: string, again = false) => {
    if (l1 === sent && (!again || flying > 0)) return;
    sent = l1;
    flying += 1;
    void sync(l1)
      .catch(() => false)
      .then((ok) => {
        flying -= 1;
        if (!ok && sent === l1) sent = null;
      });
  };
  send(current());
  return { stop: subscribe((l1) => send(l1)), resync: () => send(current(), true) };
}

let active: CompanionL1Sync | null = null;

/** 출처마다 하나 — 앞의 것을 멈추고 새로 시작합니다. */
export function startCompanionL1Sync(...args: Parameters<typeof companionL1Sync>): void {
  active?.stop();
  active = companionL1Sync(...args);
}

export function stopCompanionL1Sync(): void {
  active?.stop();
  active = null;
}

export function resyncCompanionL1(): void {
  active?.resync();
}
