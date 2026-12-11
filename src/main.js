import { Game } from './core/Game.js';

try {
  window.game = new Game();
} catch (err) {
  console.error(err);
  document.body.innerHTML = `<div style="padding:30px;color:var(--color-text, currentColor)">Tomb Crawler failed to start: ${err.message}</div>`;
}
