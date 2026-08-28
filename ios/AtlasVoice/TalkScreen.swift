import SwiftUI

struct TalkScreen: View {
    @EnvironmentObject private var talk: TalkModel

    var body: some View {
        ZStack {
            AtlasTheme.paper.ignoresSafeArea()
            VStack(spacing: 0) {
                header
                transcript
                Spacer(minLength: 12)
                talkButton
                textBar
            }
            .padding(.horizontal, 22)
            .padding(.top, 18)
            .padding(.bottom, 12)
        }
        .sheet(isPresented: $talk.settingsOpen) {
            SettingsScreen()
                .environmentObject(talk)
        }
        .task {
            await talk.refreshStatus()
        }
    }

    private var header: some View {
        HStack(alignment: .top) {
            VStack(alignment: .leading, spacing: 4) {
                Text("ATLAS")
                    .font(.system(size: 12, weight: .semibold, design: .default))
                    .tracking(2.4)
                    .foregroundStyle(AtlasTheme.faint)
                Text("The desk.")
                    .font(.system(size: 34, weight: .regular, design: .serif))
                    .foregroundStyle(AtlasTheme.ink)
                Text(statusLine)
                    .font(.system(size: 14))
                    .foregroundStyle(AtlasTheme.soft)
                    .fixedSize(horizontal: false, vertical: true)
            }
            Spacer()
            Button {
                talk.settingsOpen = true
            } label: {
                Image(systemName: "gearshape")
                    .font(.system(size: 18, weight: .regular))
                    .foregroundStyle(AtlasTheme.soft)
                    .frame(width: 44, height: 44)
            }
            .accessibilityLabel("Settings")
        }
        .padding(.bottom, 16)
    }

    private var transcript: some View {
        ScrollViewReader { proxy in
            ScrollView {
                LazyVStack(alignment: .leading, spacing: 16) {
                    ForEach(talk.lines) { line in
                        VStack(alignment: line.role == .you ? .trailing : .leading, spacing: 4) {
                            Text(line.role == .you ? "YOU" : line.role == .atlas ? "ATLAS" : "DESK")
                                .font(.system(size: 11, weight: .semibold))
                                .tracking(1.6)
                                .foregroundStyle(AtlasTheme.faint)
                            Text(line.text)
                                .font(.system(size: 22, weight: .regular, design: .serif))
                                .foregroundStyle(AtlasTheme.ink)
                                .frame(maxWidth: .infinity, alignment: line.role == .you ? .trailing : .leading)
                        }
                        .id(line.id)
                    }
                }
                .padding(.vertical, 8)
            }
            .onChange(of: talk.lines.count) { _, _ in
                if let last = talk.lines.last?.id {
                    withAnimation { proxy.scrollTo(last, anchor: .bottom) }
                }
            }
        }
    }

    private var talkButton: some View {
        Button {
            Task { await talk.toggleTalk() }
        } label: {
            ZStack {
                Circle()
                    .fill(talk.phase == .live || talk.phase == .speaking ? AtlasTheme.sage : AtlasTheme.ink)
                    .frame(width: 168, height: 168)
                    .shadow(color: AtlasTheme.ink.opacity(0.12), radius: 24, y: 10)
                VStack(spacing: 6) {
                    Image(systemName: talk.phase == .live || talk.phase == .speaking ? "waveform" : "mic")
                        .font(.system(size: 34, weight: .light))
                    Text(buttonTitle)
                        .font(.system(size: 16, weight: .medium))
                }
                .foregroundStyle(Color(red: 0.97, green: 0.95, blue: 0.91))
            }
        }
        .buttonStyle(.plain)
        .padding(.bottom, 18)
        .accessibilityLabel(buttonTitle)
    }

    private var textBar: some View {
        VStack(spacing: 10) {
            HStack(spacing: 8) {
                TextField("Or type to the desk", text: $talk.draft, axis: .vertical)
                    .textFieldStyle(.plain)
                    .lineLimit(1 ... 4)
                    .padding(.horizontal, 16)
                    .padding(.vertical, 12)
                    .background(AtlasTheme.card)
                    .clipShape(Capsule())
                Button("Send") {
                    Task { await talk.sendText() }
                }
                .font(.system(size: 15, weight: .semibold))
                .foregroundStyle(AtlasTheme.sage)
            }
            Button("Read Today") {
                Task { await talk.readToday() }
            }
            .font(.system(size: 14))
            .foregroundStyle(AtlasTheme.soft)
            Text("Text fallback uses the office desk. System speech is not live Grok.")
                .font(.system(size: 12))
                .foregroundStyle(AtlasTheme.faint)
                .multilineTextAlignment(.center)
        }
    }

    private var buttonTitle: String {
        switch talk.phase {
        case .connecting: return "Connecting"
        case .live: return "Listening"
        case .speaking: return "Speaking"
        case .blocked: return "Voice blocked"
        case .offline: return "Office offline"
        case .checking: return "Checking"
        case .idle: return "Talk"
        }
    }

    private var statusLine: String {
        if let error = talk.lastError { return error }
        switch talk.phase {
        case .blocked:
            return talk.status?.blockedReason ?? "Live voice blocked on the office key."
        case .offline:
            return "Office Atlas is not reachable on this network."
        case .live, .speaking:
            return "Live \(AtlasVoice.model). Tools stay on the office machine."
        default:
            return "Crooked River Ranch · park voice only"
        }
    }
}
