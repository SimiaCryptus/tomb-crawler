// Recursive Labyrinth: randomized depth-first search (recursive backtracker)
// over a 2-step node lattice, producing long, winding, twisting corridors with
// very few loops and deep dead ends.
import { CONFIG } from '../../config.js';
import { DIRS, dirCount } from '../../hex/Hex.js';
import { CELL } from '../Chunk.js';
import { S, N, localIndex, inChunk, addPocket, openEdgePortals } from './Context.js';

export const LabyrinthGenerator = {
  id: 'labyrinth',
  name: 'Recursive Labyrinth',
  description: 'Long, winding single-file corridors with deep twists and sparse loops.',

  generate(ctx) {
    const G = CONFIG.GEN;
    const { rng, type, reserved } = ctx;

    const nodes = [];
    for (let lr = 1; lr < S - 1; lr += 2) {
      for (let lq = 1; lq < S - 1; lq += 2) {
        nodes.push([lq, lr]);
      }
    }

    if (!ctx.isOriginChunk && rng.chance(G.pocketChance * 0.8)) {
      const [pq, pr] = rng.pick(
        nodes.filter(([q, r]) => q >= 3 && r >= 3 && q <= S - 4 && r <= S - 4)
      );
      addPocket(ctx, pq, pr);
    }

    const visited = new Uint8Array(N);
    const openNodes = nodes.filter(([q, r]) => !reserved[localIndex(q, r)]);
    if (!openNodes.length) {
      openEdgePortals(ctx);
      return;
    }

    const nDirs = dirCount();
    const dirOrder = Array.from({ length: nDirs }, (_, i) => i);

    // Depth-first recursive backtracker (iterative stack).
    const [sq, sr] = rng.pick(openNodes);
    const startIdx = localIndex(sq, sr);
    visited[startIdx] = 1;
    type[startIdx] = CELL.FLOOR;
    const stack = [[sq, sr]];

    while (stack.length) {
      const [lq, lr] = stack[stack.length - 1];
      const dirs = rng.shuffle(dirOrder.slice());
      let carved = false;
      for (const d of dirs) {
        const [dq, dr] = DIRS[d];
        const nq = lq + 2 * dq;
        const nr = lr + 2 * dr;
        if (nq < 1 || nr < 1 || nq >= S - 1 || nr >= S - 1) continue;
        const ni = localIndex(nq, nr);
        const mi = localIndex(lq + dq, lr + dr);
        if (visited[ni] || reserved[ni] || reserved[mi]) continue;
        visited[ni] = 1;
        type[mi] = CELL.FLOOR;
        type[ni] = CELL.FLOOR;
        stack.push([nq, nr]);
        carved = true;
        break;
      }
      if (!carved) stack.pop();
    }

    // Add just a tiny fraction of loops (5%) so the labyrinth stays tense without trapping players.
    for (const [lq, lr] of openNodes) {
      for (let d = 0; d < nDirs; d++) {
        const [dq, dr] = DIRS[d];
        const mq = lq + dq;
        const mr = lr + dr;
        const nq = lq + 2 * dq;
        const nr = lr + 2 * dr;
        if (!inChunk(nq, nr)) continue;
        const mi = localIndex(mq, mr);
        if (
          type[mi] === CELL.WALL &&
          !reserved[mi] &&
          type[localIndex(nq, nr)] === CELL.FLOOR &&
          rng.chance(0.05)
        ) {
          type[mi] = CELL.FLOOR;
        }
      }
    }

    openEdgePortals(ctx);
  },
};
