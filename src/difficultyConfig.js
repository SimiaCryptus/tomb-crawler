/**
 * Tomb Crawler 11-level difficulty calibration table.
 *
 * Maps the canonical Cognotik difficulty scale (`grade-3`..`grade-10` [Normal],
 * `hard`, `very-hard`, `insane`) onto Tomb Crawler's arcade/maze mechanics.
 *
 * Anchor invariant:
 *   `grade-10` (Grade 10 (Normal)) matches the game's original Normal baseline
 *   on every parameter so existing players experience zero unintended change.
 *
 * Monotonicity invariant:
 *   Every knob progresses monotonically from `grade-3` (rank 3) to `insane` (rank 13),
 *   keeping `grade-3` approachable for ages 8–9 and `insane` intense yet fair.
 */

import {
  DIFFICULTY_LEVELS,
  DEFAULT_DIFFICULTY,
  normalizeDifficulty,
  describeDifficulty,
  interpolateDifficulty,
  pickDifficultyTier,
} from './difficultySync.js';

export { DIFFICULTY_LEVELS, DEFAULT_DIFFICULTY, normalizeDifficulty, describeDifficulty };

const START_LIVES_BY_LEVEL = Object.freeze({
  'grade-3': 5,
  'grade-4': 5,
  'grade-5': 4,
  'grade-6': 4,
  'grade-7': 4,
  'grade-8': 3,
  'grade-9': 3,
  'grade-10': 3,
  hard: 3,
  'very-hard': 2,
  insane: 2,
});

function roundTo(value, decimals = 3) {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/**
 * Compute the calibrated gameplay configuration for any canonical difficulty ID,
 * legacy alias (`easy`, `normal`, `hard`, `insane`), numeric rank (3–13), or info object.
 *
 * @param {string | number | object} [levelOrId]
 */
export function getDifficultyConfig(levelOrId = DEFAULT_DIFFICULTY) {
  const info = describeDifficulty(levelOrId);
  const id = info.id;

  return Object.freeze({
    id,
    label: info.label,
    shortLabel: info.shortLabel,
    rank: info.rank,
    tier: info.tier,

    // Guardian movement speed multiplier (1.0 at Normal; 0.58 at Grade 3; 1.45 at Insane)
    enemySpeed: roundTo(interpolateDifficulty(0.58, 1.0, 1.45, id)),

    // Guardian spawn density multiplier (1.0 at Normal; 0.42 at Grade 3; 1.75 at Insane)
    enemyDensity: roundTo(interpolateDifficulty(0.42, 1.0, 1.75, id)),

    // Starting Ankh lives (5 at Grade 3–4, 4 at Grade 5–7, 3 at Grade 8–Hard, 2 at Very Hard–Insane)
    startLives: pickDifficultyTier(START_LIVES_BY_LEVEL, id),

    // Power-up pickup frequency multiplier (1.55 at Grade 3; 1.0 at Normal; 0.78 at Insane)
    pickupMult: roundTo(interpolateDifficulty(1.55, 1.0, 0.78, id)),

    // Post-hit invulnerability window in seconds (3.2s at Grade 3; 2.0s at Normal; 1.35s at Insane)
    invulnTime: roundTo(interpolateDifficulty(3.2, 2.0, 1.35, id), 2),

    // Queued turn input buffer duration in seconds (0.65s at Grade 3; 0.40s at Normal; 0.28s at Insane)
    turnBuffer: roundTo(interpolateDifficulty(0.65, 0.4, 0.28, id), 2),

    // Cobra dash windup telegraph multiplier (1.6x at Grade 3; 1.0x at Normal; 0.72x at Insane)
    cobraWindupMult: roundTo(interpolateDifficulty(1.6, 1.0, 0.72, id), 2),

    // Hound pursuit detection radius multiplier (0.65x at Grade 3; 1.0x at Normal; 1.3x at Insane)
    houndHuntMult: roundTo(interpolateDifficulty(0.65, 1.0, 1.3, id), 2),

    // Extra-life Ankh spawn chance multiplier (1.8x at Grade 3; 1.0x at Normal; 0.6x at Insane)
    ankhChanceMult: roundTo(interpolateDifficulty(1.8, 1.0, 0.6, id), 2),

    // Safe radius around origin (0, 0) where no guardians spawn (12 at Grade 3; 8 at Normal; 6 at Insane)
    originSafeRadius: Math.round(interpolateDifficulty(12, 8, 6, id)),

    // Distance in cells per escalation tier (24 at Grade 3; 15 at Normal; 11 at Insane)
    tierDistance: Math.round(interpolateDifficulty(24, 15, 11, id)),

    // Max guardian speed cap as fraction of player speed (0.75 at Grade 3; 0.95 at Normal; 1.08 at Insane)
    speedCap: roundTo(interpolateDifficulty(0.75, 0.95, 1.08, id)),
  });
}

/** Precomputed map of all 11 canonical difficulty IDs to their calibrated configs. */
export const DIFFICULTY_PRESETS = Object.freeze(
  Object.fromEntries(DIFFICULTY_LEVELS.map((lvl) => [lvl.id, getDifficultyConfig(lvl.id)]))
);
