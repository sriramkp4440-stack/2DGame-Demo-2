# Penalty Puzzle — Sports G0202 Core

A responsive, cross-device HTML5, CSS3, and JavaScript penalty shootout game (**Sports G0202 Core**, **Medium** difficulty) with a 10-level progression, animated stadium visuals, and full support for desktop, tablet, and mobile browsers.

## Controls (All Devices)
- **Choose Shot Direction**:
  - **Mobile / Tablet**: Tap or drag anywhere on the goalmouth to position the aiming reticle.
  - **Desktop**: Click/drag on the goalmouth, or use `Arrow Keys` / `WASD`.
- **Choose Shot Power & Shoot**:
  - Hold **HOLD TO SHOOT** (or `Space` / `Enter` on desktop) to charge the power meter, then release in the pulsing green optimal zone to strike!
  - Over-powering (`> 86%`) risks lifting the ball over the crossbar.
- **Pause & Exit**:
  - Press `P`, `Esc`, `Enter`, or the HUD `⏸` button to pause (3rd pause in a level restarts the level from kick 1).
  - Use the Exit dialog to choose **Back to Menu** or **Exit Game**.

## Features
- **10 Gradual-Difficulty Levels**: Progress from *Warmup* (Level 1) to *Legend* (Level 10) with 1–3 star ratings saved per level (`localStorage`) and wind/curve physics on Levels 6–10.
- **Broadcast Visuals**: Animated stadium crowd, waving corner flags, perimeter ad-boards, 3D-shaded Telstar football with flight motion trail, animated `#10` striker, and diving `#1` goalkeeper.
- **TV Scoreboard & Streak Multiplier**: Live 5-kick shot-history dots in the HUD and consecutive goal streak multipliers (`1.5x` / `2x`).
- **Procedural Audio & Haptics**: Web Audio API referee whistle, kick thud, goalpost clang, keeper save, and stadium crowd roar on goals, plus mobile `navigator.vibrate` haptics.
- **Cross-Device Responsive Design**: HiDPI Canvas scaling, `100dvh` layout, compact landscape tuning, and PWA manifest (`manifest.webmanifest`).

## Running Locally
Open `index.html` directly in any modern browser or serve the folder with any static HTTP server.
