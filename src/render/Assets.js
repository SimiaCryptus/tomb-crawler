import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { PICKUP } from '../world/Chunk.js';
import { SQRT3 } from '../hex/Hex.js';

const R = CONFIG.HEX_SIZE;

function makeSeededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function toTexture(canvas, repeatX = 1) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeatX, 1);
  t.anisotropy = 4;
  return t;
}

function speckle(g, w, h, n, colors, rMin, rMax, rand) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = colors[(rand() * colors.length) | 0];
    g.globalAlpha = 0.15 + rand() * 0.35;
    g.beginPath();
    g.arc(rand() * w, rand() * h, rMin + rand() * (rMax - rMin), 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
}

function drawWall(g, w, h, palette) {
  const rand = makeSeededRand(101);
  g.fillStyle = palette.css('wall');
  g.fillRect(0, 0, w, h);
  speckle(
    g,
    w,
    h,
    400,
    [
      palette.tweakCss('wall', -0.09, 0.9),
      palette.tweakCss('wall', 0.08, 1.05),
      palette.tweakCss('wall', -0.15, 0.8),
    ],
    0.5,
    2,
    rand
  );
  g.strokeStyle = palette.tweakCss('canvas', -0.05, 0.8, 0, 0.6);
  g.lineWidth = 2;
  const rows = 6,
    rh = h / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rh;
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(w, y);
    g.stroke();
    const off = (r % 2) * 16;
    for (let x = off; x < w; x += 32) {
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x, y + rh);
      g.stroke();
    }
  }
  g.fillStyle = palette.tweakCss('canvas', -0.05, 0.8, 0, 0.45);
  for (let k = 0; k < 3; k++) {
    const x = 10 + rand() * (w - 30);
    const y = rh * (1 + ((rand() * (rows - 2)) | 0)) + 4;
    g.fillRect(x, y, 4, rh - 8);
    g.beginPath();
    g.arc(x + 12, y + rh / 2 - 4, 4, 0, Math.PI * 2);
    g.fill();
  }
}

function drawFloor(g, w, h, palette) {
  const rand = makeSeededRand(202);
  g.fillStyle = palette.css('floor');
  g.fillRect(0, 0, w, h);
  speckle(
    g,
    w,
    h,
    500,
    [
      palette.tweakCss('floor', -0.1, 0.9),
      palette.tweakCss('floor', 0.08, 1.0),
      palette.tweakCss('floor', -0.05, 0.95),
      palette.tweakCss('floor', 0.12, 0.9),
    ],
    0.5,
    2.5,
    rand
  );
  g.strokeStyle = palette.tweakCss('wall', -0.14, 0.9, 0, 0.35);
  g.lineWidth = 2;
  g.beginPath();
  for (let k = 0; k < 3; k++) {
    const y = 20 + k * 40 + rand() * 10;
    g.moveTo(0, y);
    g.lineTo(w, y + rand() * 6 - 3);
  }
  g.stroke();
}

function drawCracked(g, w, h, palette) {
  const rand = makeSeededRand(303);
  drawWall(g, w, h, palette);
  g.strokeStyle = palette.tweakCss('canvas', -0.08, 0.6);
  g.lineWidth = 2.5;
  for (let b = 0; b < 5; b++) {
    let x = w / 2,
      y = h / 2;
    g.beginPath();
    g.moveTo(x, y);
    const a0 = rand() * Math.PI * 2;
    for (let s = 0; s < 7; s++) {
      const a = a0 + (rand() - 0.5) * 1.2;
      x += Math.cos(a) * 10;
      y += Math.sin(a) * 10;
      g.lineTo(x, y);
    }
    g.stroke();
  }
}

function drawFlame(g, w, h, palette) {
  g.clearRect(0, 0, w, h);
  const grd = g.createRadialGradient(w / 2, h * 0.75, 2, w / 2, h * 0.6, h * 0.55);
  grd.addColorStop(0, palette.tweakCss('torch', 0.14, 0.6, 0, 1));
  grd.addColorStop(0.25, palette.tweakCss('warning', 0.04, 1.1, 0, 0.9));
  grd.addColorStop(0.6, palette.tweakCss('fire', -0.08, 1.15, 0, 0.45));
  grd.addColorStop(1, palette.tweakCss('fire', -0.2, 0.5, 0, 0));
  g.fillStyle = grd;
  g.fillRect(0, 0, w, h);
}

