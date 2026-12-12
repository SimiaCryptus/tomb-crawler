import { Game } from './core/Game.js';

try {
  window.game = new Game();
} catch (err) {
  console.error(err);
  document.body.innerHTML = `<div style="padding:30px;color:var(--color-text, currentColor)">Tomb Crawler failed to start: ${err.message}</div>`;
}

// ---- WebXR (Lazy-loaded via CognotikXR) ----------------------------------
let xrSession = null;

function pulseKey(code, key) {
  window.dispatchEvent(new KeyboardEvent('keydown', { code, key, bubbles: true }));
  setTimeout(() => {
    window.dispatchEvent(new KeyboardEvent('keyup', { code, key, bubbles: true }));
  }, 110);
}

async function enterTombCrawlerXR(ctx = {}) {
  const g = window.game;
  if (!g) return null;
  const { CognotikXR } = await import('cognotik-xr');
  if (g.state === 'title' || g.state === 'paused') {
    g.setState('playing');
  }
  const prevCam = g.renderer.camera;
  g.renderer.camera = g.renderer.persp;
  g.renderer.xrActive = true;

  const contentObjects = g.renderer.scene.children.filter(
    (c) => !c.isLight && c.name !== 'cognotik-xr-root'
  );

  xrSession = await CognotikXR.start({
    renderer: g.renderer.gl,
    scene: g.renderer.scene,
    camera: g.renderer.persp,
    contentObjects,
    tabletopSizeMeters: 0.92,
    simulator: Boolean(ctx.simulator),
    onSelect: () => pulseKey('Space', ' '),
    hud: {
      controls: [
        { id: 'left', label: '◀', onClick: () => pulseKey('ArrowLeft', 'ArrowLeft') },
        { id: 'up', label: '▲', onClick: () => pulseKey('ArrowUp', 'ArrowUp') },
        { id: 'down', label: '▼', onClick: () => pulseKey('ArrowDown', 'ArrowDown') },
        { id: 'right', label: '▶', onClick: () => pulseKey('ArrowRight', 'ArrowRight') },
        { id: 'bomb', label: 'Bomb', onClick: () => pulseKey('Space', ' ') },
      ],
    },
    onSessionEnd: () => {
      g.renderer.xrActive = false;
      g.renderer.xrUpdater = null;
      g.renderer.camera = prevCam;
      xrSession = null;
    },
  });
  g.renderer.xrUpdater = (dt) => {
    if (xrSession) xrSession.update(dt);
  };
  return xrSession;
}

if (window.CognotikGameBar && typeof window.CognotikGameBar.registerXR === 'function') {
  window.CognotikGameBar.registerXR({
    enter: enterTombCrawlerXR,
    exit: () => xrSession && xrSession.end(),
  });
}
document.addEventListener('cognotik:xrrequest', (ev) => {
  enterTombCrawlerXR((ev && ev.detail) || {}).catch((err) =>
    console.warn('[tomb-crawler XR]', err)
  );
});
