import Foundation

/// Talks to the office Atlas machine. The xAI API key never leaves that server.
struct AtlasOfficeClient {
    var baseURL: URL
    var deviceToken: String

    func status() async throws -> VoiceStatus {
        let (data, response) = try await get(path: "/api/voice/status")
        try Self.throwIfHTTP(response, data: data)
        return try JSONDecoder().decode(VoiceStatus.self, from: data)
    }

    func mintToken() async throws -> TokenResponse {
        let (data, response) = try await post(path: "/api/voice/token", body: [:])
        let minted = try JSONDecoder().decode(TokenResponse.self, from: data)
        if let http = response as? HTTPURLResponse, http.statusCode == 409 || !minted.ok {
            throw AtlasVoiceError.voiceBlocked(
                minted.blockedReason
                    ?? "Live Grok speech-to-speech is blocked until XAI_API_KEY is set on the office Atlas machine."
            )
        }
        try Self.throwIfHTTP(response, data: data)
        return minted
    }

    func plan(text: String) async throws -> PlanResult {
        try await plan(body: ["text": text])
    }

    func plan(tool: String, arguments: [String: Any]) async throws -> PlanResult {
        try await plan(body: ["tool": tool, "arguments": arguments])
    }

    private func plan(body: [String: Any]) async throws -> PlanResult {
        let (data, response) = try await post(path: "/api/voice/plan", body: body)
        try Self.throwIfHTTP(response, data: data)
        return try JSONDecoder().decode(PlanResult.self, from: data)
    }

    private func get(path: String) async throws -> (Data, URLResponse) {
        var request = URLRequest(url: try url(path))
        request.timeoutInterval = 12
        applyDeviceToken(&request)
        return try await URLSession.shared.data(for: request)
    }

    private func post(path: String, body: [String: Any]) async throws -> (Data, URLResponse) {
        var request = URLRequest(url: try url(path))
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.timeoutInterval = 20
        request.httpBody = try JSONSerialization.data(withJSONObject: body)
        applyDeviceToken(&request)
        return try await URLSession.shared.data(for: request)
    }

    private func applyDeviceToken(_ request: inout URLRequest) {
        let token = deviceToken.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !token.isEmpty else { return }
        request.setValue(token, forHTTPHeaderField: "X-Atlas-Device-Token")
        request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
    }

    private func url(_ path: String) throws -> URL {
        let trimmed = path.hasPrefix("/") ? String(path.dropFirst()) : path
        return baseURL.appending(path: trimmed)
    }

    private static func throwIfHTTP(_ response: URLResponse, data: Data) throws {
        guard let http = response as? HTTPURLResponse else { return }
        if (200 ... 299).contains(http.statusCode) { return }
        if http.statusCode == 409 { return }
        if http.statusCode == 401 {
            throw AtlasVoiceError.deviceTokenRequired
        }
        if http.statusCode == 403 {
            throw AtlasVoiceError.officeUnreachable
        }
        throw AtlasVoiceError.officeUnreachable
    }
}

enum OfficeURL {
    static func parse(_ raw: String) throws -> URL {
        let trimmed = raw.trimmingCharacters(in: .whitespacesAndNewlines)
        guard let url = URL(string: trimmed), url.scheme == "http" || url.scheme == "https" else {
            throw AtlasVoiceError.badOfficeURL
        }
        return url
    }
}
