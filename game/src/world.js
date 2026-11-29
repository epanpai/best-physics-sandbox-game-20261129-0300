// Tumbleworks — world state: points, sticks, ground segments, the active
// mode and its challenge, scoring, particles and the per-frame update that
// ties input, physics and goals together.

import { VIEW_W, VIEW_H, GROUND_Y, MODES, MAX_PARTS } from './config.js';
import { stepWorld, explode } from './physics.js';
import * as parts from './parts.js';
import { makeRng, range } from './random.js';

export function groundSegmentsFor(modeId) {
  const segs = [];
  if (modeId === 'gap') {
    segs.push({ x0: 0, y0: GROUND_Y, x1: 700, y1: GROUND_Y });
    segs.push({ x0: 940, y0: GROUND_Y, x1: VIEW_W, y1: GROUND_Y });
  } else {
    segs.push({ x0: 0, y0: GROUND_Y, x1: VIEW_W, y1: GROUND_Y });
  }
  return segs;
}

export function makeWorld(seed) {
  const world = {
    seed,
    rng: makeRng(seed),
    w: VIEW_W,
    h: VIEW_H,
    points: [],
    sticks: [],
    bodies: [],
    segments: groundSegmentsFor('sandbox'),
    particles: [],
    floats: [],
    events: [],
    screen: 'title', // title | playing | won
    time: 0,
    modeId: 'sandbox',
    partsBuilt: 0,
    partsSpent: 0,
    score: 0,
    bestHeight: 0, // highest point reached, in metres above the ground
    starTouch: 0, // seconds a point has touched the star
    won: false,
    winTime: 0,
    stars: 0,
    wind: 0,
    windTarget: 0,
    gravityFlip: false,
    paused: false,
    shake: 0,
    flash: 0,
    quake: 0,
    motorAll: false,
    message: '',
    messageT: 0,
    castle: null, // knockdown challenge: the castle bodies
    castleStartHeight: 0,
    challengeT: 0,
    tool: 'beam',
  };
  // Fixed ground decoration, seeded once so it never shifts between frames.
  const grng = makeRng(seed + 7);
  world.groundTufts = [];
  for (let i = 0; i < 90; i++) world.groundTufts.push(grng() * VIEW_W);
  world.groundPebbles = [];
  for (let i = 0; i < 40; i++) {
    world.groundPebbles.push({ x: grng() * VIEW_W, y: grng() * 56, w: 8 + grng() * 14 });
  }
  return world;
}

export function setMode(world, modeId) {
  const mode = MODES[modeId];
  world.modeId = modeId;
  world.points = [];
  world.sticks = [];
  world.bodies = [];
  world.particles = [];
  world.floats = [];
  world.events = [];
  world.segments = groundSegmentsFor(modeId);
  world.partsBuilt = 0;
  world.partsSpent = 0;
  world.score = 0;
  world.bestHeight = 0;
  world.starTouch = 0;
  world.won = false;
  world.winTime = 0;
  world.stars = 0;
  world.wind = 0;
  world.windTarget = 0;
  world.gravityFlip = false;
  world.challengeT = 0;
  world.castle = null;
  world.castleStartHeight = 0;
  world.screen = 'playing';
  world.message = mode.goal;
  world.messageT = 4;

  if (modeId === 'tower') {
    // A small starter platform so the first beam has somewhere to stand.
    parts.addPlank(world, 560, GROUND_Y - 4, 720, GROUND_Y - 4);
    world.partsSpent = 0; // the starter platform is free
  }
  if (modeId === 'knock') buildCastle(world);
  if (modeId === 'gap') {
    // A launch ramp on the near side and a flag on the far side.
    parts.addPlank(world, 620, GROUND_Y - 4, 700, GROUND_Y - 40);
    world.partsSpent = 0;
  }
}

function buildCastle(world) {
  const mode = MODES.knock;
  const bodies = [];
  const rng = makeRng(world.seed + 99);
  let y = GROUND_Y;
  const levels = 5;
  for (let lv = 0; lv < levels; lv++) {
    const count = 4 - Math.floor(lv / 2);
    const w = 150 - lv * 12;
    const x0 = mode.castle.x0 + (mode.castle.x1 - mode.castle.x0 - w) / 2;
    for (let i = 0; i < count; i++) {
      const bx = x0 + (i + 0.5) * (w / count);
      const b = parts.addPlank(world, bx - 16, y - 4, bx + 16, y - 4);
      if (b) bodies.push(b);
    }
    y -= 34;
    // A beam course between levels for a sturdier, prettier castle.
    if (lv < levels - 1) {
      const b = parts.addBeam(world, x0 + 8, y, x0 + w - 8, y);
      if (b) bodies.push(b);
    }
  }
  // A little flag on top.
  const top = parts.addBall(world, (mode.castle.x0 + mode.castle.x1) / 2, y - 20);
  if (top) bodies.push(top);
  world.castle = bodies;
  world.castleStartHeight = GROUND_Y - y;
  world.partsSpent = 0; // the castle is the target, not the player's budget
  void rng;
}

export function budgetLeft(world) {
  const mode = MODES[world.modeId];
  if (!Number.isFinite(mode.budget)) return Infinity;
  return Math.max(0, mode.budget - world.partsSpent);
}

export function canAfford(world, cost) {
  return budgetLeft(world) >= cost;
}

export function spendBudget(world, cost) {
  world.partsSpent += cost;
}

