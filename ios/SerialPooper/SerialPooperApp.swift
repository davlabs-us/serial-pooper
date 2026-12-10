import SwiftUI

/// Audio is handled by WebKit: the game picks 'ambient' (silent switch mutes it) or
/// 'playback' (plays through the switch) via navigator.audioSession, from its settings.
@main
struct SerialPooperApp: App {
    var body: some Scene {
        WindowGroup {
            GameView()
                .ignoresSafeArea()
                .background(Color.black)
                .statusBarHidden(true)
                .persistentSystemOverlays(.hidden)
        }
    }
}
