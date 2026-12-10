# Tomb Crawler — Multiplayer Design

> **Pattern:** Seeded Race (with Atomic Milestone Claims)  
> **Players:** 2–8 (default 4)  
> **Server Primitives Used:** Monotonic `seq`, Ring Buffer (`?since=seq`), Atomic `claimKey`  
> **Hosting / Origin:** Static ES-module game on `games.cognotik.com/games/tomb-crawler/` (same-origin `/api/mp/*` & `/ws/mp/*`)

---

## 1. Concept & Player Experience

**Tomb Crawler** multiplayer turns the solo honeycomb descent into a **parallel Seeded Race** through the exact same torch-lit ruin. Every explorer spawns at `(0, 0)` in an identical world—same corridors, cracked walls, coin piles, explosives, multipliers, and guardian spawns—and races to rack up the highest score before time runs out or the tomb claims them.

- **What it feels like:** Tense, arcade-paced score chasing. A compact rival strip in the top-right HUD shows each friend's live score, current depth, and remaining Ankh lives (`☥`). When someone is first to breach **Depth 25**, **Depth 50**, or **Depth 100**, a brief milestone toast fires for the whole room—driving risk-reward decisions on whether to burn a Shaped Charge to push deeper or sweep a chamber for `×3` gold.
- **What is explicitly NOT synced:**
  - 60 Hz player/guardian positions, movement interpolation, or Three.js scene state.
  - World mutations (collected coins, blasted cracked walls, active fire grids)—each player explores an **untouched local copy** of the seeded tomb so rivals cannot grief your gold or blow you up.
  - Personal view/control preferences (`camera` Perspective/Ortho/FPS, `tilt`, `distance`, `fov`, `fpFov`, `wallHeight`, `fog`, `touch` side, `volume`, and `cognotik:theme`).

---

## 2. Codebase Readiness Audit

Audited under `games/tomb-crawler/`:

- **Architecture & Entry Point:** Zero-build browser ES modules loaded from `index.html` → `src/main.js` (`window.game = new Game()`). Core simulation runs at a fixed 60 Hz (`CONFIG.TICK_RATE`) in `src/core/Game.js` (`update`, `newRun`, `onPlayerEnter`, `applyBlast`, `killEnemy`, `hurtPlayer`, `gameOver`) with an internal pub/sub `EventBus` (`src/core/Events.js`).
- **Existing Modes & URL Settings:** Managed by `createUrlSettings()` in `src/urlSettings.js` and `Game.js:49-116`:
  - **Grid Topology (`classic` / `?classic=1` or `?mode=classic`):** Switches `src/hex/Hex.js` via `setTopology('square' | 'hex')` between **Signature · Hex** (6-way) and **Classic · 4-Way** (square).
  - **Tomb Layout (`generator` / `?layout=`):** Registered in `src/world/gen/registry.js` — `lattice` (default), `catacombs`, `caverns`, or `random` (deterministically resolved via `generatorForSeed(seed)`).
  - **Seed & Daily Tomb (`?seed=<uint32>`, `?daily=1`):** Already parsed by `urlSettings` and passed into `Game.newRun(seed, daily)`.
  - **Existing `?room=` quirk (`Game.js:116`):** `const autostart = parsers.bool(rawParams.get('autostart') || '') || rawParams.has('room');` currently auto-starts a solo run immediately if `?room=` is in the URL. Multiplayer integration must replace this so `?room=` waits for `applyRoomConfig` instead of launching an unseeded local run.
