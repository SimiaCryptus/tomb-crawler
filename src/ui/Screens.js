import { listGenerators } from '../world/gen/registry.js';
import { themes } from '../../themes.js';

const $ = (id) => document.getElementById(id);

const FORMAT = {
  volume: (v) => Math.round(v * 100) + '%',
  tilt: (v) => v + '°',
  fov: (v) => v + '°',
  fpFov: (v) => v + '°',
  distance: (v) => String(v),
  wallHeight: (v) => Number(v).toFixed(1),
  fog: (v) => '×' + Number(v).toFixed(2),
  pickupCharges: (v) => String(v),
  playerSpeed: (v) => '×' + Number(v).toFixed(1),
  enemySpeed: (v) => '×' + Number(v).toFixed(1),
  playerScale: (v) => '×' + Number(v).toFixed(1),
  enemyScale: (v) => '×' + Number(v).toFixed(1),
};

export class Screens {
  constructor(game) {
    this.game = game;
    this.els = {
      title: $('screen-title'),
      pause: $('screen-pause'),
      gameover: $('screen-gameover'),
      settings: $('screen-settings'),
      help: $('screen-help'),
    };
    this.active = null;
    document.querySelectorAll('[data-action]').forEach((b) => {
      b.addEventListener('click', () => {
        b.blur();
        game.action(b.dataset.action);
      });
    });

    // Mode segmented switcher on Title screen.
    this.modeButtons = [...document.querySelectorAll('[data-classic-opt]')];
    for (const btn of this.modeButtons) {
      btn.addEventListener('click', () => {
        const isClassic = btn.dataset.classicOpt === '1';
        game.setClassicMode(isClassic);
      });
    }

    // Backdrop click closes Settings / Help modals.
    for (const key of ['settings', 'help']) {
      const el = this.els[key];
      if (!el) continue;
      el.addEventListener('click', (e) => {
        if (e.target === el) game.action(key === 'help' ? 'help-close' : 'settings-back');
      });
    }

    // Generator options come from the registry, so new generators show up automatically.
    const gen = $('set-generator');
    if (gen) {
      for (const g of listGenerators()) {
        const o = document.createElement('option');
        o.value = g.id;
        o.textContent = g.name;
        o.title = g.description || '';
        gen.appendChild(o);
      }
      const r = document.createElement('option');
      r.value = 'random';
      r.textContent = 'Random each run';
      gen.appendChild(r);
    }

    // Every [data-setting] control maps directly onto a settings key.
    this.inputs = [...document.querySelectorAll('[data-setting]')];
    for (const el of this.inputs) {
      const name = el.dataset.setting;
      const evt = el.tagName === 'SELECT' || el.type === 'checkbox' ? 'change' : 'input';
      el.addEventListener(evt, () => {
        const v =
          el.type === 'checkbox'
            ? Boolean(el.checked)
            : el.type === 'range'
              ? Number(el.value)
              : name === 'classic'
                ? el.value === 'square'
                : el.value;
        this._label(name, v);
        if (name === 'classic') game.setClassicMode(v);
        else if (name === 'difficulty') game.setDifficulty(v);
        else game.applySettings({ [name]: v });
      });
    }

    this.themeChips = [];
    this._buildThemePicker();
  }

  populateDifficulty(difficultySync) {
    const diffEl = $('set-difficulty');
    if (diffEl && difficultySync) difficultySync.populateSelect(diffEl);
  }

  _buildThemePicker() {
    const host = $('theme-picker');
    if (!host) return;
    host.textContent = '';

    const makeChip = (id, label, dots) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'theme-chip';
      btn.dataset.themeOption = id;
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', 'false');

      const dotWrap = document.createElement('span');
      dotWrap.className = 'theme-dots';
      for (const col of dots) {
        const dot = document.createElement('span');
        dot.className = 'theme-dot';
        dot.style.background = col;
        dotWrap.appendChild(dot);
      }

      const txt = document.createElement('span');
      txt.className = 'theme-label';
      txt.textContent = label;

      btn.append(dotWrap, txt);
      btn.addEventListener('click', () => {
        btn.blur();
        this.game.selectTheme(id);
      });
      host.appendChild(btn);
      this.themeChips.push(btn);
    };

