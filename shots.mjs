// Take Tumbleworks' 4 screenshots with Playwright: serve game/ from the repo,
// open each ?shot= scene at 1280x720, wait for window.__shotReady, save JPEG.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';

const REPO = '/home/hatch/workspace/makefun/best-physics-sandbox-game-20261129-0300';
const PORT = 8092;
const SHOTS = [
  { name: '1-tower.jpg', query: '?shot=tower&seed=7' },
  { name: '2-collapse.jpg', query: '?shot=collapse&seed=7' },
  { name: '3-vehicle.jpg', query: '?shot=vehicle&seed=7' },
  { name: '4-sandbox.jpg', query: '?shot=sandbox&seed=7' },
];

const server = spawn('node', ['serve.ts', '--port', String(PORT)], { cwd: REPO, stdio: 'pipe' });
await new Promise((r) => setTimeout(r, 1200));

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => console.log('PAGEERROR:', e.message));
page.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE ERROR:', m.text()); });

for (const shot of SHOTS) {
  await page.goto(`http://localhost:${PORT}/${shot.query}`, { waitUntil: 'load' });
  try {
    await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 20000 });
  } catch {
    console.log(shot.name, 'TIMEOUT waiting for __shotReady');
  }
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${REPO}/screenshots/${shot.name}`, type: 'jpeg', quality: 85 });
  const state = await page.evaluate(() => {
    const w = window.__game.world;
    return { screen: w.screen, mode: w.modeId, bodies: w.bodies.length, points: w.points.length, score: w.score, bestHeight: w.bestHeight.toFixed(1) };
  });
  console.log(shot.name, JSON.stringify(state));
}
await browser.close();
server.kill();
console.log('done');
