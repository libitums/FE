package com.libitum.host;

import static org.junit.Assert.assertArrayEquals;
import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import java.io.File;
import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;
import org.junit.Before;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

/** 미션 녹음의 순수 규칙 — WAV 머리 · 레벨 · 경로 · 주소 · multipart · 페이로드. iOS {@code MissionRecorderModuleTests}와 같은 표. */
public final class MissionRecorderRulesTest {
  @Rule public TemporaryFolder temp = new TemporaryFolder();
  private File root;

  @Before public void setUp() throws IOException {
    root = new File(temp.newFolder("cache"), MissionRecorderRules.ROOT_NAME);
    assertTrue(root.mkdirs());
  }

  // 서버 `checkWav`가 읽는 칸 그대로: RIFF · WAVE · fmt(16, PCM=1, mono, 16000, 32000, 2, 16) · data 크기.
  @Test public void wavHeaderIs16kMonoPcm16() {
    byte[] header = MissionRecorderRules.wavHeader(32_000);
    assertEquals(44, header.length);
    ByteBuffer view = ByteBuffer.wrap(header).order(ByteOrder.LITTLE_ENDIAN);
    assertEquals("RIFF", new String(header, 0, 4, StandardCharsets.US_ASCII));
    assertEquals(36 + 32_000, view.getInt(4));
    assertEquals("WAVE", new String(header, 8, 4, StandardCharsets.US_ASCII));
    assertEquals("fmt ", new String(header, 12, 4, StandardCharsets.US_ASCII));
    assertEquals(16, view.getInt(16));
    assertEquals(1, view.getShort(20));
    assertEquals(1, view.getShort(22));
    assertEquals(16_000, view.getInt(24));
    assertEquals(32_000, view.getInt(28));
    assertEquals(2, view.getShort(32));
    assertEquals(16, view.getShort(34));
    assertEquals("data", new String(header, 36, 4, StandardCharsets.US_ASCII));
    assertEquals(32_000, view.getInt(40));
  }

  @Test public void thirtySecondsFitsUnderOneMebibyte() {
    assertEquals(480_000, MissionRecorderRules.MAX_SAMPLES);
    assertTrue(44 + MissionRecorderRules.MAX_SAMPLES * 2L <= 1024 * 1024);
  }

  @Test public void pcmBytesAreLittleEndian() {
    short[] samples = {0x0102, (short) 0xFFFE, 0};
    byte[] out = new byte[6];
    MissionRecorderRules.pcmBytes(samples, 2, out);
    assertArrayEquals(new byte[] {0x02, 0x01, (byte) 0xFE, (byte) 0xFF, 0, 0}, out);
  }

  // -60 dB 이하는 0, 0 dB는 1, 사이는 곧게.
  @Test public void levelMapsDecibelsToUnit() {
    assertEquals(0.0, MissionRecorderRules.levelFromDecibels(-160), 1e-9);
    assertEquals(0.0, MissionRecorderRules.levelFromDecibels(-60), 1e-9);
    assertEquals(0.5, MissionRecorderRules.levelFromDecibels(-30), 1e-9);
    assertEquals(1.0, MissionRecorderRules.levelFromDecibels(0), 1e-9);
    assertEquals(1.0, MissionRecorderRules.levelFromDecibels(3), 1e-9);
    assertEquals(0.0, MissionRecorderRules.levelFromDecibels(Double.NaN), 1e-9);
  }

  @Test public void levelOfSamplesUsesRms() {
    assertEquals(0.0, MissionRecorderRules.level(new short[] {0, 0, 0}, 3), 1e-9);
    assertEquals(0.0, MissionRecorderRules.level(new short[0], 0), 1e-9);
    short[] full = {Short.MAX_VALUE, Short.MIN_VALUE, Short.MAX_VALUE, Short.MIN_VALUE};
    assertEquals(1.0, MissionRecorderRules.level(full, 4), 1e-3);
    // 진폭 1/32(약 -30 dB) → 약 0.5.
    short[] quiet = {1024, -1024, 1024, -1024};
    assertEquals(0.5, MissionRecorderRules.level(quiet, 4), 0.01);
  }

  @Test public void secondsTextIsPlainDecimal() {
    assertEquals("1.250", MissionRecorderRules.secondsText(1.25));
    assertEquals("0.000", MissionRecorderRules.secondsText(0.00001));
    assertEquals("30.000", MissionRecorderRules.secondsText(30));
  }

