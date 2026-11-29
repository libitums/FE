import AVFoundation
import XCTest

@testable import Host

/// 올리기를 가로채 네트워크 없이 응답을 정하고, 나간 요청 · 본문을 붙잡아 둔다.
private final class MissionUploadStubProtocol: URLProtocol {
  enum Reply {
    case status(Int, Data)
    case failure
  }

  nonisolated(unsafe) static var reply: Reply = .failure
  nonisolated(unsafe) static var lastRequest: URLRequest?
  nonisolated(unsafe) static var lastBody: Data?

  override class func canInit(with request: URLRequest) -> Bool { true }
  override class func canonicalRequest(for request: URLRequest) -> URLRequest { request }
  override func stopLoading() {}

  override func startLoading() {
    Self.lastRequest = request
    Self.lastBody = request.httpBody ?? request.httpBodyStream.map(Self.read)
    switch Self.reply {
    case .status(let code, let data):
      let response = HTTPURLResponse(
        url: request.url!, statusCode: code, httpVersion: nil, headerFields: nil)!
      client?.urlProtocol(self, didReceive: response, cacheStoragePolicy: .notAllowed)
      client?.urlProtocol(self, didLoad: data)
      client?.urlProtocolDidFinishLoading(self)
    case .failure:
      client?.urlProtocol(self, didFailWithError: URLError(.timedOut))
    }
  }

  private static func read(_ stream: InputStream) -> Data {
    stream.open()
    defer { stream.close() }
    var data = Data()
    var buffer = [UInt8](repeating: 0, count: 4096)
    while stream.hasBytesAvailable {
      let count = stream.read(&buffer, maxLength: buffer.count)
      if count <= 0 { break }
      data.append(buffer, count: count)
    }
    return data
  }
}

/// 미션 녹음 — 레벨 · 초 글자 · 경로 · 주소 · multipart · 올리기 결과 · 실제 녹음 머리(Android `MissionRecorderRulesTest`와 같은 표).
final class MissionRecorderModuleTests: XCTestCase {
  private var root: URL!
  private var uploader: MissionRecordingUploader!

  override func setUp() {
    super.setUp()
    root = FileManager.default.temporaryDirectory
      .appendingPathComponent("mission-tests-\(UUID().uuidString)", isDirectory: true)
      .appendingPathComponent("mission-recordings", isDirectory: true)
    try? FileManager.default.createDirectory(at: root, withIntermediateDirectories: true)
    let configuration = URLSessionConfiguration.ephemeral
    configuration.protocolClasses = [MissionUploadStubProtocol.self]
    uploader = MissionRecordingUploader(root: root, session: URLSession(configuration: configuration))
    MissionUploadStubProtocol.lastRequest = nil
    MissionUploadStubProtocol.lastBody = nil
  }

  override func tearDown() {
    try? FileManager.default.removeItem(at: root.deletingLastPathComponent())
    super.tearDown()
  }

  func testLevelMapsDecibelsToUnit() {
    XCTAssertEqual(MissionRecorderRules.level(decibels: -160), 0, accuracy: 1e-9)
    XCTAssertEqual(MissionRecorderRules.level(decibels: -60), 0, accuracy: 1e-9)
    XCTAssertEqual(MissionRecorderRules.level(decibels: -30), 0.5, accuracy: 1e-9)
    XCTAssertEqual(MissionRecorderRules.level(decibels: 0), 1, accuracy: 1e-9)
    XCTAssertEqual(MissionRecorderRules.level(decibels: 3), 1, accuracy: 1e-9)
    XCTAssertEqual(MissionRecorderRules.level(decibels: .nan), 0, accuracy: 1e-9)
  }

  func testSecondsTextIsPlainDecimal() {
    XCTAssertEqual(MissionRecorderRules.secondsText(1.25), "1.250")
    XCTAssertEqual(MissionRecorderRules.secondsText(0.00001), "0.000")
    XCTAssertEqual(MissionRecorderRules.secondsText(30), "30.000")
  }

  func testRecorderSettingsAre16kMonoPcm16() {
    let settings = MissionRecorderRules.recorderSettings
    XCTAssertEqual(settings[AVFormatIDKey] as? UInt32, kAudioFormatLinearPCM)
    XCTAssertEqual(settings[AVSampleRateKey] as? Double, 16_000)
    XCTAssertEqual(settings[AVNumberOfChannelsKey] as? Int, 1)
    XCTAssertEqual(settings[AVLinearPCMBitDepthKey] as? Int, 16)
    XCTAssertEqual(settings[AVLinearPCMIsFloatKey] as? Bool, false)
    XCTAssertEqual(settings[AVLinearPCMIsBigEndianKey] as? Bool, false)
  }

