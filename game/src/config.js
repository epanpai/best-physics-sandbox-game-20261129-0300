// Tumbleworks — constants: view size, palette, part catalogue and challenges.
// Every number here is the game's own tuning, written for this entry.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GRAVITY = 1500; // px / s^2, applied in the verlet step
export const STEP = 1 / 60;
export const ITERATIONS = 10; // constraint relaxation passes per step
export const GROUND_Y = 640;
export const SNAP_DIST = 26; // snap a new beam end onto a nearby point
export const MAX_DRAG_LEN = 280; // a dragged part may be at most this long
export const MAX_PARTS = 400;

export const PALETTE = {
  skyTop: '#7ec8f2',
  skyMid: '#bfe6f7',
  skyBot: '#eaf7ee',
  hillFar: '#9ccb8e',
  hillNear: '#7fb96f',
  ground: '#8a6b4a',
  groundTop: '#6fae4e',
  wood: '#b07a3e',
  woodDark: '#8a5a28',
  steel: '#7d8aa0',
  steelDark: '#55627a',
  rubber: '#e2543e',
  rubberDark: '#a83224',
  wheel: '#3a3f4a',
  wheelHub: '#f2c14e',
  balloon: '#ef5da8',
  balloonDark: '#c73e86',
  rope: '#d9c08a',
  spring: '#4ecdc4',
  anchor: '#5b6b7f',
  bomb: '#2b2f38',
  fuse: '#f2a541',
  star: '#ffd94d',
  ink: '#22303f',
  panel: 'rgba(20, 32, 46, 0.82)',
  panelEdge: 'rgba(255, 255, 255, 0.16)',
  accent: '#ffb03a',
  good: '#58c96b',
  bad: '#e2543e',
};

// The build toolbar, in order. key: hotkey, kind: part kind, cost: budget cost,
// drag: true when the part is placed by click-drag (a line), false for click.
export const TOOLS = [
  { key: '1', kind: 'beam', label: 'Beam', cost: 1, drag: true, hint: 'Drag to lay a beam' },
  { key: '2', kind: 'plank', label: 'Plank', cost: 2, drag: true, hint: 'Drag to lay a plank' },
  { key: '3', kind: 'ball', label: 'Ball', cost: 1, drag: false, hint: 'Click to drop a ball' },
  { key: '4', kind: 'wheel', label: 'Wheel', cost: 2, drag: false, hint: 'Click to place a wheel' },
  { key: '5', kind: 'balloon', label: 'Balloon', cost: 2, drag: false, hint: 'Click to float a balloon' },
  { key: '6', kind: 'rope', label: 'Rope', cost: 1, drag: true, hint: 'Drag to tie a rope' },
  { key: '7', kind: 'spring', label: 'Spring', cost: 2, drag: true, hint: 'Drag to add a spring' },
  { key: '8', kind: 'anchor', label: 'Anchor', cost: 1, drag: false, hint: 'Click to pin an anchor' },
  { key: '9', kind: 'bomb', label: 'Bomb', cost: 3, drag: false, hint: 'Click to plant a bomb' },
  { key: '0', kind: 'grab', label: 'Grab', cost: 0, drag: false, hint: 'Drag parts around' },
  { key: 'x', kind: 'erase', label: 'Erase', cost: 0, drag: false, hint: 'Click a part to remove' },
];

// The three challenges plus free play. budget: parts the player may spend.
export const MODES = {
  sandbox: {
    id: 'sandbox', name: 'Free Play', budget: Infinity,
    goal: 'Build anything. No budget, no timer — just tumble.',
  },
  tower: {
    id: 'tower', name: 'Reach the Star', budget: 18,
    goal: 'Build a tower tall enough to touch the golden star.',
    star: { x: 640, y: 200, r: 34 },
  },
  gap: {
    id: 'gap', name: 'Cross the Gap', budget: 12,
    goal: 'Build a vehicle and drive it across the chasm to the far side.',
    gap: { x0: 700, x1: 940 },
    farX: 1000,
  },
  knock: {
    id: 'knock', name: 'Knockdown Castle', budget: 8,
    goal: 'Topple the castle: flatten it below half its height.',
    castle: { x0: 900, x1: 1120, baseY: GROUND_Y, height: 260 },
  },
};

export const MODE_ORDER = ['sandbox', 'tower', 'gap', 'knock'];

// Clamp a dragged placement so no part is longer than MAX_DRAG_LEN: long
// beams would trivialise the tower challenge, and short parts build real
// trusses. Returns [x1, y1] on the same ray from (x0, y0).
export function clampDrag(x0, y0, x1, y1) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  if (len <= MAX_DRAG_LEN || len === 0) return [x1, y1];
  const s = MAX_DRAG_LEN / len;
  return [x0 + dx * s, y0 + dy * s];
}

