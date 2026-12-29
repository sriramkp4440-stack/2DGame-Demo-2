# Penalty Puzzle — Sports G0202 Core

A responsive, cross-device HTML5, CSS3, and JavaScript penalty shootout game (**Sports G0202 Core**) with progressive difficulty across 10 levels, a medium-speed loading screen, and responsive controls for desktop, tablet, and mobile.

## Controls (All Devices)
- **Choose Shot Direction**:
  - **Mobile / Tablet**: Tap or drag anywhere on the goalmouth to position the aiming reticle.
  - **Desktop**: Click/drag on the goalmouth, or use `Arrow Keys` / `WASD`.
- **Choose Shot Power & Shoot**:
  - Hold **HOLD TO SHOOT** (or `Space` on desktop) to charge the power meter, then release in the green optimal zone to strike.
  - Press `Enter`, `P`, or `Escape`, or use the HUD pause button to pause/resume. Use the HUD **Exit Match** button or the exit option in the pause menu to return to the main menu.
  - Each level has a 3-minute timer that pauses with the match.
  - Each level allows 3 pauses and 2 chances. Two failed attempts reset unlocked progress to Level 1.
  - Over-powering (`> 86%`) risks lifting the ball over the crossbar.

## Features
- **Medium-Speed Loading Screen & Main Menu**: Smooth loading progress into the **Penalty Puzzle** menu (`Play Match`, `How to Play`, `Sound` toggle, and `Best Score`).
- **Progressive Goalkeeper AI**: Slightly tougher keeper reaction, shot reading, reach, and dive speed across all 10 levels.
- **Cross-Device Responsive Design**: HiDPI Canvas scaling, `100dvh` layout, safe-area insets, and touch/mouse/keyboard support.
- **Procedural Sports Audio (`js/lib/audio.js`)**: Referee whistle, kick thud, goalpost clang, keeper save, and goal fanfare via Web Audio API.
- **PWA-Ready**: Includes `manifest.webmanifest`.

## Running Locally
Open `index.html` directly in any modern browser or serve the folder with any static HTTP server.
