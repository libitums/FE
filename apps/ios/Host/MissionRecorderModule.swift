import AVFoundation
import Foundation

/// 롤플레이 미션 음성 입력 녹음 — `AVAudioRecorder`(16kHz mono 16-bit PCM)로 `tmp/mission-recordings/<uuid>.wav`에 쓴다.
/// 권한은 묻지 않는다(묻기는 SpeechRecognitionModule 흐름). 오디오 세션은 녹음 동안만 빌리고 되돌린다. **main 스레드 전용.**
final class MissionRecorder: NSObject, AVAudioRecorderDelegate {
  static let shared = MissionRecorder(root: MissionRecorderRules.defaultRoot)

  let root: URL
  private let maxSeconds: TimeInterval
  private let send: (String, [Any]) -> Void
  private var recorder: AVAudioRecorder?
  private var audioSession: RecordingAudioSession?
  private var ticker: Timer?
  /// 상한으로 저절로 멈춘 뒤 아직 `stop`이 받지 않은 결과.
  private var pending: [String: String]?

  init(
    root: URL, maxSeconds: TimeInterval = MissionRecorderRules.maxSeconds,
    send: @escaping (String, [Any]) -> Void = ChatStreamEvents.send
  ) {
    self.root = root
    self.maxSeconds = maxSeconds
    self.send = send
  }

  func start() -> [String: String] {
    guard AVAudioApplication.shared.recordPermission == .granted else { return ["status": "denied"] }
    guard recorder == nil else { return ["status": "busy"] }
    pending = nil
    purge()
    let file = root.appendingPathComponent("\(UUID().uuidString.lowercased()).wav")
    // SpeechRecognitionModule 것과 따로 둔다. 둘이 겹쳐 녹음하지 않는 한(JS가 한쪽만 쓴다) 각자 빌리고 되돌린다.
    let session = RecordingAudioSession()
    do {
      try FileManager.default.createDirectory(at: root, withIntermediateDirectories: true)
      try session.activate()
      let next = try AVAudioRecorder(url: file, settings: MissionRecorderRules.recorderSettings)
      next.delegate = self
      next.isMeteringEnabled = true
      guard next.prepareToRecord(), next.record(forDuration: maxSeconds) else {
        throw CocoaError(.fileWriteUnknown)
      }
      recorder = next
      audioSession = session
      startTicker()
      return ["status": "started"]
    } catch {
      session.restore()
      try? FileManager.default.removeItem(at: file)
      return ["status": "failed"]
    }
  }

  func stop() -> [String: String] {
    guard let current = recorder else {
      defer { pending = nil }
      return pending ?? ["status": "none"]
    }
    let elapsed = current.currentTime
    // 먼저 놓아야 `stop()`이 부르는 델리게이트가 상한으로 오인하지 않는다.
    release()
    current.stop()
    return result(for: current.url, fallback: elapsed)
  }

  func cancel() {
    if let current = recorder {
      release()
      current.stop()
      current.deleteRecording()
    }
    if let path = pending?["path"] { try? FileManager.default.removeItem(atPath: path) }
    pending = nil
  }

  // MARK: - 델리게이트(상한 · 오류)

  func audioRecorderDidFinishRecording(_ finished: AVAudioRecorder, successfully flag: Bool) {
    DispatchQueue.main.async { [self] in
      // `stop` · `cancel`이 먼저 놓았으면 이미 끝난 녹음이다.
      guard finished === recorder else { return }
      release()
      if flag {
        pending = result(for: finished.url, fallback: maxSeconds)
        send("missionRecorderLimit", [])
      } else {
        try? FileManager.default.removeItem(at: finished.url)
        pending = ["status": "failed"]
      }
    }
  }

  func audioRecorderEncodeErrorDidOccur(_ failed: AVAudioRecorder, error _: Error?) {
    DispatchQueue.main.async { [self] in
      guard failed === recorder else { return }
      release()
      failed.stop()
      failed.deleteRecording()
      pending = ["status": "failed"]
    }
  }

