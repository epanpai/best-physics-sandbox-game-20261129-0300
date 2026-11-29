// Tumbleworks — part factories: each part is a small body of verlet points
// joined by sticks, ropes or springs. A part's points are what the player
// builds with, grabs, and knocks over.

import { makePoint, makeStick, makeBody } from './physics.js';
import { SNAP_DIST } from './config.js';

function registerPoint(world, p) {
  world.points.push(p);
  return p;
}

function registerStick(world, c) {
  world.sticks.push(c);
  return c;
}

// The nearest live point within SNAP_DIST of (x, y), for snapping a new
// beam end onto an existing joint so structures connect.
export function nearestPoint(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist ?? SNAP_DIST;
  for (const p of world.points) {
    if (p.dead) continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

function snapOrNew(world, x, y, r) {
  const near = nearestPoint(world, x, y);
  if (near) return near;
  return registerPoint(world, makePoint(x, y, { r }));
}

export function addBeam(world, x0, y0, x1, y1) {
  if (Math.hypot(x1 - x0, y1 - y0) < 24) return null;
  const body = makeBody(world, 'beam');
  const a = snapOrNew(world, x0, y0, 7);
  const b = snapOrNew(world, x1, y1, 7);
  a.body = body.id;
  b.body = body.id;
  body.points.push(a, b);
  body.sticks.push(registerStick(world, makeStick(a, b, { body: body.id })));
  body.len = Math.hypot(x1 - x0, y1 - y0);
  world.partsBuilt++;
  return body;
}

export function addPlank(world, x0, y0, x1, y1) {
  const len = Math.hypot(x1 - x0, y1 - y0);
  if (len < 30) return null;
  const w = 16; // half-thickness of the plank
  const ux = (x1 - x0) / len;
  const uy = (y1 - y0) / len;
  const nx = -uy * w;
  const ny = ux * w;
  const body = makeBody(world, 'plank');
  const pts = [
    snapOrNew(world, x0 + nx, y0 + ny, 7),
    snapOrNew(world, x1 + nx, y1 + ny, 7),
    snapOrNew(world, x1 - nx, y1 - ny, 7),
    snapOrNew(world, x0 - nx, y0 - ny, 7),
  ];
  for (const p of pts) { p.body = body.id; body.points.push(p); }
  const edges = [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2]];
  for (const [i, j] of edges) {
    body.sticks.push(registerStick(world, makeStick(pts[i], pts[j], { body: body.id })));
  }
  body.len = len;
  world.partsBuilt++;
  return body;
}

export function addBall(world, x, y) {
  const body = makeBody(world, 'ball');
  const p = registerPoint(world, makePoint(x, y, { r: 16, body: body.id, kind: 'ball' }));
  body.points.push(p);
  world.partsBuilt++;
  return body;
}

export function addWheel(world, x, y) {
  const body = makeBody(world, 'wheel');
  const p = registerPoint(world, makePoint(x, y, { r: 20, body: body.id, kind: 'wheel', wheel: true, motor: true }));
  body.points.push(p);
  body.motorPoint = p;
  world.partsBuilt++;
  return body;
}

export function addBalloon(world, x, y) {
  const body = makeBody(world, 'balloon');
  const p = registerPoint(world, makePoint(x, y, { r: 22, body: body.id, kind: 'balloon', balloon: true }));
  body.points.push(p);
  world.partsBuilt++;
  return body;
}

export function addRope(world, x0, y0, x1, y1) {
  const len = Math.hypot(x1 - x0, y1 - y0);
  if (len < 30) return null;
  const body = makeBody(world, 'rope');
  const a = snapOrNew(world, x0, y0, 6);
  const b = snapOrNew(world, x1, y1, 6);
  a.body = body.id;
  b.body = body.id;
  const links = Math.max(2, Math.round(len / 26));
  let prev = a;
  body.points.push(a);
  for (let i = 1; i < links; i++) {
    const t = i / links;
    const p = registerPoint(world, makePoint(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, { r: 4, body: body.id, kind: 'rope' }));
    body.points.push(p);
    body.sticks.push(registerStick(world, makeStick(prev, p, { type: 'rope', body: body.id })));
    prev = p;
  }
  body.sticks.push(registerStick(world, makeStick(prev, b, { type: 'rope', body: body.id })));
  body.points.push(b);
  world.partsBuilt++;
  return body;
}

export function addSpring(world, x0, y0, x1, y1) {
  const len = Math.hypot(x1 - x0, y1 - y0);
  if (len < 30) return null;
  const body = makeBody(world, 'spring');
  const a = snapOrNew(world, x0, y0, 7);
  const b = snapOrNew(world, x1, y1, 7);
  a.body = body.id;
  b.body = body.id;
  body.points.push(a, b);
  body.sticks.push(registerStick(world, makeStick(a, b, { type: 'spring', stiff: 0.9, body: body.id })));
  world.partsBuilt++;
  return body;
}

export function addAnchor(world, x, y) {
  const body = makeBody(world, 'anchor');
  const p = registerPoint(world, makePoint(x, y, { r: 9, fixed: true, body: body.id, kind: 'anchor' }));
  body.points.push(p);
  world.partsBuilt++;
  return body;
}

export function addBomb(world, x, y) {
  const body = makeBody(world, 'bomb');
  const p = registerPoint(world, makePoint(x, y, { r: 14, body: body.id, kind: 'bomb' }));
  body.points.push(p);
  body.bombPoint = p;
  world.partsBuilt++;
  return body;
}

// Remove a whole body (all its points and sticks) from the world.
export function removeBody(world, body) {
  if (!body || body.dead) return;
  body.dead = true;
  for (const p of body.points) p.dead = true;
  for (const c of body.sticks) c.dead = true;
  world.events.push({ type: 'poof', x: body.points[0]?.x ?? 0, y: body.points[0]?.y ?? 0 });
}
