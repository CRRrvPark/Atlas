import Foundation

struct VoiceStatus: Codable {
    var ready: Bool
    var model: String
    var blockedReason: String?
}

struct TokenResponse: Codable {
    var ok: Bool
    var ready: Bool
    var model: String
    var blockedReason: String?
    var token: String?
    var realtimeUrl: String?
    var session: AnyJSON?
    var expiresSeconds: Int?
}

struct PlanResult: Codable {
    var spoken: String
    var actions: [String]
    var taskIds: [String]
}

struct AnyJSON: Codable {
    var value: Any

    init(_ value: Any) {
        self.value = value
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.singleValueContainer()
        if let object = try? container.decode([String: AnyJSON].self) {
            value = object.mapValues(\.value)
        } else if let array = try? container.decode([AnyJSON].self) {
            value = array.map(\.value)
        } else if let string = try? container.decode(String.self) {
            value = string
        } else if let number = try? container.decode(Double.self) {
            value = number
        } else if let flag = try? container.decode(Bool.self) {
            value = flag
        } else {
            value = NSNull()
        }
    }

    func encode(to encoder: Encoder) throws {
        var container = encoder.singleValueContainer()
        switch value {
        case let object as [String: Any]:
            try container.encode(object.mapValues { AnyJSON($0) })
        case let array as [Any]:
            try container.encode(array.map { AnyJSON($0) })
        case let string as String:
            try container.encode(string)
        case let number as Double:
            try container.encode(number)
        case let number as Int:
            try container.encode(number)
        case let flag as Bool:
            try container.encode(flag)
        default:
            try container.encodeNil()
        }
    }

    func jsonObject() -> Any {
        value
    }
}

struct TranscriptLine: Identifiable, Equatable {
    var id = UUID()
    var role: Role
    var text: String

    enum Role: String {
        case you
        case atlas
        case system
    }
}

enum VoicePhase: String {
    case idle
    case checking
    case blocked
    case offline
    case connecting
    case live
    case speaking
}

enum AtlasVoiceError: LocalizedError {
    case badOfficeURL
    case officeUnreachable
    case voiceBlocked(String)
    case tokenMissing
    case socketFailed(String)

    var errorDescription: String? {
        switch self {
        case .badOfficeURL:
            return "Set the office Atlas URL in Settings. It is the desk computer on the park LAN."
        case .officeUnreachable:
            return "Cannot reach the office Atlas server. The desk computer must be running, and this phone must be on the same network."
        case .voiceBlocked(let reason):
            return reason
        case .tokenMissing:
            return "The office server did not return an ephemeral token. Live Grok voice stays off."
        case .socketFailed(let detail):
            return detail
        }
    }
}

enum AtlasVoice {
    static let model = "grok-voice-think-fast-2.0"
    static let realtimeURL = "wss://api.x.ai/v1/realtime?model=grok-voice-think-fast-2.0"
    static let sampleRate = 24000
}
