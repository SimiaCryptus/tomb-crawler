import { DEVICE_TYPES } from '../items/Inventory.js';
import { CAMERA_LABELS } from '../core/Game.js';
import { DEFAULT_DIFFICULTY, describeDifficulty } from '../difficultySync.js';
import { distance, dirCount } from '../hex/Hex.js';

const CIRC = 2 * Math.PI * 16;
const $ = (id) => document.getElementById(id);

export class Hud {
  constructor(game) {
    this.game = game;
    this.root = $('hud');
    this.scoreEl = $('score');
    this.multEl = $('mult');
    this.multRing = $('mult-ring');
    this.multText = $('mult-text');
    this.livesEl = $('lives');
    this.distEl = $('distance');
    this.classicBadge = $('classic-badge');
    this.difficultyBadge = $('difficulty-badge');
    this.floaters = $('floaters');
    this.hurtEl = $('hurt-flash');
    this.slots = [...document.querySelectorAll('#inventory .slot')];
    this.cameraBtn = $('camera-btn');
    this.fpLeft = $('fp-left');
    this.fpRight = $('fp-right');
    this.cache = {};

    this.multRing.style.strokeDasharray = String(CIRC);
    this.slots.forEach((b, i) =>
      b.addEventListener('click', () => {
        b.blur();
        game.selectSlot(i);
      })
    );
    const deploy = $('deploy-btn');
    deploy.addEventListener('click', () => {
      deploy.blur();
      game.deploy();
    });
    const pause = $('pause-btn');
    pause.addEventListener('click', () => {
      pause.blur();
      game.togglePause();
    });
    if (this.cameraBtn) {
      this.cameraBtn.addEventListener('click', () => {
        this.cameraBtn.blur();
        game.cycleCamera();
      });
    }
    const help = $('help-btn');
    if (help)
      help.addEventListener('click', () => {
        help.blur();
        game.toggleHelp();
      });

    // First-person left/right turn controls.
    const turn = (el, d) =>
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        el.blur();
        game.turnRelative(d);
      });
    turn(this.fpLeft, -1);
    turn(this.fpRight, 1);
  }

  show(v) {
    this.root.classList.toggle('hidden', !v);
  }

  _set(name, value, fn) {
    if (this.cache[name] === value) return;
    this.cache[name] = value;
    fn(value);
  }

  update() {
    const g = this.game;
    if (!g.player) return;
    this._set('score', g.score, (v) => {
      this.scoreEl.textContent = String(v);
    });
    this._set('lives', g.player.lives, (v) => {
      this.livesEl.textContent = '☥'.repeat(Math.max(0, v));
    });
    const [q, r] = g.player.logicalCell();
    this._set('dist', distance(q, r, 0, 0), (v) => {
      this.distEl.textContent = 'Depth ' + v;
    });

    const m = g.effects.mult;
    const cur = m.current;
    this._set('multOn', cur > 1, (v) => this.multEl.classList.toggle('hidden', !v));
    if (cur > 1) {
      this._set('multVal', cur, (v) => {
        this.multText.textContent = '×' + v;
        this.multEl.classList.toggle('x3', v >= 3);
      });
      this.multRing.style.strokeDashoffset = String(CIRC * (1 - m.fraction));
    }

    this._set('classic', Boolean(g.classic), (v) => {
      if (this.classicBadge) this.classicBadge.classList.toggle('hidden', !v);
    });

    this._set('difficulty', g.settings.difficulty || DEFAULT_DIFFICULTY, (v) => {
      if (!this.difficultyBadge) return;
      const info = describeDifficulty(v);
      const isDefault = info.id === DEFAULT_DIFFICULTY;
      this.difficultyBadge.classList.toggle('hidden', isDefault);
      if (!isDefault) {
        this.difficultyBadge.textContent = info.shortLabel;
        this.difficultyBadge.setAttribute('aria-label', `Difficulty: ${info.label}`);
        this.difficultyBadge.title = `Difficulty: ${info.label}`;
      }
    });

    this._set('camera', g.settings.camera, (v) => {
      if (this.cameraBtn) {
        const label = CAMERA_LABELS[v] || 'Persp';
        this.cameraBtn.textContent = `🎥 ${label}`;
        this.cameraBtn.setAttribute('aria-label', `Camera: ${label} (V to cycle)`);
      }
    });

    // Queued relative-camera turn indicator.
    let side = 0;
    const p = g.player;
    if (g.relativeControls && p.buffered >= 0) {
      const n = dirCount();
      const d = (p.buffered - p.facing + n) % n;
      side = d === 1 || (n === 6 && d === 2) ? 1 : d === n - 1 || (n === 6 && d === n - 2) ? -1 : 0;
    }
    this._set('fpQueued', side, (v) => {
      this.fpLeft.classList.toggle('queued', v < 0);
      this.fpRight.classList.toggle('queued', v > 0);
    });

    const inv = g.inventory;
    DEVICE_TYPES.forEach((t, i) => {
      const n = inv.counts[t];
      const sel = inv.selected === i;
      const activePower = t === 'strength' && n > 0;
      this._set('slot' + i, n + '|' + sel + '|' + activePower, () => {
        const s = this.slots[i];
        if (!s) return;
        s.querySelector('.count').textContent = String(n);
        s.classList.toggle('selected', sel);
        s.classList.toggle('empty', n <= 0);
        s.classList.toggle('active-power', activePower);
      });
    });
  }

  floater(text, x, z, cls) {
    if (this.root.classList.contains('hidden')) return;
    const p = this.game.renderer.project(x, 1.2, z);
    if (!p) return;
    const el = document.createElement('div');
    el.className = 'floater ' + cls;
    el.textContent = text;
    el.style.left = p.x + 'px';
    el.style.top = p.y + 'px';
    this.floaters.appendChild(el);
    setTimeout(() => el.remove(), 950);
  }

  hurt() {
    this.hurtEl.classList.add('on');
    setTimeout(() => this.hurtEl.classList.remove('on'), 60);
  }
}
