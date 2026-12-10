import { test, expect } from "@playwright/test";
import {
  advanceSim,
  defineEpisode,
  demoClick,
  resetTombStorage,
  showIntroSplash,
  showOutroSplash,
  waitForGameReady,
  walkHexSteps,
} from "../fixtures/demoHarness";

const NARRATION = {
  intro:
    "Welcome to Tomb Crawler — an endless, torch-lit hexagonal maze where every coin you sweep up is gone for good.",
  enter:
    "Let's step into a seeded Lattice tomb. Your explorer starts in the origin chamber surrounded by six-way corridors of sandstone and gold.",
  sweep:
    "Gliding along the six hex axes with Q, W, E, A, D, Z, and X lets you weave cleanly around corners, collecting coins and treasure piles as your depth climbs.",
  multiplier:
    "Grabbing a score multiplier lights up the countdown ring beside your score — doubling every coin and pile you sweep before the ring runs dry.",
  closing:
    "Because collected gold never respawns, the tomb always pulls you deeper into uncharted corridors. Next, let's see how tactical explosives reshape the maze.",
} as const;

defineEpisode(
  test,
  {
    slug: "01-hex-tomb-basics",
    title: "Episode 1 — Hexagonal Tomb & Gold Sweep",
    testTitle: "Episode 1: Hexagonal tomb exploration, gold sweep & multipliers",
    narrationLines: Object.values(NARRATION),
  },
  async ({ page, demo, narrator, appUrl, paced }) => {
    await resetTombStorage(page);

    await showIntroSplash(page, narrator, {
      badge: "Episode 1",
      title: "Hexagonal Tomb & Gold Sweep",
      subtitle:
        "Navigate six-way hex corridors, sweep non-respawning gold, and chain timed score multipliers.",
      commands: ["Q/W · E · A · D · Z · X/C", "Seeded Lattice", "×2 Multiplier"],
    });

    await page.goto(`${appUrl}?seed=1042&layout=lattice`);
    await waitForGameReady(page);
    await expect(page.locator("#screen-title")).toBeVisible();

    await narrator.say(page, NARRATION.intro);
    await demo.capture(
      page,
      "title-screen",
      "Tomb Crawler title overlay floating over the live torch-lit 3D hexagonal tomb.",
    );

    // Enter the Tomb
    await narrator.speakDuring(page, NARRATION.enter, async () => {
      await demoClick(page, page.locator('#screen-title button[data-action="play"]'), {
        paced,
      });
      await expect(page.locator("#screen-title")).toBeHidden();
      await expect(page.locator("#hud")).toBeVisible();
      await advanceSim(page, 0.35, paced);
    });
    await demo.capture(
      page,
      "origin-chamber",
      "Inside the starting chamber with score, Ankh lives, depth counter, and explosive slots on the HUD.",
    );

    // Sweep gold along six-way hex corridors
    let sweepStats = { score: 0, coins: 0, maxDist: 0 };
    await narrator.speakDuring(page, NARRATION.sweep, async () => {
      sweepStats = await walkHexSteps(page, 14, paced, {
        preferCoins: true,
        avoidEnemies: true,
      });
    });
    expect(sweepStats.score).toBeGreaterThan(0);
    expect(sweepStats.coins).toBeGreaterThan(0);
    expect(sweepStats.maxDist).toBeGreaterThan(0);
    await demo.capture(
      page,
      "gold-sweep",
      "Mid-descent gold sweep showing collected score and rising depth along the hex lattice.",
    );

    // Trigger a ×2 multiplier pickup and collect boosted coins
    await narrator.speakDuring(page, NARRATION.multiplier, async () => {
      await page.evaluate(() => {
        const g = (window as any).game;
        // Award a ×2 multiplier pickup so the HUD countdown ring and boosted floaters appear
        g.collectPickup(4); // PICKUP.MULT2 = 4
        const [q, r] = g.player.logicalCell();
        g.events.emit("pickup", { q, r, type: 4 });
        g.render(1 / 60);
      });
      await expect(page.locator("#mult")).toBeVisible();
      await walkHexSteps(page, 8, paced, { preferCoins: true, avoidEnemies: true });
    });
    await expect(page.locator("#mult-text")).toHaveText("×2");
    await demo.capture(
      page,
      "multiplier-active",
      "Active ×2 score multiplier with radial countdown ring and boosted gold collection.",
    );

    await narrator.say(page, NARRATION.closing);
    await showOutroSplash(page, narrator);
  },
);
