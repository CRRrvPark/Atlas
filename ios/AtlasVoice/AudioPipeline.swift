import AVFoundation

/// Mic capture and playback at 24 kHz PCM16, matching the documented xAI realtime audio defaults.
final class AudioPipeline {
    private let engine = AVAudioEngine()
    private let player = AVAudioPlayerNode()
    private var tapInstalled = false

    func start(onPCM16: @escaping (Data) -> Void) throws {
        let session = AVAudioSession.sharedInstance()
        try session.setCategory(.playAndRecord, mode: .voiceChat, options: [.defaultToSpeaker, .allowBluetooth])
        try session.setPreferredSampleRate(Double(AtlasVoice.sampleRate))
        try session.setActive(true, options: [])

        if player.engine == nil {
            engine.attach(player)
        }
        let playFormat = AVAudioFormat(
            commonFormat: .pcmFormatFloat32,
            sampleRate: Double(AtlasVoice.sampleRate),
            channels: 1,
            interleaved: false
        )
        engine.connect(player, to: engine.mainMixerNode, format: playFormat)

        let input = engine.inputNode
        let inputFormat = input.outputFormat(forBus: 0)
        guard
            let int16Format = AVAudioFormat(
                commonFormat: .pcmFormatInt16,
                sampleRate: Double(AtlasVoice.sampleRate),
                channels: 1,
                interleaved: true
            ),
            let converter = AVAudioConverter(from: inputFormat, to: int16Format)
        else {
            throw AtlasVoiceError.socketFailed("Could not configure 24 kHz PCM16 audio.")
        }

        if tapInstalled {
            input.removeTap(onBus: 0)
            tapInstalled = false
        }

        input.installTap(onBus: 0, bufferSize: 2048, format: inputFormat) { buffer, _ in
            let ratio = int16Format.sampleRate / inputFormat.sampleRate
            let capacity = AVAudioFrameCount((Double(buffer.frameLength) * ratio).rounded(.up) + 32)
            guard let out = AVAudioPCMBuffer(pcmFormat: int16Format, frameCapacity: capacity) else { return }
            var error: NSError?
            let inputBlock: AVAudioConverterInputBlock = { _, outStatus in
                outStatus.pointee = .haveData
                return buffer
            }
            converter.convert(to: out, error: &error, withInputFrom: inputBlock)
            guard error == nil, let channel = out.int16ChannelData?[0] else { return }
            let bytes = Int(out.frameLength) * MemoryLayout<Int16>.size
            let data = Data(bytes: channel, count: bytes)
            if !data.isEmpty {
                onPCM16(data)
            }
        }
        tapInstalled = true
        try engine.start()
        if !player.isPlaying {
            player.play()
        }
    }

    func playPCM16(_ data: Data) {
        guard
            let format = AVAudioFormat(
                commonFormat: .pcmFormatInt16,
                sampleRate: Double(AtlasVoice.sampleRate),
                channels: 1,
                interleaved: true
            )
        else { return }
        let frames = AVAudioFrameCount(data.count / MemoryLayout<Int16>.size)
        guard frames > 0, let buffer = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: frames) else { return }
        buffer.frameLength = frames
        data.withUnsafeBytes { raw in
            guard let src = raw.bindMemory(to: Int16.self).baseAddress, let dest = buffer.int16ChannelData?[0] else { return }
            dest.update(from: src, count: Int(frames))
        }
        player.scheduleBuffer(buffer, completionHandler: nil)
        if !engine.isRunning {
            try? engine.start()
        }
        if !player.isPlaying {
            player.play()
        }
    }

    func stop() {
        if tapInstalled {
            engine.inputNode.removeTap(onBus: 0)
            tapInstalled = false
        }
        player.stop()
        engine.stop()
        try? AVAudioSession.sharedInstance().setActive(false, options: [.notifyOthersOnDeactivation])
    }
}
