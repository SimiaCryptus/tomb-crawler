import path from "node:path";
import type { Page } from "@playwright/test";
import {
  createDemoHarness,
  createThreeVendorConfig,
  demoClick,
  demoClickCanvas,
  demoClickPoint,
  demoDragCanvas,
  demoHoverPoint,
  demoPressKey,
  demoSelect,
  demoSetRange,
  demoType,
  installDemoCursor,
  type EpisodeContext,
} from "@cognotik/e2e-demo-kit";

export {
  demoClick,
  demoClickCanvas,
  demoClickPoint,
  demoDragCanvas,
  demoHoverPoint,
  demoPressKey,
  demoSelect,
  demoSetRange,
  demoType,
  installDemoCursor,
  type EpisodeContext,
};

const E2E_ROOT = path.resolve(import.meta.dirname, "..");
const REPO_ROOT = path.resolve(E2E_ROOT, "..");

export const harness = createDemoHarness({
  projectName: "Tomb Crawler",
  brandLabel: "Tomb Crawler · Hexagonal Maze Arcade",
  repoRoot: REPO_ROOT,
  repoUrl: "https://games.cognotik.com/games/tomb-crawler/",
  installCmd: "python3 -m http.server 8766",
  tokensCssPath: path.join(REPO_ROOT, "tokens.css"),
  defaultTheme: "mainMenu",
  server: createThreeVendorConfig(
    E2E_ROOT,
    "https://unpkg.com/three@0.160.0/",
  ),
});

export const {
  DEMO_ROOT,
  SERIES_DIR,
  setupEpisode,
  defineEpisode,
  showIntroSplash,
  showOutroSplash,
  buildSeriesIndex,
} = harness;

// --- Tomb Crawler-specific deterministic helpers ---

/** Wait until Three.js, window.game, and the WebGL canvas are mounted and rendered. */
export async function waitForGameReady(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const g = (window as any).game;
    const canvas = document.querySelector("#canvas-host canvas") as HTMLCanvasElement | null;
    return Boolean(
      g &&
        g.world &&
        g.player &&
        g.renderer &&
        g.chunkViews &&
        g.chunkViews.size > 0 &&
        canvas &&
        canvas.width > 0 &&
        canvas.height > 0,
    );
  });
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
}

/**
 * Reset localStorage persistence so each episode starts with clean defaults
 * (no leftover theme override, settings, or high scores).
 */
export async function resetTombStorage(page: Page): Promise<void> {
  await page.addInitScript(() => {
    try {
      localStorage.removeItem("tombCrawler.v1");
      localStorage.removeItem("cognotik:theme:game:tomb-crawler");
      localStorage.setItem("cognotik:theme", "mainMenu");
    } catch {
      /* ignore */
    }
  });
}

/** Hex direction key mapping matching src/input/Input.js (DIRS 0..5). */
const DIR_KEYS = ["KeyD", "KeyX", "KeyZ", "KeyA", "KeyQ", "KeyE"] as const;

/**
 * Compute a safe walkable BFS path from the player's current cell that sweeps
 * nearby coins or reaches a target cell, then walk it step-by-step using real
 * keyboard inputs (in paced mode) or deterministic simulation steps (in fast mode).
 */
export async function walkHexSteps(
  page: Page,
  steps: number,
  paced: boolean,
  opts: { preferCoins?: boolean; avoidEnemies?: boolean } = {},
): Promise<{ score: number; coins: number; maxDist: number }> {
  const preferCoins = opts.preferCoins ?? true;
  const avoidEnemies = opts.avoidEnemies ?? true;

  // Plan a deterministic sequence of hex directions (0..5) using the loaded world.
  const dirs = await page.evaluate(
    ({ count, preferCoins: wantCoins, avoidEnemies: safe }) => {
      const g = (window as any).game;
      if (!g?.world || !g?.player) return [] as number[];
      const DIRS = [
        [1, 0],
        [0, 1],
        [-1, 1],
        [-1, 0],
        [0, -1],
        [1, -1],
      ];
      let [cq, cr] = g.player.logicalCell();
      const visited = new Set<string>([`${cq},${cr}`]);
      const chosen: number[] = [];

      const enemyCells = new Set<string>();
      if (safe && g.enemies?.list) {
        for (const e of g.enemies.list) {
          if (!e.alive) continue;
          const [eq, er] = e.logicalCell();
          enemyCells.add(`${eq},${er}`);
          for (const [dq, dr] of DIRS) enemyCells.add(`${eq + dq},${er + dr}`);
        }
      }

      for (let i = 0; i < count; i++) {
        let bestDir = -1;
        let bestScore = -1e9;
        for (let d = 0; d < 6; d++) {
          const nq = cq + DIRS[d][0];
          const nr = cr + DIRS[d][1];
          if (!g.world.isWalkable(nq, nr)) continue;
          const k = `${nq},${nr}`;
          if (safe && enemyCells.has(k)) continue;
          let sc = 0;
          if (!visited.has(k)) sc += 20;
          if (wantCoins) {
            const item = g.world.getItem(nq, nr);
            if (item === 2) sc += 50; // pile
            else if (item === 1) sc += 30; // coin
          }
          // Slightly prefer moving outward from origin to build depth
          const dist = (Math.abs(nq) + Math.abs(nr) + Math.abs(nq + nr)) / 2;
          sc += dist * 0.8;
          if (sc > bestScore) {
            bestScore = sc;
            bestDir = d;
          }
        }
        if (bestDir < 0) break;
        chosen.push(bestDir);
        cq += DIRS[bestDir][0];
        cr += DIRS[bestDir][1];
        visited.add(`${cq},${cr}`);
      }
      return chosen;
    },
    { count: steps, preferCoins, avoidEnemies },
  );

  for (const d of dirs) {
    const keyCode = DIR_KEYS[d];
    await page.keyboard.press(keyCode);
    if (paced) {
      // Wait roughly one hex cell traversal (~220ms at 5 cells/sec)
      await page.waitForTimeout(230);
    } else {
      // Advance simulation deterministically by ~0.22s in 60Hz ticks
      await page.evaluate(() => {
        const g = (window as any).game;
        if (!g || g.state !== "playing") return;
        for (let i = 0; i < 14; i++) g.update(1 / 60);
      });
    }
  }

  // Let a render frame flush HUD updates
  await page.evaluate(
    () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())),
  );

  return page.evaluate(() => {
    const g = (window as any).game;
    return {
      score: g?.score ?? 0,
      coins: g?.stats?.coins ?? 0,
      maxDist: g?.stats?.maxDist ?? 0,
    };
  });
}

