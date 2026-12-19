# Tomb Crawler

[![CI](https://github.com/Simiacryptus/tomb-crawler/actions/workflows/ci.yml/badge.svg)](https://github.com/Simiacryptus/tomb-crawler/actions/workflows/ci.yml)
[![Play on GitHub Pages](https://img.shields.io/badge/Play-GitHub%20Pages-brightgreen)](https://simiacryptus.github.io/tomb-crawler/)
[![Cognotik Games](https://img.shields.io/badge/Arcade-Cognotik%20Games-blue)](https://games.cognotik.com/games/tomb-crawler/)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](LICENSE)

> **Explore an endless, torch-lit 3D honeycomb tomb — sweep up gold, outsmart depth-scaling guardians, and blast shortcuts through cracked sandstone walls.**

![Tomb Crawler gameplay screenshot](demo/series/02-explosives-and-guardians/screenshots/04-incendiary-fire.webp)

## Play Online

- **Play this repo (GitHub Pages):** https://simiacryptus.github.io/tomb-crawler/
- **Play in the arcade:** https://games.cognotik.com/games/tomb-crawler/
- **Player guide & game overview:** See [`COGNOTIK.md`](COGNOTIK.md).

## Quick Start (Local Development)

Requires **Node.js 20+** ([download here](https://nodejs.org/)).

```bash
git clone https://github.com/Simiacryptus/tomb-crawler.git
cd tomb-crawler
./setup
./serve
```

Open **http://localhost:8080** in your browser.
_(On Windows PowerShell/CMD, run `npm run setup` and `npm run serve`.)_

## Fork & Make It Yours

This repo is designed to be forked, customized, and self-hosted for free on GitHub Pages:

1. Click **Fork** at the top right of this repository.
2. In your fork, go to **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Push any change to `main` — your live playable version will automatically deploy to `https://<your-username>.github.io/tomb-crawler/`!

### Easy First Tweaks (5-Minute Experiments)

- **Change the tomb palettes:** Edit `theme.themecad.js` and run `npm run solve:theme`.
- **Rebalance explosives, speed, or guardians:** Tweak `PLAYER_SPEED`, `DEVICES`, `ENEMIES`, or `INVENTORY_CAPS` in `src/config.js`.
- **Reshape procedural mazes:** Adjust room density, cavern fill, or cracked-wall rates in `src/config.js` (`CONFIG.GEN`) and `src/world/gen/`.
- **Experiment with grid math:** Inspect `src/hex/Hex.js` (6-way hex & 4-way Classic square topology) and add matching unit tests in `tests/`.

## Project Map

```text
├── index.html          # Main entry page
├── style.css           # HUD, overlays, and responsive styling
├── src/
│   ├── config.js       # Tunable game constants, difficulty, and camera defaults
│   ├── hex/            # 6-way hex & 4-way square grid math (Hex.js)
│   ├── core/           # Game loop, seeded RNG, event bus, main controller
│   ├── world/          # Infinite chunked world & Lattice/Catacombs/Caverns generators
│   ├── entities/       # Player and depth-scaling guardian AI
│   ├── items/          # Bombs, incendiaries, shaped charges, and inventory
│   ├── render/         # Three.js 3D renderer, chunk meshes, and particles
│   ├── color/          # OKLab palette utilities & theme sync
│   ├── audio/          # Web Audio SFX & site-wide mute sync
│   └── ui/             # HUD and title/settings/endgame screens
├── tests/              # Fast unit tests (run with ./test)
├── e2e/                # Narrated Playwright E2E demo suite
├── theme.themecad.js   # ThemeCAD color palette definitions
├── COGNOTIK.md         # Player-facing arcade description
├── setup / serve / build / test / check  # Standard lifecycle scripts
└── .github/workflows/  # CI validation & GitHub Pages auto-deploy
```

## Scripts

| Command   | Windows / npm   | What it does                                            |
| :-------- | :-------------- | :------------------------------------------------------ |
| `./setup` | `npm run setup` | Checks Node version and installs dev dependencies       |
| `./serve` | `npm run serve` | Starts local dev server at `http://localhost:8080`      |
| `./test`  | `npm test`      | Runs fast unit tests (`./test --coverage` for coverage) |
| `./build` | `npm run build` | Builds standalone static bundle in `dist/`              |
| `./check` | `npm run check` | Runs format, lint, theme checks, tests, and build       |

## Contributing & License

Ideas, bug reports, custom maze styles, and pull requests are all welcome! See [`CONTRIBUTING.md`](CONTRIBUTING.md) for a beginner-friendly walkthrough.

Licensed under the [Apache License 2.0](LICENSE).
