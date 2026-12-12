import { CONFIG } from '../config.js';
import { DIRS, cellsInRadius, line, toWorld, dirAngle, key } from '../hex/Hex.js';

function losClear(world, q1, r1, q2, r2) {
  for (const nudge of [1e-6, -1e-6]) {
    const pts = line(q1, r1, q2, r2, nudge);
    let ok = true;
    for (let i = 1; i < pts.length - 1; i++) {
      if (!world.isWalkable(pts[i][0], pts[i][1])) {
        ok = false;
        break;
      }
    }
    if (ok) return true;
  }
  return false;
}

// Radial blast occluded by walls. If facing >= 0, the forward sector is excluded.
export function blastShape(world, q, r, radius, facing = -1, halfAngleDeg = 0) {
  const out = [[q, r]];
  const fa = facing >= 0 ? dirAngle(facing) : 0;
  const half = (halfAngleDeg * Math.PI) / 180;
  const [cx, cz] = toWorld(q, r);
  for (const [tq, tr] of cellsInRadius(q, r, radius)) {
    if (tq === q && tr === r) continue;
    if (facing >= 0) {
      const [x, z] = toWorld(tq, tr);
      let da = Math.atan2(z - cz, x - cx) - fa;
      da = Math.atan2(Math.sin(da), Math.cos(da));
      if (Math.abs(da) < half) continue;
    }
    if (losClear(world, q, r, tq, tr)) out.push([tq, tr]);
  }
  return out;
}

export class DeviceManager {
  constructor(game) {
    this.game = game;
    this.list = [];
    this.fireballs = [];
    this.nextId = 1;
  }

  occupied(q, r) {
    return this.list.some((d) => d.q === q && d.r === r);
  }

  place(type, q, r, facing) {
    if (type !== 'bomb') return null;
    if (this.occupied(q, r)) return null;
    const cfg = CONFIG.DEVICES.bomb;
    const d = {
      id: this.nextId++,
      type: 'bomb',
      q,
      r,
      facing,
      fuse: cfg.fuse,
      maxFuse: cfg.fuse,
      tick: 0,
      done: false,
    };
    this.list.push(d);
    this.game.events.emit('devicePlaced', d);
    return d;
  }

  launchFireball(q, r, facing) {
    const dir = DIRS[facing] || DIRS[0];
    const cfg = CONFIG.DEVICES.fireball;
    const fb = {
      id: this.nextId++,
      sq: q,
      sr: r,
      dq: dir[0],
      dr: dir[1],
      facing,
      dist: 0.25,
      lastStep: 0,
      speed: cfg.speed,
      maxDist: cfg.maxDist,
      alive: true,
    };
    this.fireballs.push(fb);
    this.game.events.emit('fireballLaunched', fb);
    return fb;
  }

  shapeFor(d) {
    return blastShape(this.game.world, d.q, d.r, CONFIG.DEVICES.bomb.radius);
  }

  update(dt) {
    const due = [];
    for (const d of this.list) {
      d.fuse -= dt;
      d.tick -= dt;
      if (d.tick <= 0) {
        d.tick = d.fuse < 0.5 ? 0.12 : 0.25;
        this.game.events.emit('fuseTick', d);
      }
      if (d.fuse <= 0) due.push(d);
    }
    for (const d of due) this.detonate(d);

    this._updateFireballs(dt);
  }

  _updateFireballs(dt) {
    if (!this.fireballs.length) return;
    const g = this.game;
    const w = g.world;
    const enemyScale = g.settings ? Number(g.settings.enemyScale) || 1 : 1;
    const hitRadius = CONFIG.DEVICES.fireball.hitRadius * Math.max(0.7, enemyScale);

    for (const fb of this.fireballs) {
      if (!fb.alive) continue;
      fb.dist += fb.speed * dt;
      const targetStep = Math.floor(fb.dist + 0.35);

      // Step through traversed cells so fast fireballs never tunnel through walls.
      for (let s = fb.lastStep + 1; s <= targetStep; s++) {
        const cq = fb.sq + fb.dq * s;
        const cr = fb.sr + fb.dr * s;
        if (!w.isWalkable(cq, cr)) {
          fb.alive = false;
          g.applyFireballWallHit(cq, cr, fb);
          break;
        }
        fb.lastStep = s;
      }
      if (!fb.alive) continue;

      const fq = fb.sq + fb.dq * fb.dist;
      const fr = fb.sr + fb.dr * fb.dist;
      const [fx, fz] = toWorld(fq, fr);

      // Check enemy collision.
      for (const e of [...g.enemies.list]) {
        if (!e.alive) continue;
        const [eq, er] = e.floatPos();
        const [ex, ez] = toWorld(eq, er);
        if (Math.hypot(ex - fx, ez - fz) < hitRadius) {
          fb.alive = false;
          g.applyFireballEnemyHit(e, fx, fz, fb);
          break;
        }
      }
      if (!fb.alive) continue;

      if (fb.dist >= fb.maxDist) fb.alive = false;
    }

    this.fireballs = this.fireballs.filter((fb) => fb.alive);
  }

  detonate(first) {
    const queue = [first];
    while (queue.length) {
      const d = queue.shift();
      if (d.done) continue;
      d.done = true;
      this.list = this.list.filter((x) => x !== d);
      const cells = this.shapeFor(d);
      this.game.applyBlast(cells, d);
      const hit = new Set(cells.map(([q, r]) => key(q, r)));
      for (const o of this.list) if (!o.done && hit.has(key(o.q, o.r))) queue.push(o); // chain reaction
    }
  }
}