/**
 * Advance the game simulation deterministically for `seconds` (fast mode) or
 * wait in real time (paced mode).
 */
export async function advanceSim(
  page: Page,
  seconds: number,
  paced: boolean,
): Promise<void> {
  if (paced) {
    await page.waitForTimeout(Math.round(seconds * 1000));
  } else {
    const ticks = Math.max(1, Math.round(seconds * 60));
    await page.evaluate((n) => {
      const g = (window as any).game;
      if (!g) return;
      for (let i = 0; i < n; i++) {
        if (g.state === "playing") g.update(1 / 60);
      }
      g.render(1 / 60);
    }, ticks);
  }
  await page.evaluate(
    () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())),
  );
}

/**
 * Position the player cleanly beside a cracked wall (creating one if none is
 * immediately adjacent in the current chamber) with a safe retreat corridor
 * behind them, and return the retreat direction index (0..5).
 */
export async function setupCrackedWallBreach(
  page: Page,
): Promise<{ retreatDir: number; wallCell: [number, number] }> {
  return page.evaluate(() => {
    const g = (window as any).game;
    const DIRS = [
      [1, 0],
      [0, 1],
      [-1, 1],
      [-1, 0],
      [0, -1],
      [1, -1],
    ];
    // Find a walkable cell near origin that has a wall neighbor AND at least 3 walkable steps in opposite direction
    let best: { pq: number; pr: number; wallDir: number; retreatDir: number } | null = null;
    for (let radius = 0; radius <= 8 && !best; radius++) {
      for (let dq = -radius; dq <= radius && !best; dq++) {
        for (let dr = -radius; dr <= radius && !best; dr++) {
          if (!g.world.isWalkable(dq, dr)) continue;
          for (let wd = 0; wd < 6; wd++) {
            const wq = dq + DIRS[wd][0];
            const wr = dr + DIRS[wd][1];
            const t = g.world.getType(wq, wr);
            if (t !== 1 && t !== 2) continue; // WALL=1, CRACKED=2
            // Find a retreat direction with >= 3 walkable cells
            for (let rd = 0; rd < 6; rd++) {
              if (rd === wd) continue;
              let ok = true;
              for (let s = 1; s <= 3; s++) {
                if (!g.world.isWalkable(dq + DIRS[rd][0] * s, dr + DIRS[rd][1] * s)) {
                  ok = false;
                  break;
                }
              }
              if (ok) {
                best = { pq: dq, pr: dr, wallDir: wd, retreatDir: rd };
                break;
              }
            }
            if (best) break;
          }
        }
      }
    }

    const chosen = best || { pq: 0, pr: 0, wallDir: 0, retreatDir: 3 };
    const wq = chosen.pq + DIRS[chosen.wallDir][0];
    const wr = chosen.pr + DIRS[chosen.wallDir][1];

    // Ensure the target wall is visibly cracked (CELL.CRACKED = 2) and rebuild chunk view
    g.world.setType(wq, wr, 2);
    for (const v of g.chunkViews.values()) {
      if (v.chunk.data) v.build();
    }

    // Place player cleanly at the breach cell facing the cracked wall
    g.player.cq = chosen.pq;
    g.player.cr = chosen.pr;
    g.player.nq = chosen.pq;
    g.player.nr = chosen.pr;
    g.player.moving = false;
    g.player.dir = -1;
    g.player.facing = chosen.wallDir;
    g.player.t = 0;

    // Stock inventory with all three tactical explosives so the player can showcase each
    g.inventory.counts.bomb = 3;
    g.inventory.counts.incendiary = 2;
    g.inventory.counts.shapedCharge = 2;
    g.inventory.select(0);

    g.updateChunks();
    g.render(1 / 60);
    return { retreatDir: chosen.retreatDir, wallCell: [wq, wr] as [number, number] };
  });
}

/**
 * Click a ThemeCAD theme chip in the Settings screen and wait for data-theme to update.
 */
export async function selectTombTheme(
  page: Page,
  themeId: string,
  paced: boolean,
): Promise<void> {
  const chip = page.locator(`#theme-picker .theme-chip[data-theme-option="${themeId}"]`);
  await chip.scrollIntoViewIfNeeded();
  await demoClick(page, chip, { paced });
  await page.waitForFunction(
    (expected) => document.documentElement.getAttribute("data-theme") === expected,
    themeId,
  );
  await page.evaluate(
    () => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
  );
}