  @Test public void insideAcceptsOnlyWavDirectlyInRoot() throws IOException {
    File wav = new File(root, "abc.wav");
    assertEquals(wav.getCanonicalFile(), MissionRecorderRules.inside(root, wav.getAbsolutePath()));
    String base = root.getAbsolutePath();
    String[] rejected = {
      null, "", "abc.wav", base, base + "/", base + "/../abc.wav", base + "/x/../abc.wav",
      base + "/sub/abc.wav", base + "/abc.jpg", base + "/abc.wav.txt", base + "/.wav",
      base + "/a\0.wav", temp.getRoot().getAbsolutePath() + "/abc.wav",
    };
    for (String path : rejected) assertNull(path, MissionRecorderRules.inside(root, path));
  }

  @Test public void uploadUrlIsHttpsOrLoopbackHttp() {
    assertTrue(MissionRecorderRules.uploadUrlAllowed("https://x.supabase.co/functions/v1/mission-stt"));
    assertTrue(MissionRecorderRules.uploadUrlAllowed("http://127.0.0.1:54321/functions/v1/mission-stt"));
    assertTrue(MissionRecorderRules.uploadUrlAllowed("http://localhost:54321/f"));
    assertTrue(MissionRecorderRules.uploadUrlAllowed("http://10.0.2.2:54321/f"));
    for (String url : new String[] {
      null, "", "http://example.com/f", "file:///etc/passwd", "ftp://x/y", "https://", "not a url", "https:///x",
    }) {
      assertFalse(String.valueOf(url), MissionRecorderRules.uploadUrlAllowed(url));
    }
  }

  @Test public void contentTypeHeaderIsNotForwarded() {
    assertTrue(MissionRecorderRules.forwardsHeader("Authorization"));
    assertFalse(MissionRecorderRules.forwardsHeader("content-type"));
    assertFalse(MissionRecorderRules.forwardsHeader(""));
    assertFalse(MissionRecorderRules.forwardsHeader(null));
  }

  @Test public void multipartBodyHasFieldsThenAudio() {
    Map<String, String> fields = new LinkedHashMap<>();
    fields.put("conversation_id", "c-1");
    fields.put("contract_version", "1");
    byte[] audio = {1, 2, 3};
    byte[] body = MissionRecorderRules.multipart("BOUND", fields, audio);
    String expected =
        "--BOUND\r\nContent-Disposition: form-data; name=\"contract_version\"\r\n\r\n1\r\n"
            + "--BOUND\r\nContent-Disposition: form-data; name=\"conversation_id\"\r\n\r\nc-1\r\n"
            + "--BOUND\r\nContent-Disposition: form-data; name=\"audio\"; filename=\"speech.wav\"\r\n"
            + "Content-Type: audio/wav\r\n\r\n\u0001\u0002\u0003\r\n--BOUND--\r\n";
    assertEquals(expected, new String(body, StandardCharsets.ISO_8859_1));
    assertEquals("multipart/form-data; boundary=BOUND", MissionRecorderRules.contentType("BOUND"));
  }

  // 칸 이름의 따옴표 · 줄바꿈은 퍼센트로 바꿔 머리를 깨지 못하게 한다. 값은 UTF-8 그대로.
  @Test public void multipartEscapesNamesAndKeepsUtf8Values() {
    Map<String, String> fields = new LinkedHashMap<>();
    fields.put("a\"b\r\nc", "한글");
    String body = new String(MissionRecorderRules.multipart("B", fields, new byte[0]), StandardCharsets.UTF_8);
    assertTrue(body, body.startsWith("--B\r\nContent-Disposition: form-data; name=\"a%22b%0D%0Ac\"\r\n\r\n한글\r\n"));
  }

  @Test public void boundaryIsRandomAndTokenSafe() {
    String one = MissionRecorderRules.newBoundary();
    assertTrue(one, one.matches("[A-Za-z0-9-]{20,70}"));
    assertFalse(one.equals(MissionRecorderRules.newBoundary()));
  }

  @Test public void payloadsAreStrings() {
    assertEquals("started", MissionRecorderRules.status("started").get("status"));
    Map<String, String> ok = MissionRecorderRules.ok("/x/a.wav", 1.5);
    assertEquals("ok", ok.get("status"));
    assertEquals("/x/a.wav", ok.get("path"));
    assertEquals("1.500", ok.get("seconds"));
    assertEquals("network", MissionRecorderRules.result("network").get("result"));
    byte[] body = "{\"text\":\"안녕\"}".getBytes(StandardCharsets.UTF_8);
    Map<String, String> response = MissionRecorderRules.response(200, body, body.length);
    assertEquals("response", response.get("result"));
    assertEquals("200", response.get("status"));
    assertEquals("{\"text\":\"안녕\"}", response.get("body"));
    assertEquals(64 * 1024, MissionRecorderRules.BODY_LIMIT);
  }
}
