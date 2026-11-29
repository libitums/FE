package com.libitum.host;

import android.content.Context;
import com.lynx.jsbridge.LynxMethod;
import com.lynx.jsbridge.LynxModule;
import com.lynx.react.bridge.Callback;
import com.lynx.react.bridge.JavaOnlyMap;
import com.lynx.react.bridge.ReadableMap;
import com.lynx.react.bridge.ReadableMapKeySetIterator;
import com.lynx.react.bridge.ReadableType;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.TimeUnit;
import okhttp3.Call;
import okhttp3.MediaType;
import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.RequestBody;
import okhttp3.Response;
import okhttp3.ResponseBody;

/**
 * 롤플레이 미션 음성 입력: {@code start(cb)} · {@code stop(cb)} · {@code cancel()} · {@code upload(path, url, headers,
 * fields, cb)}. 콜백은 정확히 한 번, 값은 모두 문자열(StoryPhotoModule 관례). 진행은 전역 이벤트 {@code missionRecorderTick}
 * · {@code missionRecorderLimit}로 — 출구는 MainActivity가 {@link MissionRecorder#setSink}로 잇는다.
 */
public final class MissionRecorderModule extends LynxModule {
  private static final OkHttpClient CLIENT =
      new OkHttpClient.Builder()
          .connectTimeout(15, TimeUnit.SECONDS)
          .callTimeout(30, TimeUnit.SECONDS)
          .readTimeout(30, TimeUnit.SECONDS)
          .writeTimeout(30, TimeUnit.SECONDS)
          .build();
  private final MissionRecorder recorder;

  public MissionRecorderModule(Context context, Object param) {
    super(context, param);
    recorder = param instanceof MissionRecorder ? (MissionRecorder) param : null;
  }

  @LynxMethod public void start(Callback callback) {
    if (recorder == null) {
      reply(callback, MissionRecorderRules.status("failed"));
      return;
    }
    recorder.start(payload -> reply(callback, payload));
  }

  @LynxMethod public void stop(Callback callback) {
    if (recorder == null) {
      reply(callback, MissionRecorderRules.status("none"));
      return;
    }
    recorder.stop(payload -> reply(callback, payload));
  }

  @LynxMethod public void cancel() {
    if (recorder != null) recorder.cancel();
  }

  @LynxMethod public void upload(
      String path, String url, ReadableMap headers, ReadableMap fields, Callback callback) {
    File file = recorder == null ? null : MissionRecorderRules.inside(recorder.root(), path);
    if (file == null) {
      reply(callback, MissionRecorderRules.result("invalid"));
      return;
    }
    if (!file.isFile() || !MissionRecorderRules.uploadUrlAllowed(url)) {
      file.delete();
      reply(callback, MissionRecorderRules.result("invalid"));
      return;
    }
    Request request;
    try {
      String boundary = MissionRecorderRules.newBoundary();
      byte[] body = MissionRecorderRules.multipart(boundary, strings(fields), Files.readAllBytes(file.toPath()));
      Request.Builder builder = new Request.Builder().url(url)
          .post(RequestBody.create(body, MediaType.get(MissionRecorderRules.contentType(boundary))));
      for (Map.Entry<String, String> header : strings(headers).entrySet()) {
        if (MissionRecorderRules.forwardsHeader(header.getKey())) builder.header(header.getKey(), header.getValue());
      }
      request = builder.build();
    } catch (IOException | RuntimeException invalid) {
      file.delete();
      reply(callback, MissionRecorderRules.result("invalid"));
      return;
    }
    CLIENT.newCall(request).enqueue(new okhttp3.Callback() {
      @Override public void onFailure(Call call, IOException error) {
        file.delete();
        reply(callback, MissionRecorderRules.result("network"));
      }

      @Override public void onResponse(Call call, Response response) {
        Map<String, String> payload;
        try (Response closing = response) {
          byte[] buffer = new byte[MissionRecorderRules.BODY_LIMIT];
          ResponseBody body = closing.body();
          int length = body == null ? 0 : readUpTo(body.byteStream(), buffer);
          payload = MissionRecorderRules.response(closing.code(), buffer, length);
        } catch (IOException | RuntimeException error) {
          // 상태 코드는 왔으니 본문 없이 response로 돌려준다.
          payload = MissionRecorderRules.response(response.code(), new byte[0], 0);
        }
        file.delete();
        reply(callback, payload);
      }
    });
  }

  /** 문자열 값만 옮긴다. 그 밖의 값은 버린다. */
  private static Map<String, String> strings(ReadableMap map) {
    Map<String, String> out = new HashMap<>();
    if (map == null) return out;
    ReadableMapKeySetIterator keys = map.keySetIterator();
    while (keys.hasNextKey()) {
      String name = keys.nextKey();
      if (map.getType(name) == ReadableType.String) out.put(name, map.getString(name));
    }
    return out;
  }

  private static int readUpTo(InputStream in, byte[] buffer) throws IOException {
    int total = 0;
    while (total < buffer.length) {
      int read = in.read(buffer, total, buffer.length - total);
      if (read < 0) break;
      total += read;
    }
    return total;
  }

  private static void reply(Callback callback, Map<String, String> payload) {
    if (callback == null) return;
    JavaOnlyMap map = new JavaOnlyMap();
    for (Map.Entry<String, String> entry : payload.entrySet()) map.putString(entry.getKey(), entry.getValue());
    callback.invoke(map);
  }
}
