import SwiftUI

@main
struct AtlasVoiceApp: App {
    @StateObject private var talk = TalkModel()

    var body: some Scene {
        WindowGroup {
            TalkScreen()
                .environmentObject(talk)
        }
    }
}