- **RNG & Determinism Status:**
  - **World Generation — Deterministic:** `src/core/Rng.js` implements `mulberry32`, `hash32`, `Rng`, and `dailySeed()`. `World.getChunk()` (`src/world/World.js`) → `buildChunk()` (`src/world/Populator.js`) → `generateMaze()` (`src/world/MazeGenerator.js`) deterministically builds identical layouts, coins, pickups, and enemy spawn markers (`c.spawns`) from `(seed, cq, cr, generatorId, topology)`.
  - **Technical Gap — Unseeded Guardian AI (`src/entities/Enemy.js`):** Four gameplay-affecting calls use `Math.random()`: `pick()` (L5), initial `this.wait` (L21), `wander()` straight-bias (L97), and `swarm()` erratic turn (L184). All other `Math.random()` calls (`EnemyManager.js:95` audio click timer, `Audio.js`, `Assets.js`, `Renderer.js`, `Particles.js`, `EntityViews.js`) are purely cosmetic/audio. Seeding each `Enemy` with `new Rng(hash32(world.seed, cq, cr, spawnIdx))` closes the determinism gap.
- **Existing Local 2P / AI Hooks:** None (single-player only; `EnemyManager.js` drives tomb guardians).
- **CSP & Origin Notes:** `index.html` has no `<meta http-equiv="Content-Security-Policy">` tag (Three.js `0.160.0` loads via `importmap` from `unpkg.com`, and `/js/game-bar.js` loads same-origin). Calling `/api/mp/*` and `/ws/mp/*` same-origin works with zero CORS changes and stays compatible if a strict `connect-src 'self'` CSP is added later.

---

## 3. Multiplayer Modes & Rules

| Mode (`id`) | Label             | Players | Rules & Win Condition                                                                                                                                                                                                                                                                                                                                 |
| :---------- | :---------------- | :------ | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `race`      | **Timed Descent** | 2–8     | Synchronized 3-second countdown, then a shared **3:00** (or **5:00**) clock. All explorers start at `(0, 0)` on the same seed, topology, and layout. When the clock hits `0` (or all players die), each run finalizes with `score + maxDist * CONFIG.SCORE.distanceBonus` (`+2/depth`). Highest total score wins (tiebreak: `maxDist`, then `coins`). |
| `survival`  | **Last Explorer** | 2–8     | No time limit. Explorers descend on the same seed until their last Ankh life (`CONFIG.START_LIVES = 3`, max `5`) is lost. Eliminated players watch live rival updates until everyone finishes. Highest final score wins.                                                                                                                              |

**Communal Milestone Firsts (both modes):** The first player in the room to reach **Depth 25** (+150 pts), **Depth 50** (+300 pts), **Depth 100** (+500 pts), or **10 Guardian Kills** (+200 pts) claims an atomic server-verified bonus via `claimKey`, announced to all players as a HUD toast.

---

## 4. Room Settings, Determinism & URL Format

`getSettings()` exports only **gameplay-affecting** fields (omitting personal camera/FOV/touch/audio/theme settings):

```js
// Returned by getSettings() and stored in Room.settings
{
  classic: false,          // boolean: false = Signature Hex, true = Classic 4-Way
  generator: 'lattice',    // 'lattice' | 'catacombs' | 'caverns' | 'random'
  durationSec: 180,        // 180 | 300 (used in 'race' mode; ignored in 'survival')
}
```

- **Fairness via `seed`:** The room's `seed` (truncated to uint32 via `seed >>> 0`) is passed directly to `Game.newRun(seed >>> 0, false)`. If `generator === 'random'`, `generatorForSeed(seed >>> 0)` deterministically selects the same generator for every player. Combined with seeded `Enemy` RNG (`hash32(seed, cq, cr, spawnIdx)`), every player faces the same tomb and guardian behavior.
- **Example Share URL:**
  ```text
  https://games.cognotik.com/games/tomb-crawler/?layout=catacombs&classic=1&room=k4x9m2-7p2q8r
  ```
  _(Unrelated params like `?camera=fps` or `?theme=synthwave` remain local to each player.)_

---

## 5. Event Bus Protocol

All events travel over `/ws/mp/rooms/:roomId` using the standard flat envelope (all payloads < 256 bytes, well under the 4 KB cap and 10 events/sec rate limit):

