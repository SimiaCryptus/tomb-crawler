import { test, expect } from "@playwright/test";
import {
  advanceSim,
  defineEpisode,
  demoClick,
  demoPressKey,
  demoSelect,
  demoSetRange,
  resetTombStorage,
  showIntroSplash,
  showOutroSplash,
  waitForGameReady,
  walkHexSteps,
} from "../fixtures/demoHarness";

const NARRATION = {
  intro:
    "Tomb Crawler lets you tailor how you see and explore the ruins — with three camera angles, three procedural layouts, and a shared Daily Tomb.",
  ortho:
    "Press V at any time to cycle cameras. Switching from Perspective to Orthographic gives you a crisp tactical map view of surrounding corridors and guardian routes.",
  fps:
    "Press V again to drop straight into First-Person mode. Torchlight flickers against towering sandstone walls, and on-screen arrows or left and right keys queue smooth relative turns.",
  pauseSettings:
    "Pressing P or clicking the pause button freezes the descent. Inside Settings, you can fine-tune camera tilt, distance, wall height, and fog, or switch the layout for your next run.",
  catacombs:
    "Selecting Catacombs shifts the architecture from tight hexagonal mazes to carved chambers connected by pillared corridors — and every setting syncs directly to the page URL.",
  daily:
    "Finally, Daily Tomb generates the exact same seeded layout for every player each day, turning the descent into a shared daily challenge.",
  closing:
    "Whether you prefer top-down tactics or first-person immersion, Tomb Crawler adapts cleanly to your playstyle.",
} as const;

async function cycleCameraTo(page: any, target: string, paced: boolean): Promise<void> {
  for (let i = 0; i < 6; i++) {
    const current = await page.evaluate(() => (window as any).game.settings.camera);
    if (current === target) return;
    await demoPressKey(page, "KeyV", { paced });
    await advanceSim(page, 0.25, paced);
  }
}

defineEpisode(
  test,
  {
    slug: "03-cameras-layouts-controls",
    title: "Episode 3 — Cameras, Layouts, Pause & Settings",
    testTitle: "Episode 3: Camera modes, pause/settings sliders, Catacombs layout & Daily Tomb",
    narrationLines: Object.values(NARRATION),
  },
  async ({ page, demo, narrator, appUrl, paced }) => {
    await resetTombStorage(page);

    await showIntroSplash(page, narrator, {
      badge: "Episode 3",
      title: "Cameras, Layouts & Settings",
      subtitle:
        "Cycle Perspective, Orthographic, and First-Person views, customize sliders, and try Catacombs and Daily Tomb.",
      commands: ["V Cycle Camera", "P / Esc Pause", "Catacombs · Daily Tomb"],
    });

    await page.goto(`${appUrl}?seed=3099&layout=lattice`);
    await waitForGameReady(page);
    await demoClick(page, page.locator('#screen-title button[data-action="play"]'), {
      paced,
    });
    await expect(page.locator("#hud")).toBeVisible();
    await walkHexSteps(page, 4, paced, { preferCoins: true, avoidEnemies: true });

    await narrator.say(page, NARRATION.intro);

    // Cycle Perspective -> Orthographic with V
    await narrator.speakDuring(page, NARRATION.ortho, async () => {
      await cycleCameraTo(page, "ortho", paced);
      await advanceSim(page, 0.3, paced);
    });
    const orthoMode = await page.evaluate(() => (window as any).game.settings.camera);
    expect(orthoMode).toBe("ortho");
    await demo.capture(
      page,
      "orthographic-camera",
      "Orthographic camera mode giving a flat, distortion-free tactical overview of the hex lattice.",
    );

    // Cycle Orthographic -> First-Person with V and take a few steps
    await narrator.speakDuring(page, NARRATION.fps, async () => {
      await cycleCameraTo(page, "fps", paced);
      await advanceSim(page, 0.25, paced);
      await demoPressKey(page, "ArrowUp", { paced });
      await advanceSim(page, 0.45, paced);
      await demoPressKey(page, "ArrowRight", { paced });
      await advanceSim(page, 0.35, paced);
    });
    const fpsMode = await page.evaluate(() => (window as any).game.settings.camera);
    expect(fpsMode).toBe("fps");
    await expect(page.locator("body")).toHaveClass(/\bfp\b/);
    await demo.capture(
      page,
      "first-person-camera",
      "First-person view inside the sandstone corridors with on-screen relative turn arrows.",
    );

    // Return to Perspective, open Pause, then open Settings and adjust wall height + layout
    await narrator.speakDuring(page, NARRATION.pauseSettings, async () => {
      await cycleCameraTo(page, "perspective", paced);
      await demoClick(page, page.locator("#pause-btn"), { paced });
      await expect(page.locator("#screen-pause")).toBeVisible();
      await demoClick(
        page,
        page.locator('#screen-pause button[data-action="settings"]'),
        { paced },
      );
      await expect(page.locator("#screen-settings")).toBeVisible();
      await demoSetRange(
        page,
        page.locator('#screen-settings input[data-setting="wallHeight"]'),
        2.0,
        { paced },
      );
      await demoSelect(
        page,
        page.locator('#screen-settings select[data-setting="generator"]'),
        "catacombs",
        { paced },
      );
    });
    await demo.capture(
      page,
      "settings-panel",
      "Settings panel showing camera mode, Catacombs layout selection, and live 3D view sliders.",
    );

    // Close Settings, Abandon Run to Title, and start a Catacombs run
    await narrator.speakDuring(page, NARRATION.catacombs, async () => {
      await demoClick(
        page,
        page.locator('#screen-settings button[data-action="settings-back"]'),
        { paced },
      );
      await expect(page.locator("#screen-pause")).toBeVisible();
      await demoClick(page, page.locator('#screen-pause button[data-action="quit"]'), {
        paced,
      });
      await expect(page.locator("#screen-title")).toBeVisible();
      await demoClick(page, page.locator('#screen-title button[data-action="play"]'), {
        paced,
      });
      await expect(page.locator("#hud")).toBeVisible();
      await walkHexSteps(page, 8, paced, { preferCoins: true, avoidEnemies: true });
    });
    const genId = await page.evaluate(() => (window as any).game.generatorId);
    expect(genId).toBe("catacombs");
    await demo.capture(
      page,
      "catacombs-layout",
      "Catacombs layout featuring open carved rooms connected by corridors and taller 2.0 walls.",
    );

    // Quit to Title and launch the shared Daily Tomb
    await narrator.speakDuring(page, NARRATION.daily, async () => {
      await demoPressKey(page, "KeyP", { paced });
      await demoClick(page, page.locator('#screen-pause button[data-action="quit"]'), {
        paced,
      });
      await expect(page.locator("#screen-title")).toBeVisible();
      await demoClick(page, page.locator('#screen-title button[data-action="daily"]'), {
        paced,
      });
      await expect(page.locator("#hud")).toBeVisible();
      await walkHexSteps(page, 6, paced, { preferCoins: true, avoidEnemies: true });
    });
    const isDaily = await page.evaluate(() => (window as any).game.daily);
    expect(isDaily).toBe(true);
    expect(page.url()).toContain("daily=1");
    await demo.capture(
      page,
      "daily-tomb",
      "Shared Daily Tomb descent synced to the page URL with ?daily=1.",
    );

    await narrator.say(page, NARRATION.closing);
    await showOutroSplash(page, narrator);
  },
);
