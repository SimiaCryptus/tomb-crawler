// All tunable constants live here.
export const CONFIG = {
  HEX_SIZE: 1,
  CHUNK_SIZE: 16, // parallelogram chunks, 16x16 in (q, r). Must be even.
  VIEW_CHUNK_RADIUS: 1, // 3x3 active chunks (covers a view radius of 14 cells)
  KEEP_CHUNK_RADIUS: 3, // chunk data beyond this is dropped (diffs are kept)
  TICK_RATE: 60,

  PLAYER_SPEED: 5.0, // cells / second
  TURN_BUFFER: 0.4, // seconds a queued turn stays valid
  START_LIVES: 3,
  MAX_LIVES: 5,
  INVULN_TIME: 2.0,
  HIT_RADIUS: 0.95, // world units, player-enemy contact distance

  SCORE: { coin: 10, pile: 50, enemy: 100, wall: 5, distanceBonus: 2 },

  GEN: {
    // shared
    pocketChance: 0.45,
    crackedBase: 0.05,
    crackedPerTier: 0.012,
    crackedMax: 0.2,
    coinDensity: [0.7, 0.85],
    piles: [1, 3],
    pickups: [0, 2],
    extraPickupPerTier: 0.04,
    ankhChance: 0.1,
    originChamberRadius: 2,
    originSafeRadius: 8,
    edgePortals: [1, 3], // openings per shared chunk edge (catacombs, caverns)
    widePortalChance: 0.35, // chance an opening is 2 cells wide

    // lattice generator
    portalChance: 0.3,
    loopRatio: 0.15,
    chambers: [0, 2],
    bigChamberChance: 0.3,

    catacombs: {
      grid: 3, // rooms laid out on a grid x grid lattice per chunk
      roomChance: 0.75,
      hexRoomChance: 0.6,
      maxRoomRadius: 2,
      maxRoomSize: 4,
      jitter: 2.5, // randomness when picking spanning-tree edges
      extraCorridors: [1, 3],
      alcoves: [2, 5],
    },

    caverns: {
      fill: 0.55, // initial floor probability
      steps: 4, // cellular automaton iterations
      wallAt: 4, // become wall with >= this many wall neighbours
      floorAt: 2, // become floor with <= this many wall neighbours
      minRegion: 5, // isolated blobs smaller than this are filled in
      pillarChance: 0.08,
    },
  },

  DIFFICULTY: {
    tierDistance: 15,
    timeTierSeconds: 150,
    enemiesPerTier: 0.6,
    maxEnemiesPerChunk: 6,
    speedPerTier: 0.05,
    speedCap: 0.95, // fraction of player speed (cobra dashes excepted)
  },

  DIFFICULTY_PRESETS: {
    easy: {
      label: 'Easy',
      enemySpeed: 0.75,
      enemyDensity: 0.6,
      startLives: 4,
      pickupMult: 1.25,
    },
    normal: {
      label: 'Normal',
      enemySpeed: 1.0,
      enemyDensity: 1.0,
      startLives: 3,
      pickupMult: 1.0,
    },
    hard: {
      label: 'Hard',
      enemySpeed: 1.2,
      enemyDensity: 1.35,
      startLives: 3,
      pickupMult: 0.9,
    },
    insane: {
      label: 'Insane',
      enemySpeed: 1.45,
      enemyDensity: 1.75,
      startLives: 2,
      pickupMult: 0.8,
    },
  },

  ENEMY_SPAWN_MIN_DIST: 6,
  ENEMY_DESPAWN_DIST: 26,
  ENEMIES: {
    scarab: { speed: 2.4, minDist: 0, weight: 6 },
    sentinel: { speed: 1.6, minDist: 15, weight: 3 },
    cobra: {
      speed: 2.2,
      minDist: 30,
      weight: 3,
      dashSpeed: 9,
      sight: 7,
      windup: 0.45,
      cooldown: 1.6,
    },
    hound: { speed: 3.3, minDist: 50, weight: 2, huntRadius: 10, bfsBudget: 400 },
    swarm: { speed: 4.2, minDist: 80, weight: 2 },
  },

  PICKUP_CHARGES: 3,
  DEVICES: {
    bomb: { fuse: 1.5, radius: 2 },
    fireball: { speed: 14, maxDist: 24, hitRadius: 0.95 },
    strength: {},
  },
  INVENTORY_CAPS: { bomb: 9, fireball: 9, strength: 9 },
  MULTIPLIERS: { 2: 10, 3: 8 },

  PICKUP_WEIGHTS: {
    bomb: { base: 36, perTier: -0.5, min: 22 },
    fireball: { base: 24, perTier: 0.5 },
    strength: { base: 20, perTier: 0.5 },
    mult2: { base: 14, perTier: 0 },
    mult3: { base: 6, perTier: 0.5 },
  },

  // Defaults for the user-adjustable view settings (see Settings screen).
  CAMERA: {
    fov: 50,
    distance: 19,
    tilt: 55,
    damping: 5,
    lookAhead: 1.8,
    orthoHeight: 20,
    topDownHeight: 22,
    fpFov: 75, // first-person field of view
    eyeHeight: 0.75, // first-person eye height
    fpBack: 0.3, // first-person camera offset behind the cell centre
    fpPitch: 0.1, // slight downward look
    fpTurnDamping: 10,
    trailFov: 64,
    trailBack: 5.5,
    trailHeight: 4.2,
    trailLookAhead: 3.5,
  },
  VIEW: {
    fogNear: 16,
    fogFar: 38,
    fpFogNear: 1.5,
    fpFogFar: 15,
    trailFogNear: 8,
    trailFogFar: 30,
    wallHeight: 1.4,
    maxPixelRatio: 2,
  },

  FIRST_PERSON: {
    turnBuffer: 1.2, // seconds a relative turn stays queued
    autoCorner: true, // follow single-exit bends instead of stopping
  },
};
