# Serial Pooper: App Store submission kit

Everything App Store Connect asks for, ready to paste in.

## What's already set up in the Xcode project

| Requirement | Status |
| --- | --- |
| App icon, 1024×1024, no transparency | ✅ `Assets.xcassets/AppIcon` |
| Launch screen | ✅ Black (`LaunchBackground` color), no white flash |
| iPhone + iPad, all iPad orientations (multitasking) | ✅ |
| Privacy manifest (`PrivacyInfo.xcprivacy`) | ✅ No tracking, no data collected, no required-reason APIs |
| Export compliance (`ITSAppUsesNonExemptEncryption = NO`) | ✅ No encryption questions on upload |
| Works offline (game bundled in the app, no web wrapper) | ✅ |
| No accounts, ads, purchases, or external links | ✅ |
| Version 1.0, build 1, iOS 16+ | ✅ |
| Debug-only code (autoplay, script hooks, Web Inspector) excluded from Release | ✅ Verified in a Release archive |

## What you need to do

1. **Apple Developer Program** membership ($99/year), if you don't have it.
2. In Xcode, open `ios/SerialPooper.xcodeproj`, select the **SerialPooper** target → **Signing & Capabilities**, and pick your **Team**. Signing is automatic.
3. Confirm the bundle ID `us.davlabs.serialpooper` is free (change it there if Apple says it's taken).
4. In [App Store Connect](https://appstoreconnect.apple.com) → **Apps** → **+ New App**: platform iOS, name "Serial Pooper", bundle ID from step 3, SKU e.g. `serialpooper`.
5. In Xcode: set the run destination to **Any iOS Device**, then **Product → Archive** → **Distribute App** → **App Store Connect** → **Upload**.
6. Fill in the listing below, attach the build, answer the age-rating questionnaire, and **Submit for Review**.

Each new upload needs a higher build number (Target → General → Build).

## Listing

**Name:** Serial Pooper
**Subtitle (30 chars max):** Sneak. Eat. Defile. Escape.
**Category:** Games → Arcade (secondary: Games → Action)
**Price:** Free

**Promotional text (170 max):**
A retro arcade stealth game about the worst coworker ever. 10 office towers, pixel art, chiptune music, and a whole lot of fart sounds.

**Description:**
```
Sneak through 10 office towers in this retro arcade stealth game, and leave your mark on every one.

Eat burritos and donuts to fill your gut, then poop on office stuff (desks, copiers, the CEO's trophy) to meet each tower's quota. Once you've defiled enough, race up to the 6th-floor exit before time runs out.

Don't get seen! Workers chase you down if they spot you, security cameras sweep the halls, and the CEO patrols the executive floor. Hide in potted plants, jump over coworkers for bonus points, and drop a floor poop behind you to make pursuers slip.

• 10 towers, each harder than the last
• Classic single-screen arcade action with ladders, jumps and stealth
• Combos, stealth bonuses, golden chili turbo mode and extra lives
• Hand-drawn pixel art and synthesized chiptune music and sound effects
• Settings for sound, music and effects volume, vibration, and the silent switch
• Plays fully offline. No ads, no in-app purchases, no tracking
```

**Keywords (100 chars max):**
`arcade,retro,pixel,stealth,platformer,office,funny,poop,fart,8-bit,chiptune,offline,classic`

**Support URL:** https://davlabs.us/serial-pooper/privacy.html
**Marketing URL (optional):** https://davlabs.us/serial-pooper/
**Privacy Policy URL:** https://davlabs.us/serial-pooper/privacy.html
**Copyright:** 2026 davlabs

## App Privacy ("nutrition label")

Choose **"No, we do not collect data from this app."** That matches the privacy manifest.

## Age rating

The game is cartoon toilet humor with no violence, blood, or real-world crime. In the questionnaire:
- **Crude Humor** (or "Mature/Suggestive Themes", if crude humor isn't offered as a choice): **Infrequent/Mild**
- Everything else: **None**
- No user-generated content, chat, web browsing, gambling, or purchases.

Expect a **9+** rating. Choose a higher rating if you'd rather be conservative.

## Notes for App Review

```
Serial Pooper is a self-contained arcade game. All game code and art ship inside the app (rendered in a WKWebView from bundled files); it makes no network requests and needs no login.

Controls: on-screen d-pad, JUMP and POOP buttons. The II button (top right) opens the pause menu (Resume / Settings / Quit). Settings are also on the title screen.
```

## Screenshots

`screenshots/iphone-6.9/` is 1320×2868 (6.9" iPhone, required). `screenshots/ipad-13/` is 2064×2752 (13" iPad, required because the app supports iPad). Upload in numeric order. App Store Connect scales them down for smaller devices.
