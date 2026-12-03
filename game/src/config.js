// FuseWords: every number the game tunes in one place.
export const FIELD = { width: 1280, height: 720 };
export const STEP = 1 / 60;

export const ROUND_SECONDS = 45;
export const WRONG_PENALTY_SECONDS = 3;
export const MAX_COMBO = 4;

export const COLORS = {
  bgTop: '#1d1140',
  bgBottom: '#0b0620',
  panel: '#241a4d',
  panelEdge: '#4b3a8f',
  tile: '#f5efe0',
  tileEdge: '#c9b98a',
  tileText: '#241a4d',
  goldTile: '#ffd94d',
  goldEdge: '#ff9d00',
  selected: '#7ee081',
  accent: '#ff9d00',
  pink: '#ff6b9d',
  cyan: '#4dd8ff',
  text: '#f5efe0',
  dim: '#b9aede',
  danger: '#ff5a5a',
};

// Tile grid: 4 columns x 2 rows, centred on the board.
export const GRID = { cols: 4, rows: 2, tileW: 250, tileH: 110, gapX: 36, gapY: 34, top: 240 };