    const darkDef = themes.find((t) => t.id === 'mainMenu') || themes[0];
    const lightDef = themes.find((t) => t.id === 'newGame') || themes[0];
    makeChip('auto', 'Auto', [
      darkDef.swatches.canvas,
      lightDef.swatches.canvas,
      darkDef.swatches.brand,
    ]);
    for (const t of themes) {
      makeChip(t.id, t.label, [t.swatches.canvas, t.swatches.brand, t.swatches.accent]);
    }
  }

  updateThemeSelection(choice) {
    for (const btn of this.themeChips) {
      btn.setAttribute('aria-checked', btn.dataset.themeOption === choice ? 'true' : 'false');
    }
  }

  _label(name, v) {
    const el = document.querySelector(`[data-val="${name}"]`);
    if (el) el.textContent = FORMAT[name] ? FORMAT[name](v) : String(v);
  }

  show(name) {
    this.active = name || null;
    for (const [k, el] of Object.entries(this.els)) {
      if (el) el.classList.toggle('hidden', k !== name);
    }
    const focusMap = {
      title: 'play-btn',
      pause: 'resume-btn',
      gameover: 'restart-btn',
      help: 'help-close-btn',
    };
    const focusId = name && focusMap[name];
    if (focusId) {
      const target = $(focusId);
      if (target)
        setTimeout(() => {
          if (this.active === name) target.focus({ preventScroll: true });
        }, 0);
    }
  }

  fillTitle(store, isClassic = false) {
    const best = isClassic ? store.classicBest || 0 : store.best || 0;
    const dist = isClassic ? store.classicBestDist || 0 : store.bestDist || 0;
    $('title-best').textContent = String(best);
    $('title-dist').textContent = String(dist);
    for (const btn of this.modeButtons) {
      const checked = (btn.dataset.classicOpt === '1') === Boolean(isClassic);
      btn.setAttribute('aria-checked', checked ? 'true' : 'false');
    }
    const sub = $('title-sub');
    if (sub) {
      sub.textContent = isClassic
        ? 'An endless descent through a classic 4-way square dungeon.'
        : 'An endless descent through a sunken hexagonal tomb.';
    }
    const desc = $('mode-desc');
    if (desc) {
      desc.textContent = isClassic
        ? '4-way square dungeon · WASD / Arrow keys N/S/E/W or swipe'
        : '6-way honeycomb corridors · Q/W/E/A/D/Z/X or swipe';
    }
    const moveHint = $('title-move-hint');
    if (moveHint) {
      moveHint.innerHTML = isClassic
        ? '<b>Move:</b> W · A · S · D or Arrow keys (N/S/E/W) &nbsp;·&nbsp; swipe on touch'
        : '<b>Move:</b> Q/W · E · A · D · Z · X/C &nbsp;(or arrows) &nbsp;·&nbsp; swipe on touch';
    }
  }

  fillPause(isClassic = false, layoutName = '', difficultyLabel = '') {
    const info = $('pause-mode-info');
    if (info) {
      const modeLabel = isClassic ? 'Classic · 4-Way Square' : 'Signature · Hex';
      const parts = [modeLabel];
      if (layoutName) parts.push(layoutName);
      if (difficultyLabel) parts.push(difficultyLabel);
      info.textContent = parts.join(' · ');
    }
  }

  fillGameOver(d) {
    const modeEl = $('go-mode');
    if (modeEl) modeEl.textContent = d.classic ? 'Classic (4-Way)' : 'Signature (Hex)';
    const diffEl = $('go-difficulty');
    if (diffEl && d.difficultyLabel) diffEl.textContent = d.difficultyLabel;
    $('go-score').textContent = String(d.score);
    $('go-best').textContent = String(d.best);
    $('go-dist').textContent = String(d.dist);
    $('go-bonus').textContent = String(d.bonus);
    $('go-coins').textContent = String(d.coins);
    $('go-wasted').textContent = String(d.wasted);
    $('go-kills').textContent = String(d.kills);
    $('go-layout').textContent = d.layout || '';
    $('go-newbest').classList.toggle('hidden', !d.newBest);
  }

  fillSettings(s) {
    for (const el of this.inputs) {
      const name = el.dataset.setting;
      if (s[name] === undefined) continue;
      if (el.type === 'checkbox') {
        el.checked = Boolean(s[name]);
      } else if (name === 'classic' && el.tagName === 'SELECT') {
        el.value = s[name] ? 'square' : 'hex';
      } else {
        el.value = String(s[name]);
        this._label(name, el.type === 'range' ? Number(el.value) : el.value);
      }
    }
  }
}
