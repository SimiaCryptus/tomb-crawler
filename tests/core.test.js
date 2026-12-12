import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import {
  DIFFICULTY_LEVELS,
  DEFAULT_DIFFICULTY,
  normalizeDifficulty,
  getDifficultyConfig,
} from '../src/difficultyConfig.js';
import { mulberry32, hash32, Rng, dailySeed } from '../src/core/Rng.js';
import { EventBus } from '../src/core/Events.js';
import { Inventory, DEVICE_TYPES } from '../src/items/Inventory.js';
import { DeviceManager } from '../src/items/Devices.js';
import { CELL, PICKUP } from '../src/world/Chunk.js';
import { listGenerators } from '../src/world/gen/registry.js';
import { generateMaze } from '../src/world/MazeGenerator.js';
import { buildChunk } from '../src/world/Populator.js';
import { setTopology } from '../src/hex/Hex.js';

test('Rng and hash32 are deterministic and bounded', () => {
  assert.equal(hash32(1, 2, 3), hash32(1, 2, 3));
  assert.notEqual(hash32(1, 2, 3), hash32(1, 2, 4));
  assert.equal(dailySeed(), dailySeed());

  const f1 = mulberry32(42);
  const f2 = mulberry32(42);
  for (let i = 0; i < 10; i++) {
    const v = f1();
    assert.equal(v, f2());
    assert.ok(v >= 0 && v < 1);
  }

  const rng = new Rng(1234);
  for (let i = 0; i < 20; i++) {
    const n = rng.int(3, 7);
    assert.ok(Number.isInteger(n) && n >= 3 && n <= 7);
    const r = rng.range(10, 20);
    assert.ok(r >= 10 && r < 20);
  }
  const items = [1, 2, 3, 4, 5];
  assert.equal(rng.shuffle(items.slice()).length, 5);
  assert.ok(
    ['a', 'b'].includes(
      rng.weighted([
        ['a', 1],
        ['b', 3],
      ])
    )
  );
});

test('EventBus subscribes, emits, and unsubscribes cleanly', () => {
  const bus = new EventBus();
  const seen = [];
  const unsub = bus.on('score', (d) => seen.push(d));
  bus.emit('score', 10);
  bus.emit('score', 25);
  unsub();
  bus.emit('score', 99);
  assert.deepEqual(seen, [10, 25]);
});

test('Inventory grants configurable charges per pickup and enforces caps', () => {
  const inv = new Inventory();
  assert.equal(inv.chargesPerPickup, CONFIG.PICKUP_CHARGES);
  assert.equal(inv.selectedType, DEVICE_TYPES[0]);
  assert.equal(inv.consume('bomb'), false);

  assert.equal(inv.add('bomb'), true);
  assert.equal(inv.counts.bomb, 3);
  assert.equal(inv.add('bomb', 99), true);
  assert.equal(inv.counts.bomb, inv.capFor('bomb'));
  assert.equal(inv.add('bomb', 1), false);

  assert.equal(inv.consume('bomb'), true);
  assert.equal(inv.counts.bomb, inv.capFor('bomb') - 1);

  inv.cycle();
  assert.equal(inv.selectedType, 'fireball');
  inv.select(2);
  assert.equal(inv.selectedType, 'strength');
  inv.select(99);
  assert.equal(inv.selectedType, 'strength');

  const custom = new Inventory(5);
  assert.equal(custom.add('fireball'), true);
  assert.equal(custom.counts.fireball, 5);
  assert.equal(custom.capFor('fireball'), 15);
});

test('CONFIG defines valid chunk, score, difficulty, and device invariants', () => {
  assert.equal(CONFIG.CHUNK_SIZE % 2, 0);
  assert.ok(CONFIG.START_LIVES > 0 && CONFIG.START_LIVES <= CONFIG.MAX_LIVES);
  assert.equal(CONFIG.PICKUP_CHARGES, 3);
  assert.ok(CONFIG.DEVICES.bomb.fuse > 0);
  assert.ok(CONFIG.DEVICES.fireball.speed > 0);
  for (const type of DEVICE_TYPES) {
    assert.ok(CONFIG.INVENTORY_CAPS[type] > 0);
  }
  for (const preset of Object.values(CONFIG.DIFFICULTY_PRESETS)) {
    assert.ok(preset.enemySpeed > 0);
    assert.ok(preset.enemyDensity > 0);
    assert.ok(preset.startLives > 0 && preset.startLives <= CONFIG.MAX_LIVES);
  }
});

test('All registered maze generators produce valid chunks in hex and square topologies', () => {
  const gens = listGenerators();
  assert.ok(gens.length >= 6);
  for (const topo of ['hex', 'square']) {
    setTopology(topo);
    for (const g of gens) {
      const m = generateMaze(4242, 0, 0, g.id);
      assert.equal(m.type.length, CONFIG.CHUNK_SIZE * CONFIG.CHUNK_SIZE);
      assert.equal(m.type[0], CELL.FLOOR, `${g.id} (${topo}) should have open origin`);
      let floorCount = 0;
      for (let i = 0; i < m.type.length; i++) if (m.type[i] === CELL.FLOOR) floorCount++;
      assert.ok(floorCount > 20, `${g.id} (${topo}) should carve walkable floor`);
    }
  }
  setTopology('hex');
});