// Place a part of `kind` from (x0,y0) to (x1,y1). Returns the body or null.
export function placePart(world, kind, x0, y0, x1, y1) {
  if (world.bodies.filter((b) => !b.dead).length >= MAX_PARTS) return null;
  const before = world.partsBuilt;
  let body = null;
  if (kind === 'beam') body = parts.addBeam(world, x0, y0, x1, y1);
  else if (kind === 'plank') body = parts.addPlank(world, x0, y0, x1, y1);
  else if (kind === 'ball') body = parts.addBall(world, x0, y0);
  else if (kind === 'wheel') body = parts.addWheel(world, x0, y0);
  else if (kind === 'balloon') body = parts.addBalloon(world, x0, y0);
  else if (kind === 'rope') body = parts.addRope(world, x0, y0, x1, y1);
  else if (kind === 'spring') body = parts.addSpring(world, x0, y0, x1, y1);
  else if (kind === 'anchor') body = parts.addAnchor(world, x0, y0);
  else if (kind === 'bomb') body = parts.addBomb(world, x0, y0);
  if (body && world.partsBuilt > before) return body;
  return null;
}

export function detonate(world, body) {
  const p = body.bombPoint;
  if (!p || p.dead) return;
  explode(world, p.x, p.y, 190, 26);
  spawnBurst(world, p.x, p.y, '#f2a541', 26);
  spawnBurst(world, p.x, p.y, '#e2543e', 16);
  world.shake = 14;
  world.flash = 0.35;
  parts.removeBody(world, body);
  world.score += 5;
}

export function spawnBurst(world, x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = world.rng() * Math.PI * 2;
    const sp = range(world.rng, 60, 420);
    world.particles.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 120,
      life: range(world.rng, 0.4, 1.1),
      max: 1.1,
      size: range(world.rng, 2, 6),
      color,
    });
  }
}

export function addFloat(world, x, y, text, color) {
  world.floats.push({ x, y, text, color: color || '#ffffff', life: 0, max: 1.6 });
}

function prune(world) {
  world.points = world.points.filter((p) => !p.dead);
  world.sticks = world.sticks.filter((c) => !c.dead);
  world.bodies = world.bodies.filter((b) => !b.dead);
}

function updateParticles(world, dt) {
  for (const pt of world.particles) {
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 900 * dt;
    pt.vx *= 0.99;
  }
  world.particles = world.particles.filter((pt) => pt.life > 0);
  for (const f of world.floats) {
    f.life += dt;
    f.y -= 34 * dt;
  }
  world.floats = world.floats.filter((f) => f.life < f.max);
}

function highestPoint(world) {
  let top = GROUND_Y;
  for (const p of world.points) {
    if (p.dead || p.fixed) continue;
    if (p.y < top) top = p.y;
  }
  return top;
}

function checkGoals(world, dt) {
  if (world.won || world.screen !== 'playing') return;
  const mode = MODES[world.modeId];

  if (world.modeId === 'tower') {
    const star = mode.star;
    let touching = false;
    for (const p of world.points) {
      if (p.dead) continue;
      if (Math.hypot(p.x - star.x, p.y - star.y) < star.r + p.r) { touching = true; break; }
    }
    world.starTouch = touching ? world.starTouch + dt : 0;
    if (world.starTouch > 0.8) winChallenge(world, 3);
  }

  if (world.modeId === 'gap') {
    for (const p of world.points) {
      if (p.dead) continue;
      if (p.x > mode.farX && p.y > GROUND_Y - 60) { winChallenge(world, 3); break; }
    }
  }

  if (world.modeId === 'knock') {
    world.challengeT += dt;
    if (world.challengeT > 6) {
      let top = GROUND_Y;
      for (const b of world.castle || []) {
        if (b.dead) continue;
        for (const p of b.points) if (!p.dead && p.y < top) top = p.y;
      }
      const height = GROUND_Y - top;
      if (height < world.castleStartHeight * 0.5) {
        winChallenge(world, world.partsSpent <= 4 ? 3 : world.partsSpent <= 6 ? 2 : 1);
      }
    }
  }
}

function winChallenge(world, stars) {
  world.won = true;
  world.stars = stars;
  world.winTime = world.time;
  world.screen = 'won';
  world.score += 100 * stars;
  addFloat(world, VIEW_W / 2, 300, '★'.repeat(stars), '#ffd94d');
  world.events.push({ type: 'win' });
}

export function update(world, dt, audio) {
  world.time += dt;
  if (world.messageT > 0) world.messageT -= dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 30);
  if (world.flash > 0) world.flash = Math.max(0, world.flash - dt);
  if (world.quake > 0) {
    world.quake -= dt;
    for (const p of world.points) {
      if (p.dead || p.fixed) continue;
      p.px -= (world.rng() - 0.5) * 14;
    }
  }
  // Wind eases toward its target so gusts feel smooth.
  world.wind += (world.windTarget - world.wind) * Math.min(1, dt * 2);

  if (!world.paused && world.screen !== 'title') {
    stepWorld(world, dt);
    // Highest point reached, in metres (50 px = 1 m).
    const top = highestPoint(world);
    const h = Math.max(0, (GROUND_Y - top) / 50);
    if (h > world.bestHeight) world.bestHeight = h;
    checkGoals(world, dt);
  }

  // Drain the physics events into sound and particles.
  let thuds = 0;
  for (const ev of world.events) {
    if (ev.type === 'thud' && audio) { if (thuds < 3) audio.thud(ev.strength); thuds++; }
    else if (ev.type === 'pop' && audio) audio.pop();
    else if (ev.type === 'boom' && audio) { audio.boom(); spawnBurst(world, ev.x, ev.y, '#ffb03a', 30); }
    else if (ev.type === 'win' && audio) audio.win();
    else if (ev.type === 'poof') spawnBurst(world, ev.x, ev.y, '#b9c4d0', 8);
  }
  world.events.length = 0;

  updateParticles(world, dt);
  prune(world);
}
