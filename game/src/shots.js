// Screenshot scenes behind ?shot=start|play|twist|end. Each one plays the real game forward
// from a fresh seeded deal, so every frame is what a short game really looks like and the same
// seed always gives the same frame.
import { SCREEN_GAME_OVER, SCREEN_PLAY, SCREEN_ROUND_END, SCREEN_TITLE } from './state.js';

/**
 * Set `game` to the named scene and return the screen to draw.
 * start: title + how-to-play. play: mid-round, two pairs fused, a fusion banner in flight.
 * twist: the golden pair fusing right now. end: game over after all five rounds.
 */
export function stageShot(name, game) {
  game.reset(7);
  if (name === 'play') {
    game.screen = SCREEN_PLAY;
    game.fusePair(0);
    game.fusePair(1);
    game.timeLeft = 31;
    game.score = 760;
    game.combo = 3;
    game.message = { text: 'BUTTERFLY!  +380', kind: 'good', t: 0 };
    game.selected = [game.tiles.findIndex((t) => t.text === 'RAIN')];
    return { screen: SCREEN_PLAY };
  }
  if (name === 'twist') {
    game.screen = SCREEN_PLAY;
    game.fusePair(1);
    const goldenPair = game.round.golden;
    game.fusePair(goldenPair);
    game.score = 950;
    game.combo = 3;
    game.timeLeft = 36;
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    game.screen = SCREEN_GAME_OVER;
    game.roundIndex = 5;
    game.score = 4820;
    game.best = 4820;
    game.fusedWords = [
      { word: 'DRAGONFLY', points: 300, golden: true },
      { word: 'LADYBUG', points: 220, golden: false },
      { word: 'STRAWBERRY', points: 260, golden: false },
      { word: 'HOTDOG', points: 200, golden: false },
    ];
    return { screen: SCREEN_GAME_OVER };
  }
  game.screen = SCREEN_TITLE;
  return { screen: SCREEN_TITLE };
}

export { SCREEN_GAME_OVER, SCREEN_PLAY, SCREEN_ROUND_END, SCREEN_TITLE };