test('buildChunk respects enemiesEnabled and powerupsEnabled options', () => {
  setTopology('hex');
  const noEnemies = buildChunk(12345, 2, 2, 'lattice', { enemiesEnabled: false });
  assert.equal(noEnemies.spawns.length, 0);

  const noPowerups = buildChunk(12345, 0, 0, 'lattice', { powerupsEnabled: false });
  let pickupCount = 0;
  for (let i = 0; i < noPowerups.pickup.length; i++) {
    if (noPowerups.pickup[i] !== PICKUP.NONE) pickupCount++;
  }
  assert.equal(pickupCount, 0);
});

test('Fireball travels in a straight line and hits walls and enemies', () => {
  setTopology('hex');
  const events = new EventBus();
  const wallHits = [];
  const enemyHits = [];
  const enemy = { alive: true, floatPos: () => [2, 0] };
  const fakeGame = {
    events,
    settings: { enemyScale: 1 },
    world: {
      isWalkable: (q, r) => !(q === 4 && r === 0),
    },
    enemies: { list: [enemy] },
    applyFireballWallHit: (q, r) => wallHits.push([q, r]),
    applyFireballEnemyHit: (e) => {
      e.alive = false;
      enemyHits.push(e);
    },
  };
  const dm = new DeviceManager(fakeGame);
  dm.launchFireball(0, 0, 0); // East (+1, 0)
  for (let i = 0; i < 20; i++) dm.update(0.05);
  assert.equal(enemyHits.length, 1);
  assert.equal(dm.fireballs.length, 0);

  // Now launch again with enemy dead: should travel straight to wall at (4, 0).
  dm.launchFireball(0, 0, 0);
  for (let i = 0; i < 30; i++) dm.update(0.05);
  assert.deepEqual(wallHits, [[4, 0]]);
  assert.equal(dm.fireballs.length, 0);
});

test('11-level difficulty calibration is monotonic, valid, and anchored at grade-10', () => {
  assert.equal(DIFFICULTY_LEVELS.length, 11);
  assert.equal(DEFAULT_DIFFICULTY, 'grade-10');

  const configs = DIFFICULTY_LEVELS.map((lvl) => getDifficultyConfig(lvl.id));
  const numericFields = [
    'enemySpeed',
    'enemyDensity',
    'startLives',
    'pickupMult',
    'invulnTime',
    'turnBuffer',
    'cobraWindupMult',
    'houndHuntMult',
    'ankhChanceMult',
    'originSafeRadius',
    'tierDistance',
    'speedCap',
  ];

  for (const cfg of configs) {
    assert.ok(cfg.id && cfg.label && cfg.shortLabel);
    for (const field of numericFields) {
      assert.ok(
        typeof cfg[field] === 'number' && Number.isFinite(cfg[field]),
        `${cfg.id}.${field} must be a finite number`
      );
      assert.ok(cfg[field] > 0, `${cfg.id}.${field} must be positive`);
    }
    assert.ok(cfg.startLives >= 2 && cfg.startLives <= CONFIG.MAX_LIVES);
    assert.ok(cfg.originSafeRadius >= CONFIG.ENEMY_SPAWN_MIN_DIST);
  }

  // Exact Normal baseline at grade-10
  const normal = getDifficultyConfig('grade-10');
  assert.equal(normal.enemySpeed, 1);
  assert.equal(normal.enemyDensity, 1);
  assert.equal(normal.startLives, CONFIG.START_LIVES);
  assert.equal(normal.pickupMult, 1);
  assert.equal(normal.invulnTime, CONFIG.INVULN_TIME);
  assert.equal(normal.turnBuffer, CONFIG.TURN_BUFFER);
  assert.equal(normal.cobraWindupMult, 1);
  assert.equal(normal.houndHuntMult, 1);
  assert.equal(normal.ankhChanceMult, 1);
  assert.equal(normal.originSafeRadius, CONFIG.GEN.originSafeRadius);
  assert.equal(normal.tierDistance, CONFIG.DIFFICULTY.tierDistance);
  assert.equal(normal.speedCap, CONFIG.DIFFICULTY.speedCap);

  // Monotonic progression from grade-3 (index 0) to insane (index 10)
  const increasing = ['enemySpeed', 'enemyDensity', 'houndHuntMult', 'speedCap'];
  const decreasing = [
    'startLives',
    'pickupMult',
    'invulnTime',
    'turnBuffer',
    'cobraWindupMult',
    'ankhChanceMult',
    'originSafeRadius',
    'tierDistance',
  ];

  for (let i = 1; i < configs.length; i++) {
    const prev = configs[i - 1];
    const curr = configs[i];
    for (const f of increasing) {
      assert.ok(
        curr[f] >= prev[f],
        `${f} should be non-decreasing: ${prev.id}=${prev[f]} -> ${curr.id}=${curr[f]}`
      );
    }
    for (const f of decreasing) {
      assert.ok(
        curr[f] <= prev[f],
        `${f} should be non-increasing: ${prev.id}=${prev[f]} -> ${curr.id}=${curr[f]}`
      );
    }
  }

  // Legacy aliases map cleanly
  assert.equal(normalizeDifficulty('easy'), 'grade-6');
  assert.equal(normalizeDifficulty('normal'), 'grade-10');
  assert.equal(normalizeDifficulty('hard'), 'hard');
  assert.equal(normalizeDifficulty('insane'), 'insane');
  assert.equal(getDifficultyConfig('normal').id, 'grade-10');

  // World generation works across canonical tiers
  setTopology('hex');
  const g3 = buildChunk(999, 2, 2, 'lattice', { difficulty: 'grade-3' });
  const ins = buildChunk(999, 2, 2, 'lattice', { difficulty: 'insane' });
  assert.ok(g3.spawns.length <= ins.spawns.length);
});
