import AVFoundation
import Combine
import Foundation

@MainActor
final class TalkModel: ObservableObject {
    @Published var officeURLString: String {
        didSet { UserDefaults.standard.set(officeURLString, forKey: Self.urlKey) }
    }
    @Published var deviceToken: String {
        didSet { UserDefaults.standard.set(deviceToken, forKey: Self.tokenKey) }
    }
    @Published var phase: VoicePhase = .idle
    @Published var status: VoiceStatus?
    @Published var lines: [TranscriptLine] = []
    @Published var draft = ""
    @Published var settingsOpen = false
    @Published var lastError: String?

    private var socket: RealtimeSocket?
    private var audio = AudioPipeline()
    private let speaker = AVSpeechSynthesizer()
    private static let urlKey = "atlas.officeURL"
    private static let tokenKey = "atlas.deviceToken"

    init() {
        officeURLString = UserDefaults.standard.string(forKey: Self.urlKey) ?? AtlasVoice.publicOfficeURL
        deviceToken = UserDefaults.standard.string(forKey: Self.tokenKey) ?? ""
        lines = [
            TranscriptLine(
                role: .system,
                text: "Park desk voice. Talk to run Today, tasks, reminders, and park-mail drafts. Live Grok needs XAI_API_KEY on the office computer. This is not a live bench."
            ),
        ]
    }

    var client: AtlasOfficeClient? {
        guard let url = try? OfficeURL.parse(officeURLString) else { return nil }
        return AtlasOfficeClient(baseURL: url, deviceToken: deviceToken)
    }

    func refreshStatus() async {
        phase = .checking
        lastError = nil
        guard let client else {
            phase = .offline
            lastError = AtlasVoiceError.badOfficeURL.localizedDescription
            return
        }
        do {
            let next = try await client.status()
            status = next
            if next.ready {
                phase = .idle
                append(.system, "Office reached. Live voice can connect with \(next.model).")
            } else {
                phase = .blocked
                append(
                    .system,
                    next.blockedReason
                        ?? "Live Grok speech-to-speech is blocked until XAI_API_KEY is set on the office Atlas machine. Text still runs the desk."
                )
            }
        } catch {
            phase = .offline
            lastError = AtlasVoiceError.officeUnreachable.localizedDescription
            status = nil
        }
    }

    func toggleTalk() async {
        if socket != nil {
            stopTalk()
            return
        }
        await startTalk()
    }

    func startTalk() async {
        lastError = nil
        guard let client else {
            lastError = AtlasVoiceError.badOfficeURL.localizedDescription
            settingsOpen = true
            return
        }
        phase = .connecting
        do {
            let minted = try await client.mintToken()
            guard minted.ok, let token = minted.token, !token.isEmpty else {
                throw AtlasVoiceError.voiceBlocked(
                    minted.blockedReason ?? "Live voice is blocked until XAI_API_KEY is set on the office machine."
                )
            }
            let url = minted.realtimeUrl ?? AtlasVoice.realtimeURL
            let realtime = RealtimeSocket()
            realtime.onEvent = { [weak self] event in
                Task { @MainActor in
                    await self?.handleEvent(event, client: client)
                }
            }
            realtime.onClose = { [weak self] reason in
                Task { @MainActor in
                    self?.stopTalk()
                    if let reason, !reason.isEmpty {
                        self?.append(.system, "Live session ended. \(reason)")
                    }
                }
            }
            try await Self.ensureMicrophone()
            socket = realtime
            try audio.start { [weak realtime] data in
                realtime?.sendAudioPCM16(data)
            }
            realtime.onOpen = { [weak realtime] in
                if let session = minted.session?.jsonObject() as? [String: Any] {
                    realtime?.sendJSON(session)
                }
            }
            realtime.connect(realtimeURL: url, token: token)
            phase = .live
            append(.system, "Listening. Grok will speak back. Tools hit the office desk — drafts never send.")
        } catch {
            phase = status?.ready == true ? .idle : .blocked
            lastError = error.localizedDescription
            append(.atlas, error.localizedDescription)
            stopTalk()
        }
    }

    func stopTalk() {
        socket?.close()
        socket = nil
        audio.stop()
        if phase == .live || phase == .connecting || phase == .speaking {
            phase = status?.ready == true ? .idle : (status == nil ? .offline : .blocked)
        }
    }

    func sendText() async {
        let text = draft.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !text.isEmpty else { return }
        draft = ""
        append(.you, text)
        if let socket, phase == .live {
            socket.sendJSON([
                "type": "conversation.item.create",
                "item": [
                    "type": "message",
                    "role": "user",
                    "content": [["type": "input_text", "text": text]],
                ],
            ])
            socket.sendJSON(["type": "response.create"])
            return
        }
        guard let client else {
            lastError = AtlasVoiceError.badOfficeURL.localizedDescription
            return
        }
        do {
            let result = try await client.plan(text: text)
            append(.atlas, result.spoken)
            speakLocally(result.spoken)
        } catch {
            lastError = error.localizedDescription
            append(.system, error.localizedDescription)
        }
    }

    func readToday() async {
        draft = "today"
        await sendText()
    }

    private func handleEvent(_ event: [String: Any], client: AtlasOfficeClient) async {
        let type = event["type"] as? String ?? ""
        if type == "response.output_audio.delta" || type == "response.audio.delta" {
            if let b64 = event["delta"] as? String, let data = Data(base64Encoded: b64) {
                phase = .speaking
                audio.playPCM16(data)
            }
            return
        }
        if type == "response.done" || type == "response.output_audio.done" {
            if socket != nil { phase = .live }
            return
        }
        if let text = event["transcript"] as? String, !text.isEmpty {
            if type.contains("input") {
                append(.you, text)
            } else {
                append(.atlas, text)
            }
        }
        if type == "response.function_call_arguments.done" {
            let name = event["name"] as? String ?? ""
            let callId = event["call_id"] as? String ?? ""
            let raw = event["arguments"] as? String ?? "{}"
            let args = (try? JSONSerialization.jsonObject(with: Data(raw.utf8))) as? [String: Any] ?? [:]
            do {
                let result = try await client.plan(tool: name, arguments: args)
                append(.atlas, result.spoken)
                socket?.sendJSON([
                    "type": "conversation.item.create",
                    "item": [
                        "type": "function_call_output",
                        "call_id": callId,
                        "output": String(data: try JSONEncoder().encode(result), encoding: .utf8) ?? result.spoken,
                    ],
                ])
                socket?.sendJSON(["type": "response.create"])
            } catch {
                append(.system, error.localizedDescription)
            }
        }
    }

    private func speakLocally(_ text: String) {
        speaker.stopSpeaking(at: .immediate)
        let utterance = AVSpeechUtterance(string: text)
        utterance.voice = AVSpeechSynthesisVoice(language: "en-US")
        speaker.speak(utterance)
    }

    private func append(_ role: TranscriptLine.Role, _ text: String) {
        lines.append(TranscriptLine(role: role, text: text))
        if lines.count > 40 {
            lines.removeFirst(lines.count - 40)
        }
    }
}

extension TalkModel {
    fileprivate static func ensureMicrophone() async throws {
        let granted = await AVAudioApplication.requestRecordPermission()
        if !granted {
            throw AtlasVoiceError.socketFailed("Microphone permission is required to talk to the desk.")
        }
    }
}
