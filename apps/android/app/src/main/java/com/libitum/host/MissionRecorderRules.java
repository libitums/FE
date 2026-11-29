package com.libitum.host;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.IOException;
import java.net.URI;
import java.net.URISyntaxException;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.TreeMap;
import java.util.UUID;

/**
 * 롤플레이 미션 음성 녹음의 순수 규칙: WAV 머리 · PCM 바이트 · 레벨 · 녹음 폴더 안 경로 · 올릴 주소 · multipart 본문 ·
 * 콜백 페이로드(값은 모두 문자열). 서버 {@code mission-voice-wav.ts}가 16kHz mono 16-bit PCM만 받는다. JVM 단위 테스트로 본다.
 */
final class MissionRecorderRules {
  static final String ROOT_NAME = "mission-recordings";
  static final int SAMPLE_RATE = 16_000;
  static final int MAX_SECONDS = 30;
  static final int MAX_SAMPLES = SAMPLE_RATE * MAX_SECONDS;
  /** 한 번에 읽는 양 = 0.1초. 읽을 때마다 tick 이벤트를 하나 보낸다. */
  static final int CHUNK_SAMPLES = SAMPLE_RATE / 10;
  static final int BODY_LIMIT = 64 * 1024;
  static final String FILE_FIELD = "audio";
  static final String FILE_NAME = "speech.wav";
  static final String FILE_TYPE = "audio/wav";
  /** 이보다 작은 소리는 레벨 0. */
  static final double FLOOR_DECIBELS = -60;

  private MissionRecorderRules() {}

  /** 44바이트 RIFF/WAVE 머리 — fmt(PCM=1, mono, 16000Hz, 16-bit) + data 크기. */
  static byte[] wavHeader(long dataBytes) {
    byte[] out = new byte[44];
    ascii(out, 0, "RIFF");
    int32(out, 4, 36 + dataBytes);
    ascii(out, 8, "WAVE");
    ascii(out, 12, "fmt ");
    int32(out, 16, 16);
    int16(out, 20, 1);
    int16(out, 22, 1);
    int32(out, 24, SAMPLE_RATE);
    int32(out, 28, SAMPLE_RATE * 2L);
    int16(out, 32, 2);
    int16(out, 34, 16);
    ascii(out, 36, "data");
    int32(out, 40, dataBytes);
    return out;
  }

  /** 앞 {@code count}개 표본을 리틀엔디언 바이트로 {@code out}에 쓴다. */
  static void pcmBytes(short[] samples, int count, byte[] out) {
    for (int i = 0; i < count; i++) {
      out[i * 2] = (byte) (samples[i] & 0xFF);
      out[i * 2 + 1] = (byte) ((samples[i] >> 8) & 0xFF);
    }
  }

  /** 표본 RMS → dBFS → 0~1(iOS 미터링과 같은 눈금). */
  static double level(short[] samples, int count) {
    if (count <= 0) return 0;
    double sum = 0;
    for (int i = 0; i < count; i++) {
      double value = samples[i] / 32768.0;
      sum += value * value;
    }
    double rms = Math.sqrt(sum / count);
    return rms <= 0 ? 0 : levelFromDecibels(20 * Math.log10(rms));
  }

  /** -60 dB 이하 0, 0 dB 이상 1, 사이는 곧게. NaN은 0. */
  static double levelFromDecibels(double decibels) {
    if (Double.isNaN(decibels) || decibels <= FLOOR_DECIBELS) return 0;
    if (decibels >= 0) return 1;
    return (decibels - FLOOR_DECIBELS) / -FLOOR_DECIBELS;
  }

  static String secondsText(double seconds) {
    return String.format(Locale.ROOT, "%.3f", seconds);
  }

  static String newFileName() {
    return UUID.randomUUID().toString().toLowerCase(Locale.ROOT) + ".wav";
  }

  /** {@code path}가 {@code root} 바로 안의 {@code <이름>.wav}면 정규화한 파일, 아니면 null. 있는지는 보지 않는다. */
  static File inside(File root, String path) {
    if (root == null || path == null || !path.startsWith("/")) return null;
    if (path.indexOf('\0') >= 0 || !path.endsWith(".wav")) return null;
    for (String segment : path.split("/")) {
      if (segment.equals("..")) return null;
    }
    try {
      File file = new File(path).getCanonicalFile();
      File parent = file.getParentFile();
      if (parent == null || !parent.equals(root.getCanonicalFile())) return null;
      return file.getName().length() > ".wav".length() ? file : null;
    } catch (IOException | SecurityException error) {
      return null;
    }
  }

