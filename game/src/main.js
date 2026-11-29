// Tumbleworks — entry point: canvas setup, fixed-step loop, screens, and
// the ?shot= path that stages a screenshot scene and reports ready.
// Mouse: toolbar and top bar first, then the playfield — a drag with a
// line tool places a part, a click with a dot tool drops one, Grab drags
// points, Erase removes a body, and clicking a bomb blows it up.

import { VIEW_W, VIEW_H, STEP, TOOLS, MODES, MODE_ORDER, clampDrag } from './config.js';
import { makeWorld, setMode, placePart, detonate, budgetLeft, canAfford, spendBudget, update } from './world.js';
import { makeInput } from './input.js';
import { makeAudio } from './audio.js';
import { render, uiHit } from './render.js';
import { stageShot } from './shots.js';
import { nearestPoint, removeBody } from './parts.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = VIEW_W * dpr;
  canvas.height = VIEW_H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 7) || 7;
const shot = params.get('shot');

const world = makeWorld(seed);
const input = makeInput(canvas);
const audio = makeAudio();

let shotStaged = false;
if (shot) {
  stageShot(world, shot, seed);
  shotStaged = true;
  // A staged shot is one frozen, deterministic frame: run it once more
  // through the renderer and announce readiness for the screenshot.
  render(ctx, world, input);
  window.__shotReady = true;
  window.__game = { world };
} else {
  setMode(world, 'sandbox');
  world.screen = 'title';
}

function bodyAt(x, y) {
  let best = null;
  let bestD = 30;
  for (const b of world.bodies) {
    if (b.dead) continue;
    for (const p of b.points) {
      if (p.dead) continue;
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD + p.r) { bestD = d - p.r; best = b; }
    }
  }
  return best;
}

function toggleMotors() {
  world.motorAll = !world.motorAll;
  for (const p of world.points) {
    if (p.wheel && p.motor) p.motorOn = world.motorAll;
  }
  world.message = world.motorAll ? 'Motors ON — wheels drive!' : 'Motors OFF';
  world.messageT = 2;
  audio.click();
}

function doAction(name) {
  if (name === 'pause') {
    world.paused = !world.paused;
    world.message = world.paused ? 'Paused — press P to resume' : 'Resumed';
    world.messageT = 2;
    audio.click();
  } else if (name === 'mute') {
    const m = audio.toggleMute();
    world.message = m ? 'Sound off' : 'Sound on';
    world.messageT = 2;
  } else if (name === 'clear') {
    setMode(world, world.modeId);
    world.message = 'Cleared — fresh ground';
    world.messageT = 2;
    audio.erase();
  } else if (name === 'quake') {
    world.quake = 0.8;
    world.shake = 10;
    audio.boom();
  }
}

function handleClick(x, y) {
  if (world.screen === 'title') {
    audio.unlock();
    audio.click();
    world.screen = 'playing';
    world.message = MODES[world.modeId].goal;
    world.messageT = 4;
    return;
  }
  if (world.screen === 'won') {
    if (input.wasPressed('enter')) return;
    setMode(world, 'sandbox');
    return;
  }
  const hit = uiHit(x, y);
  if (hit) {
    if (hit.type === 'tool') {
      world.tool = hit.kind;
      audio.click();
    } else if (hit.type === 'mode') {
      setMode(world, hit.id);
      audio.click();
    } else if (hit.type === 'action') {
      doAction(hit.name);
    }
    return;
  }
  if (y < 46 || y > 648) return; // outside the playfield

  const tool = TOOLS.find((t) => t.kind === world.tool);
  if (!tool) return;

  if (tool.kind === 'grab') {
    const p = nearestPoint(world, x, y, 40);
    if (p && !p.fixed) input.grabbed = p;
    return;
  }
  if (tool.kind === 'erase') {
    const b = bodyAt(x, y);
    if (b) {
      removeBody(world, b);
      audio.erase();
    }
    return;
  }
  if (!tool.drag) {
    // Click-to-place part: a bomb click on an existing bomb detonates it.
    if (tool.kind === 'bomb') {
      const b = bodyAt(x, y);
      if (b && b.kind === 'bomb') {
        detonate(world, b);
        audio.boom();
        return;
      }
    }
    if (!canAfford(world, tool.cost)) {
      world.message = 'Out of budget for this challenge!';
      world.messageT = 2;
      return;
    }
    const body = placePart(world, tool.kind, x, y, x, y);
    if (body) {
      spendBudget(world, tool.cost);
      audio.place();
    }
  }
}

function handleDragEnd(d) {
  if (world.screen !== 'playing') return;
  if (d.y0 < 46 || d.y0 > 648 || d.y < 46 || d.y > 648) return;
  const tool = TOOLS.find((t) => t.kind === world.tool);
  if (!tool || !tool.drag) return;
  if (Math.hypot(d.x - d.x0, d.y - d.y0) < 20) return;
  if (!canAfford(world, tool.cost)) {
    world.message = 'Out of budget for this challenge!';
    world.messageT = 2;
    return;
  }
  const [cx1, cy1] = clampDrag(d.x0, d.y0, d.x, d.y);
  const body = placePart(world, tool.kind, d.x0, d.y0, cx1, cy1);
  if (body) {
    spendBudget(world, tool.cost);
    audio.place();
  }
}

function handleKeys() {
  for (const t of TOOLS) {
    if (input.wasPressed(t.key)) {
      world.tool = t.kind;
      audio.click();
    }
  }
  if (input.wasPressed('g')) toggleMotors();
  if (input.wasPressed('p')) doAction('pause');
  if (input.wasPressed('m')) doAction('mute');
  if (input.wasPressed('c')) doAction('clear');
  if (input.wasPressed('q')) doAction('quake');
  if (input.wasPressed(' ')) {
    world.windTarget = world.windTarget === 0 ? 700 : 0;
    world.message = world.windTarget ? 'Wind blowing right — Space to stop' : 'Wind calm';
    world.messageT = 2;
  }
  if (input.wasPressed('f')) {
    world.gravityFlip = !world.gravityFlip;
    world.message = world.gravityFlip ? 'Gravity flipped!' : 'Gravity normal';
    world.messageT = 2;
  }
  if (input.wasPressed('enter') && world.screen === 'won') setMode(world, 'sandbox');
  if (input.wasPressed('enter') && world.screen === 'title') {
    audio.unlock();
    world.screen = 'playing';
  }
}

let last = performance.now();
let acc = 0;

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  input.beginFrame();

  if (!shotStaged) {
    handleKeys();
    if (input.takeClick()) handleClick(input.mouse.x, input.mouse.y);
    if (input.takeRightClick()) {
      const b = bodyAt(input.mouse.x, input.mouse.y);
      if (b) { removeBody(world, b); audio.erase(); }
    }
    const dragEnd = input.takeDragEnd();
    if (dragEnd) handleDragEnd(dragEnd);

    // Grabbed point follows the mouse with a soft spring.
    if (input.grabbed) {
      if (!input.mouse.down) {
        input.grabbed = null;
      } else if (!input.grabbed.dead) {
        const p = input.grabbed;
        p.px = p.x - (input.mouse.x - p.x) * 0.4;
        p.py = p.y - (input.mouse.y - p.y) * 0.4;
      }
    }

    acc += dt;
    let steps = 0;
    while (acc >= STEP && steps < 5) {
      update(world, STEP, audio);
      acc -= STEP;
      steps++;
    }
    if (steps === 5) acc = 0;
    input.consumeEdges();
    render(ctx, world, input);
  }

  requestAnimationFrame(frame);
}

window.__game = { world, input };
requestAnimationFrame(frame);
