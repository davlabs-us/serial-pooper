# 💩 SERIAL POOPER

A retro, single-screen arcade stealth platformer. You are the **Serial Pooper**: a trench-coated menace loose in a six-story office tower. Climb ladders, jump over coworkers, eat burritos, and leave your mark on every desk, copier, and water cooler in the building. Just **don't get seen**.

**▶ Play it:** https://davlabs.us/serial-pooper/

Inspired by classic early-80s single-screen ladder-and-girder arcade games, rebuilt as an office building with its own stealth twist. Pure HTML5 canvas + vanilla JS, no build step, no assets: every sprite is pixel-art drawn in code, and every sound (yes, including the farts) is synthesized live with WebAudio.

## How to play

| Key | Action |
| --- | --- |
| ← → / A D | Move |
| ↑ ↓ / W S | Climb ladders |
| Space / Z | Jump |
| X (or ↓ when not on a ladder) | Poop |
| P / Esc | Pause menu (resume, settings, or quit to title) |
| M | Sound on/off |

On phones and tablets, on-screen touch controls appear automatically: a d-pad (you can slide your thumb between directions), JUMP and POOP buttons (DOWN also poops when you're not at a ladder), and a pause button in the top-right corner during play. The pause menu has RESUME, SETTINGS and QUIT TO TITLE (tap quit twice to confirm). On iPad the controls are larger.

### Sound & settings

Footsteps, ladder climbing, landings, hiding, combos, doors, menus and the level jingle all have their own synthesized sound effects, on top of the music. Open **SETTINGS** from the title screen or the pause menu to turn sound on or off, set master, music and sound-effects volume (arrow keys, or tap a bar), and play a test sound. On iPhone and iPad there's also a **SILENT SWITCH** option: by default the ring/silent switch mutes the game, or set it to IGNORE to hear the game anyway. The iOS app also sells an optional **GOLD POOP** upgrade (title screen → GOLD POOP, $999.99, cosmetic only): once bought, every poop in the game is solid gold. It uses StoreKit 2 (`ios/SerialPooper/StoreBridge.swift`); the web version has no shop. There's also a **VIBRATION** option for haptic feedback (poops, slips, getting spotted or busted, clearing a tower). Settings are saved on the device.

### The rules

- **Fill your gut.** Burritos (+2), donuts (+1), and the rare **Golden Chili** (full gut + TURBO mode) spawn around the building. No food, no poop.
- **Defile the office.** Squat on top of office equipment to poop on it. Each level has a **quota**; hit it and the **EXIT** on the 6th floor opens. Get there to clear the level.
- **Don't get seen.** Every worker has a vision cone in front of them. If they spot you, they shout **!**, then **accelerate toward you**. They can't use ladders and never leave their floor, so escape by jumping over them and climbing to another level.
- **Hide.** Stand still inside a **potted plant** or **cubicle** to become hidden. (It won't help if someone's already on your tail and right next to you.)
- **Farts are loud.** Pooping makes nearby workers turn around. Pick your moment.
- **Floor poops are traps.** Poop on the bare floor and any worker who walks into it **slips** and is stunned for a few seconds.
- **Beat the clock.** The DK-style BONUS timer ticks down. Hit zero and you lose a life.

### Scoring

| Thing | Points |
| --- | --- |
| Desk | 200 |
| Printer / Copier | 250 |
| Water cooler / Coffee maker / Fridge / Vending machine | 300 |
| Server rack | 400 |
| Trophy | 500 |
| **CEO's Throne** | **1000** |
| Floor poop | 50 |
| Worker slips on your poop | 150 |
| Jumping over a worker | 100 |
| Time bonus | remaining BONUS |
| **Stealth bonus** (never spotted all level) | 3000 |
| Extra filth (each item beyond quota) | 100 |

**Combos:** poop again within 8 seconds *without being spotted* to build a multiplier, up to **x5**.

Extra lives at 20,000, 60,000, and 120,000 points.

### The cast

- **Office workers**: patrol their floor and take random coffee-break pauses.
- **Security guard** (lobby): a little faster when chasing.
- **The CEO** (6F, gold crown): much longer vision and the fastest sprint in the building. Guards the Throne.
- **Security cameras** (level 2+): sweeping spotlights. If one catches you, everyone on that floor comes running.

### 10 towers

The game has **10 levels**, each a different office tower with its own layout. Reach the 6F EXIT to escape across the rooftops: a short cutscene shows the Pooper leaping to the next, taller tower, with a progress bar of all 10 buildings. Difficulty ramps every level: more workers, faster sprints, longer sight lines, more cameras, and higher quotas. Beat level 10 for the ending, a completion bonus (10,000), and a bonus for every life you have left (2,000 each).

## Run locally

It's a static site. Open `index.html`, or serve the folder:

```bash
python3 -m http.server 8000
```

Then visit http://localhost:8000.

## Files

- `index.html`: page shell and touch controls
- `style.css`: pixel-perfect scaling and mobile layout
- `game.js`: the entire game (engine, sprites, levels, AI, audio)

## License

MIT

## iOS app (iPhone & iPad)

The `ios/` folder is a native SwiftUI app that runs the game full screen in a `WKWebView`. When it builds, it copies `index.html`, `style.css`, `game.js` and the `fonts/` folder from the repo root into the app, so the game works offline and always matches the web version.

1. Install Xcode 15 or newer, then open `ios/SerialPooper.xcodeproj`.
2. Under *Signing & Capabilities*, pick your team. Change the bundle ID (`us.davlabs.serialpooper`) if you need to.
3. Pick an iPhone or iPad (a simulator or a real device) and press Run.

It runs on iOS 16+, in portrait or landscape. When you hold it sideways, the touch controls move to either side of the screen. The game pauses when the app goes to the background.

**Releasing on the App Store:** the project already includes the privacy manifest, export-compliance key, launch screen and icon. [`ios/AppStore/APP_STORE.md`](ios/AppStore/APP_STORE.md) has the step-by-step upload guide, ready-to-paste listing text, age-rating and privacy answers, and screenshots at the required sizes. The privacy policy / support page is [`privacy.html`](https://davlabs.us/serial-pooper/privacy.html).

The [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P) font is bundled in `fonts/` under the SIL Open Font License (`fonts/OFL.txt`).
