// Authoring-time only: before/after screenshots for the author to approve scene changes. Not part of the game or the upload.
// Usage: node tools/review-shot.mjs <tag> [outdir] [--tier=N] [--level=N]
//   -> {outdir}/{tag}-{rooftop|front|service|pass|city|phone}.png
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';

const args = process.argv.slice(2), flag = name => args.find(a => a.startsWith(`--${name}=`))?.split('=')[1];
const [tag = 'review', out = 'tools/pixel/out/review'] = args.filter(a => !a.startsWith('--'));
const PORT = 5197, tier = Number(flag('tier') ?? 0), level = Number(flag('level') ?? 0), only = flag('only')?.split(',');
await mkdir(out, { recursive: true });
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
const setup = async ({ tier, level }) => {
  const { restaurant } = await import(performance.getEntriesByType('resource').map(e => e.name).find(n => n.endsWith('/src/management/engine.ts')));
  restaurant.reset(); restaurant.welcome(); restaurant.state.cash = 4000;
  if (tier) { restaurant.state.tier = tier; restaurant.state.expanded = tier >= 2; }
  if (level) window.__reviewLevel = level;
  restaurant.notify();
};
let browser;
try {
  for (let i = 0; i < 80; i++) { try { if ((await fetch(`http://127.0.0.1:${PORT}`)).ok) break; } catch { /* starting */ } await new Promise(r => setTimeout(r, 250)); }
  browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const want = name => !only || only.includes(name);
  for (const [size, viewport, dpr] of [['desktop', { width: 1440, height: 810 }, 2], ['phone', { width: 360, height: 760 }, 2]]) {
    if (size === 'phone' && !want('phone')) continue;
    const page = await browser.newPage({ viewport, deviceScaleFactor: dpr, hasTouch: size === 'phone' });
    page.setDefaultTimeout(30000); page.on('pageerror', e => console.log('pageerror', e.message.slice(0, 300))); page.on('console', m => { if (m.type() === 'error') console.log('console', m.text().slice(0, 300)); });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: /Open restaurant/ }).waitFor();
    await page.evaluate(setup, { tier, level });
    await page.getByText('Setting the tables…').waitFor({ state: 'detached', timeout: 60000 }).catch(() => undefined);
    await page.waitForTimeout(3500);
    const shot = async (name, clip) => writeFile(`${out}/${tag}-${name}.png`, await page.screenshot({ type: 'png', clip }));
    if (size === 'phone') { await shot('phone'); await page.close(); continue; }
    if (want('rooftop')) await shot('rooftop');
    const FRONT = { x: 470, y: 380, width: 480, height: 270 }, KITCHEN = { x: 560, y: 200, width: 480, height: 270 };
    if (want('front')) await shot('front', FRONT);
    if (want('service') || want('pass')) {
      console.log('open:', await page.evaluate(async () => { const { restaurant } = await import(performance.getEntriesByType('resource').map(e => e.name).find(n => n.endsWith('/src/management/engine.ts'))); window.__r = restaurant; const e = restaurant.open(); restaurant.setSpeed(3); return e ?? restaurant.state.phase; }));
      console.log('ready at', await page.evaluate(() => { const r = window.__r, s = r.state; for (let i = 0; i < 3000 && s.phase === 'service'; i++) { r.update(.1); if (s.guests.some(g => g.stage === 'ready') && s.guests.filter(g => g.stage === 'queued').length >= 2) break; } r.pause(true); return [s.clock, s.guests.map(g => g.stage).join()]; }));
      await page.waitForTimeout(800);
      if (want('service')) await shot('service');
      if (want('pass')) { await shot('pass', KITCHEN); await shot('queue', FRONT); }
      await page.evaluate(async () => { const { restaurant } = await import(performance.getEntriesByType('resource').map(e => e.name).find(n => n.endsWith('/src/management/engine.ts'))); restaurant.reset(); restaurant.welcome(); restaurant.notify(); });
      await page.evaluate(setup, { tier, level }); await page.getByRole('button', { name: 'Reset view' }).click(); await page.waitForTimeout(1500);
    }
    if (want('city')) { await page.getByRole('button', { name: 'Neighborhood view' }).click(); await page.waitForTimeout(2500); await shot('city'); }
    await page.close();
  }
  console.log('saved', tag);
} finally { await browser?.close(); server.kill(); }
