// Tumbleworks — all drawing: sky, hills and ground, every part with its own
// material look, particles, the build toolbar, the top bar, and the title
// and win screens. Canvas is fixed at 1280x720; the page scales it.

import { VIEW_W, VIEW_H, GROUND_Y, PALETTE, TOOLS, MODES, MODE_ORDER, clampDrag } from './config.js';

const TOP_H = 46;
const TOOL_Y = 650;
const TOOL_H = 62;

function toolRect(i) {
  return { x: 8 + i * 102, y: TOOL_Y, w: 98, h: TOOL_H };
}

function modeRect(i) {
  return { x: 236 + i * 158, y: 6, w: 150, h: 34 };
}

function actionRect(i) {
  return { x: 1064 + i * 52, y: 6, w: 46, h: 34 };
}

// Hit-test the UI: returns {type:'tool',kind} | {type:'mode',id} |
// {type:'action',name} | null. main.js asks this before placing parts.
export function uiHit(x, y) {
  if (y >= TOOL_Y && y <= TOOL_Y + TOOL_H) {
    for (let i = 0; i < TOOLS.length; i++) {
      const r = toolRect(i);
      if (x >= r.x && x <= r.x + r.w) return { type: 'tool', kind: TOOLS[i].kind };
    }
  }
  if (y >= 6 && y <= 40) {
    for (let i = 0; i < MODE_ORDER.length; i++) {
      const r = modeRect(i);
      if (x >= r.x && x <= r.x + r.w) return { type: 'mode', id: MODE_ORDER[i] };
    }
    const actions = ['pause', 'mute', 'clear', 'quake'];
    for (let i = 0; i < actions.length; i++) {
      const r = actionRect(i);
      if (x >= r.x && x <= r.x + r.w) return { type: 'action', name: actions[i] };
    }
  }
  return null;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStar(ctx, x, y, r, color) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function drawSky(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(0.55, PALETTE.skyMid);
  g.addColorStop(1, PALETTE.skyBot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Sun and drifting clouds (positions ride on world.time, seeded per world).
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.arc(1120, 84, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 340 + world.time * (6 + i * 2)) % 1500) - 110;
    const cy = 70 + i * 34;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34, cy + 6, 38, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rolling hills behind the playfield.
  ctx.fillStyle = PALETTE.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.quadraticCurveTo(320, 520, 640, GROUND_Y - 8);
  ctx.quadraticCurveTo(960, 560, VIEW_W, GROUND_Y - 30);
  ctx.lineTo(VIEW_W, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.quadraticCurveTo(240, 580, 520, GROUND_Y);
  ctx.quadraticCurveTo(880, 600, VIEW_W, GROUND_Y - 6);
  ctx.lineTo(VIEW_W, GROUND_Y);
  ctx.closePath();
  ctx.fill();
}

function drawGround(ctx, world) {
  ctx.fillStyle = PALETTE.ground;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = PALETTE.groundTop;
  ctx.fillRect(0, GROUND_Y, VIEW_W, 10);
  // Grass tufts and pebbles, seeded so they never move.
  ctx.fillStyle = '#5d9c41';
  for (const t of world.groundTufts) {
    ctx.fillRect(t, GROUND_Y - 2, 3, 6);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (const p of world.groundPebbles) {
    ctx.fillRect(p.x, GROUND_Y + 14 + p.y, p.w, 4);
  }
  // The chasm, when the mode has one: dark pit with warning stripes.
  if (world.modeId === 'gap') {
    const gap = MODES.gap.gap;
    ctx.fillStyle = '#1d2733';
    ctx.fillRect(gap.x0, GROUND_Y, gap.x1 - gap.x0, VIEW_H - GROUND_Y);
    ctx.fillStyle = '#f2c14e';
    for (let x = gap.x0 - 14; x < gap.x1 + 14; x += 18) {
      ctx.fillRect(x, GROUND_Y - 4, 9, 6);
    }
    // The far-side flag.
    ctx.strokeStyle = '#22303f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(1080, GROUND_Y);
    ctx.lineTo(1080, GROUND_Y - 74);
    ctx.stroke();
    ctx.fillStyle = '#58c96b';
    ctx.beginPath();
    ctx.moveTo(1080, GROUND_Y - 74);
    ctx.lineTo(1128, GROUND_Y - 62);
    ctx.lineTo(1080, GROUND_Y - 50);
    ctx.closePath();
    ctx.fill();
  }
}

function drawBody(ctx, world, body) {
  if (body.dead) return;
  const pts = body.points.filter((p) => !p.dead);
  if (pts.length === 0) return;

  if (body.kind === 'beam') {
    const a = pts[0];
    const b = pts[1];
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.lineCap = 'round';
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.wood;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    for (const p of [a, b]) {
      ctx.fillStyle = PALETTE.woodDark;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  if (body.kind === 'plank') {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < 4; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    ctx.fillStyle = PALETTE.steel;
    ctx.fill();
    ctx.strokeStyle = PALETTE.steelDark;
    ctx.lineWidth = 3;
    ctx.stroke();
    const cx = (pts[0].x + pts[2].x) / 2;
    const cy = (pts[0].y + pts[2].y) / 2;
    ctx.fillStyle = PALETTE.steelDark;
    ctx.beginPath();
    ctx.arc(cx, cy, 3, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (body.kind === 'ball') {
    const p = pts[0];
    const g = ctx.createRadialGradient(p.x - 5, p.y - 6, 2, p.x, p.y, p.r);
    g.addColorStop(0, '#ff8a70');
    g.addColorStop(1, PALETTE.rubberDark);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r - 3, -2.4, -0.6);
    ctx.stroke();
    return;
  }

  if (body.kind === 'wheel') {
    const p = pts[0];
    ctx.fillStyle = PALETTE.wheel;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#20242c';
    ctx.lineWidth = 3;
    ctx.stroke();
    // Spokes turn as the wheel rolls along the ground.
    const ang = p.x / p.r;
    ctx.strokeStyle = PALETTE.wheelHub;
    ctx.lineWidth = 4;
    for (let i = 0; i < 3; i++) {
      const a = ang + (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + Math.cos(a) * (p.r - 3), p.y + Math.sin(a) * (p.r - 3));
      ctx.stroke();
    }
    ctx.fillStyle = PALETTE.wheelHub;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
    ctx.fill();
    if (p.motorOn) {
      ctx.fillStyle = '#58c96b';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('MOTOR', p.x, p.y - p.r - 8);
    }
    return;
  }

  if (body.kind === 'balloon') {
    const p = pts[0];
    ctx.strokeStyle = 'rgba(34,48,63,0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y + p.r * 0.8);
    ctx.quadraticCurveTo(p.x + 8, p.y + p.r + 22, p.x - 4, p.y + p.r + 44);
    ctx.stroke();
    const g = ctx.createRadialGradient(p.x - 7, p.y - 9, 3, p.x, p.y, p.r + 2);
    g.addColorStop(0, '#ff9ecf');
    g.addColorStop(1, PALETTE.balloonDark);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.r * 0.85, p.r, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.balloonDark;
    ctx.beginPath();
    ctx.moveTo(p.x - 5, p.y + p.r - 2);
    ctx.lineTo(p.x + 5, p.y + p.r - 2);
    ctx.lineTo(p.x, p.y + p.r + 8);
    ctx.closePath();
    ctx.fill();
    return;
  }

  if (body.kind === 'rope') {
    ctx.strokeStyle = PALETTE.rope;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();
    return;
  }

  if (body.kind === 'spring') {
    const a = pts[0];
    const b = pts[1];
    ctx.strokeStyle = PALETTE.spring;
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round';
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = (-dy / len) * 12;
    const ny = (dx / len) * 12;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    const coils = 6;
    for (let i = 1; i < coils; i++) {
      const t = i / coils;
      const side = i % 2 === 0 ? 1 : -1;
      ctx.lineTo(a.x + dx * t + nx * side, a.y + dy * t + ny * side);
    }
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    return;
  }

  if (body.kind === 'anchor') {
    const p = pts[0];
    ctx.fillStyle = PALETTE.anchor;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 13);
    ctx.lineTo(p.x + 11, p.y);
    ctx.lineTo(p.x, p.y + 13);
    ctx.lineTo(p.x - 11, p.y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
    ctx.stroke();
    return;
  }

  if (body.kind === 'bomb') {
    const p = pts[0];
    ctx.fillStyle = PALETTE.bomb;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f2a541';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.x + 6, p.y - p.r + 2);
    ctx.quadraticCurveTo(p.x + 14, p.y - p.r - 8, p.x + 10, p.y - p.r - 14);
    ctx.stroke();
    const s = 3 + Math.sin(world.time * 14) * 1.5;
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(p.x + 10, p.y - p.r - 15, s, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
}

function drawParticles(ctx, world) {
  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.max);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'center';
  for (const f of world.floats) {
    ctx.globalAlpha = Math.max(0, 1 - f.life / f.max);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawDragPreview(ctx, world, input) {
  const drag = input.drag;
  if (!drag || world.screen !== 'playing' || input.grabbed) return;
  const tool = TOOLS.find((t) => t.kind === world.tool);
  if (!tool || !tool.drag) return;
  const [ex, ey] = clampDrag(drag.x0, drag.y0, drag.x, drag.y);
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.setLineDash([8, 6]);
  if (tool.kind === 'beam' || tool.kind === 'plank') {
    ctx.strokeStyle = tool.kind === 'beam' ? PALETTE.wood : PALETTE.steel;
    ctx.lineWidth = tool.kind === 'beam' ? 11 : 16;
    ctx.beginPath();
    ctx.moveTo(drag.x0, drag.y0);
    ctx.lineTo(ex, ey);
    ctx.stroke();
  } else {
    ctx.strokeStyle = tool.kind === 'rope' ? PALETTE.rope : PALETTE.spring;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(drag.x0, drag.y0);
    ctx.lineTo(ex, ey);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.restore();
}

function drawTopBar(ctx, world) {
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(0, 0, VIEW_W, TOP_H);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('TUMBLEWORKS', 14, 29);

  for (let i = 0; i < MODE_ORDER.length; i++) {
    const r = modeRect(i);
    const active = world.modeId === MODE_ORDER[i];
    ctx.fillStyle = active ? PALETTE.accent : 'rgba(255,255,255,0.12)';
    rr(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.fillStyle = active ? '#22303f' : '#fff';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(MODES[MODE_ORDER[i]].name, r.x + r.w / 2, r.y + 22);
  }

  const actions = ['⏸', '♪', '✕', '≋'];
  for (let i = 0; i < actions.length; i++) {
    const r = actionRect(i);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    rr(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(actions[i], r.x + r.w / 2, r.y + 23);
  }

  // Score readout, right of the mode buttons.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(`Score ${world.score}`, 1050, 20);
  ctx.font = '12px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText(`Best height ${world.bestHeight.toFixed(1)} m · Parts ${world.partsBuilt}`, 1050, 37);
}

function drawToolbar(ctx, world) {
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(0, TOOL_Y - 4, VIEW_W, TOOL_H + 4);
  for (let i = 0; i < TOOLS.length; i++) {
    const t = TOOLS[i];
    const r = toolRect(i);
    const active = world.tool === t.kind;
    ctx.fillStyle = active ? PALETTE.accent : 'rgba(255,255,255,0.10)';
    rr(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = active ? '#22303f' : PALETTE.panelEdge;
    ctx.lineWidth = 1.5;
    rr(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.stroke();
    ctx.fillStyle = active ? '#22303f' : '#fff';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${t.key} · ${t.label}`, r.x + r.w / 2, r.y + 22);
    ctx.font = '11px sans-serif';
    ctx.fillStyle = active ? '#22303f' : 'rgba(255,255,255,0.7)';
    const cost = t.cost === 0 ? 'free' : `cost ${t.cost}`;
    ctx.fillText(cost, r.x + r.w / 2, r.y + 40);
  }
  // Budget + hint, right of the tools.
  const mode = MODES[world.modeId];
  ctx.textAlign = 'right';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px sans-serif';
  const budget = Number.isFinite(mode.budget)
    ? `Budget left: ${Math.max(0, mode.budget - world.partsSpent)} / ${mode.budget}`
    : 'Free play — no budget';
  ctx.fillText(budget, VIEW_W - 12, TOOL_Y + 24);
  ctx.font = '12px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  const tool = TOOLS.find((t) => t.kind === world.tool);
  ctx.fillText(tool ? tool.hint : '', VIEW_W - 12, TOOL_Y + 44);
}

function drawGoalBanner(ctx, world) {
  const mode = MODES[world.modeId];
  ctx.textAlign = 'center';
  if (world.messageT > 0) {
    ctx.globalAlpha = Math.min(1, world.messageT);
    ctx.fillStyle = 'rgba(20,32,46,0.75)';
    const w = 640;
    rr(ctx, VIEW_W / 2 - w / 2, 56, w, 34, 10);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(world.message, VIEW_W / 2, 78);
    ctx.globalAlpha = 1;
  }
  if (world.modeId === 'tower') {
    const star = mode.star;
    const pulse = 1 + Math.sin(world.time * 3) * 0.08;
    ctx.save();
    ctx.shadowColor = '#ffd94d';
    ctx.shadowBlur = 22;
    drawStar(ctx, star.x, star.y, star.r * pulse, '#ffd94d');
    ctx.restore();
    ctx.fillStyle = '#22303f';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('TOUCH ME', star.x, star.y + 52);
    // Height ruler on the left.
    ctx.fillStyle = 'rgba(20,32,46,0.6)';
    ctx.fillRect(18, 120, 46, 4);
    ctx.fillStyle = '#fff';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${((GROUND_Y - 120) / 50).toFixed(0)} m`, 70, 124);
  }
  if (world.modeId === 'tower' && world.starTouch > 0) {
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('HOLD IT…', VIEW_W / 2, 140);
  }
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(20,32,46,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('TUMBLEWORKS', VIEW_W / 2, 190);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('Build it. Break it. Build it better.', VIEW_W / 2, 232);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillText('A physics sandbox: beams, wheels, balloons, ropes, springs and bombs.', VIEW_W / 2, 266);
  ctx.fillText('Drag parts from the toolbar below — snap them onto joints to connect.', VIEW_W / 2, 290);
  ctx.fillText('Finish a challenge to earn stars. Click a bomb to blow it up. G runs the motors.', VIEW_W / 2, 314);
  ctx.fillStyle = PALETTE.accent;
  rr(ctx, VIEW_W / 2 - 130, 350, 260, 56, 12);
  ctx.fill();
  ctx.fillStyle = '#22303f';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('▶  CLICK TO PLAY', VIEW_W / 2, 386);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '14px sans-serif';
  ctx.fillText('1–0 pick a part · G motor · Space wind · Q quake · P pause · M mute', VIEW_W / 2, 440);
}

function drawWon(ctx, world) {
  ctx.fillStyle = 'rgba(20,32,46,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 52px sans-serif';
  ctx.fillText('CHALLENGE COMPLETE!', VIEW_W / 2, 220);
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('★'.repeat(world.stars) + '☆'.repeat(3 - world.stars), VIEW_W / 2, 300);
  ctx.fillStyle = '#fff';
  ctx.font = '20px sans-serif';
  ctx.fillText(`${MODES[world.modeId].name} — Score ${world.score} · Best height ${world.bestHeight.toFixed(1)} m`, VIEW_W / 2, 344);
  ctx.fillText('Press Enter for Free Play, or pick another challenge above.', VIEW_W / 2, 378);
}

export function render(ctx, world, input) {
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawSky(ctx, world);
  drawGround(ctx, world);
  for (const body of world.bodies) drawBody(ctx, world, body);
  drawParticles(ctx, world);
  drawDragPreview(ctx, world, input);
  drawGoalBanner(ctx, world);
  drawTopBar(ctx, world);
  drawToolbar(ctx, world);
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255, 240, 200, ${world.flash})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  if (world.screen === 'title') drawTitle(ctx, world);
  if (world.screen === 'won') drawWon(ctx, world);
  ctx.restore();
}