  func testResolvesOnlyWavDirectlyInsideRoot() {
    let inside = root.appendingPathComponent("abc.wav").path
    XCTAssertEqual(MissionRecorderRules.resolve(root: root, path: inside)?.lastPathComponent, "abc.wav")
    for path in [
      "", "abc.wav", root.path, root.path + "/", root.path + "/../abc.wav", root.path + "/x/../abc.wav",
      root.path + "/sub/abc.wav", root.path + "/abc.jpg", root.path + "/abc.wav.txt", root.path + "/.wav",
      root.deletingLastPathComponent().appendingPathComponent("abc.wav").path,
    ] {
      XCTAssertNil(MissionRecorderRules.resolve(root: root, path: path), path)
    }
  }

  func testUploadURLIsHttpsOrLoopbackHttp() {
    XCTAssertNotNil(MissionRecorderRules.uploadURL("https://x.supabase.co/functions/v1/mission-stt"))
    XCTAssertNotNil(MissionRecorderRules.uploadURL("http://127.0.0.1:54321/functions/v1/mission-stt"))
    XCTAssertNotNil(MissionRecorderRules.uploadURL("http://localhost:54321/f"))
    for url in ["", "http://example.com/f", "file:///etc/passwd", "ftp://x/y", "https://", "not a url"] {
      XCTAssertNil(MissionRecorderRules.uploadURL(url), url)
    }
  }

  func testMultipartBodyHasSortedFieldsThenAudio() {
    let body = MissionRecorderRules.multipart(
      boundary: "BOUND", fields: ["conversation_id": "c-1", "contract_version": "1"],
      audio: Data([1, 2, 3]))
    let expected =
      "--BOUND\r\nContent-Disposition: form-data; name=\"contract_version\"\r\n\r\n1\r\n"
      + "--BOUND\r\nContent-Disposition: form-data; name=\"conversation_id\"\r\n\r\nc-1\r\n"
      + "--BOUND\r\nContent-Disposition: form-data; name=\"audio\"; filename=\"speech.wav\"\r\n"
      + "Content-Type: audio/wav\r\n\r\n\u{1}\u{2}\u{3}\r\n--BOUND--\r\n"
    XCTAssertEqual(String(decoding: body, as: UTF8.self), expected)
    XCTAssertEqual(MissionRecorderRules.contentType(boundary: "BOUND"), "multipart/form-data; boundary=BOUND")
  }

  func testMultipartEscapesNamesAndKeepsUtf8Values() {
    let body = MissionRecorderRules.multipart(boundary: "B", fields: ["a\"b\r\nc": "한글"], audio: Data())
    XCTAssertTrue(
      String(decoding: body, as: UTF8.self).hasPrefix(
        "--B\r\nContent-Disposition: form-data; name=\"a%22b%0D%0Ac\"\r\n\r\n한글\r\n"))
  }

  func testBoundaryIsRandomAndTokenSafe() {
    let one = MissionRecorderRules.newBoundary()
    XCTAssertNotNil(one.range(of: "^[A-Za-z0-9-]{20,70}$", options: .regularExpression), one)
    XCTAssertNotEqual(one, MissionRecorderRules.newBoundary())
  }

  // MARK: - 올리기

  private func makeFile(_ name: String = "rec.wav") -> URL {
    let file = root.appendingPathComponent(name)
    FileManager.default.createFile(atPath: file.path, contents: Data([9, 8, 7]))
    return file
  }

  private func upload(_ path: String, _ url: String = "https://example.com/mission-stt") -> [String: String] {
    let done = expectation(description: "upload")
    var result: [String: String] = [:]
    uploader.upload(
      path: path, url: url, headers: ["Authorization": "Bearer t", "Content-Type": "text/plain"],
      fields: ["contract_version": "1", "conversation_id": "c-1"]
    ) { payload in
      result = payload
      done.fulfill()
    }
    wait(for: [done], timeout: 5)
    return result
  }

