# Starlight Defender

A responsive, cross-device HTML5, CSS3, and JavaScript 2D arcade game that runs on desktop, tablet, and mobile browsers with zero external dependencies.

## Features
- **Cross-Device Input (`js/lib/input.js`)**:
  - **Desktop**: `WASD` / `Arrow Keys` to move, `Space` / `Click` to fire, `Shift` to dash, `P` / `Esc` to pause.
  - **Mobile & Tablet**: Drag anywhere on the screen with the virtual touch stick to steer and auto-fire, plus an on-screen `DASH` button.
- **Procedural Audio (`js/lib/audio.js`)**: Web Audio API synthesizer for laser, hit, explosion, dash, and power-up sounds with mute persistence.
- **Visual Effects (`js/lib/effects.js`)**: HiDPI (`devicePixelRatio`) canvas scaling, parallax starfield, particle bursts, floating score popups, and screen shake.
- **PWA-Ready**: Includes `manifest.webmanifest` and mobile safe-area viewport support.

## Running Locally
Open `index.html` directly in any modern browser, or serve the folder with any static HTTP server.
