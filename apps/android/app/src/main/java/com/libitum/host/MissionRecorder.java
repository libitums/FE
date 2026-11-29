package com.libitum.host;

import android.Manifest;
import android.annotation.SuppressLint;
import android.content.Context;
import android.content.pm.PackageManager;
import android.media.AudioFormat;
import android.media.AudioRecord;
import android.media.MediaRecorder;
import androidx.core.content.ContextCompat;
import java.io.File;
import java.io.IOException;
import java.io.RandomAccessFile;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * 롤플레이 미션 음성 입력 녹음 — {@link AudioRecord}(16kHz mono 16-bit)를 캐시 {@code mission-recordings/}의 WAV에 쓴다.
 * 시작 · 멈춤 · 버리기는 {@code control} 한 줄 스레드에서만 상태를 바꾸고, 표본 읽기는 녹음마다 따로 스레드를 둔다.
 * 권한은 묻지 않는다 — 허용돼 있지 않으면 {@code denied}.
 */
final class MissionRecorder {
  interface Sink {
    void tick(double seconds, double level);

    void limit();
  }

  interface Done {
    void done(Map<String, String> payload);
  }

  private final Context context;
  private final ExecutorService control = Executors.newSingleThreadExecutor();
  private volatile Sink sink;
  // 아래 둘은 control 스레드에서만 바뀐다.
  private Session active;
  /** 30초 상한으로 저절로 멈춘 뒤 아직 stop이 받지 않은 파일. */
  private Session limited;

  MissionRecorder(Context context) {
    this.context = context.getApplicationContext();
  }

  void setSink(Sink next) { sink = next; }

  File root() { return new File(context.getCacheDir(), MissionRecorderRules.ROOT_NAME); }

  void start(Done done) {
    run(() -> done.done(startNow()), done);
  }

  void stop(Done done) {
    run(() -> done.done(stopNow()), done);
  }

  void cancel() {
    run(this::cancelNow, null);
  }

  // destroy 뒤(스레드가 닫힌 뒤)에 오면 failed로 한 번 답한다.
  private void run(Runnable task, Done done) {
    try {
      control.execute(task);
    } catch (RuntimeException rejected) {
      if (done != null) done.done(MissionRecorderRules.status("failed"));
    }
  }

  /** 액티비티가 사라질 때 — 녹음을 버리고 스레드를 닫는다. */
  void destroy() {
    sink = null;
    run(this::cancelNow, null);
    control.shutdown();
  }

  @SuppressLint("MissingPermission") // 바로 위에서 권한을 확인한다.
  private Map<String, String> startNow() {
    if (ContextCompat.checkSelfPermission(context, Manifest.permission.RECORD_AUDIO)
        != PackageManager.PERMISSION_GRANTED) {
      return MissionRecorderRules.status("denied");
    }
    if (active != null) return MissionRecorderRules.status("busy");
    limited = null;
    purge();
    File folder = root();
    if (!folder.isDirectory() && !folder.mkdirs()) return MissionRecorderRules.status("failed");
    int minimum = AudioRecord.getMinBufferSize(MissionRecorderRules.SAMPLE_RATE,
        AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT);
    if (minimum <= 0) return MissionRecorderRules.status("failed");
    AudioRecord record = null;
    Session session = null;
    try {
      record = new AudioRecord(MediaRecorder.AudioSource.VOICE_RECOGNITION, MissionRecorderRules.SAMPLE_RATE,
          AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT,
          Math.max(minimum, MissionRecorderRules.CHUNK_SAMPLES * 2 * 4));
      if (record.getState() != AudioRecord.STATE_INITIALIZED) throw new IllegalStateException("init");
      session = new Session(record, new File(folder, MissionRecorderRules.newFileName()));
      session.out = new RandomAccessFile(session.file, "rw");
      session.out.write(MissionRecorderRules.wavHeader(0));
      record.startRecording();
      if (record.getRecordingState() != AudioRecord.RECORDSTATE_RECORDING) throw new IllegalStateException("start");
      Session started = session;
      started.thread = new Thread(() -> capture(started), "mission-recorder");
      started.thread.start();
      active = started;
      return MissionRecorderRules.status("started");
    } catch (IOException | RuntimeException error) {
      if (session != null) session.close();
      if (record != null) record.release();
      purge();
      return MissionRecorderRules.status("failed");
    }
  }

