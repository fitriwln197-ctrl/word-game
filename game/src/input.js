// Input: mouse clicks and keyboard, both mapped to the same game actions.
import { SCREEN_GAME_OVER, SCREEN_PLAY, SCREEN_ROUND_END, SCREEN_TITLE } from './state.js';

export function bindInput(canvas, game) {
  // The canvas is drawn in a 1280x720 logical space, so map the click into that space.
  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }

  canvas.addEventListener('pointerdown', (event) => {
    const p = canvasPoint(event);
    if (game.screen === SCREEN_TITLE) {
      game.startGame();
    } else if (game.screen === SCREEN_PLAY) {
      const index = game.tileAt(p.x, p.y);
      if (index >= 0) game.selectTile(index);
    } else if (game.screen === SCREEN_ROUND_END) {
      game.nextRound();
    } else if (game.screen === SCREEN_GAME_OVER) {
      game.screen = SCREEN_TITLE;
    }
  });

  window.addEventListener('keydown', (event) => {
    if (event.key >= '1' && event.key <= '8') {
      if (game.screen === SCREEN_PLAY) game.selectTile(Number(event.key) - 1);
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (game.screen === SCREEN_TITLE) game.startGame();
      else if (game.screen === SCREEN_ROUND_END) game.nextRound();
      else if (game.screen === SCREEN_GAME_OVER) game.screen = SCREEN_TITLE;
      return;
    }
    if (event.key === 'r' || event.key === 'R') {
      if (game.screen === SCREEN_PLAY || game.screen === SCREEN_GAME_OVER) {
        game.reset(game.seed);
        game.screen = SCREEN_PLAY;
      }
      return;
    }
    if (event.key === 'm' || event.key === 'M') game.sfx.toggleMute();
  });
}
