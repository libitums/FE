import AVFoundation
import Foundation

/// 롤플레이 미션 음성 녹음의 순수 규칙 — 녹음 설정 · 레벨 · 초 글자 · 폴더 안 경로 · 올릴 주소 · multipart 본문.
/// 서버 `mission-voice-wav.ts`는 16kHz mono 16-bit PCM WAV만 받는다. `HostTests`가 잰다(Android `MissionRecorderRules`와 같은 표).
enum MissionRecorderRules {
  static let folderName = "mission-recordings"
  static let sampleRate: Double = 16_000
  static let maxSeconds: TimeInterval = 30
  static let tickInterval: TimeInterval = 0.1
  /// 응답 본문은 앞 64KiB만 JS에 넘긴다.
  static let maxBodyBytes = 64 * 1024
  static let connectTimeout: TimeInterval = 15
  static let totalTimeout: TimeInterval = 30
  static let fileField = "audio"
  static let fileName = "speech.wav"
  static let fileType = "audio/wav"
  /// 이보다 작은 소리는 레벨 0.
  static let floorDecibels = -60.0

  /// `tmp/mission-recordings/` — 올리면 지우고, 다음 녹음을 시작할 때 남은 것도 지운다.
  static var defaultRoot: URL {
    FileManager.default.temporaryDirectory.appendingPathComponent(folderName, isDirectory: true)
  }

  static let recorderSettings: [String: Any] = [
    AVFormatIDKey: kAudioFormatLinearPCM,
    AVSampleRateKey: sampleRate,
    AVNumberOfChannelsKey: 1,
    AVLinearPCMBitDepthKey: 16,
    AVLinearPCMIsFloatKey: false,
    AVLinearPCMIsBigEndianKey: false,
  ]

  /// -60 dB 이하 0, 0 dB 이상 1, 사이는 곧게. NaN은 0.
  static func level(decibels: Double) -> Double {
    guard !decibels.isNaN, decibels > floorDecibels else { return 0 }
    return min(1, (decibels - floorDecibels) / -floorDecibels)
  }

  static func secondsText(_ seconds: Double) -> String {
    String(format: "%.3f", locale: Locale(identifier: "en_US_POSIX"), seconds)
  }

  /// 정규화한 경로가 루트 바로 아래의 `<이름>.wav`일 때만 그 파일 주소. `..` · 하위 폴더 · 다른 확장자는 nil.
  static func resolve(root: URL, path: String) -> URL? {
    guard path.hasPrefix("/"), !path.contains("\0") else { return nil }
    if path.split(separator: "/", omittingEmptySubsequences: false).contains(where: { $0 == ".." }) {
      return nil
    }
    let candidate = URL(fileURLWithPath: path).standardizedFileURL
    guard candidate.deletingLastPathComponent().path == root.standardizedFileURL.path,
      candidate.pathExtension == "wav", candidate.lastPathComponent.count > 4
    else { return nil }
    return candidate
  }

  /// https(호스트 있음)는 모두, 평문 http는 로컬 개발 서버(localhost · 127.0.0.1)만.
  static func uploadURL(_ string: String) -> URL? {
    guard let url = URL(string: string), let host = url.host, !host.isEmpty else { return nil }
    switch url.scheme?.lowercased() {
    case "https": return url
    case "http": return host == "localhost" || host == "127.0.0.1" ? url : nil
    default: return nil
    }
  }

  static func newBoundary() -> String {
    "mission-" + UUID().uuidString.replacingOccurrences(of: "-", with: "").lowercased()
  }

  static func contentType(boundary: String) -> String {
    "multipart/form-data; boundary=\(boundary)"
  }

  /// 글 칸(이름순) 다음 파일 칸 `audio`(speech.wav, audio/wav). 줄 끝은 CRLF.
  static func multipart(boundary: String, fields: [String: String], audio: Data) -> Data {
    var body = Data()
    for name in fields.keys.sorted() {
      body.append(
        Data(
          ("--\(boundary)\r\nContent-Disposition: form-data; name=\"\(escape(name))\"\r\n\r\n"
            + "\(fields[name] ?? "")\r\n").utf8))
    }
    body.append(
      Data(
        ("--\(boundary)\r\nContent-Disposition: form-data; name=\"\(fileField)\"; "
          + "filename=\"\(fileName)\"\r\nContent-Type: \(fileType)\r\n\r\n").utf8))
    body.append(audio)
    body.append(Data("\r\n--\(boundary)--\r\n".utf8))
    return body
  }

