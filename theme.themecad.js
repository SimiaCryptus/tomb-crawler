// ThemeCAD theme module for Tomb Crawler — open in https://pcad.cognotik.com/
// or solve directly with: npm run solve:theme
export default {
  project: 'Tomb Crawler',

  output: {
    css: 'tokens.css',
    manifest: 'themes.js',
    prefix: 'color-',
    format: 'oklch',
    scope: ':root',
    switchMode: ['attribute'],
    defaultTheme: 'mainMenu',
    fallback: false,
  },

  pcad: `# Tomb Crawler — parametric OKLab colour system
# 8 Canonical Core Cognotik themes with 14 Core UI Tokens + 3D Tomb Scene Tokens.
space oklab
units none deg
gamut srgb

var canvasL    = 0.18  locked
var canvasC    = 0.025 locked
var canvasH    = 55    locked
var brandL     = 0.82  locked
var brandC     = 0.14  locked
var brandH     = 82    locked
var stepL      = 0.06  locked
var hoverStep  = -0.07 locked
var textL      = 0.94  locked
var mutedL     = 0.78  locked
var borderL    = 0.62  locked
var onBrandL   = 0.16  locked
var onAccentL  = 0.16  locked
var accentDH   = 150   locked
var accentC    = 0.14  locked
var accentL    = 0.80  locked
var statusL    = 0.80  locked
var floorL     = 0.66  locked
var floorC     = 0.08  locked
var wallL      = 0.52  locked
var wallC      = 0.07  locked
var playerL    = 0.88  locked

# ---- orientation references (not exported) ------------------------------
point readingGray at oklch(88% 0.03 70)   orientation
point dangerRef   at oklch(78% 0.17 26)   orientation
point warningRef  at oklch(82% 0.15 74)   orientation
point successRef  at oklch(82% 0.16 146)  orientation
point mult3Ref    at oklch(80% 0.16 310)  orientation
point pickupRef   at oklch(82% 0.12 215)  orientation
point coinRef     at oklch(84% 0.15 84)   orientation
point fireRef     at oklch(74% 0.18 42)   orientation
point enemyRef    at oklch(72% 0.15 135)  orientation

# ---- 14 Core UI Tokens --------------------------------------------------
point canvas     at oklch(18% 0.025 55)   derived
point surface1   at oklch(24% 0.028 58)   derived
point surface2   at oklch(30% 0.028 62)   derived
point text       at oklch(94% 0.03 70)    derived
point textMuted  at oklch(78% 0.03 70)    derived
point border     at oklch(62% 0.08 82)    derived
point brand      at oklch(82% 0.14 82)    derived
point brandHover at oklch(75% 0.14 82)    derived
point accent     at oklch(80% 0.14 232)   derived
point onAccent   at oklch(16% 0.02 232)   derived
point link       at oklch(82% 0.14 82)    derived
point success    at oklch(80% 0.15 146)   derived
point warning    at oklch(80% 0.14 74)    derived
point danger     at oklch(76% 0.16 26)    derived

# ---- Tomb Crawler game & 3D scene tokens --------------------------------
point onBrand    at oklch(16% 0.02 82)    derived
point floor      at oklch(66% 0.08 65)    derived
point wall       at oklch(52% 0.07 58)    derived
point coin       at oklch(84% 0.15 84)    derived
point torch      at oklch(82% 0.14 70)    derived
point fire       at oklch(74% 0.17 42)    derived
point mult2      at oklch(82% 0.16 146)   derived
point mult3      at oklch(80% 0.16 310)   derived
point pickup     at oklch(82% 0.12 215)   derived
point enemy      at oklch(72% 0.14 135)   derived
point player     at oklch(88% 0.09 82)    derived

# ---- anchor targets -----------------------------------------------------
L canvas = canvasL weight 0.6
C canvas = canvasC weight 6
H canvas = canvasH weight 5
L brand  = brandL  weight 0.6
C brand  = brandC  weight 4
H brand  = brandH  weight 5

# ---- strict sRGB gamut enforcement on all exported tokens ---------------
gamut canvas     <= 0 weight 30
gamut surface1   <= 0 weight 30
gamut surface2   <= 0 weight 30
gamut text       <= 0 weight 30
gamut textMuted  <= 0 weight 30
gamut border     <= 0 weight 30
gamut brand      <= 0 weight 30
gamut brandHover <= 0 weight 30
gamut accent     <= 0 weight 30
gamut onAccent   <= 0 weight 30
gamut link       <= 0 weight 30
gamut success    <= 0 weight 30
gamut warning    <= 0 weight 30
gamut danger     <= 0 weight 30
gamut onBrand    <= 0 weight 30
gamut floor      <= 0 weight 30
gamut wall       <= 0 weight 30
gamut coin       <= 0 weight 30
gamut torch      <= 0 weight 30
gamut fire       <= 0 weight 30
gamut mult2      <= 0 weight 30
gamut mult3      <= 0 weight 30
gamut pickup     <= 0 weight 30
gamut enemy      <= 0 weight 30
gamut player     <= 0 weight 30

# ---- surfaces ramp ------------------------------------------------------
dL canvas surface1   = stepL weight 2.5
dL surface1 surface2 = stepL weight 2.5
distance canvas surface1   >= 0.045 weight 5
distance surface1 surface2 >= 0.045 weight 5
dH canvas surface1   = 6 weight 0.5
dH surface1 surface2 = 6 weight 0.5
lock C canvas surface1 surface2 weight 1.2

# ---- reading family -----------------------------------------------------
lock H readingGray text textMuted
lock C readingGray text textMuted weight 1.5
L text      = textL  weight 0.3
L textMuted = mutedL weight 0.3
contrast text canvas        >= 7   weight 5
contrast text surface1      >= 5.5 weight 4
contrast text surface2      >= 4.5 weight 4
contrast textMuted canvas   >= 4.5 weight 4
contrast textMuted surface1 >= 4   weight 3
contrast textMuted surface2 >= 3.5 weight 3

# ---- borders, brand, brandHover, onBrand, link --------------------------
lock H brand border weight 1.5
C border = 0.08 weight 1.2
L border = borderL weight 0.3
contrast border canvas >= 3 weight 3

contrast brand canvas >= 4.5 weight 4
dL brand brandHover = hoverStep weight 1.5
lock H brand brandHover weight 1.5
lock C brand brandHover weight 0.5
contrast brandHover canvas >= 3.5 weight 3

lock H brand onBrand weight 0.3
C onBrand = 0.02 weight 0.5
L onBrand = onBrandL weight 0.3
contrast onBrand brand >= 4.5 weight 5

lock H brand link
lock L brand link weight 0.5
lock C brand link weight 0.5
contrast link canvas   >= 4.5 weight 4
contrast link surface1 >= 4   weight 3

# ---- secondary accent & onAccent ----------------------------------------
dH brand accent = accentDH weight 1.0
L accent = accentL weight 0.4
C accent = accentC weight 2
contrast accent canvas >= 4.5 weight 4

lock H accent onAccent weight 0.3
C onAccent = 0.02 weight 0.5
L onAccent = onAccentL weight 0.3
contrast onAccent accent >= 4.5 weight 5

# ---- semantic status ----------------------------------------------------
lock H dangerRef danger
L danger = statusL weight 0.4
C danger = 0.15 weight 2
contrast danger canvas >= 4.5 weight 4

lock H warningRef warning
L warning = statusL weight 0.4
C warning = 0.14 weight 2
contrast warning canvas >= 4.5 weight 4

lock H successRef success
L success = statusL weight 0.4
C success = 0.14 weight 2
contrast success canvas >= 4.5 weight 4

# ---- 3D tomb architecture & gameplay tokens -----------------------------
dH canvas floor = 10 weight 0.5
L floor = floorL weight 1.5
C floor = floorC weight 1.5

dH canvas wall = 3 weight 0.5
L wall = wallL weight 1.5
C wall = wallC weight 1.5

lock H coinRef coin
L coin = statusL weight 0.5
C coin = 0.14 weight 1.5
contrast coin canvas >= 4.5 weight 4

lock H brand torch weight 0.5
L torch = statusL weight 0.5
C torch = 0.14 weight 1.5
contrast torch canvas >= 4.5 weight 4

lock H fireRef fire
L fire = statusL weight 0.5
C fire = 0.16 weight 1.5
contrast fire canvas >= 4.5 weight 4

lock H successRef mult2
L mult2 = statusL weight 0.5
C mult2 = 0.15 weight 1.5
contrast mult2 canvas >= 4.5 weight 4

lock H mult3Ref mult3
L mult3 = statusL weight 0.5
C mult3 = 0.15 weight 1.5
contrast mult3 canvas >= 4.5 weight 4

lock H pickupRef pickup
L pickup = statusL weight 0.5
C pickup = 0.12 weight 1.5
contrast pickup canvas >= 4.5 weight 4

lock H enemyRef enemy
L enemy = statusL weight 0.5
C enemy = 0.14 weight 1.5
contrast enemy canvas >= 4.5 weight 4

lock H brand player weight 1.0
L player = playerL weight 0.4
C player = 0.09 weight 1.5
contrast player canvas >= 7 weight 5

# ==== 8 Canonical Core Themes ============================================

theme mainMenu {
  var canvasL   = 0.18
  var canvasC   = 0.025
  var canvasH   = 55
  var brandL    = 0.82
  var brandC    = 0.14
  var brandH    = 82
  var accentDH  = 150
  var floorL    = 0.66
  var floorC    = 0.08
  var wallL     = 0.52
  var wallC     = 0.07
  canvas      at oklch(18% 0.025 55)
  brand       at oklch(82% 0.14 82)
  readingGray at oklch(88% 0.03 70)
  surface1    at oklch(24% 0.028 61)
  surface2    at oklch(30% 0.028 67)
  text        at oklch(94% 0.03 70)
  textMuted   at oklch(78% 0.03 70)
  border      at oklch(62% 0.08 82)
  brandHover  at oklch(75% 0.14 82)
  accent      at oklch(80% 0.14 232)
  onAccent    at oklch(16% 0.02 232)
  onBrand     at oklch(16% 0.02 82)
  link        at oklch(82% 0.14 82)
  floor       at oklch(66% 0.08 65)
  wall        at oklch(52% 0.07 58)
  player      at oklch(88% 0.09 82)
}

theme newGame {
  var canvasL   = 0.94
  var canvasC   = 0.022
  var canvasH   = 78
  var brandL    = 0.46
  var brandC    = 0.13
  var brandH    = 55
  var stepL     = -0.055
  var hoverStep = -0.06
  var textL     = 0.20
  var mutedL    = 0.42
  var borderL   = 0.48
  var onBrandL  = 0.96
  var onAccentL = 0.96
  var accentDH  = 165
  var accentC   = 0.12
  var accentL   = 0.46
  var statusL   = 0.45
  var floorL    = 0.84
  var floorC    = 0.045
  var wallL     = 0.62
  var wallC     = 0.055
  var playerL   = 0.28
  canvas      at oklch(94% 0.022 78)
  brand       at oklch(46% 0.13 55)
  readingGray at oklch(26% 0.02 65)
  surface1    at oklch(88.5% 0.022 84)
  surface2    at oklch(83% 0.022 90)
  text        at oklch(20% 0.02 65)
  textMuted   at oklch(42% 0.02 65)
  border      at oklch(48% 0.08 55)
  brandHover  at oklch(40% 0.13 55)
  accent      at oklch(46% 0.12 220)
  onAccent    at oklch(96% 0.015 220)
  onBrand     at oklch(96% 0.015 55)
  link        at oklch(46% 0.13 55)
  success     at oklch(45% 0.13 146)
  warning     at oklch(46% 0.12 74)
  danger      at oklch(46% 0.15 26)
  floor       at oklch(84% 0.045 88)
  wall        at oklch(62% 0.055 81)
  coin        at oklch(46% 0.12 84)
  torch       at oklch(46% 0.13 55)
  fire        at oklch(46% 0.15 42)
  mult2       at oklch(45% 0.13 146)
  mult3       at oklch(45% 0.14 310)
  pickup      at oklch(45% 0.11 215)
  enemy       at oklch(45% 0.13 135)
  player      at oklch(28% 0.09 55)
}

theme hardcoreMode {
  var canvasL   = 0.10
  var canvasC   = 0.005
  var canvasH   = 260
  var brandL    = 0.90
  var brandC    = 0.16
  var brandH    = 95
  var stepL     = 0.06
  var hoverStep = -0.07
  var textL     = 0.98
  var mutedL    = 0.86
  var borderL   = 0.78
  var onBrandL  = 0.12
  var onAccentL = 0.12
  var accentDH  = 160
  var accentC   = 0.15
  var accentL   = 0.86
  var statusL   = 0.86
  var floorL    = 0.44
  var floorC    = 0.015
  var wallL     = 0.72
  var wallC     = 0.02
  var playerL   = 0.95
  canvas      at oklch(10% 0.005 260)
  brand       at oklch(90% 0.16 95)
  readingGray at oklch(96% 0.005 260)
  surface1    at oklch(16% 0.005 266)
  surface2    at oklch(22% 0.005 272)
  text        at oklch(98% 0.005 260)
  textMuted   at oklch(86% 0.005 260)
  border      at oklch(78% 0.08 95)
  brandHover  at oklch(83% 0.16 95)
  accent      at oklch(86% 0.15 255)
  onAccent    at oklch(12% 0.01 255)
  onBrand     at oklch(12% 0.01 95)
  link        at oklch(90% 0.16 95)
  floor       at oklch(44% 0.015 270)
  wall        at oklch(72% 0.02 263)
  player      at oklch(95% 0.09 95)
}

theme synthwave {
  var canvasL   = 0.22
  var canvasC   = 0.10
  var canvasH   = 302
  var brandL    = 0.80
  var brandC    = 0.17
  var brandH    = 338
  var accentDH  = 175
  var accentC   = 0.14
  var accentL   = 0.82
  var floorL    = 0.48
  var floorC    = 0.09
  var wallL     = 0.38
  var wallC     = 0.11
  canvas      at oklch(22% 0.10 302)
  brand       at oklch(80% 0.17 338)
  readingGray at oklch(88% 0.04 312)
  surface1    at oklch(28% 0.10 308)
  surface2    at oklch(34% 0.10 314)
  text        at oklch(94% 0.04 312)
  textMuted   at oklch(80% 0.04 312)
  border      at oklch(66% 0.08 338)
  brandHover  at oklch(73% 0.17 338)
  accent      at oklch(82% 0.14 153)
  onAccent    at oklch(16% 0.02 153)
  onBrand     at oklch(16% 0.02 338)
  link        at oklch(80% 0.17 338)
  floor       at oklch(48% 0.09 312)
  wall        at oklch(38% 0.11 305)
  player      at oklch(91% 0.09 338)
}

theme hydroZone {
  var canvasL   = 0.23
  var canvasC   = 0.095
  var canvasH   = 254
  var brandL    = 0.82
  var brandC    = 0.15
  var brandH    = 78
  var accentDH  = 155
  var accentC   = 0.13
  var accentL   = 0.82
  var floorL    = 0.54
  var floorC    = 0.075
  var wallL     = 0.42
  var wallC     = 0.085
  canvas      at oklch(23% 0.095 254)
  brand       at oklch(82% 0.15 78)
  readingGray at oklch(88% 0.04 225)
  surface1    at oklch(29% 0.095 260)
  surface2    at oklch(35% 0.095 266)
  text        at oklch(94% 0.04 225)
  textMuted   at oklch(80% 0.04 225)
  border      at oklch(68% 0.08 78)
  brandHover  at oklch(75% 0.15 78)
  accent      at oklch(82% 0.13 233)
  onAccent    at oklch(16% 0.02 233)
  onBrand     at oklch(16% 0.02 78)
  link        at oklch(82% 0.15 78)
  floor       at oklch(54% 0.075 264)
  wall        at oklch(42% 0.085 257)
  player      at oklch(92% 0.09 78)
}

theme jungleBiome {
  var canvasL   = 0.22
  var canvasC   = 0.068
  var canvasH   = 162
  var brandL    = 0.82
  var brandC    = 0.16
  var brandH    = 132
  var accentDH  = 170
  var accentC   = 0.14
  var accentL   = 0.80
  var floorL    = 0.54
  var floorC    = 0.07
  var wallL     = 0.40
  var wallC     = 0.065
  canvas      at oklch(22% 0.068 162)
  brand       at oklch(82% 0.16 132)
  readingGray at oklch(88% 0.035 148)
  surface1    at oklch(28% 0.068 168)
  surface2    at oklch(34% 0.068 174)
  text        at oklch(94% 0.035 148)
  textMuted   at oklch(80% 0.035 148)
  border      at oklch(66% 0.08 132)
  brandHover  at oklch(75% 0.16 132)
  accent      at oklch(80% 0.14 302)
  onAccent    at oklch(16% 0.02 302)
  onBrand     at oklch(16% 0.02 132)
  link        at oklch(82% 0.16 132)
  floor       at oklch(54% 0.07 172)
  wall        at oklch(40% 0.065 165)
  player      at oklch(92% 0.09 132)
}

theme questLog {
  var canvasL   = 0.92
  var canvasC   = 0.042
  var canvasH   = 66
  var brandL    = 0.46
  var brandC    = 0.15
  var brandH    = 30
  var stepL     = -0.052
  var hoverStep = -0.06
  var textL     = 0.21
  var mutedL    = 0.41
  var borderL   = 0.48
  var onBrandL  = 0.96
  var onAccentL = 0.96
  var accentDH  = 170
  var accentC   = 0.12
  var accentL   = 0.45
  var statusL   = 0.44
  var floorL    = 0.82
  var floorC    = 0.055
  var wallL     = 0.60
  var wallC     = 0.065
  var playerL   = 0.28
  canvas      at oklch(92% 0.042 66)
  brand       at oklch(46% 0.15 30)
  readingGray at oklch(26% 0.03 48)
  surface1    at oklch(86.8% 0.042 72)
  surface2    at oklch(81.6% 0.042 78)
  text        at oklch(21% 0.03 48)
  textMuted   at oklch(41% 0.03 48)
  border      at oklch(48% 0.08 30)
  brandHover  at oklch(40% 0.15 30)
  accent      at oklch(45% 0.12 200)
  onAccent    at oklch(96% 0.015 200)
  onBrand     at oklch(96% 0.015 30)
  link        at oklch(46% 0.15 30)
  success     at oklch(44% 0.13 146)
  warning     at oklch(45% 0.12 74)
  danger      at oklch(45% 0.15 26)
  floor       at oklch(82% 0.055 76)
  wall        at oklch(60% 0.065 69)
  coin        at oklch(45% 0.12 84)
  torch       at oklch(46% 0.14 30)
  fire        at oklch(45% 0.15 42)
  mult2       at oklch(44% 0.13 146)
  mult3       at oklch(44% 0.14 310)
  pickup      at oklch(44% 0.11 215)
  enemy       at oklch(44% 0.13 135)
  player      at oklch(28% 0.09 30)
}

theme powerUp {
  var canvasL   = 0.93
  var canvasC   = 0.038
  var canvasH   = 135
  var brandL    = 0.44
  var brandC    = 0.13
  var brandH    = 152
  var stepL     = -0.052
  var hoverStep = -0.06
  var textL     = 0.21
  var mutedL    = 0.41
  var borderL   = 0.48
  var onBrandL  = 0.96
  var onAccentL = 0.96
  var accentDH  = 175
  var accentC   = 0.13
  var accentL   = 0.45
  var statusL   = 0.44
  var floorL    = 0.83
  var floorC    = 0.05
  var wallL     = 0.60
  var wallC     = 0.055
  var playerL   = 0.28
  canvas      at oklch(93% 0.038 135)
  brand       at oklch(44% 0.13 152)
  readingGray at oklch(26% 0.025 142)
  surface1    at oklch(87.8% 0.038 141)
  surface2    at oklch(82.6% 0.038 147)
  text        at oklch(21% 0.025 142)
  textMuted   at oklch(41% 0.025 142)
  border      at oklch(48% 0.08 152)
  brandHover  at oklch(38% 0.13 152)
  accent      at oklch(45% 0.13 327)
  onAccent    at oklch(96% 0.015 327)
  onBrand     at oklch(96% 0.015 152)
  link        at oklch(44% 0.13 152)
  success     at oklch(44% 0.13 146)
  warning     at oklch(45% 0.12 74)
  danger      at oklch(45% 0.15 26)
  floor       at oklch(83% 0.05 145)
  wall        at oklch(60% 0.055 138)
  coin        at oklch(45% 0.12 84)
  torch       at oklch(44% 0.13 152)
  fire        at oklch(45% 0.15 42)
  mult2       at oklch(44% 0.13 146)
  mult3       at oklch(44% 0.14 310)
  pickup      at oklch(44% 0.11 215)
  enemy       at oklch(44% 0.13 135)
  player      at oklch(28% 0.09 152)
}

solver gauss-newton iterations 250 tolerance 1e-6`,

  preview: {
    html: `<h2>Tomb Crawler</h2>
<p>HUD body text on <code>canvas</code>. <span class="muted">Depth 42 · Best 1,280</span></p>
<div class="card"><b>surface1</b><div class="card"><b>surface2</b></div></div>
<p><span class="btn">Enter the Tomb</span> <span class="badge">×3 Multiplier</span></p>`,
    css: `body { margin: 0; padding: 20px; font: 14px/1.5 system-ui, sans-serif; background: var(--color-canvas); color: var(--color-text); }
.muted { color: var(--color-text-muted); }
.card { background: var(--color-surface-1); border: 1px solid var(--color-border); border-radius: 8px; padding: 12px; margin: 12px 0; }
.card .card { background: var(--color-surface-2); }
.btn { display: inline-block; background: var(--color-brand); color: var(--color-on-brand); border-radius: 6px; padding: 6px 12px; font-weight: 700; }
.badge { display: inline-block; background: var(--color-accent); color: var(--color-on-accent); border-radius: 6px; padding: 6px 12px; font-weight: 700; }`,
  },
};
