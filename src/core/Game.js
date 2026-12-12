import { CONFIG } from '../config.js';
import { EventBus } from './Events.js';
import { Loop } from './Loop.js';
import { randomSeed, dailySeed } from './Rng.js';
import { World } from '../world/World.js';
import { CELL, ITEM, PICKUP } from '../world/Chunk.js';
import {
  getGenerator,
  generatorForSeed,
  listGenerators,
  DEFAULT_GENERATOR,
} from '../world/gen/registry.js';
import { Player } from '../entities/Player.js';
import { EnemyManager } from '../entities/EnemyManager.js';
import { DeviceManager } from '../items/Devices.js';
import { FireGrid, Multiplier } from '../items/Effects.js';
import { Inventory, DEVICE_TYPES, ACTIVE_DEVICE_TYPES } from '../items/Inventory.js';
import { Renderer } from '../render/Renderer.js';
import { Assets } from '../render/Assets.js';
import { ChunkView } from '../render/ChunkView.js';
import { EntityViews } from '../render/EntityViews.js';
import { Particles } from '../render/Particles.js';
import { Input } from '../input/Input.js';
import { Hud } from '../ui/Hud.js';
import { Screens } from '../ui/Screens.js';
import { AudioFx } from '../audio/Audio.js';
import {
  distance,
  toWorld,
  dirVector,
  dirAngle,
  key,
  opposite,
  dirCount,
  setTopology,
} from '../hex/Hex.js';
import { themes, defaultTheme } from '../../themes.js';
import { createThemeSync } from '../color/themeSync.js';
import { buildPalette } from '../color/palette.js';
import { createUrlSettings, parsers } from '../urlSettings.js';
import {
  createDifficultySync,
  DEFAULT_DIFFICULTY,
  DIFFICULTY_STORAGE_KEY,
  normalizeDifficulty,
  describeDifficulty,
} from '../difficultySync.js';
import { getDifficultyConfig } from '../difficultyConfig.js';

const LS_KEY = 'tombCrawler.v1';
const PICKUP_LABEL = {
  [PICKUP.BOMB]: 'Bomb',
  [PICKUP.FIRE_MUSHROOM]: 'Fireball',
  [PICKUP.STRENGTH]: 'Strength',
  [PICKUP.MULT2]: '×2!',
  [PICKUP.MULT3]: '×3!',
  [PICKUP.ANKH]: '+Life',
};
export const CAMERA_MODES = ['perspective', 'topdown', 'trailing', 'fps', 'ortho'];
export const CAMERA_LABELS = {
  perspective: 'Persp',
  topdown: 'Top',
  trailing: 'Trail',
  fps: '1st',
  ortho: 'Ortho',
};
const viewDefaults = () => ({
  tilt: CONFIG.CAMERA.tilt,
  distance: CONFIG.CAMERA.distance,
  fov: CONFIG.CAMERA.fov,
  fpFov: CONFIG.CAMERA.fpFov,
  wallHeight: CONFIG.VIEW.wallHeight,
  fog: 1,
});

const gameplayDefaults = () => ({
  difficulty: DEFAULT_DIFFICULTY,
  enemiesEnabled: true,
  powerupsEnabled: true,
  pickupCharges: CONFIG.PICKUP_CHARGES,
  playerSpeed: 1,
  enemySpeed: 1,
  playerScale: 1,
  enemyScale: 1,
});

