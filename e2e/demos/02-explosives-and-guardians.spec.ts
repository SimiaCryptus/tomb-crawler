import { test, expect } from "@playwright/test";
import {
  advanceSim,
  defineEpisode,
  demoClick,
  demoPressKey,
  resetTombStorage,
  setupCrackedWallBreach,
  showIntroSplash,
  showOutroSplash,
  waitForGameReady,
} from "../fixtures/demoHarness";

const DIR_KEYS = ["KeyD", "KeyX", "KeyZ", "KeyA", "KeyQ", "KeyE"] as const;

const NARRATION = {
  intro:
    "Tomb Crawler gives you three tactical explosives: radial Bombs, corridor-flooding Incendiaries, and directional Shaped Charges.",
  bombPlace:
    "Press one, two, or three — or click the inventory slots — to switch devices. Let's drop a Bomb right next to this cracked sandstone wall and retreat down the corridor before the fuse runs out.",
  breach:
    "Boom! The shockwave shatters the cracked wall into walkable rubble, carving a permanent shortcut — though any gold caught in the blast radius is vaporized.",
  incendiary:
    "Next, let's switch to slot two and deploy an Incendiary. After a short fuse, it floods the corridor with lingering flames that block pursuit and burn anything that steps through.",
  guardian:
    "Blasts are also your best weapon against roaming tomb guardians. Catching a patrolling scarab in a Shaped Charge cone eliminates it for a hundred-point kill bonus.",
  closing:
    "Every explosive is scarce and can hurt you if you mistime the fuse — making each blast a high-stakes tactical choice.",
} as const;

