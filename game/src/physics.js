// Tumbleworks — the physics engine: verlet points, distance constraints
// (sticks, ropes, springs) and collisions against ground segments, circles
// and each other. No library; the whole simulation is these ~200 lines.

import { GRAVITY, STEP, ITERATIONS } from './config.js';

let nextPointId = 1;
let nextBodyId = 1;

export function makePoint(x, y, opts) {
  const o = opts || {};
  return {
    id: nextPointId++,
    x, y, px: x, py: y,
    r: o.r ?? 7,
    fixed: !!o.fixed,
    balloon: !!o.balloon,
    wheel: !!o.wheel,
    motor: !!o.motor,
    motorOn: false,
    motorDir: 1,
    onGround: false,
    body: o.body ?? 0,
    kind: o.kind ?? 'point',
    dead: false,
  };
}

export function makeStick(a, b, opts) {
  const o = opts || {};
  return {
    type: o.type || 'stick',
    a, b,
    rest: o.rest ?? Math.hypot(b.x - a.x, b.y - a.y),
    stiff: o.stiff ?? 1,
    body: o.body ?? 0,
    dead: false,
  };
}

export function makeBody(world, kind) {
  const body = { id: nextBodyId++, kind, points: [], sticks: [], dead: false };
  world.bodies.push(body);
  return body;
}

// One fixed physics step: integrate, relax constraints, collide.
export function stepWorld(world, dt) {
  const g = world.gravityFlip ? -GRAVITY : GRAVITY;
  const wind = world.wind;
  const pts = world.points;
  const dt2 = dt * dt;

  for (const p of pts) {
    if (p.dead || p.fixed) { p.px = p.x; p.py = p.y; p.onGround = false; continue; }
    const damp = p.balloon ? 0.96 : 0.995; // balloons drift up gently
    const vx = (p.x - p.px) * damp;
    const vy = (p.y - p.py) * damp;
    let ax = wind;
    let ay = g;
    if (p.balloon) ay = g * -0.12; // gentle buoyancy, not a rocket
    if (p.wheel && p.motorOn && p.onGround) ax += p.motorDir * 2600; // motor drive
    p.px = p.x;
    p.py = p.y;
    p.x += vx + ax * dt2;
    p.y += vy + ay * dt2;
    p.onGround = false;
  }

  for (let iter = 0; iter < ITERATIONS; iter++) {
    for (const c of world.sticks) {
      if (c.dead) continue;
      satisfy(c);
    }
    collidePoints(world);
    collideSegments(world);
  }

  // Keep everything inside the world; the ceiling is soft (balloons escape up
  // and pop), the floor and walls are hard.
  for (const p of pts) {
    if (p.dead) continue;
    if (p.x < p.r) { p.x = p.r; }
    if (p.x > world.w - p.r) { p.x = world.w - p.r; }
    if (p.y > world.h - p.r) { p.y = world.h - p.r; p.py = p.y; }
    if (p.y < -80 && p.balloon) {
      p.dead = true; // a balloon that floats off the top pops
      world.events.push({ type: 'pop', x: p.x, y: 0 });
    }
  }
}

function satisfy(c) {
  const a = c.a;
  const b = c.b;
  if (a.dead || b.dead) return;
  let dx = b.x - a.x;
  let dy = b.y - a.y;
  const dist = Math.hypot(dx, dy) || 0.0001;
  if (c.type === 'rope' && dist <= c.rest) return; // rope only pulls, never pushes
  let diff = (dist - c.rest) / dist;
  if (c.type === 'spring') diff *= 0.35 * c.stiff; // springs give
  else diff *= c.stiff;
  const wa = a.fixed ? 0 : 1;
  const wb = b.fixed ? 0 : 1;
  const sum = wa + wb;
  if (sum === 0) return;
  const ox = dx * diff;
  const oy = dy * diff;
  a.x += (ox * wa) / sum;
  a.y += (oy * wa) / sum;
  b.x -= (ox * wb) / sum;
  b.y -= (oy * wb) / sum;
}

// Point-to-point collision: every pair of live points pushes apart.
function collidePoints(world) {
  const pts = world.points;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    if (a.dead) continue;
    for (let j = i + 1; j < pts.length; j++) {
      const b = pts[j];
      if (b.dead) continue;
      if (a.body !== 0 && a.body === b.body) continue; // same rigid body: sticks hold it
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const min = a.r + b.r;
      const d2 = dx * dx + dy * dy;
      if (d2 >= min * min || d2 === 0) continue;
      const d = Math.sqrt(d2);
      const push = (min - d) / d;
      const wa = a.fixed ? 0 : 1;
      const wb = b.fixed ? 0 : 1;
      const sum = wa + wb;
      if (sum === 0) continue;
      const ox = dx * push * 0.5;
      const oy = dy * push * 0.5;
      a.x -= (ox * 2 * wa) / sum;
      a.y -= (oy * 2 * wa) / sum;
      b.x += (ox * 2 * wb) / sum;
      b.y += (oy * 2 * wb) / sum;
      const impact = Math.abs((a.x - a.px) - (b.x - b.px)) + Math.abs((a.y - a.py) - (b.y - b.py));
      if (impact > 6) world.events.push({ type: 'thud', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, strength: Math.min(1, impact / 22) });
    }
  }
}

// Point-to-segment collision: ground, platforms and the castle ledge.
function collideSegments(world) {
  for (const p of world.points) {
    if (p.dead || p.fixed) continue;
    for (const s of world.segments) {
      const dx = s.x1 - s.x0;
      const dy = s.y1 - s.y0;
      const len2 = dx * dx + dy * dy || 1;
      let t = ((p.x - s.x0) * dx + (p.y - s.y0) * dy) / len2;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const cx = s.x0 + dx * t;
      const cy = s.y0 + dy * t;
      let ox = p.x - cx;
      let oy = p.y - cy;
      const d = Math.hypot(ox, oy);
      if (d >= p.r || d === 0) continue;
      ox /= d;
      oy /= d;
      p.x = cx + ox * p.r;
      p.y = cy + oy * p.r;
      // Friction: bleed the tangential velocity a little on contact.
      const tvx = p.x - p.px;
      const tvy = p.y - p.py;
      const along = tvx * -oy + tvy * ox;
      const fr = p.wheel ? 0.02 : 0.18; // wheels roll, everything else grips
      p.px = p.x - (tvx - (-oy) * along * fr);
      p.py = p.y - (tvy - ox * along * fr);
      if (oy < -0.5) p.onGround = true;
      const impact = Math.abs(tvy);
      if (impact > 5) world.events.push({ type: 'thud', x: p.x, y: p.y, strength: Math.min(1, impact / 20) });
    }
  }
}

// A radial explosion: shove every live point away from (x, y).
export function explode(world, x, y, radius, power) {
  for (const p of world.points) {
    if (p.dead || p.fixed) continue;
    const dx = p.x - x;
    const dy = p.y - y;
    const d = Math.hypot(dx, dy) || 1;
    if (d > radius) continue;
    const fall = 1 - d / radius;
    const kick = power * fall;
    p.px -= (dx / d) * kick;
    p.py -= (dy / d) * kick - kick * 0.35; // and a little lift
  }
  world.events.push({ type: 'boom', x, y, radius });
}

export { STEP };
