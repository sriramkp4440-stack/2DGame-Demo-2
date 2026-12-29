# Penalty Pro — Sports G0202 Core

A responsive, cross-device HTML5, CSS3, and JavaScript penalty shootout game (**Sports G0202 Core**, **Medium** difficulty) where you choose shot direction and power to beat a sharp goalkeeper.

## Controls (All Devices)
- **Choose Shot Direction**:
  - **Mobile / Tablet**: Tap or drag anywhere on the goalmouth to position the aiming reticle.
  - **Desktop**: Click/drag on the goalmouth, or use `Arrow Keys` / `WASD`.
- **Choose Shot Power & Shoot**:
  - Hold **HOLD TO SHOOT** (or `Space` / `Enter` on desktop) to charge the power meter, then release in the green optimal zone to strike!
  - Over-powering (`> 86%`) risks lifting the ball over the crossbar.

## Features
- **Medium-Difficulty Goalkeeper AI**: Realistic reaction delay, side-reading probability, and dive physics that reward well-placed corner shots with controlled power.
- **Cross-Device Responsive Design**: HiDPI Canvas scaling, `100dvh` layout, safe-area insets, and touch/mouse/keyboard support.
- **Procedural Sports Audio (`js/lib/audio.js`)**: Referee whistle, kick thud, goalpost clang, keeper save, and goal fanfare via Web Audio API.
- **PWA-Ready**: Includes `manifest.webmanifest`.

## Running Locally
Open `index.html` directly in any modern browser or serve with a static HTTP server.
