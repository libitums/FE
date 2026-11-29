// 가입 보상 결선(ADR-0174, 개정 2026-11-29) — 손님 지도 카드 · 보상 모달 · 엽전 날기는 없습니다. 서버 설정(`signup_reward`)이 아직
// 100인 동안 새 계정이 받으면 그 잔액이 지갑 칩에 들어가는 것으로 충분합니다(모달 없이). 출시 때 서버 설정을 0으로 끄면 지급 0이라
// 이 결선은 묻기만 합니다.
//
// 순서: 로그인했으면 지도가 한가할 때 이 계정의 지급을 이 기기에서 한 번 묻고(기록이 있으면 묻지 않음), 그 첫 물음이 끝날 때까지 엽전
// 출시 지급(ADR-0140)을 미룹니다(`holdsLaunch`) — 서버 지갑이 가입 보상을 먼저 반영합니다. 묻기가 실패하면(오프라인 · RPC 미적용)
// 이번 실행에서는 다시 묻지 않고 출시 흐름을 막지 않습니다.

import { useEffect, useRef, useState } from "@lynx-js/react";

import { signupRewardClient, type SignupRewardClaim } from "../lib/signup-reward-api";
import type { ScreenWiring } from "./screen-wiring";
import {
  deviceSignupRewardStore,
  signupRewardHoldsLaunch,
  signupRewardRecordAfter,
  type SignupRewardRecord,
  type SignupRewardStore,
} from "./signup-reward-record";

export type SignupRewardInput = {
  readonly wiring: ScreenWiring;
  /** 지도 루트이고 다른 겹침 · 안내가 없음. */
  readonly idle: boolean;
  /** 지급 응답의 지갑 잔액을 칩의 서버 잔액으로(받았을 때만). */
  readonly acceptBalance: (balance: number) => void;
  /** 테스트 주입 — 기본은 앱 서버 · 기기 저장소. */
  readonly claim?: () => Promise<SignupRewardClaim | null>;
  readonly store?: SignupRewardStore;
};

export type SignupReward = {
  /** 엽전 출시 지급 · 모달을 미뤄야 함. */
  readonly holdsLaunch: boolean;
};

export function useSignupReward(input: SignupRewardInput): SignupReward {
  const { wiring, idle } = input;
  const store = input.store ?? deviceSignupRewardStore;
  const account = wiring.accountState;
  const signedIn = account === "signed-in";
  const [record, setRecord] = useState<SignupRewardRecord | null>(null);
  const [attempted, setAttempted] = useState(false);
  const inFlight = useRef(false);
  /** 계정이 바뀔 때마다 오릅니다 — 바뀌기 전에 나간 지급 응답은 새 계정에 적지 않습니다. */
  const session = useRef(0);
  const latest = useRef(input);
  latest.current = input;

  // 계정의 기록은 background에서 읽습니다(저장소 · 로그인 읽기). 계정이 바뀌면 다시 읽고 이번 실행의 물음도 새로 셉니다.
  useEffect(() => {
    session.current += 1;
    setRecord(signedIn ? store.read() : null);
    setAttempted(false);
    inFlight.current = false;
  }, [signedIn]);

  useEffect(() => {
    if (!signedIn || !idle || attempted || inFlight.current) return;
    // 이 기기에서 이미 물었으면(받았든 아니든) 다시 묻지 않습니다 — 서버가 정본이지만 요청을 아낍니다.
    if (store.read() !== null) return;
    inFlight.current = true;
    const asked = session.current;
    // 지도가 잠깐 바빠져도(한가 → 아님) 응답은 버리지 않습니다 — 계정이 바뀌었을 때만 버립니다.
    void (input.claim ?? (() => signupRewardClient().claim()))().then((result) => {
      if (asked !== session.current) return;
      inFlight.current = false;
      setAttempted(true);
      if (result === null) return;
      const next = signupRewardRecordAfter(result);
      store.write(next);
      setRecord(next);
      if (result.granted > 0) latest.current.acceptBalance(result.balance);
    });
  }, [signedIn, idle, attempted]);

  return { holdsLaunch: signupRewardHoldsLaunch({ account, record, attempted }) };
}
