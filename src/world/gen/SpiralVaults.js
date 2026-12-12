// Spiral Vaults: concentric ring passages around a central vault chamber,
// connected by radial spokes and staggered breach points.
import { CONFIG } from '../../config.js';
import { DIRS, dirCount, distance } from '../../hex/Hex.js';
import { S, localIndex, carve, carveHex, addPocket, openEdgePortals } from './Context.js';

export const SpiralVaultsGenerator = {
  id: 'spiral',
  name: 'Spiral Vaults',
  description: 'Concentric ring corridors and radial spokes around a central vault.',

  generate(ctx) {
    const G = CONFIG.GEN;
    const { rng } = ctx;
    const cq = S >> 1;
    const cr = S >> 1;

    // Optional sealed pocket tucked into an outer corner.
    if (!ctx.isOriginChunk && rng.chance(G.pocketChance)) {
      const corners = [
        [3, 3],
        [S - 4, 3],
        [3, S - 4],
        [S - 4, S - 4],
      ];
      const [pq, pr] = rng.pick(corners);
      addPocket(ctx, pq, pr);
    }

    // Central vault chamber.
    carveHex(ctx, cq, cr, rng.int(1, 2), ctx.chamberCells);

    // Concentric floor rings at radii 4 and 6 (with occasional gaps for variety).
    for (let r = 1; r < S - 1; r++) {
      for (let q = 1; q < S - 1; q++) {
        const d = distance(q, r, cq, cr);
        if ((d === 4 || d === 6) && rng.chance(0.92)) {
          carve(ctx, q, r);
        }
      }
    }

    // Radial spokes connecting center -> inner ring -> outer ring -> borders.
    const nDirs = dirCount();
    const spokeCount = rng.int(Math.max(3, nDirs - 2), nDirs);
    const chosen = rng.shuffle(Array.from({ length: nDirs }, (_, i) => i)).slice(0, spokeCount);
    for (const d of chosen) {
      const [dq, dr] = DIRS[d];
      let q = cq;
      let r = cr;
      for (let step = 0; step < S; step++) {
        q += dq;
        r += dr;
        if (q < 1 || r < 1 || q > S - 2 || r > S - 2) break;
        carve(ctx, q, r);
      }
    }

    // Extra side alcoves off the outer ring.
    const niches = rng.int(2, 4);
    for (let k = 0; k < niches; k++) {
      const q = rng.int(2, S - 3);
      const r = rng.int(2, S - 3);
      if (carve(ctx, q, r)) ctx.chamberCells.push(localIndex(q, r));
    }

    openEdgePortals(ctx);
  },
};
