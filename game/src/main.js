// FuseWords bootstrap: fixed-timestep loop (web-gamedev), DPR-sharp canvas, input, and the
// ?shot= staging hook for screenshots. `window.__shotReady` tells the screenshot driver the
// frame is settled.
import { FIELD, STEP } from './config.js';
import { FuseGame } from './state.js';
import { render } from './render.js';
import { bindInput } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = FIELD.width * dpr;
  canvas.height = FIELD.height * dpr;
  canvas.style.width = '100vw';
  canvas.style.height = '100vh';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1');
const game = new FuseGame();
game.reset(seed);
bindInput(canvas, game);
// Test hook: lets a CDP driver inspect state and drive clicks.
window.__game = game;

const shot = params.get('shot');
if (shot) {
  stageShot(shot, game);
  // One settled frame, then signal the driver.
  render(ctx, game);
  window.__shotReady = true;
} else {
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const frameTime = Math.min(now - last, 250);
    last = now;
    acc += frameTime;
    while (acc >= STEP * 1000) {
      game.update(STEP);
      acc -= STEP * 1000;
    }
    render(ctx, game);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

const status = document.getElementById('status');
if (status) status.textContent = 'FuseWords: fuse two word tiles into one real compound word.';
