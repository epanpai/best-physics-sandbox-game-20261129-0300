// Tumbleworks — deterministic screenshot scenes for ?shot=.
// Each scene builds a fixed world, runs the physics a fixed number of
// steps, and leaves the game mid-action so the screenshot shows the game
// at its best: a tower reaching for the star, a castle mid-collapse, a
// vehicle mid-flight over the gap, and a busy free-play yard.

import { GROUND_Y } from './config.js';
import { makeWorld, setMode, spawnBurst } from './world.js';
import { stepWorld, explode } from './physics.js';
import { addBeam, addPlank, addBall, addWheel, addBalloon, addRope, addSpring, addAnchor } from './parts.js';

function runSteps(world, n) {
  for (let i = 0; i < n; i++) {
    world.events.length = 0;
    stepWorld(world, 1 / 60);
    world.time += 1 / 60;
  }
  world.events.length = 0;
}

export function stageShot(world, name, seed) {
  const fresh = makeWorld(seed);
  Object.assign(world, fresh);
  world.screen = 'playing';
  world.time = 0;

  if (name === 'tower') {
    // A proper truss tower: four stacked bays, each two uprights plus an
    // X-brace of two diagonals — a bay with only one diagonal is a
    // four-bar linkage and folds, the X makes it rigid. Every joint is
    // shared, and a little roof peak reaches up to touch the golden star.
    setMode(world, 'tower');
    const cx = 640;
    let y = GROUND_Y - 8;
    let half = 65;
    for (let level = 0; level < 4; level++) {
      const yTop = y - 100;
      const halfTop = half - 8;
      addBeam(world, cx - half, y, cx - halfTop, yTop);
      addBeam(world, cx + half, y, cx + halfTop, yTop);
      addBeam(world, cx - half, y, cx + halfTop, yTop);
      addBeam(world, cx + half, y, cx - halfTop, yTop);
      y = yTop;
      half = halfTop;
    }
    addBeam(world, cx - half, y, cx, y - 42);
    addBeam(world, cx + half, y, cx, y - 42);
    addBalloon(world, 420, 470);
    addBalloon(world, 880, 430);
    addBall(world, 790, GROUND_Y - 20);
    addWheel(world, 470, GROUND_Y - 22);
    world.score = 240;
    world.bestHeight = 8.9;
    world.tool = 'beam';
    world.message = 'Reach the Star — build a tower to touch the golden star!';
    world.messageT = 99;
    runSteps(world, 90);
    return;
  }

  if (name === 'collapse') {
    // The knockdown castle, hit by a bomb a moment ago: planks tumbling,
    // dust in the air, the flag ball falling.
    setMode(world, 'knock');
    addBall(world, 700, GROUND_Y - 120);
    addBall(world, 760, GROUND_Y - 200);
    addBall(world, 820, GROUND_Y - 90);
    runSteps(world, 40);
    // Blow the middle of the castle apart.
    const mid = world.bodies.find((b) => b.kind === 'plank' && b.points[0] && b.points[0].x > 950 && b.points[0].x < 1050);
    if (mid) {
      const p = mid.points[0];
      explode(world, p.x, p.y - 30, 190, 26);
      spawnBurst(world, p.x, p.y - 30, '#f2a541', 26);
      spawnBurst(world, p.x, p.y - 30, '#e2543e', 16);
      world.shake = 12;
    }
    addBall(world, 640, 300);
    world.score = 185;
    world.bestHeight = 3.2;
    world.tool = 'bomb';
    world.message = 'Knockdown Castle — flatten it below half its height!';
    world.messageT = 99;
    runSteps(world, 35);
    return;
  }

  if (name === 'vehicle') {
    // A beam-and-wheel buggy, motors on, caught mid-air over the chasm
    // with the far-side flag ahead. It starts already airborne with a
    // running-start velocity so the capture catches it mid-flight.
    setMode(world, 'gap');
    const bx = 820;
    const by = 470;
    addBeam(world, bx - 60, by, bx + 60, by);
    addBeam(world, bx - 60, by, bx - 30, by - 46);
    addBeam(world, bx + 60, by, bx + 30, by - 46);
    addBeam(world, bx - 30, by - 46, bx + 30, by - 46);
    const w1 = addWheel(world, bx - 48, by + 22);
    const w2 = addWheel(world, bx + 48, by + 22);
    addSpring(world, bx - 60, by, bx - 48, by + 22);
    addSpring(world, bx + 60, by, bx + 48, by + 22);
    for (const w of [w1, w2]) if (w && w.motorPoint) w.motorPoint.motorOn = true;
    world.motorAll = true;
    // A running start to the right and a touch of lift.
    for (const p of world.points) {
      if (!p.dead && !p.fixed) { p.px = p.x - 5; p.py = p.y + 2.5; }
    }
    world.score = 320;
    world.bestHeight = 2.6;
    world.tool = 'wheel';
    world.message = 'Cross the Gap — drive your vehicle to the far side!';
    world.messageT = 99;
    runSteps(world, 14);
    return;
  }

  if (name === 'sandbox') {
    // A busy free-play yard: a rope swing, a spring catapult, balloons
    // lifting a plank, balls rolling, a tower mid-build.
    setMode(world, 'sandbox');
    addAnchor(world, 300, 120);
    addRope(world, 300, 120, 300, 300);
    addBall(world, 300, 320);
    addAnchor(world, 900, 110);
    addRope(world, 900, 110, 980, 260);
    addBall(world, 980, 280);
    addBalloon(world, 620, 470);
    // The rope ends exactly on the plank's top-right corner, so the
    // balloon lifts that corner and the plank tilts up.
    addRope(world, 620, 470, 640, 524);
    addPlank(world, 500, 540, 640, 540);
    addSpring(world, 180, GROUND_Y - 40, 260, GROUND_Y - 140);
    addBall(world, 260, GROUND_Y - 170);
    addBeam(world, 1080, GROUND_Y - 10, 1080, GROUND_Y - 160);
    addBeam(world, 1080, GROUND_Y - 160, 1180, GROUND_Y - 160);
    addBeam(world, 1180, GROUND_Y - 160, 1180, GROUND_Y - 10);
    addBeam(world, 1080, GROUND_Y - 80, 1180, GROUND_Y - 80);
    addWheel(world, 420, GROUND_Y - 22);
    addBall(world, 760, GROUND_Y - 18);
    addBall(world, 800, GROUND_Y - 18);
    world.score = 410;
    world.bestHeight = 5.1;
    world.tool = 'rope';
    world.message = 'Free Play — build anything. No budget, no timer.';
    world.messageT = 99;
    runSteps(world, 80);
    return;
  }

  // Unknown shot name: plain free play.
  setMode(world, 'sandbox');
  runSteps(world, 30);
}
