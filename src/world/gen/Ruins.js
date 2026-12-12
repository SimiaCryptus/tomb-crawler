// Pillared Ruins: wide ancient temple courtyards broken up by regular colonnades
// of pillars, crumbling partial walls, and small perimeter sanctuaries.
import { CONFIG } from '../../config.js';
import { CELL } from '../Chunk.js';
import { S, N, colOf, rowOf, localIndex, carve, addPocket, openEdgePortals } from './Context.js';

export const RuinsGenerator = {
  id: 'ruins',
  name: 'Pillared Ruins',
  description: 'Wide temple courtyards, regular stone colonnades, and crumbling walls.',

  generate(ctx) {
    const G = CONFIG.GEN;
    const { rng, type, reserved } = ctx;

    if (!ctx.isOriginChunk && rng.chance(G.pocketChance)) {
      addPocket(ctx, rng.int(3, S - 4), rng.int(3, S - 4));
    }

    // Carve an open interior courtyard with a 1-cell border frame.
    for (let r = 1; r < S - 1; r++) {
      for (let q = 1; q < S - 1; q++) {
        const i = localIndex(q, r);
        if (!reserved[i]) {
          type[i] = CELL.FLOOR;
          ctx.chamberCells.push(i);
        }
      }
    }

    // Place a rhythmic colonnade of stone pillars (every 3 cells, with slight ruin gaps).
    const phaseQ = rng.int(0, 2);
    const phaseR = rng.int(0, 2);
    for (let r = 2; r < S - 2; r++) {
      for (let q = 2; q < S - 2; q++) {
        if ((q + phaseQ) % 3 !== 0 || (r + phaseR) % 3 !== 0) continue;
        const i = localIndex(q, r);
        if (reserved[i]) continue;
        if (rng.chance(0.82)) type[i] = CELL.WALL;
      }
    }

    // Add a few crumbling partial divider walls for cover and line-of-sight breaks.
    const wallRuns = rng.int(2, 4);
    for (let k = 0; k < wallRuns; k++) {
      const horizontal = rng.chance(0.5);
      const len = rng.int(3, 6);
      let q = rng.int(2, S - 3);
      let r = rng.int(2, S - 3);
      for (let s = 0; s < len; s++) {
        if (q >= 2 && q <= S - 3 && r >= 2 && r <= S - 3) {
          const i = localIndex(q, r);
          if (!reserved[i] && rng.chance(0.75)) type[i] = CELL.WALL;
        }
        if (horizontal) q++;
        else r++;
      }
    }

    // Remove any chamberCells that turned into walls.
    ctx.chamberCells = ctx.chamberCells.filter((i) => type[i] === CELL.FLOOR);

    // Ensure border cells adjacent to open edge portals are clear.
    openEdgePortals(ctx);
    for (let i = 0; i < N; i++) {
      if (!ctx.portal[i]) continue;
      const q = colOf(i);
      const r = rowOf(i);
      if (q === 0) carve(ctx, 1, r);
      else if (q === S - 1) carve(ctx, S - 2, r);
      if (r === 0) carve(ctx, q, 1);
      else if (r === S - 1) carve(ctx, q, S - 2);
    }
  },
};