  func testUploadSendsMultipartAndDeletesFile() throws {
    let file = makeFile()
    MissionUploadStubProtocol.reply = .status(200, Data("{\"text\":\"안녕\"}".utf8))
    XCTAssertEqual(upload(file.path), ["result": "response", "status": "200", "body": "{\"text\":\"안녕\"}"])
    XCTAssertFalse(FileManager.default.fileExists(atPath: file.path))
    let request = try XCTUnwrap(MissionUploadStubProtocol.lastRequest)
    XCTAssertEqual(request.httpMethod, "POST")
    XCTAssertEqual(request.value(forHTTPHeaderField: "Authorization"), "Bearer t")
    let type = try XCTUnwrap(request.value(forHTTPHeaderField: "Content-Type"))
    XCTAssertTrue(type.hasPrefix("multipart/form-data; boundary="), type)
    let body = String(decoding: try XCTUnwrap(MissionUploadStubProtocol.lastBody), as: UTF8.self)
    XCTAssertTrue(body.contains("name=\"audio\"; filename=\"speech.wav\"\r\nContent-Type: audio/wav"))
    XCTAssertTrue(body.contains("name=\"conversation_id\"\r\n\r\nc-1\r\n"))
  }

  func testUploadCapsBodyAt64KiB() {
    let file = makeFile()
    MissionUploadStubProtocol.reply = .status(500, Data(repeating: 0x61, count: 70_000))
    let result = upload(file.path)
    XCTAssertEqual(result["status"], "500")
    XCTAssertEqual(result["body"]?.utf8.count, 64 * 1024)
  }

  func testUploadNetworkFailureDeletesFile() {
    let file = makeFile()
    MissionUploadStubProtocol.reply = .failure
    XCTAssertEqual(upload(file.path), ["result": "network"])
    XCTAssertFalse(FileManager.default.fileExists(atPath: file.path))
  }

  func testUploadInvalidCases() throws {
    XCTAssertEqual(upload(root.appendingPathComponent("missing.wav").path), ["result": "invalid"])
    let badURL = makeFile("bad-url.wav")
    XCTAssertEqual(upload(badURL.path, "http://example.com/x"), ["result": "invalid"])
    XCTAssertFalse(FileManager.default.fileExists(atPath: badURL.path))
    // 녹음 폴더 밖 파일은 지우지도 않는다.
    let outside = root.deletingLastPathComponent().appendingPathComponent("outside.wav")
    FileManager.default.createFile(atPath: outside.path, contents: Data([1]))
    XCTAssertEqual(upload(outside.path), ["result": "invalid"])
    XCTAssertTrue(FileManager.default.fileExists(atPath: outside.path))
    XCTAssertNil(MissionUploadStubProtocol.lastRequest)
  }

  // MARK: - 실제 녹음(마이크 권한이 허용된 시뮬레이터 · 기기에서만)

  func testRecordsWavHeaderServerAccepts() throws {
    try XCTSkipUnless(
      AVAudioApplication.shared.recordPermission == .granted, "마이크 권한이 없으면 건너뛴다")
    var events: [String] = []
    let recorder = MissionRecorder(root: root, maxSeconds: 0.6) { name, _ in events.append(name) }
    let other = makeFile("left-over.wav")
    XCTAssertEqual(recorder.start(), ["status": "started"])
    XCTAssertFalse(FileManager.default.fileExists(atPath: other.path))
    XCTAssertEqual(recorder.start(), ["status": "busy"])
    let limit = expectation(description: "limit")
    DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) { limit.fulfill() }
    wait(for: [limit], timeout: 3)
    XCTAssertTrue(events.contains("missionRecorderTick"), "\(events)")
    XCTAssertEqual(events.last, "missionRecorderLimit")
    let result = recorder.stop()
    XCTAssertEqual(result["status"], "ok")
    XCTAssertEqual(Double(result["seconds"] ?? "") ?? 0, 0.6, accuracy: 0.1)
    XCTAssertEqual(recorder.stop(), ["status": "none"])
    let bytes = try Data(contentsOf: URL(fileURLWithPath: try XCTUnwrap(result["path"])))
    let fmt = try XCTUnwrap(MissionRecorderRules.wavFormat(bytes))
    print("MISSION_WAV_HEADER", bytes.prefix(48).map { String(format: "%02x", $0) }.joined(), fmt)
    XCTAssertEqual(fmt.format, 1)
    XCTAssertEqual(fmt.channels, 1)
    XCTAssertEqual(fmt.rate, 16_000)
    XCTAssertEqual(fmt.bits, 16)
    XCTAssertEqual(Double(fmt.dataBytes) / 32_000, 0.6, accuracy: 0.1)
    XCTAssertLessThanOrEqual(bytes.count, 1024 * 1024)
  }
}
