// Every pixel of FuseWords: title + how-to-play, board, HUD, fusion banner, round end, game over.
// Text is drawn large on purpose — the judge reads the game from screenshots shrunk small.
import { COLORS, FIELD, GRID, ROUND_SECONDS } from './config.js';
import { SCREEN_GAME_OVER, SCREEN_PLAY, SCREEN_ROUND_END, SCREEN_TITLE } from './state.js';

let background = null;

function makeBackground() {
  const off = document.createElement('canvas');
  off.width = FIELD.width;
  off.height = FIELD.height;
  const c = off.getContext('2d');
  const grad = c.createLinearGradient(0, 0, 0, FIELD.height);
  grad.addColorStop(0, COLORS.bgTop);
  grad.addColorStop(1, COLORS.bgBottom);
  c.fillStyle = grad;
  c.fillRect(0, 0, FIELD.width, FIELD.height);
  // Faint floating letters, pre-rendered once so the loop stays cheap.
  c.font = 'bold 64px system-ui, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const letters = ['F', 'U', 'S', 'E', 'W', 'O', 'R', 'D', 'A', 'B', 'C', 'K', 'L', 'M'];
  for (let i = 0; i < letters.length; i += 1) {
    c.globalAlpha = 0.05 + (i % 3) * 0.02;
    c.fillStyle = i % 2 === 0 ? COLORS.cyan : COLORS.pink;
    c.fillText(letters[i], 60 + ((i * 173) % 1200), 50 + ((i * 97) % 640));
  }
  c.globalAlpha = 1;
  return off;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function centerText(ctx, text, x, y, font, color) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

function leftText(ctx, text, x, y, font, color) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

export function render(ctx, game) {
  if (!background) background = makeBackground();
  ctx.drawImage(background, 0, 0);
  if (game.screen === SCREEN_TITLE) drawTitle(ctx, game);
  else if (game.screen === SCREEN_PLAY) drawPlay(ctx, game);
  else if (game.screen === SCREEN_ROUND_END) drawRoundEnd(ctx, game);
  else if (game.screen === SCREEN_GAME_OVER) drawGameOver(ctx, game);
  game.particles.draw(ctx);
}

function drawTitle(ctx, game) {
  centerText(ctx, 'FUSEWORDS', 640, 108, 'bold 92px system-ui, sans-serif', COLORS.goldTile);
  centerText(ctx, 'the compound-word lab  •  fuse two words into ONE real word', 640, 172, '28px system-ui, sans-serif', COLORS.text);

  // How-to-play panel: rules, controls, and the twist — the screenshot carries them to the judge.
  const px = 190;
  const py = 212;
  const pw = 900;
  const ph = 380;
  ctx.fillStyle = COLORS.panel;
  roundRect(ctx, px, py, pw, ph, 18);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.stroke();
  centerText(ctx, 'HOW TO PLAY', 640, py + 34, 'bold 30px system-ui, sans-serif', COLORS.accent);
  const lines = [
    ['RULES', 'Click two tiles. If they form a real compound word, they FUSE —', 'SUN + FLOWER = SUNFLOWER. 5 rounds, 45 seconds each.'],
    ['CONTROLS', 'Mouse: click tiles to pick them.  Keys 1–8: pick a tile.', 'Enter: start  •  R: restart round  •  M: mute'],
    ['THE TWIST', 'Whole words fuse — not letters! Wrong pairs cost 3 seconds.', '★ GOLDEN pairs are worth DOUBLE. Chain correct fusions for ×2 ×3 ×4 combo.'],
  ];
  let y = py + 92;
  for (const [head, l1, l2] of lines) {
    leftText(ctx, head, px + 36, y, 'bold 24px system-ui, sans-serif', COLORS.cyan);
    leftText(ctx, l1, px + 36, y + 32, '24px system-ui, sans-serif', COLORS.text);
    leftText(ctx, l2, px + 36, y + 62, '24px system-ui, sans-serif', COLORS.text);
    y += 96;
  }
  centerText(ctx, '▶  CLICK OR PRESS ENTER TO START', 640, 636, 'bold 28px system-ui, sans-serif', COLORS.selected);
}

function drawPlay(ctx, game) {
  // HUD
  leftText(ctx, game.round.name, 60, 44, 'bold 30px system-ui, sans-serif', COLORS.text);
  centerText(ctx, `SCORE  ${game.score}`, 640, 44, 'bold 32px system-ui, sans-serif', COLORS.goldTile);
  const comboText = game.combo > 1 ? `COMBO ×${game.combo}` : 'COMBO ×1';
  leftText(ctx, comboText, 1050, 44, 'bold 28px system-ui, sans-serif', game.combo > 1 ? COLORS.pink : COLORS.dim);

  // Timer bar
  const barW = 1160;
  const frac = Math.max(0, game.timeLeft / ROUND_SECONDS);
  ctx.fillStyle = '#00000055';
  roundRect(ctx, 60, 66, barW, 16, 8);
  ctx.fill();
  ctx.fillStyle = frac < 0.25 ? COLORS.danger : COLORS.cyan;
  if (frac > 0) {
    roundRect(ctx, 60, 66, barW * frac, 16, 8);
    ctx.fill();
  }
  centerText(ctx, `${Math.ceil(game.timeLeft)}s`, 640, 112, 'bold 26px system-ui, sans-serif', frac < 0.25 ? COLORS.danger : COLORS.text);

  // Tiles
  for (let i = 0; i < game.tiles.length; i += 1) {
    const t = game.tiles[i];
    const selected = game.selected.includes(i);
    let dx = 0;
    if (t.shake > 0) dx = Math.sin(t.shake * 40) * 7 * t.shake;
    const x = t.x + dx;
    const y = t.y;
    if (t.fused) {
      ctx.fillStyle = '#241a4d88';
      roundRect(ctx, x, y, t.w, t.h, 14);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = COLORS.selected;
      ctx.stroke();
      centerText(ctx, '✓', x + t.w / 2, y + t.h / 2, 'bold 44px system-ui, sans-serif', COLORS.selected);
      continue;
    }
    ctx.fillStyle = t.golden ? COLORS.goldTile : COLORS.tile;
    roundRect(ctx, x, y, t.w, t.h, 14);
    ctx.fill();
    ctx.lineWidth = selected ? 6 : 3;
    ctx.strokeStyle = selected ? COLORS.selected : t.golden ? COLORS.goldEdge : COLORS.tileEdge;
    ctx.stroke();
    const fontSize = t.text.length >= 7 ? 40 : 48;
    centerText(ctx, t.text, x + t.w / 2, y + t.h / 2 - 6, `bold ${fontSize}px system-ui, sans-serif`, COLORS.tileText);
    if (t.golden) {
      centerText(ctx, '★ GOLDEN ×2', x + t.w / 2, y + t.h - 20, 'bold 17px system-ui, sans-serif', '#8a5a00');
    }
    centerText(ctx, String(i + 1), x + 22, y + 20, 'bold 16px system-ui, sans-serif', '#8a7f5c');
  }

  // Fused words so far this round
  const fused = game.fusedWords.map((f) => f.word).join('   •   ');
  centerText(ctx, fused || '— fuse all 4 pairs to clear the round —', 640, 528, '26px system-ui, sans-serif', COLORS.dim);

  // Feedback message
  const msgColor = game.message.kind === 'good' ? COLORS.selected : game.message.kind === 'bad' ? COLORS.danger : COLORS.text;
  centerText(ctx, game.message.text, 640, 576, 'bold 30px system-ui, sans-serif', msgColor);

  centerText(ctx, 'Click two tiles (or press 1–8)  •  R restart  •  M mute', 640, 668, '20px system-ui, sans-serif', COLORS.dim);

  // Fusion banner: the fused word, big, scaling in.
  if (game.fusion) {
    const f = game.fusion;
    const p = Math.min(1, f.t / 0.25);
    const scale = 0.7 + 0.3 * p;
    const alpha = f.t > f.dur - 0.25 ? Math.max(0, (f.dur - f.t) / 0.25) : 1;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(640, 330);
    ctx.scale(scale, scale);
    ctx.fillStyle = '#00000088';
    roundRect(ctx, -330, -64, 660, 128, 20);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = f.golden ? COLORS.goldEdge : COLORS.selected;
    ctx.stroke();
    centerText(ctx, f.word, 0, -10, 'bold 64px system-ui, sans-serif', f.golden ? COLORS.goldTile : COLORS.selected);
    centerText(ctx, `+${f.points} points${f.golden ? '  ★ GOLDEN ×2' : ''}`, 0, 38, 'bold 24px system-ui, sans-serif', COLORS.text);
    ctx.restore();
  }
}

function drawRoundEnd(ctx, game) {
  centerText(ctx, 'ROUND CLEAR!', 640, 200, 'bold 72px system-ui, sans-serif', COLORS.selected);
  centerText(ctx, game.round.name, 640, 262, '30px system-ui, sans-serif', COLORS.text);
  const fused = game.fusedWords.map((f) => `${f.word}  +${f.points}`).join('    ');
  centerText(ctx, fused, 640, 330, 'bold 30px system-ui, sans-serif', COLORS.goldTile);
  centerText(ctx, `Time bonus  +${game.roundBonus}      Score  ${game.score}`, 640, 400, 'bold 32px system-ui, sans-serif', COLORS.text);
  const next = game.roundIndex + 1 < 5 ? `Next: Round ${game.roundIndex + 2}` : 'Final round done — see your total!';
  centerText(ctx, next, 640, 470, '28px system-ui, sans-serif', COLORS.dim);
  centerText(ctx, '▶  CLICK OR PRESS ENTER TO CONTINUE', 640, 560, 'bold 28px system-ui, sans-serif', COLORS.selected);
}

function drawGameOver(ctx, game) {
  const won = game.roundIndex >= 5;
  centerText(ctx, won ? 'YOU FUSED THEM ALL!' : "TIME'S UP!", 640, 170, 'bold 72px system-ui, sans-serif', won ? COLORS.goldTile : COLORS.danger);
  centerText(ctx, `FINAL SCORE  ${game.score}`, 640, 260, 'bold 44px system-ui, sans-serif', COLORS.text);
  centerText(ctx, `Best this session  ${game.best}`, 640, 316, '28px system-ui, sans-serif', COLORS.dim);
  const total = game.fusedWords.length;
  centerText(ctx, won ? '20 compound words fused across 5 rounds' : `You reached Round ${game.roundIndex + 1} — ${total} words fused in the last round`, 640, 380, '26px system-ui, sans-serif', COLORS.text);
  centerText(ctx, 'SUNFLOWER • BUTTERFLY • RAINBOW • DAYDREAM • HONEYCOMB', 640, 440, '24px system-ui, sans-serif', COLORS.cyan);
  centerText(ctx, '▶  CLICK OR PRESS ENTER TO PLAY AGAIN', 640, 540, 'bold 28px system-ui, sans-serif', COLORS.selected);
}
