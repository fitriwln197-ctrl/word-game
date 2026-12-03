// The word list: five rounds of whole-word fusion. Each round deals eight tiles that form
// exactly four real compound words — no tile fuses with the wrong partner (checked by hand),
// so every wrong pick is the player's mistake, never the list's. One pair per round is golden
// (double points) and is marked with a star on both its tiles.
export const ROUNDS = [
  {
    name: 'Round 1 — Warm-up',
    golden: 0,
    pairs: [
      { a: 'SUN', b: 'FLOWER', word: 'SUNFLOWER' },
      { a: 'BUTTER', b: 'FLY', word: 'BUTTERFLY' },
      { a: 'RAIN', b: 'BOW', word: 'RAINBOW' },
      { a: 'FOOT', b: 'BALL', word: 'FOOTBALL' },
    ],
  },
  {
    name: 'Round 2 — Daydream',
    golden: 2,
    pairs: [
      { a: 'STAR', b: 'FISH', word: 'STARFISH' },
      { a: 'DAY', b: 'DREAM', word: 'DAYDREAM' },
      { a: 'HONEY', b: 'COMB', word: 'HONEYCOMB' },
      { a: 'POP', b: 'CORN', word: 'POPCORN' },
    ],
  },
  {
    name: 'Round 3 — Around the house',
    golden: 2,
    pairs: [
      { a: 'BOOK', b: 'CASE', word: 'BOOKCASE' },
      { a: 'BLACK', b: 'BOARD', word: 'BLACKBOARD' },
      { a: 'TOOTH', b: 'BRUSH', word: 'TOOTHBRUSH' },
      { a: 'CUP', b: 'CAKE', word: 'CUPCAKE' },
    ],
  },
  {
    name: 'Round 4 — Seaside',
    golden: 1,
    pairs: [
      { a: 'WATER', b: 'MELON', word: 'WATERMELON' },
      { a: 'PAN', b: 'CAKE', word: 'PANCAKE' },
      { a: 'SUN', b: 'SET', word: 'SUNSET' },
      { a: 'SEA', b: 'SHELL', word: 'SEASHELL' },
    ],
  },
  {
    name: 'Round 5 — Grand fusion',
    golden: 0,
    pairs: [
      { a: 'DRAGON', b: 'FLY', word: 'DRAGONFLY' },
      { a: 'LADY', b: 'BUG', word: 'LADYBUG' },
      { a: 'STRAW', b: 'BERRY', word: 'STRAWBERRY' },
      { a: 'HOT', b: 'DOG', word: 'HOTDOG' },
    ],
  },
];
