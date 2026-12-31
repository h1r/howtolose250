# Pocket Collapse 250 (`howtolose250`)

A standalone, mobile-first (9:16) 1988 Atlantic City "Greasy Tactile Skeuomorphism" fantasy football casino browser game built with **Vite + React + TypeScript + HTML5 Canvas + 100% Procedural Web Audio API**.

## Features
- **Tactile 1988 Hardware Cabinet**: Brushed antique brass panels, mahogany wood-grain rails, chasing tungsten marquee bulbs, dual red 7-segment LEDs (`TOTAL LOSSES` and real-time accruing `7TH PLACE`), 3 mechanical cylindrical reels, curved CRT monitor, duct-taped `CAM-04` security monitor, and a serrated thermal receipt printer.
- **Mobile-First 2-Row Deck & Tap-to-Enlarge Inspector**: Big thumb-friendly `HOLD TO THROW`, `MUTE ED`, and hazard-striped `0.002 BTC` controls. Tap the **receipt stub**, **Ed `CAM-04` monitor**, **`BIRD BRAINED` Polaroid**, **`$250` voucher `LOOK` button**, or top-left **`HELP` screw** to open large-print close-up views on phones.
- **Rigged Playbook & Sabotage Audibles**: Starting on Drive #2, call plays across 5 audibles (`STANDARD`, `MAX PROTECT`, `PUMP FAKE`, `QUICK SLANT`, `ROLL OUT`) aiming for the green **95% TD!** zone while `#99` closes in (or `#74` panics and decks you).
- **Full-CRT Ed Hijack Cutscenes**: Triggering `MUTE ED`, reaching Drives #2/#4, or flipping the prominent **`0.002 BTC / PAY CRYPTO?`** hazard switch triggers full-screen monochrome green Ed CCTV interventions and the BTC lunge Easter egg.
- **100% Procedural Web Audio**: 17 synthesized sound effects with zero external audio files. Real audio mute is disguised as the top-right **`SND`** brass screw (distinct from the fake `MUTE ED` trap button).

## Local Development
```bash
npm install
npm run dev
```

## Production Build
```bash
npm run build
npm run preview
```

## GitHub Pages Deployment (Free — No GitHub Actions Required)
The compiled static production bundle (`dist/`) is published to the `gh-pages` branch (with `.nojekyll` and relative `./assets/...` paths from `base: './'` in `vite.config.ts`). To publish live for free:
1. Open repository **Settings > Pages**.
2. Under **Build and deployment > Source**, select **Deploy from a branch**.
3. Select branch **`gh-pages`** and folder **`/ (root)`**, then click **Save**.
