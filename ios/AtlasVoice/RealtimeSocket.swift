import Foundation

/// Documented xAI Speech-to-Speech socket: wss://api.x.ai/v1/realtime
/// Browser/mobile auth is an ephemeral token as the `xai-client-secret.` subprotocol.
final class RealtimeSocket: NSObject, URLSessionWebSocketDelegate {
    private var task: URLSessionWebSocketTask?
    private var session: URLSession?
    var onEvent: (([String: Any]) -> Void)?
    var onClose: ((String?) -> Void)?
    var onOpen: (() -> Void)?
    private var open = false
    private var pending: [String] = []

    func connect(realtimeURL: String, token: String) {
        guard let url = URL(string: realtimeURL) else {
            onClose?("Invalid realtime URL.")
            return
        }
        let config = URLSessionConfiguration.default
        session = URLSession(configuration: config, delegate: self, delegateQueue: nil)
        let protocolToken = "xai-client-secret.\(token)"
        task = session?.webSocketTask(with: url, protocols: [protocolToken])
        task?.resume()
        listen()
    }

    func sendJSON(_ object: [String: Any]) {
        guard let data = try? JSONSerialization.data(withJSONObject: object),
              let text = String(data: data, encoding: .utf8)
        else { return }
        if open {
            task?.send(.string(text)) { _ in }
        } else {
            pending.append(text)
        }
    }

    func sendAudioPCM16(_ data: Data) {
        sendJSON([
            "type": "input_audio_buffer.append",
            "audio": data.base64EncodedString(),
        ])
    }

    func close() {
        task?.cancel(with: .normalClosure, reason: nil)
        task = nil
        session?.invalidateAndCancel()
        session = nil
        open = false
        pending.removeAll()
    }

    func urlSession(
        _ session: URLSession,
        webSocketTask: URLSessionWebSocketTask,
        didOpenWithProtocol protocol: String?
    ) {
        open = true
        let queued = pending
        pending.removeAll()
        for text in queued {
            webSocketTask.send(.string(text)) { _ in }
        }
        onOpen?()
    }

    func urlSession(
        _ session: URLSession,
        webSocketTask: URLSessionWebSocketTask,
        didCloseWith closeCode: URLSessionWebSocketTask.CloseCode,
        reason: Data?
    ) {
        let text = reason.flatMap { String(data: $0, encoding: .utf8) }
        onClose?(text)
    }

    private func listen() {
        task?.receive { [weak self] result in
            guard let self else { return }
            switch result {
            case .failure(let error):
                self.onClose?(error.localizedDescription)
            case .success(let message):
                switch message {
                case .string(let text):
                    if let data = text.data(using: .utf8),
                       let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any]
                    {
                        self.onEvent?(json)
                    }
                case .data:
                    break
                @unknown default:
                    break
                }
                self.listen()
            }
        }
    }
}