  /** https(호스트 있음)는 모두, 평문 http는 로컬 개발 서버(localhost · 127.0.0.1 · 에뮬레이터 10.0.2.2)만. */
  static boolean uploadUrlAllowed(String url) {
    if (url == null) return false;
    try {
      URI uri = new URI(url);
      String host = uri.getHost();
      if (host == null || host.isEmpty()) return false;
      if ("https".equals(uri.getScheme())) return true;
      return "http".equals(uri.getScheme())
          && (host.equals("localhost") || host.equals("127.0.0.1") || host.equals("10.0.2.2"));
    } catch (URISyntaxException error) {
      return false;
    }
  }

  /** JS 헤더 중 그대로 실을 것. Content-Type은 multipart 경계가 붙어 호스트가 정한다. */
  static boolean forwardsHeader(String name) {
    return name != null && !name.isEmpty() && !name.equalsIgnoreCase("Content-Type");
  }

  static String newBoundary() {
    return "mission-" + UUID.randomUUID().toString().replace("-", "");
  }

  static String contentType(String boundary) {
    return "multipart/form-data; boundary=" + boundary;
  }

  /** 글 칸(이름순) 다음 파일 칸 {@code audio}(speech.wav, audio/wav). 줄 끝은 CRLF. */
  static byte[] multipart(String boundary, Map<String, String> fields, byte[] audio) {
    ByteArrayOutputStream out = new ByteArrayOutputStream(audio.length + 512);
    for (Map.Entry<String, String> field : new TreeMap<>(fields).entrySet()) {
      utf8(out, "--" + boundary + "\r\nContent-Disposition: form-data; name=\"" + escape(field.getKey())
          + "\"\r\n\r\n" + field.getValue() + "\r\n");
    }
    utf8(out, "--" + boundary + "\r\nContent-Disposition: form-data; name=\"" + FILE_FIELD + "\"; filename=\""
        + FILE_NAME + "\"\r\nContent-Type: " + FILE_TYPE + "\r\n\r\n");
    out.write(audio, 0, audio.length);
    utf8(out, "\r\n--" + boundary + "--\r\n");
    return out.toByteArray();
  }

  static Map<String, String> status(String status) {
    Map<String, String> map = new HashMap<>();
    map.put("status", status);
    return map;
  }

  static Map<String, String> ok(String path, double seconds) {
    Map<String, String> map = status("ok");
    map.put("path", path);
    map.put("seconds", secondsText(seconds));
    return map;
  }

  static Map<String, String> result(String result) {
    Map<String, String> map = new HashMap<>();
    map.put("result", result);
    return map;
  }

  static Map<String, String> response(int code, byte[] body, int length) {
    Map<String, String> map = result("response");
    map.put("status", String.valueOf(code));
    map.put("body", new String(body, 0, Math.min(length, BODY_LIMIT), StandardCharsets.UTF_8));
    return map;
  }

  // HTML 규칙대로 이름의 따옴표 · CR · LF를 퍼센트로 바꾼다.
  private static String escape(String name) {
    return name.replace("\"", "%22").replace("\r", "%0D").replace("\n", "%0A");
  }

  private static void utf8(ByteArrayOutputStream out, String text) {
    byte[] bytes = text.getBytes(StandardCharsets.UTF_8);
    out.write(bytes, 0, bytes.length);
  }

  private static void ascii(byte[] out, int at, String text) {
    for (int i = 0; i < 4; i++) out[at + i] = (byte) text.charAt(i);
  }

  private static void int16(byte[] out, int at, int value) {
    out[at] = (byte) (value & 0xFF);
    out[at + 1] = (byte) ((value >> 8) & 0xFF);
  }

  private static void int32(byte[] out, int at, long value) {
    for (int i = 0; i < 4; i++) out[at + i] = (byte) ((value >> (8 * i)) & 0xFF);
  }
}
