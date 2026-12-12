const HEX_KEY_DIRS = { KeyD: 0, KeyX: 1, KeyC: 1, KeyZ: 2, KeyA: 3, KeyQ: 4, KeyW: 4, KeyE: 5 };
const CLASSIC_KEY_DIRS = {
  KeyD: 0,
  ArrowRight: 0,
  KeyS: 1,
  ArrowDown: 1,
  KeyA: 2,
  ArrowLeft: 2,
  KeyW: 3,
  ArrowUp: 3,
};
// First-person relative commands: -1 left, +1 right, 0 forward, 3 turn back.
const FP_KEYS = {
  ArrowLeft: -1,
  KeyA: -1,
  KeyQ: -1,
  ArrowRight: 1,
  KeyD: 1,
  KeyE: 1,
  ArrowUp: 0,
  KeyW: 0,
  ArrowDown: 3,
  KeyS: 3,
  KeyX: 3,
};
const SWIPE_MIN = 22;

// Keyboard + touch/mouse swipes → game commands.
export class Input {
  constructor(game, el) {
    this.game = game;
    this.lastH = 0; // last horizontal direction (0 = E, 3 = W) for hex arrow-key combos
    this.active = false;
    this.fired = false;
    this.pid = -1;
    this.sx = 0;
    this.sy = 0;

    window.addEventListener('keydown', (e) => this.onKey(e));

    el.addEventListener('pointerdown', (e) => {
      this.active = true;
      this.fired = false;
      this.pid = e.pointerId;
      this.sx = e.clientX;
      this.sy = e.clientY;
    });
    el.addEventListener('pointermove', (e) => {
      if (!this.active || e.pointerId !== this.pid) return;
      const dx = e.clientX - this.sx,
        dy = e.clientY - this.sy;
      if (Math.hypot(dx, dy) < SWIPE_MIN) return;
      if (this.game.relativeControls) {
        // One relative command per gesture.
        if (this.fired) return;
        this.fired = true;
        const rel = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : -1) : dy < 0 ? 0 : 3;
        this.game.turnRelative(rel);
        return;
      }
      // Camera looks toward -z with no yaw: screen right = +x, screen down = +z.
      const a = Math.atan2(dy, dx);
      const d = this.game.classic
        ? ((Math.round(a / (Math.PI / 2)) % 4) + 4) % 4
        : ((Math.round(a / (Math.PI / 3)) % 6) + 6) % 6;
      this.game.queueDir(d);
      this.sx = e.clientX;
      this.sy = e.clientY;
    });
    const end = (e) => {
      if (e.pointerId === this.pid) this.active = false;
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('pointerleave', end);
  }

  onKey(e) {
    // Never swallow browser/OS shortcuts (Ctrl/Cmd/Alt) or Alt+G (cognotik-game-bar).
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    const target = e.target;
    const tag = target && target.tagName;
    const inEditable =
      tag === 'INPUT' ||
      tag === 'SELECT' ||
      tag === 'TEXTAREA' ||
      (target && target.isContentEditable);
    const g = this.game;
    const c = e.code;

    if (c === 'Escape') {
      if (e.repeat) return;
      if (inEditable && target.blur) target.blur();
      if (g.closeTopModal()) {
        e.preventDefault();
        return;
      }
      g.togglePause();
      e.preventDefault();
      return;
    }

    if (inEditable) return;

    if (e.key === '?' || c === 'F1') {
      if (!e.repeat) {
        e.preventDefault();
        g.toggleHelp();
      }
      return;
    }

    if (c === 'KeyM') {
      if (!e.repeat) g.toggleMute();
      return;
    }

    if (c === 'KeyP') {
      if (!e.repeat && !g.hasOpenModal()) g.togglePause();
      return;
    }

    if (c === 'KeyV') {
      if (!e.repeat && !g.hasOpenModal()) g.cycleCamera();
      return;
    }

    if (g.state !== 'playing' || g.hasOpenModal()) {
      if ((c === 'Enter' || c === 'Space') && !e.repeat) {
        // Let focused buttons handle Enter/Space natively without double-firing.
        if (tag === 'BUTTON') return;
        if (g.hasOpenModal()) return;
        if (g.state === 'title') {
          e.preventDefault();
          g.action('play');
        } else if (g.state === 'gameover') {
          e.preventDefault();
          g.action('restart');
        } else if (g.state === 'paused') {
          e.preventDefault();
          g.action('resume');
        }
      }
      return;
    }

    if (c === 'Space' || c === 'Tab' || c.startsWith('Arrow')) e.preventDefault();
    const ae = document.activeElement;
    if (ae && ae !== document.body && ae.blur) ae.blur();

    if (g.relativeControls) {
      if (c in FP_KEYS) {
        if (!e.repeat) g.turnRelative(FP_KEYS[c]);
        return;
      }
    } else if (g.classic) {
      if (c in CLASSIC_KEY_DIRS) {
        g.queueDir(CLASSIC_KEY_DIRS[c]);
        return;
      }
    } else if (c in HEX_KEY_DIRS) {
      g.queueDir(HEX_KEY_DIRS[c]);
      return;
    }

    switch (c) {
      case 'ArrowRight':
        this.lastH = 0;
        g.queueDir(0);
        return;
      case 'ArrowLeft':
        this.lastH = 3;
        g.queueDir(3);
        return;
      case 'ArrowUp':
        g.queueDir(this.lastH === 0 ? 5 : 4);
        return;
      case 'ArrowDown':
        g.queueDir(this.lastH === 0 ? 1 : 2);
        return;
      case 'Space':
        if (!e.repeat) g.deploy();
        return;
      case 'Tab':
        g.cycleSlot();
        return;
      case 'Digit1':
      case 'Numpad1':
        g.selectSlot(0);
        return;
      case 'Digit2':
      case 'Numpad2':
        g.selectSlot(1);
        return;
      case 'Digit3':
      case 'Numpad3':
        g.selectSlot(2);
        return;
    }
  }
}
