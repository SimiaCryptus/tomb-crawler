/**
 * Fast perceptual OKLCH <-> OKLab math, CSS formatting, and sRGB conversion
 * for ThemeCAD games. Operates directly on ThemeCAD's emitted `oklch(...)` / `oklab(...)` tokens.
 */

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

export function parseOklchToOklab(str) {
  if (!str || typeof str !== 'string') return { L: 0.5, a: 0, b: 0 };

  const oklchMatch = str.match(/oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([-.\d]+)(?:deg)?/i);
  if (oklchMatch) {
    const rawL = parseFloat(oklchMatch[1]);
    const L = oklchMatch[2] === '%' ? rawL / 100 : rawL;
    const C = parseFloat(oklchMatch[3]);
    const H = parseFloat(oklchMatch[4]) * DEG_TO_RAD;
    return { L, a: C * Math.cos(H), b: C * Math.sin(H) };
  }

  const oklabMatch = str.match(/oklab\(\s*([\d.]+)(%?)\s+([-.\d]+)\s+([-.\d]+)/i);
  if (oklabMatch) {
    const rawL = parseFloat(oklabMatch[1]);
    const L = oklabMatch[2] === '%' ? rawL / 100 : rawL;
    return { L, a: parseFloat(oklabMatch[3]), b: parseFloat(oklabMatch[4]) };
  }

  return { L: 0.5, a: 0, b: 0 };
}

export function lerpOklab(c1, c2, t) {
  const k = t <= 0 ? 0 : t >= 1 ? 1 : t;
  return {
    L: c1.L + (c2.L - c1.L) * k,
    a: c1.a + (c2.a - c1.a) * k,
    b: c1.b + (c2.b - c1.b) * k,
  };
}

export function lerpOklch(c1, c2, t) {
  const k = t <= 0 ? 0 : t >= 1 ? 1 : t;
  const C1 = Math.hypot(c1.a, c1.b);
  const C2 = Math.hypot(c2.a, c2.b);
  if (C1 < 0.01 || C2 < 0.01) return lerpOklab(c1, c2, k);
  const h1 = Math.atan2(c1.b, c1.a);
  const h2 = Math.atan2(c2.b, c2.a);
  let dh = h2 - h1;
  if (dh > Math.PI) dh -= 2 * Math.PI;
  else if (dh < -Math.PI) dh += 2 * Math.PI;
  const L = c1.L + (c2.L - c1.L) * k;
  const C = C1 + (C2 - C1) * k;
  const h = h1 + dh * k;
  return { L, a: C * Math.cos(h), b: C * Math.sin(h) };
}

export function tweakOklab(c, dL = 0, chromaScale = 1, hueShiftDeg = 0) {
  const L = Math.max(0.02, Math.min(0.99, c.L + dL));
  let a = c.a * chromaScale;
  let b = c.b * chromaScale;
  if (hueShiftDeg !== 0) {
    const rad = hueShiftDeg * DEG_TO_RAD;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const na = a * cos - b * sin;
    const nb = a * sin + b * cos;
    a = na;
    b = nb;
  }
  return { L, a, b };
}

export function oklabToCss(c, alpha = 1) {
  const L = (c.L * 100).toFixed(2);
  const a = c.a.toFixed(4);
  const b = c.b.toFixed(4);
  if (alpha >= 0.999) return `oklab(${L}% ${a} ${b})`;
  const al = Math.max(0, Math.min(1, alpha)).toFixed(3);
  return `oklab(${L}% ${a} ${b} / ${al})`;
}

/**
 * Convert OKLab { L, a, b } to clamped linear sRGB [r, g, b] in [0, 1].
 */
export function oklabToLinearRgb(c) {
  const l_ = c.L + 0.3963377774 * c.a + 0.2158037573 * c.b;
  const m_ = c.L - 0.1055613458 * c.a - 0.0638541728 * c.b;
  const s_ = c.L - 0.0894841775 * c.a - 1.2914855480 * c.b;

  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  const r = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const b = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s;

  return [
    r <= 0 ? 0 : r >= 1 ? 1 : r,
    g <= 0 ? 0 : g >= 1 ? 1 : g,
    b <= 0 ? 0 : b >= 1 ? 1 : b,
  ];
}

function linearToSrgbByte(x) {
  const v = x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055;
  return Math.max(0, Math.min(255, Math.round(v * 255)));
}

/**
 * Convert OKLab { L, a, b } to a 24-bit sRGB integer (0xRRGGBB) for Three.js colors.
 */
export function oklabToHex(c) {
  const [r, g, b] = oklabToLinearRgb(c);
  return (linearToSrgbByte(r) << 16) | (linearToSrgbByte(g) << 8) | linearToSrgbByte(b);
}

export function oklabHue(c) {
  let deg = Math.atan2(c.b, c.a) * RAD_TO_DEG;
  if (deg < 0) deg += 360;
  return deg;
}
