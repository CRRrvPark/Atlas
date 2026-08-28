import SwiftUI

struct SettingsScreen: View {
    @EnvironmentObject private var talk: TalkModel
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 18) {
                    Text("The phone talks to the office computer. The xAI key never ships in this app.")
                        .font(.system(size: 16))
                        .foregroundStyle(AtlasTheme.soft)

                    VStack(alignment: .leading, spacing: 8) {
                        Text("OFFICE ATLAS URL")
                            .font(.system(size: 11, weight: .semibold))
                            .tracking(1.6)
                            .foregroundStyle(AtlasTheme.faint)
                        TextField("http://192.168.1.50:3000", text: $talk.officeURLString)
                            .textInputAutocapitalization(.never)
                            .keyboardType(.URL)
                            .autocorrectionDisabled()
                            .padding(14)
                            .background(AtlasTheme.card)
                            .clipShape(RoundedRectangle(cornerRadius: 16))
                    }

                    Button("Check office") {
                        Task { await talk.refreshStatus() }
                    }
                    .font(.system(size: 16, weight: .semibold))
                    .foregroundStyle(Color(red: 0.97, green: 0.95, blue: 0.91))
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 14)
                    .background(AtlasTheme.sage)
                    .clipShape(Capsule())

                    statusCard
                    honestCard
                }
                .padding(22)
            }
            .background(AtlasTheme.paper)
            .navigationTitle("Settings")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    Button("Done") { dismiss() }
                }
            }
        }
    }

    private var statusCard: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text("STATUS")
                .font(.system(size: 11, weight: .semibold))
                .tracking(1.6)
                .foregroundStyle(AtlasTheme.faint)
            Text(statusText)
                .font(.system(size: 16))
                .foregroundStyle(AtlasTheme.ink)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(16)
        .background(AtlasTheme.card)
        .clipShape(RoundedRectangle(cornerRadius: 20))
    }

    private var honestCard: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text("Park only. rv-park Gmail and Zoho drafts — never personal Gmail, never send.")
            Text("No live Grok Bot bench. Firefly stays source of truth for imported park history.")
            Text("Live two-way voice needs XAI_API_KEY on the office Atlas server, plus this phone on the same LAN.")
        }
        .font(.system(size: 14))
        .foregroundStyle(AtlasTheme.soft)
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(16)
        .background(AtlasTheme.card)
        .clipShape(RoundedRectangle(cornerRadius: 20))
    }

    private var statusText: String {
        if talk.phase == .offline {
            return talk.lastError ?? "Office unreachable."
        }
        if let status = talk.status {
            if status.ready {
                return "Office reached. Live model \(status.model)."
            }
            return status.blockedReason ?? "Voice blocked on the office key. Text still works."
        }
        return "Not checked yet."
    }
}
