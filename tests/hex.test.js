import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  setTopology,
  getTopology,
  isSquare,
  dirCount,
  opposite,
  key,
  neighbor,
  distance,
  toWorld,
  dirVector,
  dirAngle,
  cellsInRadius,
  hexRound,
  line,
  axisTo,
} from '../src/hex/Hex.js';

test('hex topology (6-way) basics: directions, opposite, neighbor, distance', () => {
  setTopology('hex');
  assert.equal(getTopology(), 'hex');
  assert.equal(isSquare(), false);
  assert.equal(dirCount(), 6);
  assert.equal(key(2, -3), '2,-3');

  for (let d = 0; d < 6; d++) {
    const opp = opposite(d);
    assert.equal(opposite(opp), d);
    const [nq, nr] = neighbor(0, 0, d);
    assert.equal(distance(0, 0, nq, nr), 1);
    const [backQ, backR] = neighbor(nq, nr, opp);
    assert.deepEqual([backQ, backR], [0, 0]);
  }
});

test('hex cellsInRadius matches 1 + 3*r*(r+1)', () => {
  setTopology('hex');
  assert.equal(cellsInRadius(0, 0, 0).length, 1);
  assert.equal(cellsInRadius(0, 0, 1).length, 7);
  assert.equal(cellsInRadius(0, 0, 2).length, 19);
  for (const [q, r] of cellsInRadius(3, -2, 2)) {
    assert.ok(distance(3, -2, q, r) <= 2);
  }
});

test('hex world vectors, line, hexRound, and axisTo', () => {
  setTopology('hex');
  const [vx, vz] = dirVector(0);
  assert.ok(Math.abs(Math.hypot(vx, vz) - 1) < 1e-9);
  assert.ok(Number.isFinite(dirAngle(0)));
  assert.deepEqual(toWorld(0, 0), [0, 0]);
  assert.deepEqual(hexRound(1.1, 0.05), [1, 0]);

  const seg = line(0, 0, 3, 0);
  assert.equal(seg.length, 4);
  assert.deepEqual(seg[0], [0, 0]);
  assert.deepEqual(seg[3], [3, 0]);

  assert.deepEqual(axisTo(0, 0, 4, 0), { dir: 0, dist: 4 });
  assert.deepEqual(axisTo(0, 0, 0, 3), { dir: 1, dist: 3 });
  assert.deepEqual(axisTo(0, 0, -2, 2), { dir: 2, dist: 2 });
  assert.equal(axisTo(0, 0, 1, 1), null);
  assert.equal(axisTo(0, 0, 0, 0), null);
});

test('square topology (4-way Classic mode) basics', () => {
  setTopology('square');
  assert.equal(getTopology(), 'square');
  assert.equal(isSquare(), true);
  assert.equal(dirCount(), 4);

  for (let d = 0; d < 4; d++) {
    const opp = opposite(d);
    assert.equal(opposite(opp), d);
    const [nq, nr] = neighbor(5, 5, d);
    assert.equal(distance(5, 5, nq, nr), 1);
    assert.deepEqual(neighbor(nq, nr, opp), [5, 5]);
  }

  // Manhattan diamond of radius 2 has 1 + 4 + 8 = 13 cells
  assert.equal(cellsInRadius(0, 0, 2).length, 13);
  assert.deepEqual(axisTo(0, 0, 0, -3), { dir: 3, dist: 3 });
  assert.equal(axisTo(0, 0, 2, 2), null);
  assert.equal(line(0, 0, 0, 3).length, 4);

  // Restore default topology
  setTopology('hex');
});