| `type`            | Direction     | `claimKey` / `turnMode`   | Payload JSON                                                                                                                               | Rate / Trigger                       |
| :---------------- | :------------ | :------------------------ | :----------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------- |
| `race:start`      | Host → Room   | none                      | `{ "startAtMs": 1765396520000, "durationSec": 180 }`                                                                                       | Once per match                       |
| `progress:update` | Client → Room | none                      | `{ "score": 1420, "depth": 31, "maxDist": 34, "lives": 2, "coins": 68, "kills": 4, "alive": true }`                                        | Throttled ≤ 1 Hz (only when changed) |
| `milestone:claim` | Client → Room | `milestone:<kind>:<tier>` | `{ "kind": "depth", "tier": 50, "bonus": 300 }`                                                                                            | Rare (≤ 4 per match)                 |
| `run:finish`      | Client → Room | `finish:<uid>:<round>`    | `{ "round": 1, "score": 2840, "bonus": 68, "maxDist": 34, "coins": 112, "wasted": 9, "kills": 7, "elapsedSec": 180, "reason": "timeout" }` | Once per player per round            |
| `race:rematch`    | Host → Room   | none                      | `{ "round": 2, "seed": 3194827102, "classic": false, "generator": "caverns", "durationSec": 180 }`                                         | Once per rematch                     |

- **Reconnect & Replay (`?since=seq`):** On socket reconnect, the SDK replays missed events from the server's 500-event ring buffer. The adapter folds the latest `race:start` / `race:rematch`, all `milestone:claim`s (marking already-claimed tiers), the newest `progress:update` per `senderId`, and any `run:finish` tallies—restoring the rival HUD and standings immediately without interrupting the player's local Three.js run.

---

## 6. Client Integration Plan

### Files to Add / Modify

1. **Add `src/mp/MultiplayerAdapter.js`** — Wraps `window.CognotikMultiplayer.registerGame(...)`, throttles `progress:update` (1 Hz), tracks claimed milestones, manages the race clock, and updates the rival HUD & podium table.
2. **Modify `src/entities/Enemy.js` & `src/entities/EnemyManager.js`** — Pass a deterministic `Rng(hash32(game.world.seed, cq, cr, spawnIdx))` into each `Enemy` instance to replace the 4 `Math.random()` calls in `Enemy.js`.
3. **Modify `src/core/Game.js`** —
   - Remove `|| rawParams.has('room')` from `autostart` (L116) so `?room=` loads the title/waiting state until `applyRoomConfig` runs.
   - Add `startMultiplayerRun({ seed, classic, generator, mode, durationSec })` calling `setTopology`, `assets.setClassicGrid`, and `newRun(seed >>> 0, false)`.
   - Emit `maxDistChanged` (in `update()` L451) and `runFinished` (in `gameOver()` L590) on `this.events`.
   - In `visibilitychange` (L200), skip auto-pausing the shared race clock when `this.mpActive && this.mpMode === 'race'`.
4. **Modify `index.html`, `style.css`, `src/ui/Hud.js`, `src/ui/Screens.js`** —
   - Add `#mp-rivals` (compact vertical rival list anchored directly below `#hud-tr`, preserving `--cognotik-bar-height` and `--cognotik-safe-left` top-left clearance) and `#mp-timer` in `#hud-tc`.
   - Style strictly with existing ThemeCAD tokens (`--color-surface-1`, `--color-border`, `--color-coin`, `--color-brand`, `--color-text`, `--color-text-muted`) from `tokens.css`.
   - Add a `#go-mp-standings` table inside `#screen-gameover` when `game.mpActive` is true, with a Host-only **Rematch** button.
5. **Modify `src/main.js`** — Instantiate `new MultiplayerAdapter(window.game)` when `window.CognotikMultiplayer` is available (or on the `cognotik:mp-ready` event).

### Concrete `registerGame` Adapter Sketch (`src/mp/MultiplayerAdapter.js`)