  private Map<String, String> stopNow() {
    if (active == null) {
      Session pending = limited;
      limited = null;
      if (pending != null && pending.file.isFile()) {
        return MissionRecorderRules.ok(pending.file.getAbsolutePath(), pending.seconds());
      }
      return MissionRecorderRules.status("none");
    }
    Session session = active;
    active = null;
    halt(session);
    if (session.failed || !session.file.isFile()) {
      session.file.delete();
      return MissionRecorderRules.status("failed");
    }
    return MissionRecorderRules.ok(session.file.getAbsolutePath(), session.seconds());
  }

  private void cancelNow() {
    Session session = active;
    active = null;
    if (session != null) {
      halt(session);
      session.file.delete();
    }
    if (limited != null) limited.file.delete();
    limited = null;
  }

  /** 읽기 스레드를 멈추고 기다린다 — 그 스레드가 마지막에 머리 크기를 고쳐 쓴다. */
  private static void halt(Session session) {
    session.stopRequested = true;
    try {
      session.record.stop();
    } catch (IllegalStateException ignored) {
      // 이미 멈췄다.
    }
    try {
      if (session.thread != null) session.thread.join(2_000);
    } catch (InterruptedException interrupted) {
      Thread.currentThread().interrupt();
    }
    session.record.release();
    if (session.thread == null || session.thread.isAlive()) session.failed = true;
  }

  /** 녹음 스레드. 멈춤 요청 · 30초 · 읽기 실패 중 하나로 끝나고, 끝날 때 머리의 크기 칸을 고친다. */
  private void capture(Session session) {
    short[] samples = new short[MissionRecorderRules.CHUNK_SAMPLES];
    byte[] bytes = new byte[samples.length * 2];
    try {
      while (!session.stopRequested) {
        int read = session.record.read(samples, 0, samples.length);
        if (read < 0) {
          session.failed = !session.stopRequested;
          break;
        }
        int take = (int) Math.min(read, MissionRecorderRules.MAX_SAMPLES - session.samples);
        MissionRecorderRules.pcmBytes(samples, take, bytes);
        session.out.write(bytes, 0, take * 2);
        session.samples += take;
        Sink current = sink;
        if (current != null && take > 0) {
          current.tick(session.seconds(), MissionRecorderRules.level(samples, take));
        }
        if (session.samples >= MissionRecorderRules.MAX_SAMPLES) {
          session.reachedLimit = true;
          break;
        }
      }
      session.out.seek(0);
      session.out.write(MissionRecorderRules.wavHeader(session.samples * 2));
    } catch (IOException | RuntimeException error) {
      session.failed = true;
    } finally {
      session.close();
    }
    if (session.reachedLimit && !session.failed) run(() -> finishLimit(session), null);
  }

  private void finishLimit(Session session) {
    if (active != session) return; // 그 사이 stop · cancel이 가져갔다.
    active = null;
    halt(session);
    limited = session;
    Sink current = sink;
    if (current != null) current.limit();
  }

  private void purge() {
    File[] files = root().listFiles();
    if (files == null) return;
    for (File file : files) {
      if (file.isFile()) file.delete();
    }
  }

  private static final class Session {
    final AudioRecord record;
    final File file;
    RandomAccessFile out;
    Thread thread;
    volatile boolean stopRequested;
    volatile boolean failed;
    volatile boolean reachedLimit;
    volatile long samples;

    Session(AudioRecord record, File file) {
      this.record = record;
      this.file = file;
    }

    double seconds() { return samples / (double) MissionRecorderRules.SAMPLE_RATE; }

    void close() {
      try {
        if (out != null) out.close();
      } catch (IOException ignored) {
        // 닫기 실패는 넘긴다.
      }
    }
  }
}