  /// WAV 머리의 fmt 칸 · data 크기(서버 `wavInfo`와 같은 걸음). 테스트와 진단용.
  static func wavFormat(_ bytes: Data) -> (format: Int, channels: Int, rate: Int, bits: Int, dataBytes: Int)? {
    let b = [UInt8](bytes)
    func u16(_ at: Int) -> Int { Int(b[at]) | Int(b[at + 1]) << 8 }
    func u32(_ at: Int) -> Int { u16(at) | u16(at + 2) << 16 }
    func tag(_ at: Int) -> String { String(decoding: b[at..<at + 4], as: UTF8.self) }
    guard b.count >= 44, tag(0) == "RIFF", tag(8) == "WAVE" else { return nil }
    var pos = 12
    var fmt: (Int, Int, Int, Int)?
    while pos + 8 <= b.count {
      let size = u32(pos + 4)
      let body = pos + 8
      if tag(pos) == "fmt ", size >= 16, body + 16 <= b.count {
        fmt = (u16(body), u16(body + 2), u32(body + 4), u16(body + 14))
      } else if tag(pos) == "data", let fmt {
        return (fmt.0, fmt.1, fmt.2, fmt.3, min(size, b.count - body))
      }
      pos = body + size + (size & 1)
    }
    return nil
  }

  // HTML 규칙대로 이름의 따옴표 · CR · LF를 퍼센트로 바꾼다.
  private static func escape(_ name: String) -> String {
    name.replacingOccurrences(of: "\"", with: "%22").replacingOccurrences(of: "\r", with: "%0D")
      .replacingOccurrences(of: "\n", with: "%0A")
  }
}

/// 녹음 파일을 multipart로 POST하고 끝나면 지운다. 루트와 `URLSession`을 주입할 수 있어 HostTests가 네트워크 없이 잰다.
final class MissionRecordingUploader {
  static let shared = MissionRecordingUploader(root: MissionRecorderRules.defaultRoot)

  let root: URL
  private let session: URLSession

  init(root: URL, session: URLSession? = nil) {
    self.root = root
    if let session {
      self.session = session
    } else {
      let configuration = URLSessionConfiguration.ephemeral
      // 요청 간격(연결 · 응답 대기) 15초, 전체 30초.
      configuration.timeoutIntervalForRequest = MissionRecorderRules.connectTimeout
      configuration.timeoutIntervalForResource = MissionRecorderRules.totalTimeout
      self.session = URLSession(configuration: configuration)
    }
  }

  /// `completion`은 **정확히 한 번**, 임의 스레드에서. 폴더 안 파일이면 결과와 무관하게 지운다(밖이면 손대지 않는다).
  func upload(
    path: String, url: String, headers: [String: String], fields: [String: String],
    completion: @escaping ([String: String]) -> Void
  ) {
    guard let file = MissionRecorderRules.resolve(root: root, path: path) else {
      completion(["result": "invalid"])
      return
    }
    let remove = { try? FileManager.default.removeItem(at: file) }
    guard let remote = MissionRecorderRules.uploadURL(url), let audio = try? Data(contentsOf: file) else {
      remove()
      completion(["result": "invalid"])
      return
    }
    let boundary = MissionRecorderRules.newBoundary()
    var request = URLRequest(url: remote)
    request.httpMethod = "POST"
    for (name, value) in headers where name.lowercased() != "content-type" {
      request.setValue(value, forHTTPHeaderField: name)
    }
    request.setValue(MissionRecorderRules.contentType(boundary: boundary), forHTTPHeaderField: "Content-Type")
    let body = MissionRecorderRules.multipart(boundary: boundary, fields: fields, audio: audio)
    let task = session.uploadTask(with: request, from: body) { data, response, error in
      remove()
      guard error == nil, let http = response as? HTTPURLResponse else {
        completion(["result": "network"])
        return
      }
      let head = (data ?? Data()).prefix(MissionRecorderRules.maxBodyBytes)
      completion([
        "result": "response",
        "status": String(http.statusCode),
        "body": String(decoding: head, as: UTF8.self),
      ])
    }
    task.resume()
  }
}