function drawLabel(g, w, h, text, colorCss, strokeCss) {
  g.clearRect(0, 0, w, h);
  g.font = 'bold 46px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineWidth = 6;
  g.strokeStyle = strokeCss;
  g.strokeText(text, w / 2, h / 2);
  g.fillStyle = colorCss;
  g.fillText(text, w / 2, h / 2);
}

export class Assets {
  constructor(palette) {
    this._geos = new Map();
    this._mats = new Map();
    this._labels = new Map();
    this.timeUniform = { value: 0 };
    this.palette = palette;

    this._floorCanvas = makeCanvas(128, 128);
    this._wallCanvas = makeCanvas(128, 128);
    this._crackCanvas = makeCanvas(128, 128);
    this._flameCanvas = makeCanvas(64, 128);

    this.floorTex = toTexture(this._floorCanvas);
    this.wallTex = toTexture(this._wallCanvas, 3);
    this.crackTex = toTexture(this._crackCanvas, 3);
    this.flameTex = new THREE.CanvasTexture(this._flameCanvas);
    this.flameTex.colorSpace = THREE.SRGBColorSpace;

    this.floorMat = new THREE.MeshStandardMaterial({
      map: this.floorTex,
      roughness: 0.95,
      metalness: 0,
    });
    this.wallMat = new THREE.MeshStandardMaterial({
      map: this.wallTex,
      roughness: 0.9,
      metalness: 0,
    });
    this.crackedMat = new THREE.MeshStandardMaterial({
      map: this.crackTex,
      roughness: 0.85,
      emissiveIntensity: 0.6,
    });

    this.coinMat = new THREE.MeshStandardMaterial({
      metalness: 0.35,
      roughness: 0.35,
      emissiveIntensity: 0.7,
    });
    const tu = this.timeUniform;
    this.coinMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = tu;
      shader.vertexShader =
        'uniform float uTime;\n' +
        shader.vertexShader
          .replace(
            '#include <beginnormal_vertex>',
            `#include <beginnormal_vertex>
          float spinA = uTime * 2.4 + float(gl_InstanceID) * 0.9;
          mat3 spinM = mat3(cos(spinA), 0.0, -sin(spinA), 0.0, 1.0, 0.0, sin(spinA), 0.0, cos(spinA));
          objectNormal = spinM * objectNormal;`
          )
          .replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
          transformed = spinM * transformed;
          transformed.y += sin(uTime * 2.0 + float(gl_InstanceID)) * 0.04;`
          );
    };
    this.coinMat.customProgramCacheKey = () => 'spinning-coin';

    this.hexFloorGeo = new THREE.CylinderGeometry(R * 0.97, R * 0.97, 0.2, 6).translate(0, -0.1, 0);
    // Unit-height wall; ChunkView scales it by the configurable wall height.
    this.hexWallGeo = new THREE.CylinderGeometry(R * 0.95, R * 1.0, 1, 6).translate(0, 0.5, 0);
    const sqStep = R * SQRT3;
    this.squareFloorGeo = new THREE.BoxGeometry(sqStep * 0.96, 0.2, sqStep * 0.96).translate(
      0,
      -0.1,
      0
    );
    this.squareWallGeo = new THREE.BoxGeometry(sqStep * 0.98, 1, sqStep * 0.98).translate(
      0,
      0.5,
      0
    );
    this.floorGeo = this.hexFloorGeo;
    this.wallGeo = this.hexWallGeo;
    this.wallHeight = CONFIG.VIEW.wallHeight;
    this.coinGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.06, 16).rotateX(Math.PI / 2);
    this.pileGeo = new THREE.CylinderGeometry(0.18, 0.46, 0.34, 10).translate(0, -0.28, 0);

    this.fireMat = new THREE.MeshBasicMaterial({
      map: this.flameTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.houndEyeMat = this._std('houndEye', { emissiveIntensity: 1.5 });
    this.houndHuntMat = this._std('houndHunt', { emissiveIntensity: 3 });

    if (palette) this.applyTheme(palette);
  }

  setClassicGrid(isClassic) {
    this.floorGeo = isClassic ? this.squareFloorGeo : this.hexFloorGeo;
    this.wallGeo = isClassic ? this.squareWallGeo : this.hexWallGeo;
  }

  _pickupColorHex(type) {
    const p = this.palette;
    switch (type) {
      case PICKUP.BOMB:
        return p.hex('warning');
      case PICKUP.FIRE_MUSHROOM:
        return p.hex('fire');
      case PICKUP.STRENGTH:
        return p.hex('success');
      case PICKUP.MULT2:
        return p.hex('mult2');
      case PICKUP.MULT3:
        return p.hex('mult3');
      case PICKUP.ANKH:
        return p.hex('coin');
      default:
        return p.hex('brand');
    }
  }

  _applyMatColor(name, colorHex, emissiveHex = null) {
    const m = this._mats.get(name);
    if (!m) return;
    if (colorHex != null && m.color) m.color.setHex(colorHex);
    if (emissiveHex != null && m.emissive) m.emissive.setHex(emissiveHex);
  }

  applyTheme(palette) {
    this.palette = palette;

    drawFloor(this._floorCanvas.getContext('2d'), 128, 128, palette);
    this.floorTex.needsUpdate = true;
    drawWall(this._wallCanvas.getContext('2d'), 128, 128, palette);
    this.wallTex.needsUpdate = true;
    drawCracked(this._crackCanvas.getContext('2d'), 128, 128, palette);
    this.crackTex.needsUpdate = true;
    drawFlame(this._flameCanvas.getContext('2d'), 64, 128, palette);
    this.flameTex.needsUpdate = true;

    this.crackedMat.color.setHex(palette.hex('text', 0, 0.3));
    this.crackedMat.emissive.setHex(palette.hex('wall', -0.28, 0.9));

    this.coinMat.color.setHex(palette.hex('coin'));
    this.coinMat.emissive.setHex(palette.hex('coin', -0.35, 0.9));

    // Update all cached dynamic materials if already instantiated.
    this._applyMatColor('houndEye', palette.hex('warning'), palette.hex('warning', -0.06));
    this._applyMatColor('houndHunt', palette.hex('danger'), palette.hex('danger', -0.08));
    this._applyMatColor('spark', palette.hex('torch', 0.1));
    this._applyMatColor('cloth', palette.hex('player'));
    this._applyMatColor('skin', palette.hex('player', 0.06, 0.75));
    this._applyMatColor('leather', palette.hex('wall', -0.14, 1.0));
    this._applyMatColor('lantern', palette.hex('torch', 0.06), palette.hex('torch'));
    this._applyMatColor('bronze', palette.hex('warning', -0.14, 0.9), palette.hex('canvas', 0.06));
    this._applyMatColor('beetleDark', palette.hex('surface1', -0.04, 0.8));
    this._applyMatColor('stone', palette.hex('textMuted', -0.15, 0.4));
    this._applyMatColor('sentEye', palette.hex('pickup'), palette.hex('pickup', -0.05));
    this._applyMatColor('cobraScale', palette.hex('enemy', -0.16, 1.0));
    this._applyMatColor('cobraBelly', palette.hex('coin', 0.02, 0.7));
    this._applyMatColor('cobraEye', palette.hex('danger'), palette.hex('danger', -0.05));
    this._applyMatColor('houndDark', palette.hex('canvas', 0.04, 0.5));
    this._applyMatColor('gold', palette.hex('coin', -0.05, 1.0), palette.hex('coin', -0.4));
    this._applyMatColor('locust', palette.hex('warning', -0.25, 0.75), palette.hex('canvas', 0.04));
    this._applyMatColor('bombBlack', palette.hex('canvas', 0.02, 0.25));
    this._applyMatColor('fuse', palette.hex('wall', -0.04));
    this._applyMatColor('mushStem', palette.hex('text', -0.05, 0.25));
    this._applyMatColor('mushCap', palette.hex('fire'), palette.hex('fire', -0.25));
    this._applyMatColor('mushSpot', palette.hex('coin', 0.06), palette.hex('coin', -0.1));
    this._applyMatColor('strGem', palette.hex('success'), palette.hex('success', -0.1));
    this._applyMatColor('strRing', palette.hex('coin'), palette.hex('coin', -0.2));
    this._applyMatColor('strAura', palette.hex('success'));
    this._applyMatColor('fbCore', palette.hex('torch', 0.1), palette.hex('torch'));
    this._applyMatColor('fbHalo', palette.hex('fire'));
    this._applyMatColor('ankhGold', palette.hex('coin'), palette.hex('coin', -0.35));

    for (const type of [
      PICKUP.BOMB,
      PICKUP.FIRE_MUSHROOM,
      PICKUP.STRENGTH,
      PICKUP.MULT2,
      PICKUP.MULT3,
      PICKUP.ANKH,
    ]) {
      const hex = this._pickupColorHex(type);
      this._applyMatColor('glow' + type, hex);
      this._applyMatColor('mult' + type, hex, hex);
    }

    for (const [text, entry] of this._labels.entries()) {
      const fillCss = text === '×2' ? palette.css('mult2') : palette.css('mult3');
      const strokeCss = palette.css('canvas');
      drawLabel(entry.canvas.getContext('2d'), 128, 64, text, fillCss, strokeCss);
      entry.tex.needsUpdate = true;
    }
  }

  update(t) {
    this.timeUniform.value = t;
  }

  _geo(name, f) {
    let g = this._geos.get(name);
    if (!g) {
      g = f();
      this._geos.set(name, g);
    }
    return g;
  }
  _std(name, params) {
    let m = this._mats.get(name);
    if (!m) {
      m = new THREE.MeshStandardMaterial(params);
      this._mats.set(name, m);
    }
    return m;
  }
  _basic(name, params) {
    let m = this._mats.get(name);
    if (!m) {
      m = new THREE.MeshBasicMaterial(params);
      this._mats.set(name, m);
    }
    return m;
  }
  _mesh(geo, mat, x = 0, y = 0, z = 0) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    return m;
  }
  _label(text, tokenName) {
    const name = 'label' + text;
    let m = this._mats.get(name);
    if (!m) {
      const canvas = makeCanvas(128, 64);
      drawLabel(
        canvas.getContext('2d'),
        128,
        64,
        text,
        this.palette.css(tokenName),
        this.palette.css('canvas')
      );
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      this._labels.set(text, { canvas, tex });
      m = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
      this._mats.set(name, m);
    }
    const s = new THREE.Sprite(m);
    s.scale.set(0.9, 0.45, 1);
    return s;
  }

  _spark() {
    const mat = this._basic('spark', { color: this.palette.hex('torch', 0.1) });
    return this._mesh(
      this._geo('spark', () => new THREE.SphereGeometry(0.06, 8, 6)),
      mat
    );
  }

  // ---------- player ----------
  makePlayer() {
    const p = this.palette;
    const g = new THREE.Group();
    const cloth = this._std('cloth', { color: p.hex('player'), roughness: 0.8 });
    const skin = this._std('skin', { color: p.hex('player', 0.06, 0.75), roughness: 0.7 });
    const leather = this._std('leather', { color: p.hex('wall', -0.14, 1.0), roughness: 0.8 });
    const glow = this._std('lantern', {
      color: p.hex('torch', 0.06),
      emissive: p.hex('torch'),
      emissiveIntensity: 2.4,
    });
    g.add(
      this._mesh(
        this._geo('pBody', () => new THREE.CylinderGeometry(0.2, 0.3, 0.62, 10)),
        cloth,
        0,
        0.31,
        0
      )
    );
    g.add(
      this._mesh(
        this._geo('pHead', () => new THREE.SphereGeometry(0.17, 14, 10)),
        skin,
        0,
        0.76,
        0
      )
    );
    g.add(
      this._mesh(
        this._geo('pBrim', () => new THREE.CylinderGeometry(0.32, 0.32, 0.03, 18)),
        leather,
        0,
        0.88,
        0
      )
    );
    g.add(
      this._mesh(
        this._geo('pCrown', () => new THREE.CylinderGeometry(0.15, 0.18, 0.16, 14)),
        leather,
        0,
        0.96,
        0
      )
    );
    g.add(
      this._mesh(
        this._geo('pPack', () => new THREE.BoxGeometry(0.2, 0.3, 0.3)),
        leather,
        -0.24,
        0.42,
        0
      )
    );
    g.add(
      this._mesh(
        this._geo('pLantern', () => new THREE.SphereGeometry(0.09, 10, 8)),
        glow,
        0.3,
        0.42,
        0.14
      )
    );
    const auraMat = this._basic('strAura', {
      color: p.hex('success'),
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const aura = this._mesh(
      this._geo('pAura', () => new THREE.TorusGeometry(0.46, 0.06, 8, 24).rotateX(Math.PI / 2)),
      auraMat,
      0,
      0.14,
      0
    );
    aura.visible = false;
    g.add(aura);
    g.userData.strengthAura = aura;
    return g;
  }

  // ---------- enemies ----------
  makeEnemy(type, small = false) {
    const p = this.palette;
    const g = new THREE.Group();
    switch (type) {
      case 'scarab': {
        const bronze = this._std('bronze', {
          color: p.hex('warning', -0.14, 0.9),
          metalness: 0.6,
          roughness: 0.35,
          emissive: p.hex('canvas', 0.06),
        });
        const dark = this._std('beetleDark', {
          color: p.hex('surface1', -0.04, 0.8),
          roughness: 0.6,
        });
        const body = this._mesh(
          this._geo('scBody', () => new THREE.SphereGeometry(0.28, 14, 10)),
          bronze,
          0,
          0.2,
          0
        );
        body.scale.set(1.25, 0.55, 0.95);
        g.add(body);
        g.add(
          this._mesh(
            this._geo('scHead', () => new THREE.SphereGeometry(0.12, 10, 8)),
            dark,
            0.32,
            0.18,
            0
          )
        );
        const legGeo = this._geo('scLeg', () => new THREE.BoxGeometry(0.04, 0.04, 0.66));
        for (const x of [-0.14, 0.02, 0.18]) g.add(this._mesh(legGeo, dark, x, 0.1, 0));
        break;
      }
      case 'sentinel': {
        const stone = this._std('stone', {
          color: p.hex('textMuted', -0.15, 0.4),
          roughness: 0.95,
        });
        const eye = this._std('sentEye', {
          color: p.hex('pickup'),
          emissive: p.hex('pickup', -0.05),
          emissiveIntensity: 2.5,
        });
        g.add(
          this._mesh(
            this._geo('stPlinth', () => new THREE.BoxGeometry(0.7, 0.22, 0.7)),
            stone,
            0,
            0.11,
            0
          )
        );
        g.add(
          this._mesh(
            this._geo('stBody', () => new THREE.CylinderGeometry(0.18, 0.26, 0.62, 8)),
            stone,
            0,
            0.53,
            0
          )
        );
        g.add(
          this._mesh(
            this._geo('stHead', () => new THREE.BoxGeometry(0.32, 0.3, 0.3)),
            stone,
            0,
            1.0,
            0
          )
        );
        const eg = this._geo('stEye', () => new THREE.BoxGeometry(0.03, 0.05, 0.06));
        g.add(this._mesh(eg, eye, 0.165, 1.03, 0.07));
        g.add(this._mesh(eg, eye, 0.165, 1.03, -0.07));
        break;
      }
      case 'cobra': {
        const scales = this._std('cobraScale', {
          color: p.hex('enemy', -0.16, 1.0),
          roughness: 0.5,
        });
        const belly = this._std('cobraBelly', { color: p.hex('coin', 0.02, 0.7), roughness: 0.6 });
        const eye = this._std('cobraEye', {
          color: p.hex('danger'),
          emissive: p.hex('danger', -0.05),
          emissiveIntensity: 2.5,
        });
        const coil = this._mesh(
          this._geo('cbCoil', () => new THREE.TorusGeometry(0.22, 0.08, 8, 18)),
          scales,
          0,
          0.09,
          0
        );
        coil.rotation.x = Math.PI / 2;
        g.add(coil);
        const neck = new THREE.Group();
        neck.position.set(0.05, 0.1, 0);
        neck.add(
          this._mesh(
            this._geo('cbNeck', () => new THREE.CylinderGeometry(0.06, 0.09, 0.5, 8)),
            scales,
            0,
            0.28,
            0
          )
        );
        const hood = new THREE.Group();
        hood.position.y = 0.56;
        const hoodMesh = this._mesh(
          this._geo('cbHood', () => new THREE.SphereGeometry(0.2, 12, 10)),
          scales
        );
        hoodMesh.scale.set(0.3, 1, 0.9);
        hood.add(hoodMesh);
        hood.add(
          this._mesh(
            this._geo('cbBelly', () => new THREE.SphereGeometry(0.12, 10, 8)),
            belly,
            0.04,
            -0.02,
            0
          )
        );
        const eg = this._geo('cbEye', () => new THREE.SphereGeometry(0.025, 6, 4));
        hood.add(this._mesh(eg, eye, 0.1, 0.1, 0.05));
        hood.add(this._mesh(eg, eye, 0.1, 0.1, -0.05));
        neck.add(hood);
        g.add(neck);
        g.userData.hood = hood;
        g.userData.neck = neck;
        break;
      }
      case 'hound': {
        const dark = this._std('houndDark', { color: p.hex('canvas', 0.04, 0.5), roughness: 0.6 });
        const gold = this._std('gold', {
          color: p.hex('coin', -0.05, 1.0),
          metalness: 0.6,
          roughness: 0.3,
          emissive: p.hex('coin', -0.4),
        });
        g.add(
          this._mesh(
            this._geo('hdBody', () => new THREE.BoxGeometry(0.56, 0.26, 0.26)),
            dark,
            0,
            0.45,
            0
          )
        );
        const legGeo = this._geo('hdLeg', () => new THREE.BoxGeometry(0.07, 0.34, 0.07));
        for (const [x, z] of [
          [0.2, 0.09],
          [0.2, -0.09],
          [-0.2, 0.09],
          [-0.2, -0.09],
        ])
          g.add(this._mesh(legGeo, dark, x, 0.17, z));
        g.add(
          this._mesh(
            this._geo('hdHead', () => new THREE.BoxGeometry(0.24, 0.2, 0.2)),
            dark,
            0.38,
            0.66,
            0
          )
        );
        g.add(
          this._mesh(
            this._geo('hdSnout', () => new THREE.BoxGeometry(0.16, 0.1, 0.12)),
            dark,
            0.54,
            0.62,
            0
          )
        );
        const earGeo = this._geo('hdEar', () => new THREE.ConeGeometry(0.05, 0.2, 4));
        g.add(this._mesh(earGeo, gold, 0.36, 0.84, 0.06));
        g.add(this._mesh(earGeo, gold, 0.36, 0.84, -0.06));
        const tail = this._mesh(
          this._geo('hdTail', () => new THREE.BoxGeometry(0.25, 0.05, 0.05)),
          gold,
          -0.38,
          0.52,
          0
        );
        tail.rotation.z = 0.5;
        g.add(tail);
        const eg = this._geo('hdEye', () => new THREE.BoxGeometry(0.03, 0.03, 0.03));
        const e1 = this._mesh(eg, this.houndEyeMat, 0.5, 0.69, 0.06);
        const e2 = this._mesh(eg, this.houndEyeMat, 0.5, 0.69, -0.06);
        g.add(e1, e2);
        g.userData.eyes = [e1, e2];
        break;
      }
      case 'swarm': {
        const loc = this._std('locust', {
          color: p.hex('warning', -0.25, 0.75),
          roughness: 0.6,
          emissive: p.hex('canvas', 0.04),
        });
        const pg = this._geo('swPart', () => new THREE.SphereGeometry(0.06, 6, 4));
        const parts = [];
        for (let i = 0; i < 14; i++) {
          const m = this._mesh(pg, loc);
          const pt = {
            m,
            bx: (Math.random() - 0.5) * 0.6,
            by: 0.2 + Math.random() * 0.45,
            bz: (Math.random() - 0.5) * 0.6,
            ph: Math.random() * 10,
          };
          m.scale.set(1.4, 0.7, 0.7);
          parts.push(pt);
          g.add(m);
        }
        g.userData.parts = parts;
        break;
      }
    }
    if (small) g.scale.setScalar(0.7);
    return g;
  }

  // ---------- devices ----------
  _bombBody(parent, s = 1) {
    const p = this.palette;
    const black = this._std('bombBlack', {
      color: p.hex('canvas', 0.02, 0.25),
      metalness: 0.5,
      roughness: 0.4,
    });
    const fuse = this._std('fuse', { color: p.hex('wall', -0.04), roughness: 0.9 });
    parent.add(
      this._mesh(
        this._geo('bombBody', () => new THREE.SphereGeometry(0.26, 16, 12)),
        black,
        0,
        0.27 * s,
        0
      )
    );
    parent.add(
      this._mesh(
        this._geo('bombFuse', () => new THREE.CylinderGeometry(0.03, 0.03, 0.14, 6)),
        fuse,
        0,
        0.56 * s,
        0
      )
    );
    const spark = this._spark();
    spark.position.y = 0.64 * s;
    parent.add(spark);
    return spark;
  }

  makeDevice() {
    const g = new THREE.Group();
    g.userData.spark = this._bombBody(g);
    return g;
  }

  makeFireball() {
    const p = this.palette;
    const g = new THREE.Group();
    const core = this._std('fbCore', {
      color: p.hex('torch', 0.1),
      emissive: p.hex('torch'),
      emissiveIntensity: 2.2,
      roughness: 0.25,
    });
    const halo = this._basic('fbHalo', {
      color: p.hex('fire'),
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    g.add(
      this._mesh(
        this._geo('fbCore', () => new THREE.SphereGeometry(0.22, 12, 10)),
        core,
        0,
        0.45,
        0
      )
    );
    g.add(
      this._mesh(
        this._geo('fbHalo', () => new THREE.SphereGeometry(0.36, 12, 10)),
        halo,
        0,
        0.45,
        0
      )
    );
    return g;
  }

  _makeFireMushroom() {
    const p = this.palette;
    const g = new THREE.Group();
    const stem = this._std('mushStem', {
      color: p.hex('text', -0.05, 0.25),
      roughness: 0.7,
    });
    const cap = this._std('mushCap', {
      color: p.hex('fire'),
      emissive: p.hex('fire', -0.25),
      emissiveIntensity: 0.9,
      roughness: 0.45,
    });
    const spot = this._std('mushSpot', {
      color: p.hex('coin', 0.06),
      emissive: p.hex('coin', -0.1),
      emissiveIntensity: 1.2,
      roughness: 0.35,
    });
    g.add(
      this._mesh(
        this._geo('mushStem', () => new THREE.CylinderGeometry(0.11, 0.14, 0.24, 10)),
        stem,
        0,
        -0.12,
        0
      )
    );
    const dome = this._mesh(
      this._geo(
        'mushCap',
        () => new THREE.SphereGeometry(0.28, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58)
      ),
      cap,
      0,
      -0.02,
      0
    );
    g.add(dome);
    const spotGeo = this._geo('mushSpot', () => new THREE.SphereGeometry(0.055, 8, 6));
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.4;
      g.add(this._mesh(spotGeo, spot, Math.cos(a) * 0.19, 0.13, Math.sin(a) * 0.19));
    }
    return g;
  }

  _makeStrengthPickup() {
    const p = this.palette;
    const g = new THREE.Group();
    const gem = this._std('strGem', {
      color: p.hex('success'),
      emissive: p.hex('success', -0.1),
      emissiveIntensity: 1.1,
      metalness: 0.35,
      roughness: 0.25,
    });
    const ring = this._std('strRing', {
      color: p.hex('coin'),
      emissive: p.hex('coin', -0.2),
      emissiveIntensity: 0.8,
      metalness: 0.6,
      roughness: 0.3,
    });
    g.add(
      this._mesh(
        this._geo('strGem', () => new THREE.OctahedronGeometry(0.22, 0)),
        gem,
        0,
        0.04,
        0
      )
    );
    const rMesh = this._mesh(
      this._geo('strRing', () => new THREE.TorusGeometry(0.3, 0.04, 8, 20)),
      ring,
      0,
      0.04,
      0
    );
    rMesh.rotation.x = Math.PI / 3;
    g.add(rMesh);
    return g;
  }

  // ---------- pickups ----------
  makePickup(type) {
    const p = this.palette;
    const g = new THREE.Group();
    const inner = new THREE.Group();
    inner.position.y = 0.45;
    g.add(inner);
    g.userData.inner = inner;
    const hex = this._pickupColorHex(type);
    const glow = this._basic('glow' + type, {
      color: hex,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    g.add(
      this._mesh(
        this._geo('glowDisc', () => new THREE.CircleGeometry(0.55, 24).rotateX(-Math.PI / 2)),
        glow,
        0,
        0.02,
        0
      )
    );

    switch (type) {
      case PICKUP.BOMB: {
        const b = new THREE.Group();
        b.position.y = -0.3;
        b.scale.setScalar(0.85);
        this._bombBody(b);
        inner.add(b);
        break;
      }
      case PICKUP.FIRE_MUSHROOM: {
        inner.add(this._makeFireMushroom());
        break;
      }
      case PICKUP.STRENGTH: {
        inner.add(this._makeStrengthPickup());
        break;
      }
      case PICKUP.MULT2:
      case PICKUP.MULT3: {
        const mat = this._std('mult' + type, {
          color: hex,
          emissive: hex,
          emissiveIntensity: 0.8,
          metalness: 0.3,
          roughness: 0.4,
        });
        inner.add(
          this._mesh(
            this._geo('multRing', () => new THREE.TorusGeometry(0.24, 0.06, 8, 24)),
            mat
          )
        );
        const label = this._label(
          type === PICKUP.MULT2 ? '×2' : '×3',
          type === PICKUP.MULT2 ? 'mult2' : 'mult3'
        );
        label.position.y = 0.45;
        g.add(label);
        break;
      }
      case PICKUP.ANKH: {
        const gold = this._std('ankhGold', {
          color: p.hex('coin'),
          metalness: 0.7,
          roughness: 0.25,
          emissive: p.hex('coin', -0.35),
        });
        inner.add(
          this._mesh(
            this._geo('ankhLoop', () => new THREE.TorusGeometry(0.12, 0.045, 8, 16)),
            gold,
            0,
            0.18,
            0
          )
        );
        inner.add(
          this._mesh(
            this._geo('ankhStem', () => new THREE.BoxGeometry(0.08, 0.36, 0.08)),
            gold,
            0,
            -0.1,
            0
          )
        );
        inner.add(
          this._mesh(
            this._geo('ankhBar', () => new THREE.BoxGeometry(0.34, 0.08, 0.08)),
            gold,
            0,
            0.03,
            0
          )
        );
        break;
      }
    }
    return g;
  }

  makeFire() {
    const g = new THREE.Group();
    const geo = this._geo('flame', () => new THREE.PlaneGeometry(1.3, 1.5).translate(0, 0.75, 0));
    const a = new THREE.Mesh(geo, this.fireMat);
    const b = new THREE.Mesh(geo, this.fireMat);
    b.rotation.y = Math.PI / 2;
    g.add(a, b);
    return g;
  }
}