export class Game {
  constructor() {
    this.events = new EventBus();
    this.store = this._load();
    const generatorIds = [...listGenerators().map((g) => g.id), 'random'];
    this.urlSettings = createUrlSettings({
      schema: {
        camera: { default: 'perspective', parse: parsers.enumOf(CAMERA_MODES, 'perspective') },
        generator: {
          key: 'layout',
          default: DEFAULT_GENERATOR,
          parse: parsers.enumOf(generatorIds, DEFAULT_GENERATOR),
        },
        touch: { default: 'right', parse: parsers.enumOf(['right', 'left'], 'right') },
        tilt: { default: CONFIG.CAMERA.tilt, parse: parsers.int(10, 75, CONFIG.CAMERA.tilt) },
        distance: {
          default: CONFIG.CAMERA.distance,
          parse: parsers.int(10, 32, CONFIG.CAMERA.distance),
        },
        fov: { default: CONFIG.CAMERA.fov, parse: parsers.int(30, 80, CONFIG.CAMERA.fov) },
        fpFov: { default: CONFIG.CAMERA.fpFov, parse: parsers.int(50, 100, CONFIG.CAMERA.fpFov) },
        wallHeight: {
          default: CONFIG.VIEW.wallHeight,
          parse: parsers.float(0.4, 2.6, CONFIG.VIEW.wallHeight),
          serialize: (v) => Number(v).toFixed(1),
          equals: (a, b) => Math.abs(Number(a) - Number(b)) < 1e-4,
        },
        fog: {
          default: 1,
          parse: parsers.float(0.5, 1.8, 1),
          serialize: (v) => String(Math.round(Number(v) * 100) / 100),
          equals: (a, b) => Math.abs(Number(a) - Number(b)) < 1e-4,
        },
        classic: {
          default: false,
          parse: parsers.bool,
          serialize: (v) => (v ? '1' : null),
        },
        difficulty: {
          default: DEFAULT_DIFFICULTY,
          parse: (raw) => normalizeDifficulty(raw),
        },
        enemiesEnabled: {
          key: 'enemies',
          default: true,
          parse: (raw) => raw !== '0' && raw !== 'false',
          serialize: (v) => (v ? null : '0'),
        },
        powerupsEnabled: {
          key: 'powerups',
          default: true,
          parse: (raw) => raw !== '0' && raw !== 'false',
          serialize: (v) => (v ? null : '0'),
        },
        pickupCharges: {
          key: 'charges',
          default: CONFIG.PICKUP_CHARGES,
          parse: parsers.int(1, 10, CONFIG.PICKUP_CHARGES),
        },
        playerSpeed: {
          default: 1,
          parse: parsers.float(0.5, 2.0, 1),
          serialize: (v) => Number(v).toFixed(1),
          equals: (a, b) => Math.abs(Number(a) - Number(b)) < 1e-4,
        },
        enemySpeed: {
          default: 1,
          parse: parsers.float(0.5, 2.0, 1),
          serialize: (v) => Number(v).toFixed(1),
          equals: (a, b) => Math.abs(Number(a) - Number(b)) < 1e-4,
        },
        playerScale: {
          default: 1,
          parse: parsers.float(0.5, 1.8, 1),
          serialize: (v) => Number(v).toFixed(1),
          equals: (a, b) => Math.abs(Number(a) - Number(b)) < 1e-4,
        },
        enemyScale: {
          default: 1,
          parse: parsers.float(0.5, 1.8, 1),
          serialize: (v) => Number(v).toFixed(1),
          equals: (a, b) => Math.abs(Number(a) - Number(b)) < 1e-4,
        },
        daily: {
          default: false,
          parse: parsers.bool,
          serialize: (v) => (v ? '1' : null),
        },
        seed: {
          default: null,
          parse: (raw) => {
            const n = Number.parseInt(raw, 10);
            return Number.isFinite(n) && n >= 0 ? n >>> 0 : null;
          },
          serialize: (v) => (v === null || v === undefined ? null : String(v >>> 0)),
        },
      },
    });

    const urlValues = this.urlSettings.read();
    const rawParams = new URLSearchParams(window.location.search);
    const urlSettingKeys = {
      classic: 'classic',
      camera: 'camera',
      generator: 'layout',
      touch: 'touch',
      tilt: 'tilt',
      distance: 'distance',
      fov: 'fov',
      fpFov: 'fpFov',
      wallHeight: 'wallHeight',
      fog: 'fog',
      difficulty: 'difficulty',
      enemiesEnabled: 'enemies',
      powerupsEnabled: 'powerups',
      pickupCharges: 'charges',
      playerSpeed: 'playerSpeed',
      enemySpeed: 'enemySpeed',
      playerScale: 'playerScale',
      enemyScale: 'enemyScale',
    };
    const urlOverrides = {};
    for (const [prop, paramKey] of Object.entries(urlSettingKeys)) {
      if (rawParams.has(paramKey)) urlOverrides[prop] = urlValues[prop];
    }
    if (!rawParams.has('classic') && rawParams.get('mode') === 'classic') {
      urlOverrides.classic = true;
    }
    const autostart = parsers.bool(rawParams.get('autostart') || '') || rawParams.has('room');

    if (this.store.settings && this.store.settings.difficulty) {
      const migrated = normalizeDifficulty(this.store.settings.difficulty);
      this.store.settings.difficulty = migrated;
      try {
        if (!localStorage.getItem(DIFFICULTY_STORAGE_KEY) && migrated !== DEFAULT_DIFFICULTY) {
          localStorage.setItem(DIFFICULTY_STORAGE_KEY, migrated);
        }
      } catch {
        /* storage unavailable */
      }
    }

    this.settings = Object.assign(
      {
        classic: false,
        volume: 0.7,
        camera: 'perspective',
        touch: 'right',
        generator: DEFAULT_GENERATOR,
      },
      viewDefaults(),
      gameplayDefaults(),
      this.store.settings || {},
      urlOverrides
    );
    this.settings.difficulty = normalizeDifficulty(this.settings.difficulty);
    this.settings.classic = Boolean(this.settings.classic);
    setTopology(this.settings.classic ? 'square' : 'hex');

    const initialTheme = document.documentElement.getAttribute('data-theme') || defaultTheme;
    this.palette = buildPalette(initialTheme);

    this.renderer = new Renderer(document.getElementById('canvas-host'), this.palette);
    this.assets = new Assets(this.palette);
    this.particles = new Particles(this.renderer.scene);
    this.views = new EntityViews(this.renderer.scene, this.assets);
    this.audio = new AudioFx({
      onPrefsChange: (prefs, meta) => {
        if (!this.settings) return;
        const effectiveVol = prefs.muted ? 0 : prefs.volume;
        this.settings.volume = effectiveVol;
        if (this.screens && meta && meta.source !== 'boot') {
          this.screens.fillSettings(this.settings);
        }
      },
    });
    this.settings.volume = this.audio.muted ? 0 : this.audio.volume;
    this.hud = new Hud(this);
    this.screens = new Screens(this);
    this.input = new Input(this, this.renderer.gl.domElement);

    this.themeSync = createThemeSync({
      gameId: 'tomb-crawler',
      themes,
      onApply: (themeId, meta) => this.applyTheme(themeId, meta),
    });

    this.difficultySync = createDifficultySync({
      onApply: (info, { source }) => this.applyDifficulty(info, source),
    });
    this.screens.populateDifficulty(this.difficultySync);

    this.chunkViews = new Map();
    this.clock = 0;
    this.state = 'title';
    this._helpReturnState = null;
    this.daily = Boolean(urlValues.daily);
    this._customSeed = urlValues.seed;

    this._bindEvents();
    this.assets.setClassicGrid(this.classic);
    this.applySettings(this.settings, false, false);
    if (rawParams.get('mode') === 'classic' && !rawParams.has('classic') && this.urlSettings) {
      this.urlSettings.write({ classic: true });
    }
    const bootSeed = this.daily
      ? dailySeed()
      : this._customSeed !== null
        ? this._customSeed
        : randomSeed();
    this.newRun(bootSeed, this.daily);
    this.setState(autostart ? 'playing' : 'title');

    this.urlSettings.onNavigate((next) => {
      const nextClassic = Boolean(next.classic);
      const modeChanged = nextClassic !== this.classic;
      this.applySettings(
        {
          classic: nextClassic,
          camera: next.camera,
          generator: next.generator,
          touch: next.touch,
          tilt: next.tilt,
          distance: next.distance,
          fov: next.fov,
          fpFov: next.fpFov,
          wallHeight: next.wallHeight,
          fog: next.fog,
          difficulty: next.difficulty,
          enemiesEnabled: next.enemiesEnabled,
          powerupsEnabled: next.powerupsEnabled,
          pickupCharges: next.pickupCharges,
          playerSpeed: next.playerSpeed,
          enemySpeed: next.enemySpeed,
          playerScale: next.playerScale,
          enemyScale: next.enemyScale,
        },
        false,
        false
      );
      if (modeChanged) {
        setTopology(this.classic ? 'square' : 'hex');
        this.assets.setClassicGrid(this.classic);
        this.newRun(this.daily ? dailySeed() : randomSeed(), this.daily);
        if (this.state === 'title') this.screens.fillTitle(this.store, this.classic);
      }
      if (this.difficultySync && next.difficulty !== this.difficultySync.get()) {
        this.difficultySync.set(next.difficulty);
      }
      if (this.screens) this.screens.fillSettings(this.settings);
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.state === 'playing') this.setState('paused');
    });