```js
window.CognotikMultiplayer.registerGame({
  gameId: 'tomb-crawler',
  modes: [
    { id: 'race', label: 'Timed Descent', minPlayers: 2, maxPlayers: 8 },
    { id: 'survival', label: 'Last Explorer', minPlayers: 2, maxPlayers: 8 },
  ],
  getSettings: () => ({
    classic: game.classic,
    generator: game.settings.generator,
    durationSec: adapter.durationSec,
  }),
  applyRoomConfig: ({ settings, seed, mode, isHost }) => {
    adapter.configure({ settings, seed: seed >>> 0, mode, isHost });
    game.startMultiplayerRun({
      seed: seed >>> 0,
      classic: Boolean(settings.classic),
      generator: settings.generator || 'lattice',
      mode,
      durationSec: settings.durationSec || 180,
    });
  },
  onEvent: (ev) => {
    if (ev.type === 'race:start') adapter.beginCountdown(ev.payload);
    if (ev.type === 'progress:update') adapter.updateRival(ev.senderId, ev.payload);
    if (ev.type === 'milestone:claim') adapter.applyMilestone(ev.senderId, ev.payload);
    if (ev.type === 'run:finish') adapter.recordFinish(ev.senderId, ev.payload);
    if (ev.type === 'race:rematch') adapter.startRematch(ev.payload);
  },
  onPresence: (players) => adapter.syncRoster(players),
});
```

---

## 7. Edge Cases & Verification

- **Disconnects & Reconnects:** Local simulation continues smoothly offline if the WebSocket drops; `MultiplayerAdapter` buffers milestone/finish events and flushes on reconnect while `?since=seq` catches up rival scores.
- **Simultaneous Milestone Claims:** If two players cross Depth 50 on the same tick, both send `milestone:claim` with `claimKey: "milestone:depth:50"`. The server broadcasts only the first writer and returns `409` to the second; the adapter treats `409` silently and awards the bonus only on the broadcast event (`ev.senderId === localUid`).
- **Host Leaving Mid-Run:** Because the countdown target (`startAtMs + durationSec`) is already broadcast in `race:start`, an active Timed Descent or Last Explorer run completes normally without the host. If a rematch is wanted after the host leaves, `<cognotik-game-bar>` promotes the next seat (or players click **Host** to spin up a new room).
- **Tab Backgrounding in Timed Race:** Single-player auto-pauses on `visibilitychange`; in `race` mode, the shared room clock keeps running so players cannot pause-scum the timer.
- **Single-Player Offline Isolation:** When `?room=` is absent and the Multiplayer menu is unopened, `js/multiplayer.js` is never loaded, zero network requests are made, Daily Tomb works offline, and `localStorage` (`tombCrawler.v1`) personal bests remain isolated (multiplayer milestone bonuses do not inflate solo high scores).

### Two-Player Playwright E2E Test Plan

Using `games/tomb-crawler/e2e/playwright.config.ts` (`webgl: true`) against a local Rust server (`cargo run`) and static dev server:

1. **Setup:** Launch two isolated browser contexts (`ctxA`, `ctxB`) with mock/test OAuth cookies.
2. **Host & Join:** `ctxA` opens `/games/tomb-crawler/?layout=lattice&classic=1`, hosts a `race` room (`durationSec: 30`), and copies the `?room=<tag>-<code>` URL. `ctxB` navigates to that URL and asserts both clients resolve identical `window.game.seed`, `window.game.generatorId`, and `window.game.classic === true`—and that origin chunk `(0, 0)` tile arrays (`world.getChunk(0, 0).data.type`) match byte-for-byte.
3. **Live Sync & Milestone `claimKey`:** Host starts the race; both contexts move via keyboard (`KeyD` / `ArrowRight`) to collect coins and advance depth. Assert `#mp-rivals` in `ctxB` reflects `ctxA`'s updated score within 1.5 s. Trigger simultaneous `milestone:claim` (`milestone:depth:25`) from both contexts and assert only one player receives the +150 bonus and both UIs show the same winner.
4. **Reconnect & Finish:** Drop `ctxB`'s WebSocket briefly, advance `ctxA` to `gameOver()`, reconnect `ctxB`, and assert `?since=seq` replays `run:finish` and populates `#go-mp-standings` identically in both tabs.
