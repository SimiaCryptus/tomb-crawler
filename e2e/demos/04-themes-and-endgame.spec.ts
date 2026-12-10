import { test, expect } from "@playwright/test";
import {
  advanceSim,
  defineEpisode,
  demoClick,
  resetTombStorage,
  selectTombTheme,
  showIntroSplash,
  showOutroSplash,
  waitForGameReady,
  walkHexSteps,
} from "../fixtures/demoHarness";

const NARRATION = {
  intro:
    "Tomb Crawler is styled with perceptual OKLab color themes that re-tint not only the interface, but the 3D stonework, torchlight, coins, and fog in real time.",
  synthwave:
    "Open Settings and scroll to Theme. Switching to Synthwave transforms the sandstone ruins into a glowing ultraviolet arcade labyrinth.",
  newGame:
    "Prefer a bright daytime palette? New Game shifts the entire tomb into sunlit parchment and carved limestone while keeping every icon and guardian crisp.",
  jungle:
    "And Jungle Biome wraps the ruins in deep emerald stone and bioluminescent moss — with your chosen theme saved automatically across sessions.",
  endgame:
    "Every descent ends when your last Ankh life is spent. The summary screen tallies your final score, deepest distance bonus, coins collected, and personal bests.",
  restart:
    "One click on Descend Again drops you right back into a fresh procedural tomb to beat your record.",
  closing:
    "That wraps up our tour of Tomb Crawler. Grab your torch, watch your fuse, and see how deep you can go!",
} as const;

defineEpisode(
  test,
  {
    slug: "04-themes-and-endgame",
    title: "Episode 4 — ThemeCAD Palettes & Endgame",
    testTitle: "Episode 4: ThemeCAD 3D palette switching, Game Over tally & fresh descent",
    narrationLines: Object.values(NARRATION),
  },
  async ({ page, demo, narrator, appUrl, paced }) => {
    await resetTombStorage(page);

    await showIntroSplash(page, narrator, {
      badge: "Episode 4",
      title: "Themes & Endgame",
      subtitle:
        "Switch perceptual OKLab themes live across the 3D tomb, tally your run stats, and descend again.",
      commands: ["Synthwave", "New Game", "Jungle Biome", "Game Over"],
    });

    await page.goto(`${appUrl}?seed=4096&layout=caverns`);
    await waitForGameReady(page);
    await demoClick(page, page.locator('#screen-title button[data-action="play"]'), {
      paced,
    });
    await expect(page.locator("#hud")).toBeVisible();
    await walkHexSteps(page, 10, paced, { preferCoins: true, avoidEnemies: true });

    await narrator.say(page, NARRATION.intro);

    // Open Pause -> Settings -> Theme picker and select Synthwave
    await narrator.speakDuring(page, NARRATION.synthwave, async () => {
      await demoClick(page, page.locator("#pause-btn"), { paced });
      await demoClick(
        page,
        page.locator('#screen-pause button[data-action="settings"]'),
        { paced },
      );
      await expect(page.locator("#theme-picker")).toBeVisible();
      await selectTombTheme(page, "synthwave", paced);
    });
    await demo.capture(
      page,
      "theme-picker-synthwave",
      "ThemeCAD theme picker in Settings with Synthwave active over the live 3D caverns.",
    );

    // Close settings & resume to admire Synthwave live in the 3D caverns
    await demoClick(
      page,
      page.locator('#screen-settings button[data-action="settings-back"]'),
      { paced },
    );
    await demoClick(page, page.locator('#screen-pause button[data-action="resume"]'), {
      paced,
    });
    await walkHexSteps(page, 5, paced, { preferCoins: true, avoidEnemies: true });
    await demo.capture(
      page,
      "synthwave-caverns",
      "Live 3D Caverns tomb re-tinted in the Synthwave OKLab palette.",
    );

    // Switch to New Game (light parchment theme)
    await narrator.speakDuring(page, NARRATION.newGame, async () => {
      await demoClick(page, page.locator("#pause-btn"), { paced });
      await demoClick(
        page,
        page.locator('#screen-pause button[data-action="settings"]'),
        { paced },
      );
      await selectTombTheme(page, "newGame", paced);
      await demoClick(
        page,
        page.locator('#screen-settings button[data-action="settings-back"]'),
        { paced },
      );
      await demoClick(page, page.locator('#screen-pause button[data-action="resume"]'), {
        paced,
      });
      await advanceSim(page, 0.35, paced);
    });
    await demo.capture(
      page,
      "newgame-light-theme",
      "High-legibility New Game light theme rendering sunlit parchment stonework and dark explorer silhouette.",
    );

    // Switch to Jungle Biome
    await narrator.speakDuring(page, NARRATION.jungle, async () => {
      await demoClick(page, page.locator("#pause-btn"), { paced });
      await demoClick(
        page,
        page.locator('#screen-pause button[data-action="settings"]'),
        { paced },
      );
      await selectTombTheme(page, "jungleBiome", paced);
      await demoClick(
        page,
        page.locator('#screen-settings button[data-action="settings-back"]'),
        { paced },
      );
      await demoClick(page, page.locator('#screen-pause button[data-action="resume"]'), {
        paced,
      });
      await walkHexSteps(page, 4, paced, { preferCoins: true, avoidEnemies: true });
    });
    await demo.capture(
      page,
      "jungle-biome",
      "Jungle Biome dark emerald palette illuminating the procedural caverns.",
    );

    // Trigger final life loss to show the full Game Over stats breakdown
    await narrator.speakDuring(page, NARRATION.endgame, async () => {
      await page.evaluate(() => {
        const g = (window as any).game;
        g.player.lives = 1;
        g.player.invuln = 0;
        g.hurtPlayer("enemy");
        g.render(1 / 60);
      });
      await expect(page.locator("#screen-gameover")).toBeVisible();
      await advanceSim(page, 0.3, paced);
    });
    await expect(page.locator("#go-layout")).toHaveText("Sunken Caverns");
    await expect(page.locator("#go-newbest")).toBeVisible();
    await demo.capture(
      page,
      "gameover-summary",
      "Game Over tally ('The Tomb Claims You') showing final score, New Best badge, deepest point, and distance bonus.",
    );

    // Click Descend Again to start a fresh run
    await narrator.speakDuring(page, NARRATION.restart, async () => {
      await demoClick(
        page,
        page.locator('#screen-gameover button[data-action="restart"]'),
        { paced },
      );
      await expect(page.locator("#screen-gameover")).toBeHidden();
      await expect(page.locator("#hud")).toBeVisible();
      await expect(page.locator("#score")).toHaveText("0");
      await walkHexSteps(page, 4, paced, { preferCoins: true, avoidEnemies: true });
    });
    await demo.capture(
      page,
      "fresh-descent",
      "Fresh procedural descent launched cleanly from the Game Over screen.",
    );

    await narrator.say(page, NARRATION.closing);
    await showOutroSplash(page, narrator);
  },
);
