import { readFileSync, readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";

import { afterEach, describe, expect, test, vi } from "vitest";

import {
  unavailableAudioDevice,
  unavailableMissionSource,
} from "../screens/roleplay-mission/mission-unavailable";
import {
  roleplayMissionAudioDevice,
  roleplayMissionSource,
  setRoleplayMissionForTest,
} from "./roleplay-mission-wiring";

// 미션 가짜 출처 · 가짜 기기 · fixture를 release 번들에서 빼는 약속(MD)입니다 — 탐침 화면(DP, ADR-0171)과 같은 수단:
// 번들러가 `__DEV__`를 상수로 바꿔 넣고, 부수 효과 없음 표시로 쓰이지 않는 import를 통째로 버립니다. 실제로 빠졌는지는
// release 번들을 grep해서 봅니다(성능 보고서). 여기서는 그 수단이 코드 모양으로 서 있는지와 `__DEV__`에 따른 갈림을 지킵니다.

const appDir = __dirname;
const srcDir = join(appDir, "..");
const FAKE_MODULES =
  /from "[^"]*\/(mission-fake-source|mission-fake-voice|mission-fake-rules|mission-fake-turn|mission-fake-scripts|mission-fixture)"/;

function productFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return productFiles(path);
    if (!/\.(ts|tsx)$/.test(entry.name) || /(\.test\.|test-support|\.d\.ts$)/.test(entry.name))
      return [];
    return [path];
  });
}

afterEach(() => {
  setRoleplayMissionForTest(null);
  vi.unstubAllGlobals();
});

describe("MD 미션 가짜는 dev 빌드에만", () => {
  test("MD-S1. 가짜 · fixture를 import하는 제품 파일은 dev 전용 자리와 가짜끼리뿐이다", () => {
    const importers = productFiles(srcDir)
      .filter((file) => FAKE_MODULES.test(readFileSync(file, "utf8")))
      .map((file) => relative(srcDir, file).split(sep).join("/"))
      .filter((file) => !/^screens\/roleplay-mission\/mission-fake-/.test(file));
    expect(importers).toEqual(["app/roleplay-mission-dev-fakes.ts"]);
  });

  test("MD-S2. 결선은 dev 전용 자리를 `__DEV__ ?` 삼항으로만 부른다", () => {
    const wiring = readFileSync(join(appDir, "roleplay-mission-wiring.ts"), "utf8");
    expect(wiring).toContain("__DEV__ ? devMissionSource() : null");
    expect(wiring).toContain("__DEV__ ? devMissionAudioDevice() : null");
  });

  // 스위치가 켜진 뒤(출시)로는 release · dev 모두 서버 출처입니다 — 가짜 출처는 개발 미리보기가 끼울 때
  // (`setRoleplayMissionForTest`)와 `fake` 테스터 빌드에서만 섭니다. 로그인이 없는 이 테스트에서 서버 출처의 목록은 실패합니다.
  test("MD-U1. release(__DEV__ = false)에서는 서버 출처 — 빈 출처도 가짜도 아니고, 녹음 모듈이 없으면 음성은 꺼진다", async () => {
    vi.stubGlobal("__DEV__", false);
    setRoleplayMissionForTest(null);
    const source = roleplayMissionSource();
    expect(source).not.toBe(unavailableMissionSource);
    await expect(source.list()).rejects.toThrow("mission list unavailable");
    expect(roleplayMissionAudioDevice()).toBe(unavailableAudioDevice);
    expect(roleplayMissionAudioDevice().play("x", () => undefined)).toBe("unavailable");
  });

  test("MD-U2. dev(__DEV__ = true)에서도 출처는 서버다 — 녹음 모듈이 없는 호스트에서만 가짜 기기 음성이 선다", async () => {
    vi.stubGlobal("__DEV__", true);
    setRoleplayMissionForTest(null);
    await expect(roleplayMissionSource().list()).rejects.toThrow("mission list unavailable");
    expect(roleplayMissionAudioDevice()).not.toBe(unavailableAudioDevice);
  });
});
