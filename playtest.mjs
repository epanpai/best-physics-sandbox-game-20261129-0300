// Play-test Tumbleworks end to end in headless Chrome: title click, drag a
// beam and a plank, hotkeys, mode switch, bomb plant + detonate, and the
// tower win condition (a fixed point held on the star).
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';

const REPO = '/home/hatch/workspace/makefun/best-physics-sandbox-game-20261129-0300';
const PORT = 8094;
const server = spawn('node', ['serve.ts', '--port', String(PORT)], { cwd: REPO, stdio: 'pipe' });
await new Promise((r) => setTimeout(r, 1200));

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()); });

await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'load' });
await page.waitForTimeout(800);
let s = await page.evaluate(() => ({ screen: window.__game.world.screen, mode: window.__game.world.modeId }));
console.log('loaded:', JSON.stringify(s));

// Click the title to start.
await page.mouse.click(640, 380);
await page.waitForTimeout(500);
s = await page.evaluate(() => ({ screen: window.__game.world.screen }));
console.log('after title click:', JSON.stringify(s));

// Drag a beam (tool 1 is default) from (300,500) to (480,500).
await page.mouse.move(300, 500);
await page.mouse.down();
await page.mouse.move(480, 500, { steps: 10 });
await page.mouse.up();
await page.waitForTimeout(400);
s = await page.evaluate(() => ({ bodies: window.__game.world.bodies.length, points: window.__game.world.points.length, parts: window.__game.world.partsBuilt }));
console.log('after beam drag:', JSON.stringify(s));

// Hotkey 2 (plank), drag a plank.
await page.keyboard.press('2');
await page.mouse.move(520, 500);
await page.mouse.down();
await page.mouse.move(700, 500, { steps: 10 });
await page.mouse.up();
await page.waitForTimeout(400);
s = await page.evaluate(() => ({ bodies: window.__game.world.bodies.length, tool: window.__game.world.tool }));
console.log('after plank drag:', JSON.stringify(s));

// Hotkeys: motor, wind, quake.
await page.keyboard.press('g');
await page.keyboard.press(' ');
await page.keyboard.press('q');
await page.waitForTimeout(400);
s = await page.evaluate(() => ({ motor: window.__game.world.motorAll, wind: window.__game.world.windTarget, quake: window.__game.world.quake > 0 }));
console.log('hotkeys:', JSON.stringify(s));

// Plant a bomb (key 9) and click it to detonate.
await page.keyboard.press('9');
await page.mouse.click(400, 350);
await page.waitForTimeout(300);
await page.mouse.click(400, 350);
await page.waitForTimeout(400);
s = await page.evaluate(() => ({ bodies: window.__game.world.bodies.length, shake: window.__game.world.shake > 0, flash: window.__game.world.flash > 0 }));
console.log('after bomb detonate:', JSON.stringify(s));

// Switch to the tower challenge via the top bar, then hold a fixed point
// on the star and wait for the win.
await page.mouse.click(470, 23);
await page.waitForTimeout(400);
s = await page.evaluate(() => ({ mode: window.__game.world.modeId, screen: window.__game.world.screen }));
console.log('tower mode:', JSON.stringify(s));
await page.evaluate(() => {
  const w = window.__game.world;
  const p = w.points[0];
  p.fixed = true;
  p.x = 640; p.y = 200; p.px = 640; p.py = 200;
});
await page.waitForTimeout(6000);
s = await page.evaluate(() => ({ won: window.__game.world.won, screen: window.__game.world.screen, stars: window.__game.world.stars, score: window.__game.world.score }));
console.log('tower win:', JSON.stringify(s));

console.log('errors:', errors.length ? errors.join(' | ') : 'none');
await browser.close();
server.kill();
console.log('done');
