import SwiftUI

struct SettingsScreen: View {
    @EnvironmentObject private var talk: TalkModel
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 18) {
                    Text("The phone talks to the office computer over https://desk.crookedriverranchrv.com. The xAI key never ships in this app.")
                        .font(.system(size: 16))
                        .foregroundStyle(AtlasTheme.soft)

                    VStack(alignment: .leading, spacing: 8) {
                        Text("OFFICE ATLAS URL")
                            .font(.system(size: 11, weight: .semibold))
                            .tracking(1.6)
                            .foregroundStyle(AtlasTheme.faint)
                        TextField(AtlasVoice.publicOfficeURL, text: $talk.officeURLString)
                            .textInputAutocapitalization(.never)
                            .keyboardType(.URL)
                            .autocorrectionDisabled()
                            .padding(14)
                            .background(AtlasTheme.card)
                            .clipShape(RoundedRectangle(cornerRadius: 16))
                    }

                    VStack(alignment: .leading, spacing: 8) {
                        Text("DEVICE TOKEN")
                            .font(.system(size: 11, weight: .semibold))
                            .tracking(1.6)
                            .foregroundStyle(AtlasTheme.faint)
                        SecureField("atlas.… minted on the office computer", text: $talk.deviceToken)
                            .textInputAutocapitalization(.never)
                            .autocorrectionDisabled()
                            .padding(14)
                            .background(AtlasTheme.card)
                            .clipShape(RoundedRectangle(cornerRadius: 16))
                        Text("Not a browser cookie. Mint with npm run token:mint on the office machine.")
                            .font(.system(size: 13))
                            .foregroundStyle(AtlasTheme.faint)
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
            Text("Live two-way voice needs XAI_API_KEY on the office Atlas server. The office PC must stay on. DNS and Cloudflare Access are still Matt dashboard clicks.")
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
