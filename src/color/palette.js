import { themes, defaultTheme } from '../../themes.js';
import { parseOklchToOklab, tweakOklab, oklabToCss, oklabToHex, lerpOklab } from './oklab.js';

const TOKEN_KEYS = {
  canvas: '--color-canvas',
  surface1: '--color-surface-1',
  surface2: '--color-surface-2',
  text: '--color-text',
  textMuted: '--color-text-muted',
  border: '--color-border',
  brand: '--color-brand',
  brandHover: '--color-brand-hover',
  accent: '--color-accent',
  onAccent: '--color-on-accent',
  onBrand: '--color-on-brand',
  link: '--color-link',
  success: '--color-success',
  warning: '--color-warning',
  danger: '--color-danger',
  floor: '--color-floor',
  wall: '--color-wall',
  coin: '--color-coin',
  torch: '--color-torch',
  fire: '--color-fire',
  mult2: '--color-mult-2',
  mult3: '--color-mult-3',
  pickup: '--color-pickup',
  enemy: '--color-enemy',
  player: '--color-player',
};

/**
 * Build a resolved ThemeCAD palette for the given themeId, with helpers for
 * 2D procedural Canvas textures (oklab CSS strings) and Three.js materials/lights (24-bit hex).
 */
export function buildPalette(themeId) {
  const entry =
    themes.find((t) => t.id === themeId) || themes.find((t) => t.id === defaultTheme) || themes[0];
  const isLight = entry.colorScheme === 'light';
  const lab = {};
  for (const [name, prop] of Object.entries(TOKEN_KEYS)) {
    lab[name] = parseOklchToOklab(entry.tokens[prop]);
  }

  return {
    id: entry.id,
    label: entry.label,
    scheme: entry.colorScheme || 'dark',
    isLight,
    lab,
    css(name, alpha = 1) {
      return oklabToCss(lab[name], alpha);
    },
    tweak(name, dL = 0, chromaScale = 1, hueShiftDeg = 0) {
      return tweakOklab(lab[name], dL, chromaScale, hueShiftDeg);
    },
    tweakCss(name, dL = 0, chromaScale = 1, hueShiftDeg = 0, alpha = 1) {
      return oklabToCss(tweakOklab(lab[name], dL, chromaScale, hueShiftDeg), alpha);
    },
    hex(name, dL = 0, chromaScale = 1, hueShiftDeg = 0) {
      const c =
        dL === 0 && chromaScale === 1 && hueShiftDeg === 0
          ? lab[name]
          : tweakOklab(lab[name], dL, chromaScale, hueShiftDeg);
      return oklabToHex(c);
    },
    mixHex(nameA, nameB, t) {
      return oklabToHex(lerpOklab(lab[nameA], lab[nameB], t));
    },
    mixCss(nameA, nameB, t, alpha = 1) {
      return oklabToCss(lerpOklab(lab[nameA], lab[nameB], t), alpha);
    },
  };
}
