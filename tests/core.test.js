import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { mulberry32, hash32, Rng, dailySeed } from '../src/core/Rng.js';
import { EventBus } from '../src/core/Events.js';
import { Inventory, DEVICE_TYPES } from '../src/items/Inventory.js';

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

test('Inventory enforces caps, selection cycling, and consumption', () => {
  const inv = new Inventory();
  assert.equal(inv.selectedType, DEVICE_TYPES[0]);
  assert.equal(inv.consume('bomb'), false);

  assert.equal(inv.add('bomb', 2), true);
  assert.equal(inv.counts.bomb, 2);
  assert.equal(inv.add('bomb', 99), true);
  assert.equal(inv.counts.bomb, CONFIG.INVENTORY_CAPS.bomb);
  // Already at cap returns false
  assert.equal(inv.add('bomb', 1), false);

  assert.equal(inv.consume('bomb'), true);
  assert.equal(inv.counts.bomb, CONFIG.INVENTORY_CAPS.bomb - 1);

  inv.cycle();
  assert.equal(inv.selectedType, DEVICE_TYPES[1]);
  inv.select(2);
  assert.equal(inv.selectedType, DEVICE_TYPES[2]);
  inv.select(99);
  assert.equal(inv.selectedType, DEVICE_TYPES[2]);
});

test('CONFIG defines valid chunk, score, and device invariants', () => {
  assert.equal(CONFIG.CHUNK_SIZE % 2, 0);
  assert.ok(CONFIG.START_LIVES > 0 && CONFIG.START_LIVES <= CONFIG.MAX_LIVES);
  for (const type of DEVICE_TYPES) {
    assert.ok(CONFIG.DEVICES[type].fuse > 0);
    assert.ok(CONFIG.INVENTORY_CAPS[type] > 0);
  }
});