    this.loop = new Loop(
      (dt) => this.update(dt),
      (dt) => this.render(dt),
      CONFIG.TICK_RATE,
      this.renderer.gl
    );
    this.loop.start();
  }

  get firstPerson() {
    return this.settings.camera === 'fps';
  }
  get trailingCamera() {
    return this.settings.camera === 'trailing';
  }
  get relativeControls() {
    return this.settings.camera === 'fps' || this.settings.camera === 'trailing';
  }
  get classic() {
    return Boolean(this.settings.classic);
  }

  setClassicMode(enabled) {
    const next = Boolean(enabled);
    if (next === this.classic) return;
    this.applySettings({ classic: next }, true, true);
    setTopology(next ? 'square' : 'hex');
    this.assets.setClassicGrid(next);
    const seed = this.daily ? dailySeed() : randomSeed();
    this.newRun(seed, this.daily);
    if (this.state === 'title') this.screens.fillTitle(this.store, this.classic);
    if (this.screens) {
      this.screens.fillSettings(this.settings);
      if (this.state === 'paused')
        this.screens.fillPause(
          this.classic,
          getGenerator(this.generatorId).name,
          describeDifficulty(this.settings.difficulty).label
        );
    }
  }

  toggleMute() {
    this.audio.toggleMute();
  }

  hasOpenModal() {
    const a = this.screens && this.screens.active;
    return a === 'settings' || a === 'help';
  }

  closeTopModal() {
    const a = this.screens && this.screens.active;
    if (a === 'help') {
      this.action('help-close');
      return true;
    }
    if (a === 'settings') {
      this.action('settings-back');
      return true;
    }
    return false;
  }

  toggleHelp() {
    if (this.screens && this.screens.active === 'help') {
      this.action('help-close');
      return;
    }
    this._helpReturnState = this.state;
    if (this.state === 'playing') this.state = 'paused';
    this.screens.show('help');
  }

  selectTheme(id) {
    if (this.themeSync) this.themeSync.select(id);
  }

  applyTheme(themeId, meta) {
    this.palette = buildPalette(themeId);
    this.renderer.applyTheme(this.palette);
    this.assets.applyTheme(this.palette);
    if (this.screens) this.screens.updateThemeSelection(meta ? meta.choice : themeId);
  }

  setDifficulty(id) {
    if (this.difficultySync) this.difficultySync.set(id);
    else this.applySettings({ difficulty: normalizeDifficulty(id) });
  }

  applyDifficulty(info, source) {
    const nextId = info ? info.id : DEFAULT_DIFFICULTY;
    const prevId = this.settings.difficulty;
    this.settings.difficulty = nextId;
    const diff = getDifficultyConfig(nextId);

    if (this.player) {
      this.player.invulnTime = diff.invulnTime;
      this.player.turnBuffer = diff.turnBuffer;
    }
    if (this.enemies) this.enemies.applySettings();

    this.store.settings = this.settings;
    if (source === 'game') this._save();

    if (this.urlSettings && (source === 'game' || source === 'bar' || source === 'storage')) {
      this.urlSettings.write({ difficulty: nextId });
    }

    if (this.screens) {
      this.screens.fillSettings(this.settings);
      if (this.state === 'paused' && this.generatorId) {
        this.screens.fillPause(
          this.classic,
          getGenerator(this.generatorId).name,
          info ? info.label : diff.label
        );
      }
    }

    if (
      prevId !== nextId &&
      this.world &&
      this.state === 'title' &&
      (source === 'bar' || source === 'storage' || source === 'game')
    ) {
      this.newRun(this.daily ? dailySeed() : randomSeed(), this.daily);
    }
  }

  // ---------- persistence ----------
  _load() {
    try {
      return JSON.parse(localStorage.getItem(LS_KEY)) || {};
    } catch {
      return {};
    }
  }
  _save() {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(this.store));
    } catch {
      /* ignore */
    }
  }

  applySettings(s, save = true, syncUrl = save) {
    this.settings = { ...this.settings, ...s };
    const st = this.settings;
    if (save && s && 'volume' in s) {
      this.audio.setVolume(Number(st.volume));
    }
    const modeMap = {
      perspective: 'persp',
      topdown: 'topdown',
      trailing: 'trailing',
      fps: 'fps',
      ortho: 'ortho',
    };
    const mode = modeMap[st.camera] || 'persp';
    this.renderer.setMode(mode);
    this.renderer.setView({
      tilt: Number(st.tilt),
      distance: Number(st.distance),
      fov: Number(st.fov),
      fpFov: Number(st.fpFov),
      fog: Number(st.fog),
    });
    const wh = Number(st.wallHeight);
    if (Number.isFinite(wh) && wh > 0 && wh !== this.assets.wallHeight) {
      this.assets.wallHeight = wh;
      for (const v of this.chunkViews.values()) if (v.chunk.data) v.build();
    }
    document.body.classList.toggle('touch-left', st.touch === 'left');
    document.body.classList.toggle('fp', this.relativeControls);
    if (this.player) {
      this.player.autoCorner = this._autoCorner();
      this.player.speed = CONFIG.PLAYER_SPEED * (Number(st.playerSpeed) || 1);
    }
    if (this.inventory) {
      this.inventory.chargesPerPickup = Math.max(
        1,
        Math.round(Number(st.pickupCharges) || CONFIG.PICKUP_CHARGES)
      );
    }
    if (this.enemies) this.enemies.applySettings();
    this.store.settings = st;
    if (save) this._save();
    if (syncUrl && this.urlSettings) {
      this.urlSettings.write({
        classic: Boolean(st.classic),
        camera: st.camera,
        generator: st.generator,
        touch: st.touch,
        tilt: Number(st.tilt),
        distance: Number(st.distance),
        fov: Number(st.fov),
        fpFov: Number(st.fpFov),
        wallHeight: Number(st.wallHeight),
        fog: Number(st.fog),
        difficulty: st.difficulty,
        enemiesEnabled: Boolean(st.enemiesEnabled),
        powerupsEnabled: Boolean(st.powerupsEnabled),
        pickupCharges: Math.max(1, Math.round(Number(st.pickupCharges) || CONFIG.PICKUP_CHARGES)),
        playerSpeed: Number(st.playerSpeed) || 1,
        enemySpeed: Number(st.enemySpeed) || 1,
        playerScale: Number(st.playerScale) || 1,
        enemyScale: Number(st.enemyScale) || 1,
      });
    }
  }

  _autoCorner() {
    return this.relativeControls && CONFIG.FIRST_PERSON.autoCorner;
  }

  cycleCamera() {
    const i = CAMERA_MODES.indexOf(this.settings.camera);
    this.applySettings({ camera: CAMERA_MODES[(i + 1) % CAMERA_MODES.length] });
    if (this.screens) this.screens.fillSettings(this.settings);
  }

  // ---------- run lifecycle ----------
  newRun(seed, daily) {
    for (const v of this.chunkViews.values()) v.dispose();
    this.chunkViews.clear();
    this.views.reset();
    this.particles.clear();

    const st = this.settings;
    const diff = getDifficultyConfig(st.difficulty);
    this.seed = seed;
    this.daily = daily;
    this.generatorId =
      daily || st.generator === 'random' ? generatorForSeed(seed) : getGenerator(st.generator).id;
    this.world = new World(seed, this.generatorId, {
      difficulty: diff.id,
      enemiesEnabled: Boolean(st.enemiesEnabled),
      powerupsEnabled: Boolean(st.powerupsEnabled),
    });
    this.player = new Player(0, 0);
    this.player.lives = diff.startLives;
    this.player.invulnTime = diff.invulnTime;
    this.player.turnBuffer = diff.turnBuffer;
    this.player.speed = CONFIG.PLAYER_SPEED * (Number(st.playerSpeed) || 1);
    this.player.autoCorner = this._autoCorner();
    this.effects = { fire: new FireGrid(), mult: new Multiplier() };
    this.inventory = new Inventory(Number(st.pickupCharges) || CONFIG.PICKUP_CHARGES);
    this.devices = new DeviceManager(this);
    this.enemies = new EnemyManager(this);
    this.time = 0;
    this.score = 0;
    this.stats = { coins: 0, wasted: 0, kills: 0, maxDist: 0 };
    this._pc = null;
    this.updateChunks();
    this.renderer.follow(0, 0, 0, 0, 0, true);
  }

  setState(s) {
    this.state = s;
    const screen = s === 'playing' ? null : s === 'paused' ? 'pause' : s;
    this.screens.show(screen);
    this.hud.show(s !== 'title');
    if (s === 'title') this.screens.fillTitle(this.store, this.classic);
    if (s === 'paused')
      this.screens.fillPause(
        this.classic,
        getGenerator(this.generatorId).name,
        describeDifficulty(this.settings.difficulty).label
      );
  }

  action(name) {
    switch (name) {
      case 'play': {
        const seed = this._customSeed !== null ? this._customSeed : randomSeed();
        this._customSeed = null;
        if (this.urlSettings) this.urlSettings.write({ daily: false });
        this.newRun(seed, false);
        this.setState('playing');
        break;
      }
      case 'daily':
        this._customSeed = null;
        if (this.urlSettings) this.urlSettings.write({ daily: true, seed: null });
        this.newRun(dailySeed(), true);
        this.setState('playing');
        break;
      case 'restart':
        this.newRun(this.daily ? dailySeed() : randomSeed(), this.daily);
        this.setState('playing');
        break;
      case 'resume':
        if (this.state === 'paused') this.setState('playing');
        break;
      case 'quit':
        this._customSeed = null;
        if (this.urlSettings) this.urlSettings.write({ daily: false, seed: null });
        this.newRun(randomSeed(), false);
        this.setState('title');
        break;
      case 'settings':
        this.screens.fillSettings(this.settings);
        this.screens.show('settings');
        break;
      case 'settings-reset-view':
        this.applySettings({ ...viewDefaults(), ...gameplayDefaults() });
        if (this.difficultySync) this.difficultySync.set(DEFAULT_DIFFICULTY);
        this.screens.fillSettings(this.settings);
        break;
      case 'settings-back':
        this.setState(this.state);
        break;
      case 'help':
        this.toggleHelp();
        break;
      case 'help-close': {
        const ret = this._helpReturnState || this.state;
        this._helpReturnState = null;
        this.setState(ret);
        break;
      }
    }
  }

  togglePause() {
    if (this.state === 'playing') this.setState('paused');
    else if (this.state === 'paused') this.setState('playing');
  }

  // ---------- player commands ----------
  queueDir(d) {
    if (this.state === 'playing') this.player.queue(d);
  }

  // First-person relative command: -1 left, +1 right, 0 forward, 3 turn back.
  turnRelative(delta) {
    if (this.state !== 'playing') return;
    const p = this.player;
    let base = p.facing;
    if ((delta === 1 || delta === -1) && p.buffered >= 0) base = p.buffered;
    const n = dirCount();
    const targetDir = delta === 3 ? opposite(base) : (base + delta + n) % n;
    p.queue(targetDir, CONFIG.FIRST_PERSON.turnBuffer);
  }

  selectSlot(i) {
    this.inventory.select(i);
  }
  cycleSlot() {
    this.inventory.cycle();
  }

  deploy() {
    if (this.state !== 'playing') return;
    const inv = this.inventory;
    let type = inv.selectedType;
    if (!ACTIVE_DEVICE_TYPES.includes(type) || inv.counts[type] <= 0) {
      const next = ACTIVE_DEVICE_TYPES.find((t) => inv.counts[t] > 0);
      if (!next) {
        this.events.emit('deployFail');
        return;
      }
      inv.select(DEVICE_TYPES.indexOf(next));
      type = next;
    }
    const [q, r] = this.player.logicalCell();
    if (type === 'bomb') {
      if (this.devices.occupied(q, r)) {
        this.events.emit('deployFail');
        return;
      }
      inv.consume('bomb');
      this.devices.place('bomb', q, r, this.player.facing);
    } else if (type === 'fireball') {
      inv.consume('fireball');
      this.devices.launchFireball(q, r, this.player.facing);
    }
  }

  // ---------- simulation ----------
  update(dt) {
    if (this.state !== 'playing') return;
    this.time += dt;
    const p = this.player;
    p.update(dt, this.world, (q, r) => this.onPlayerEnter(q, r));
    this.enemies.update(dt);
    this.devices.update(dt);
    if (this.state !== 'playing') return;
    this.effects.fire.update(this.time);
    this.effects.mult.update(dt);

    const [lq, lr] = p.logicalCell();
    if (this.effects.fire.isBurning(lq, lr)) this.hurtPlayer('fire');
    this.checkCollisions();
    if (this.state !== 'playing') return;

    const d = distance(lq, lr, 0, 0);
    if (d > this.stats.maxDist) this.stats.maxDist = d;
    this.updateChunks();
  }

  checkCollisions() {
    const [pq, pr] = this.player.floatPos();
    const [px, pz] = toWorld(pq, pr);
    const pScale = Number(this.settings.playerScale) || 1;
    const eScale = Number(this.settings.enemyScale) || 1;
    const hitRadius = CONFIG.HIT_RADIUS * ((pScale + eScale) / 2);
    for (const e of [...this.enemies.list]) {
      if (!e.alive) continue;
      const [eq, er] = e.floatPos();
      const [ex, ez] = toWorld(eq, er);
      if (Math.hypot(ex - px, ez - pz) < hitRadius) {
        if (this.inventory.counts.strength > 0) {
          this.inventory.consume('strength');
          this.player.invuln = Math.max(this.player.invuln, 0.25);
          this.killEnemy(e, 'strength');
          this.events.emit('strengthSmash', { x: ex, z: ez });
        } else {
          this.hurtPlayer('enemy');
          break;
        }
      }
    }
  }

  updateChunks() {
    const [lq, lr] = this.player.logicalCell();
    const [cq, cr] = World.chunkCoord(lq, lr);
    const k = cq + ',' + cr;
    if (k === this._pc) return;
    this._pc = k;
    const { activated, deactivated } = this.world.updateActive(cq, cr);
    for (const c of deactivated) {
      const v = this.chunkViews.get(c.key);
      if (v) {
        v.dispose();
        this.chunkViews.delete(c.key);
      }
      this.enemies.onChunkDeactivated(c);
    }
    for (const c of activated) {
      const v = new ChunkView(c, this.assets);
      this.renderer.scene.add(v.group);
      this.chunkViews.set(c.key, v);
    }
  }

  onPlayerEnter(q, r) {
    const w = this.world;
    const item = w.getItem(q, r);
    if (item !== ITEM.NONE) {
      const pile = item === ITEM.PILE;
      const m = this.effects.mult.current;
      const value = (pile ? CONFIG.SCORE.pile : CONFIG.SCORE.coin) * m;
      this.score += value;
      this.stats.coins++;
      w.setItem(q, r, ITEM.NONE);
      this.events.emit('coinCollected', { q, r, value, mult: m, pile });
    }
    const pk = w.getPickup(q, r);
    if (pk !== PICKUP.NONE && this.collectPickup(pk)) {
      w.setPickup(q, r, PICKUP.NONE);
      this.events.emit('pickup', { q, r, type: pk });
    }
  }

  collectPickup(pk) {
    const inv = this.inventory;
    const addPower = (type, autoSelect = false) => {
      if (!inv.add(type)) return false;
      if (
        autoSelect &&
        (!ACTIVE_DEVICE_TYPES.includes(inv.selectedType) || inv.counts[inv.selectedType] <= 0)
      ) {
        inv.select(DEVICE_TYPES.indexOf(type));
      }
      return true;
    };
    switch (pk) {
      case PICKUP.BOMB:
        return addPower('bomb', true);
      case PICKUP.FIRE_MUSHROOM:
        return addPower('fireball', true);
      case PICKUP.STRENGTH:
        return addPower('strength', false);
      case PICKUP.MULT2:
        this.effects.mult.add(2, CONFIG.MULTIPLIERS[2]);
        return true;
      case PICKUP.MULT3:
        this.effects.mult.add(3, CONFIG.MULTIPLIERS[3]);
        return true;
      case PICKUP.ANKH:
        if (this.player.lives >= CONFIG.MAX_LIVES) return false;
        this.player.lives++;
        return true;
    }
    return false;
  }

  applyFireballWallHit(q, r, fb) {
    const w = this.world;
    const t = w.getType(q, r);
    const brokeWall = t === CELL.WALL || t === CELL.CRACKED;
    if (brokeWall) {
      w.setType(q, r, CELL.RUBBLE);
      this.score += CONFIG.SCORE.wall;
    }
    const [x, z] = toWorld(q, r);
    this.events.emit('fireballImpact', { x, z, q, r, wall: brokeWall, fb });
  }

  applyFireballEnemyHit(e, x, z, fb) {
    this.killEnemy(e, 'fireball');
    this.events.emit('fireballImpact', { x, z, wall: false, fb });
  }

  applyBlast(cells, d) {
    const w = this.world;
    const hit = new Set();
    let walls = 0;
    for (const [q, r] of cells) {
      hit.add(key(q, r));
      if (w.getType(q, r) === CELL.CRACKED) {
        w.setType(q, r, CELL.RUBBLE);
        walls++;
        this.score += CONFIG.SCORE.wall;
      } else if (w.getItem(q, r) !== ITEM.NONE) {
        w.setItem(q, r, ITEM.NONE);
        this.stats.wasted++;
      }
    }
    for (const e of [...this.enemies.list]) {
      if (!e.alive) continue;
      const [q, r] = e.logicalCell();
      if (hit.has(key(q, r))) this.killEnemy(e, 'blast');
    }
    this.events.emit('explosion', { q: d.q, r: d.r, type: d.type, cells, walls });
    const [pq, pr] = this.player.logicalCell();
    if (hit.has(key(pq, pr))) this.hurtPlayer('blast');
  }

  applyFire(cells, d) {
    const w = this.world;
    this.effects.fire.ignite(cells, this.time, CONFIG.DEVICES.incendiary.burnTime);
    for (const [q, r] of cells) {
      if (w.getItem(q, r) !== ITEM.NONE) {
        w.setItem(q, r, ITEM.NONE);
        this.stats.wasted++;
      }
    }
    this.events.emit('fireStarted', { q: d.q, r: d.r, cells });
  }

  killEnemy(e, cause) {
    if (!e.alive) return;
    const points = CONFIG.SCORE.enemy * this.effects.mult.current;
    this.score += points;
    this.stats.kills++;
    this.enemies.kill(e, cause, points);
  }

  hurtPlayer(cause) {
    if (this.state !== 'playing') return;
    if (!this.player.hurt()) return;
    this.events.emit('playerHit', { cause, lives: this.player.lives });
    if (this.player.lives <= 0) this.gameOver();
  }

  gameOver() {
    const bonus = this.stats.maxDist * CONFIG.SCORE.distanceBonus;
    this.score += bonus;
    const bestKey = this.classic ? 'classicBest' : 'best';
    const distKey = this.classic ? 'classicBestDist' : 'bestDist';
    const newBest = this.score > (this.store[bestKey] || 0);
    if (newBest) this.store[bestKey] = this.score;
    this.store[distKey] = Math.max(this.store[distKey] || 0, this.stats.maxDist);
    this._save();
    this.screens.fillGameOver({
      classic: this.classic,
      score: this.score,
      best: this.store[bestKey] || 0,
      dist: this.stats.maxDist,
      bonus,
      coins: this.stats.coins,
      wasted: this.stats.wasted,
      kills: this.stats.kills,
      newBest,
      layout: getGenerator(this.generatorId).name,
      difficultyLabel: describeDifficulty(this.settings.difficulty).label,
    });
    this.audio.gameOver();
    this.setState('gameover');
  }

  // ---------- events → presentation ----------
  _near(e, radius = 10) {
    const [pq, pr] = this.player.logicalCell();
    return distance(e.cq, e.cr, pq, pr) <= radius;
  }

  _bindEvents() {
    const E = this.events,
      A = this.audio;
    E.on('coinCollected', (c) => {
      A.coin(c.mult, c.pile);
      const [x, z] = toWorld(c.q, c.r);
      if (c.pile || c.mult > 1)
        this.hud.floater('+' + c.value, x, z, c.mult >= 3 ? 'x3' : c.mult >= 2 ? 'x2' : 'gold');
      this.particles.burst(x, 0.5, z, this.palette.hex('coin'), c.pile ? 14 : 4, 1.5);
    });
    E.on('pickup', (p) => {
      A.pickup();
      const [x, z] = toWorld(p.q, p.r);
      const cls = p.type === PICKUP.MULT2 ? 'x2' : p.type === PICKUP.MULT3 ? 'x3' : 'pickup';
      const isPower =
        p.type === PICKUP.BOMB || p.type === PICKUP.FIRE_MUSHROOM || p.type === PICKUP.STRENGTH;
      const label = isPower
        ? `+${this.inventory.chargesPerPickup} ${PICKUP_LABEL[p.type]}`
        : PICKUP_LABEL[p.type] || '+';
      this.hud.floater(label, x, z, cls);
    });
    E.on('devicePlaced', () => A.place());
    E.on('fireballLaunched', () => A.fireball());
    E.on('fireballImpact', (ev) => {
      A.fireballHit(ev.wall);
      const fireHex = this.palette.hex('fire');
      this.renderer.flash(ev.x, ev.z, fireHex);
      this.renderer.addShake(ev.wall ? 0.3 : 0.2);
      this.particles.burst(ev.x, 0.5, ev.z, fireHex, ev.wall ? 18 : 14, 3.2);
    });
    E.on('strengthSmash', (ev) => {
      A.smash();
      this.renderer.flash(ev.x, ev.z, this.palette.hex('coin'));
      this.renderer.addShake(0.35);
      this.particles.burst(ev.x, 0.55, ev.z, this.palette.hex('coin'), 18, 3.4);
    });
    E.on('fuseTick', (d) => A.tick(d.fuse < 0.5));
    E.on('deployFail', () => A.fail());
    E.on('explosion', (ev) => {
      const [x, z] = toWorld(ev.q, ev.r);
      A.boom();
      if (ev.walls) A.crumble();
      this.renderer.flash(x, z);
      this.renderer.addShake(0.6);
      const blastHex = this.palette.hex('warning');
      for (const [q, r] of ev.cells) {
        const [cx, cz] = toWorld(q, r);
        this.particles.burst(cx, 0.4, cz, blastHex, 5, 3);
      }
      this.particles.burst(x, 0.6, z, this.palette.hex('torch', 0.12), 30, 5);
    });
    E.on('fireStarted', (ev) => {
      const [x, z] = toWorld(ev.q, ev.r);
      A.fire();
      const fireHex = this.palette.hex('fire');
      this.renderer.flash(x, z, fireHex);
      this.renderer.addShake(0.2);
      this.particles.burst(x, 0.5, z, fireHex, 25, 3);
    });
    E.on('enemyKilled', ({ enemy, points }) => {
      A.kill();
      const [fq, fr] = enemy.floatPos();
      const [x, z] = toWorld(fq, fr);
      this.hud.floater('+' + points, x, z, 'kill');
      this.particles.burst(x, 0.5, z, this.palette.hex('enemy'), 16, 2.5);
    });
    E.on('playerHit', () => {
      A.hurt();
      this.hud.hurt();
      this.renderer.addShake(0.5);
    });
    E.on('cobraHiss', ({ enemy }) => {
      if (this._near(enemy)) A.hiss();
    });
    E.on('houndGrowl', ({ enemy }) => {
      if (this._near(enemy, 12)) A.growl();
    });
    E.on('scarabClick', () => A.click());
  }

  // ---------- rendering ----------
  render(dt) {
    this.clock += dt;
    const t = this.clock;
    this.assets.update(t);
    for (const v of this.chunkViews.values()) v.update(t);
    this.views.sync(this, t, dt);
    this.particles.update(dt);

    const p = this.player;
    const [fq, fr] = p.floatPos();
    const [x, z] = toWorld(fq, fr);
    if (this.firstPerson) {
      const bob = p.moving ? Math.sin(t * 15) * 0.03 : 0;
      this.renderer.followFirstPerson(x, z, dirAngle(p.facing), dt, bob);
    } else if (this.trailingCamera) {
      this.renderer.followTrailing(x, z, dirAngle(p.facing), dt);
    } else if (this.settings.camera === 'topdown') {
      let dx = 0,
        dz = 0;
      if (p.moving && p.dir >= 0) [dx, dz] = dirVector(p.dir);
      this.renderer.followTopDown(x, z, dx, dz, dt);
    } else {
      let dx = 0,
        dz = 0;
      if (p.moving && p.dir >= 0) [dx, dz] = dirVector(p.dir);
      if (!this.renderer.xrActive) this.renderer.follow(x, z, dx, dz, dt);
    }
    this.renderer.setTorch(x, z, t);
    this._updateFireLight(t);
    this.hud.update();
    this.renderer.render(dt);
  }

  _updateFireLight(t) {
    const cells = this.effects.fire.cells;
    const light = this.renderer.fireLight;
    if (!cells.size) {
      light.intensity = 0;
      return;
    }
    let sx = 0,
      sz = 0,
      n = 0,
      inten = 0;
    for (const c of cells.values()) {
      const [x, z] = toWorld(c.q, c.r);
      sx += x;
      sz += z;
      n++;
      inten += this.effects.fire.intensity(c, this.time);
    }
    light.position.set(sx / n, 1.5, sz / n);
    light.intensity = 30 * Math.min(1, inten / 6) * (0.8 + 0.2 * Math.sin(t * 23));
  }
}
