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
| No accounts, ads, or external links | ✅ |
| In-app purchase: Gold Poop (non-consumable, StoreKit 2) with Restore Purchases | ✅ Code done; you create the product in App Store Connect (below) |
| Version 1.0, build 1, iOS 16+ | ✅ |
| Debug-only code (autoplay, script hooks, Web Inspector) excluded from Release | ✅ Verified in a Release archive |

## What you need to do

1. **Apple Developer Program** membership ($99/year), if you don't have it.
2. In Xcode, open `ios/SerialPooper.xcodeproj`, select the **SerialPooper** target → **Signing & Capabilities**, and pick your **Team**. Signing is automatic.
3. Confirm the bundle ID `us.davlabs.serialpooper` is free (change it there if Apple says it's taken).
4. In [App Store Connect](https://appstoreconnect.apple.com) → **Apps** → **+ New App**: platform iOS, name "Serial Pooper", bundle ID from step 3, SKU e.g. `serialpooper`.
5. In Xcode: set the run destination to **Any iOS Device**, then **Product → Archive** → **Distribute App** → **App Store Connect** → **Upload**.
6. Set up the in-app purchase (next section).
7. Fill in the listing below, attach the build **and the Gold Poop in-app purchase**, answer the age-rating questionnaire, and **Submit for Review**.

Each new upload needs a higher build number (Target → General → Build).

## In-app purchase: Gold Poop

The app sells one cosmetic upgrade that turns every poop in the game gold. The code is done; App Store Connect needs the matching product.

1. **Business → Agreements**: accept the **Paid Applications** agreement and fill in tax and banking info. Purchases won't work (even in review) until this is active.
2. Your app → **Monetization → In-App Purchases → +**:
   - Type: **Non-Consumable**
   - Reference name: `Gold Poop`
   - Product ID: `us.davlabs.serialpooper.goldpoop` (must match exactly; it's in `StoreBridge.swift`)
3. **Price:** $999.99 (USD base price; Apple fills in other countries).
4. **Localization (English):** display name `Gold Poop`; description `Every poop you make, solid gold. Cosmetic only.`
5. **Review information:** attach a screenshot of the shop screen (`screenshots/iap-review/gold-poop-shop.png`) and the note below.
6. Leave Family Sharing off (it's off in the test config too).

**Test before you submit (no real money):** open the project in Xcode and press Run. The shared **SerialPooper** scheme uses `SerialPooper/Configuration.storekit`, so the shop shows $999.99 and the purchase sheet is a free local test. In Xcode, **Debug → StoreKit → Manage Transactions** lets you delete or refund the test purchase to try again. Without Xcode (for example, a plain simulator install), the shop says the store isn't available.

**Review note for the purchase:**
```
Gold Poop is a cosmetic, non-consumable upgrade: once bought, every poop in the game is drawn in gold. It doesn't change gameplay. Find it on the title screen → GOLD POOP. Restore Purchases is on the same screen.
```

**Heads-up on the price:** $999.99 is the highest standard price, and Apple allows it. Expect reviewers to look closely at a cosmetic item this expensive. The shop says plainly that it's cosmetic only, shows the price large, and makes you press BUY twice before Apple's own confirmation sheet appears. Apple's parental controls (Ask to Buy, Screen Time) still apply, and Apple may refund accidental purchases.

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
• Plays fully offline. No ads, no tracking
• Optional Gold Poop upgrade: make every poop solid gold (cosmetic only)
```

**Keywords (100 chars max):**
`arcade,retro,pixel,stealth,platformer,office,funny,poop,fart,8-bit,chiptune,offline,classic`

**Support URL:** https://davlabs.us/serial-pooper/privacy.html
**Marketing URL (optional):** https://davlabs.us/serial-pooper/
**Privacy Policy URL:** https://davlabs.us/serial-pooper/privacy.html
**Copyright:** 2026 davlabs

## App Privacy ("nutrition label")

Choose **"No, we do not collect data from this app."** That matches the privacy manifest. Apple processes the in-app purchase; the app never sends purchase or payment info anywhere, so there's nothing to declare.

## Age rating

The game is cartoon toilet humor with no violence, blood, or real-world crime. In the questionnaire:
- **Crude Humor** (or "Mature/Suggestive Themes", if crude humor isn't offered as a choice): **Infrequent/Mild**
- Everything else: **None**
- No user-generated content, chat, web browsing, or gambling. (App Store will show "In-App Purchases" on the listing automatically.)

Expect a **9+** rating. Choose a higher rating if you'd rather be conservative.

## Notes for App Review

```
Serial Pooper is a self-contained arcade game. All game code and art ship inside the app (rendered in a WKWebView from bundled files); it needs no login, and its only network use is StoreKit for the optional purchase.

Controls: on-screen d-pad, JUMP and POOP buttons. The II button (top right) opens the pause menu (Resume / Settings / Quit). Settings are also on the title screen.

In-app purchase: title screen → GOLD POOP. Non-consumable, cosmetic only. Restore Purchases is on that screen.
```

## Screenshots

`screenshots/iphone-6.9/` is 1320×2868 (6.9" iPhone, required). `screenshots/ipad-13/` is 2064×2752 (13" iPad, required because the app supports iPad). Upload in numeric order. App Store Connect scales them down for smaller devices.