  // MARK: - 내부

  /// 녹음기 · 시계 · 오디오 세션을 놓는다. 파일은 건드리지 않는다.
  private func release() {
    recorder = nil
    ticker?.invalidate()
    ticker = nil
    audioSession?.restore()
    audioSession = nil
  }

  private func startTicker() {
    let timer = Timer(timeInterval: MissionRecorderRules.tickInterval, repeats: true) { [weak self] _ in
      guard let self, let recorder = self.recorder, recorder.isRecording else { return }
      recorder.updateMeters()
      let level = MissionRecorderRules.level(decibels: Double(recorder.averagePower(forChannel: 0)))
      self.send("missionRecorderTick", [recorder.currentTime, level])
    }
    RunLoop.main.add(timer, forMode: .common)
    ticker = timer
  }

  /// 파일 길이(표본 수 ÷ 표본율)를 초로 싣는다. 못 읽으면 녹음기 시간.
  private func result(for file: URL, fallback: TimeInterval) -> [String: String] {
    guard FileManager.default.fileExists(atPath: file.path) else { return ["status": "failed"] }
    var seconds = fallback
    if let audio = try? AVAudioFile(forReading: file), audio.fileFormat.sampleRate > 0 {
      seconds = Double(audio.length) / audio.fileFormat.sampleRate
    }
    return ["status": "ok", "path": file.path, "seconds": MissionRecorderRules.secondsText(seconds)]
  }

  private func purge() {
    let files = (try? FileManager.default.contentsOfDirectory(at: root, includingPropertiesForKeys: nil)) ?? []
    for file in files { try? FileManager.default.removeItem(at: file) }
  }
}

/// 미션 음성 입력 호스트 모듈 — `start` · `stop` · `cancel` · `upload`. 콜백은 정확히 한 번, 값은 모두 문자열
/// (StoryPhotoModule 관례). 진행은 전역 이벤트 `missionRecorderTick`(초, 레벨 0~1) · `missionRecorderLimit`로
/// `ChatStreamEvents` 출구를 거쳐 JS에 간다.
@objc(MissionRecorderModule)
final class MissionRecorderModule: NSObject, LynxModule {
  @objc static var name: String { "MissionRecorderModule" }

  @objc static var methodLookup: [String: String] {
    [
      "start": NSStringFromSelector(#selector(start(_:))),
      "stop": NSStringFromSelector(#selector(stop(_:))),
      "cancel": NSStringFromSelector(#selector(cancel)),
      "upload": NSStringFromSelector(#selector(upload(_:url:headers:fields:callback:))),
    ]
  }

  @objc override init() { super.init() }
  @objc init(param _: Any) { super.init() }

  @objc func start(_ callback: @escaping LynxCallbackBlock) {
    DispatchQueue.main.async { callback(MissionRecorder.shared.start()) }
  }

  @objc func stop(_ callback: @escaping LynxCallbackBlock) {
    DispatchQueue.main.async { callback(MissionRecorder.shared.stop()) }
  }

  @objc func cancel() {
    DispatchQueue.main.async { MissionRecorder.shared.cancel() }
  }

  @objc func upload(
    _ path: String, url: String, headers: NSDictionary, fields: NSDictionary,
    callback: @escaping LynxCallbackBlock
  ) {
    let pairs = Self.strings(headers)
    let values = Self.strings(fields)
    DispatchQueue.global(qos: .userInitiated).async {
      MissionRecordingUploader.shared.upload(path: path, url: url, headers: pairs, fields: values) {
        payload in callback(payload)
      }
    }
  }

  private static func strings(_ dictionary: NSDictionary) -> [String: String] {
    var out: [String: String] = [:]
    for case let (name as String, value as String) in dictionary { out[name] = value }
    return out
  }
}
