// FuseWords game state: one small word game, start to finish. The player picks two word
// tiles; if they form a real compound word they FUSE into it (score, combo, particles, chime).
// A wrong pair shakes, costs 3 seconds and resets the combo. Five rounds, 45 seconds each.
import { COLORS, GRID, MAX_COMBO, ROUND_SECONDS, WRONG_PENALTY_SECONDS } from './config.js';
import { mulberry32, shuffle } from './random.js';
import { ROUNDS } from './words.js';
import { Particles } from './particles.js';
import { Sfx } from './audio.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_ROUND_END = 'roundEnd';
export const SCREEN_GAME_OVER = 'gameOver';

function tilePositions() {
  const totalW = GRID.cols * GRID.tileW + (GRID.cols - 1) * GRID.gapX;
  const x0 = (1280 - totalW) / 2;
  const positions = [];
  for (let row = 0; row < GRID.rows; row += 1) {
    for (let col = 0; col < GRID.cols; col += 1) {
      positions.push({
        x: x0 + col * (GRID.tileW + GRID.gapX),
        y: GRID.top + row * (GRID.tileH + GRID.gapY),
      });
    }
  }
  return positions;
}

export class FuseGame {
  constructor() {
    this.particles = new Particles();
    this.sfx = new Sfx();
    this.screen = SCREEN_TITLE;
    this.best = 0;
    this.reset(1);
  }

  reset(seed) {
    this.seed = seed;
    this.rng = mulberry32(seed);
    this.roundIndex = 0;
    this.score = 0;
    this.combo = 1;
    this.timeLeft = ROUND_SECONDS;
    this.selected = [];
    this.fusedWords = [];
    this.fusion = null;
    this.message = { text: 'Pick two tiles that make ONE real word!', kind: 'info', t: 0 };
    this.shakeT = 0;
    this.roundEndT = 0;
    this.roundBonus = 0;
    this.dealRound();
  }

  dealRound() {
    const round = ROUNDS[this.roundIndex];
    const tiles = [];
    round.pairs.forEach((pair, pairId) => {
      tiles.push({ text: pair.a, pairId, golden: pairId === round.golden });
      tiles.push({ text: pair.b, pairId, golden: pairId === round.golden });
    });
    const positions = tilePositions();
    this.tiles = shuffle(tiles, this.rng).map((tile, i) => ({
      ...tile,
      x: positions[i].x,
      y: positions[i].y,
      w: GRID.tileW,
      h: GRID.tileH,
      fused: false,
      shake: 0,
    }));
    this.selected = [];
    this.fusedWords = [];
    this.timeLeft = ROUND_SECONDS;
    this.combo = 1;
  }

  get round() {
    return ROUNDS[this.roundIndex];
  }

  get fusedCount() {
    return this.fusedWords.length;
  }

  startGame() {
    this.sfx.ensure();
    this.reset(this.seed);
    this.screen = SCREEN_PLAY;
  }

  selectTile(index) {
    if (this.screen !== SCREEN_PLAY) return;
    const tile = this.tiles[index];
    if (!tile || tile.fused) return;
    this.sfx.ensure();
    const at = this.selected.indexOf(index);
    if (at >= 0) {
      this.selected.splice(at, 1);
      return;
    }
    this.selected.push(index);
    this.sfx.click();
    if (this.selected.length === 2) this.tryFuse();
  }

  tryFuse() {
    const [i, j] = this.selected;
    const a = this.tiles[i];
    const b = this.tiles[j];
    this.selected = [];
    if (a.pairId === b.pairId) {
      const pair = this.round.pairs[a.pairId];
      const golden = a.golden;
      const points = (100 + 10 * pair.word.length) * this.combo * (golden ? 2 : 1);
      this.score += points;
      a.fused = true;
      b.fused = true;
      this.fusedWords.push({ word: pair.word, points, golden });
      const cx = (a.x + b.x + GRID.tileW) / 2;
      const cy = (a.y + b.y + GRID.tileH) / 2;
      this.particles.burst(cx, cy, golden ? ['#ffd94d', '#ff9d00', '#fff3b0'] : ['#7ee081', '#4dd8ff', '#ff6b9d'], golden ? 60 : 36, 320);
      this.fusion = { word: pair.word, points, golden, t: 0, dur: 1.0 };
      this.message = {
        text: golden ? `GOLDEN FUSION! ${pair.word}  +${points}` : `${pair.word}!  +${points}`,
        kind: 'good',
        t: 0,
      };
      this.sfx.fuse(golden);
      this.combo = Math.min(this.combo + 1, MAX_COMBO);
      if (this.fusedWords.length === this.round.pairs.length) this.finishRound();
    } else {
      a.shake = 0.45;
      b.shake = 0.45;
      this.shakeT = 0.45;
      this.timeLeft = Math.max(0, this.timeLeft - WRONG_PENALTY_SECONDS);
      this.combo = 1;
      this.message = { text: `${a.text} + ${b.text} is not a word — minus ${WRONG_PENALTY_SECONDS}s!`, kind: 'bad', t: 0 };
      this.sfx.wrong();
    }
  }

  finishRound() {
    this.roundBonus = Math.ceil(this.timeLeft) * 10;
    this.score += this.roundBonus;
    this.screen = SCREEN_ROUND_END;
    this.roundEndT = 0;
    this.sfx.roundClear();
  }

  nextRound() {
    this.roundIndex += 1;
    if (this.roundIndex >= ROUNDS.length) {
      this.screen = SCREEN_GAME_OVER;
      this.best = Math.max(this.best, this.score);
      this.sfx.gameOver();
      return;
    }
    this.dealRound();
    this.screen = SCREEN_PLAY;
  }

  update(dt) {
    this.particles.update(dt);
    if (this.fusion) {
      this.fusion.t += dt;
      if (this.fusion.t >= this.fusion.dur) this.fusion = null;
    }
    if (this.message.t < 99) this.message.t += dt;
    for (const tile of this.tiles) if (tile.shake > 0) tile.shake = Math.max(0, tile.shake - dt);
    if (this.shakeT > 0) this.shakeT = Math.max(0, this.shakeT - dt);
    if (this.screen === SCREEN_PLAY) {
      this.timeLeft -= dt;
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.screen = SCREEN_GAME_OVER;
        this.best = Math.max(this.best, this.score);
        this.sfx.gameOver();
      }
    } else if (this.screen === SCREEN_ROUND_END) {
      this.roundEndT += dt;
    }
  }

  tileAt(px, py) {
    for (let i = 0; i < this.tiles.length; i += 1) {
      const t = this.tiles[i];
      if (t.fused) continue;
      if (px >= t.x && px <= t.x + t.w && py >= t.y && py <= t.y + t.h) return i;
    }
    return -1;
  }

  /** For screenshots: fuse a whole pair instantly, without input. */
  fusePair(pairId) {
    const idx = this.tiles.map((t, i) => (t.pairId === pairId && !t.fused ? i : -1)).filter((i) => i >= 0);
    if (idx.length !== 2) return;
    this.selected = idx;
    this.tryFuse();
    // Keep the fusion banner visible for the shot.
    if (this.fusion) this.fusion.t = 0.25;
  }
}

export { COLORS };