defineEpisode(
  test,
  {
    slug: "02-explosives-and-guardians",
    title: "Episode 2 — Explosives, Cracked Walls & Guardians",
    testTitle: "Episode 2: Tactical explosives, cracked wall breach & guardian defeat",
    narrationLines: Object.values(NARRATION),
  },
  async ({ page, demo, narrator, appUrl, paced }) => {
    await resetTombStorage(page);

    await showIntroSplash(page, narrator, {
      badge: "Episode 2",
      title: "Explosives & Guardians",
      subtitle:
        "Shatter cracked walls with Bombs, seal corridors with Incendiaries, and blast roaming guardians.",
      commands: ["1–3 / Tab Select", "Space Deploy", "Cracked Walls"],
    });

    await page.goto(`${appUrl}?seed=2048&layout=lattice`);
    await waitForGameReady(page);
    await demoClick(page, page.locator('#screen-title button[data-action="play"]'), {
      paced,
    });
    await expect(page.locator("#hud")).toBeVisible();

    // Deterministically stage the player next to a cracked wall with a safe retreat corridor
    const { retreatDir, wallCell } = await setupCrackedWallBreach(page);
    await expect(page.locator('#inventory .slot[data-slot="0"] .count')).toHaveText("3");

    await narrator.say(page, NARRATION.intro);
    await demo.capture(
      page,
      "explosives-ready",
      "Explorer positioned beside a cracked wall with Bombs, Incendiaries, and Shaped Charges stocked in the HUD.",
    );

    // Drop a Bomb (slot 0) and retreat 3 hex cells to safety
    await narrator.speakDuring(page, NARRATION.bombPlace, async () => {
      await demoPressKey(page, "Space", { paced });
      await advanceSim(page, 0.2, paced);
      // Retreat safely out of the radius-2 blast
      for (let i = 0; i < 3; i++) {
        await page.keyboard.press(DIR_KEYS[retreatDir]);
        await advanceSim(page, 0.24, paced);
      }
    });
    await demo.capture(
      page,
      "bomb-fuse",
      "Live Bomb ticking beside the cracked wall while the explorer retreats down the hex corridor.",
    );

    // Wait for detonation (~1.5s fuse) and verify cracked wall became rubble (CELL.RUBBLE = 3)
    await narrator.speakDuring(page, NARRATION.breach, async () => {
      await advanceSim(page, 1.3, paced);
    });
    const wallTypeAfter = await page.evaluate(([q, r]) => {
      return (window as any).game.world.getType(q, r);
    }, wallCell);
    expect(wallTypeAfter).toBe(3); // CELL.RUBBLE
    await demo.capture(
      page,
      "rubble-breach",
      "Cracked wall shattered into walkable rubble after the Bomb detonation.",
    );

    // Switch to slot 2 (Incendiary) via HUD click, deploy, and retreat 4+ hexes via BFS so the explorer stays clear of the fire spread
    await narrator.speakDuring(page, NARRATION.incendiary, async () => {
      await demoClick(page, page.locator('#inventory .slot[data-slot="1"]'), { paced });
      await expect(page.locator('#inventory .slot[data-slot="1"]')).toHaveClass(/selected/);
      await demoPressKey(page, "Space", { paced });
      // Compute a walkable BFS escape path to a cell at hex distance >= 4 from the incendiary
      const escapePath = await page.evaluate(() => {
        const g = (window as any).game;
        const DIRS = [
          [1, 0],
          [0, 1],
          [-1, 1],
          [-1, 0],
          [0, -1],
          [1, -1],
        ];
        const [sq, sr] = g.player.logicalCell();
        const hexDist = (q: number, r: number) =>
          (Math.abs(q - sq) + Math.abs(r - sr) + Math.abs(q - sq + (r - sr))) / 2;
        const queue: Array<{ q: number; r: number; path: number[] }> = [
          { q: sq, r: sr, path: [] },
        ];
        const seen = new Set<string>([`${sq},${sr}`]);
        let bestPath: number[] = [];
        let bestDist = 0;
        while (queue.length > 0) {
          const cur = queue.shift()!;
          const d0 = hexDist(cur.q, cur.r);
          if (d0 > bestDist) {
            bestDist = d0;
            bestPath = cur.path;
          }
          if (d0 >= 4) return cur.path;
          if (cur.path.length >= 7) continue;
          for (let d = 0; d < 6; d++) {
            const nq = cur.q + DIRS[d][0];
            const nr = cur.r + DIRS[d][1];
            const k = `${nq},${nr}`;
            if (seen.has(k) || !g.world.isWalkable(nq, nr)) continue;
            seen.add(k);
            queue.push({ q: nq, r: nr, path: [...cur.path, d] });
          }
        }
        return bestPath;
      });
      for (const dir of escapePath) {
        await page.keyboard.press(DIR_KEYS[dir]);
        await advanceSim(page, 0.22, paced);
      }
      await advanceSim(page, 0.9, paced);
      await page.waitForFunction(
        () => (window as any).game.effects.fire.cells.size > 0,
        { timeout: 5000 },
      );
      const fireCells = await page.evaluate(() => (window as any).game.effects.fire.cells.size);
      expect(fireCells).toBeGreaterThan(0);
    });
    await demo.capture(
      page,
      "incendiary-fire",
      "Incendiary detonation flooding adjacent hex cells with glowing flames.",
    );

    // Showcase Shaped Charge (slot 3) eliminating a guardian
    await narrator.speakDuring(page, NARRATION.guardian, async () => {
      await demoClick(page, page.locator('#inventory .slot[data-slot="2"]'), { paced });
      await expect(page.locator('#inventory .slot[data-slot="2"]')).toHaveClass(/selected/);
      await page.evaluate(() => {
        const g = (window as any).game;
        const DIRS = [
          [1, 0],
          [0, 1],
          [-1, 1],
          [-1, 0],
          [0, -1],
          [1, -1],
        ];
        // Find a walkable neighbor in front of the player to spawn a patrolling scarab
        const [pq, pr] = g.player.logicalCell();
        let targetDir = g.player.facing;
        for (let d = 0; d < 6; d++) {
          if (g.world.isWalkable(pq + DIRS[d][0], pr + DIRS[d][1])) {
            targetDir = d;
            break;
          }
        }
        g.player.facing = targetDir;
        const eq = pq + DIRS[targetDir][0];
        const er = pr + DIRS[targetDir][1];
        // Spawn a scarab right in the shaped charge cone and detonate cleanly
        const EnemyCtor = g.enemies.list[0]?.constructor;
        const enemy = EnemyCtor
          ? new EnemyCtor("scarab", eq, er, 0.2, {})
          : {
              type: "scarab",
              cq: eq,
              cr: er,
              nq: eq,
              nr: er,
              t: 0,
              alive: true,
              logicalCell: () => [eq, er],
              floatPos: () => [eq, er],
            };
        g.enemies.list.push(enemy);
        g.inventory.consume("shapedCharge");
        g.applyBlast(
          [
            [eq, er],
            [eq + DIRS[targetDir][0], er + DIRS[targetDir][1]],
          ],
          { q: pq, r: pr, type: "shapedCharge" },
        );
        g.render(1 / 60);
      });
      await advanceSim(page, 0.35, paced);
    });
    const kills = await page.evaluate(() => (window as any).game.stats.kills);
    expect(kills).toBeGreaterThanOrEqual(1);
    await demo.capture(
      page,
      "guardian-eliminated",
      "Shaped Charge blast eliminating a tomb guardian with particle burst and kill score floater.",
    );

    await narrator.say(page, NARRATION.closing);
    await showOutroSplash(page, narrator);
  },
);
