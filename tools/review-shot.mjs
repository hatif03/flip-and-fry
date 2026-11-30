// Authoring-time only: before/after screenshots for the author to approve scene changes. Not part of the game or the upload.

// Usage: node tools/review-shot.mjs <tag> [outdir] [--tier=N] [--level=N] [--dressed=<block level>] [--only=rooftop,front,service,pass,city,phone]

//   -> {outdir}/{tag}-{rooftop|front|service|pass|city|phone}.png

import { chromium } from 'playwright';

import { spawn } from 'node:child_process';

import { mkdir, writeFile } from 'node:fs/promises';



const args = process.argv.slice(2), flag = name => args.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3);

const [tag = 'review', out = 'tools/pixel/out/review'] = args.filter(a => !a.startsWith('--'));

const PORT = 5197, tier = Number(flag('tier') ?? 0), level = Number(flag('level') ?? 0), dressed = Number(flag('dressed') ?? 0), sets = args.includes('--sets'), drinks = args.includes('--drinks'), takeaway = args.includes('--takeaway'), banquet = args.includes('--banquet'), upstairs = args.includes('--upstairs'), only = flag('only')?.split(',');

await mkdir(out, { recursive: true });

const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });

const setup = async ({ tier, level, dressed, sets, drinks, takeaway, banquet, upstairs }) => {
  const find = path => performance.getEntriesByType('resource').map(e => e.name).find(n => n.endsWith(path));
  const { restaurant } = await import(find('/src/management/engine.ts'));
  restaurant.reset(); restaurant.welcome(); restaurant.state.cash = 4000;
  if (tier) { restaurant.state.tier = tier; restaurant.state.expanded = tier >= 2; }
  if (dressed) {
    // A well-played restaurant, as the server would report it: finished stories, awards, a festival, a season, a lively block.
    const { REGULAR_NAMES, SPECIES } = await import(find('/src/management/types.ts'));
    restaurant.state.album = REGULAR_NAMES.slice(0, 6).map((name, i) => ({ name, species: SPECIES[i % SPECIES.length] }));
    restaurant.state.signatures = ['salad'];
    const t = Date.now(), view = { type: 'world', now: t, xp: 900, level: level || 8, nextXp: 1150, slots: 2, cash: 4000, pantry: { tomato: 2, lettuce: 3 }, workshop: [], builders: { count: 2, rushUsed: false, jobs: [] }, stations: [], plots: [], orders: [], layouts: [null, null, null],
      awards: ['food', 'warm', 'prices'], festivals: 3, season: { id: 1, points: 180, step: 30, steps: 30, daysLeft: 3, title: 'Legend of the block', next: null, trophies: [1] },
      block: { party: { week: '2026-11-30', stars: 17, mine: 3, tiers: [] }, fridge: { items: {}, left: false, took: false }, level: { level: dressed, xp: 12, next: 15 } } };
    restaurant.remote = { open: async () => restaurant.open(), today: null, result: null, dismissResult() {}, world: { peek: () => ({ view, offset: 0 }), load: async () => view, act: async () => view } };
  }
  if (sets) {
    // Every decor set complete, on free tiles of a 14-wide room (the entrance tile stays clear).
    const at = [['divider', 0, 8], ['bench', 1, 8], ['trellis', 2, 8], ['paperLanterns', 5, 8], ['candles', 6, 8], ['lanternArch', 7, 8], ['jukebox', 9, 8], ['neonSign', 10, 8], ['retroClock', 11, 8], ['phoneBooth', 12, 8], ['parasol', 11, 4], ['surfboard', 12, 4], ['shellPlanter', 13, 4], ['lifebuoy', 13, 6]];
    restaurant.state.furniture.push(...at.map(([kind, x, z], i) => ({ id: 200 + i, kind, x, z, rotation: 0 })));
  }
  if (upstairs) { restaurant.state.tier = 6; restaurant.state.expanded = true; restaurant.state.furniture.push({ id: 310, kind: 'stairs', x: 9, z: 9, rotation: 0 }, { id: 311, kind: 'table', x: 16, z: 4, rotation: 0 }, { id: 312, kind: 'table', x: 19, z: 1, rotation: 0 }, { id: 313, kind: 'plant', x: 15, z: 1, rotation: 0 }, { id: 314, kind: 'lamp', x: 21, z: 6, rotation: 0 }); }
  if (banquet) { restaurant.state.tier = 7; restaurant.state.expanded = true; restaurant.setShift('banquet'); }
  if (takeaway) { restaurant.state.tier = Math.max(4, restaurant.state.tier ?? 4); restaurant.state.expanded = true; restaurant.state.furniture.push({ id: 302, kind: 'window', x: 9, z: 6, rotation: 0 }); }
  if (drinks) { restaurant.state.tier = Math.max(4, restaurant.state.tier ?? 4); restaurant.state.expanded = true; restaurant.state.furniture.push({ id: 300, kind: 'bar', x: 9, z: 5, rotation: 0 }); }
  restaurant.notify();
};
let browser;

try {

  for (let i = 0; i < 80; i++) { try { if ((await fetch(`http://127.0.0.1:${PORT}`)).ok) break; } catch { /* starting */ } await new Promise(r => setTimeout(r, 250)); }

  browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });

  const want = name => !only || only.includes(name);

  for (const [size, viewport, dpr] of [['desktop', { width: 1440, height: 810 }, 2], ['phone', { width: 360, height: 760 }, 2]]) {

    if (size === 'phone' && !want('phone') && !want('kitchenphone') && !want('drinksphone')) continue;

    const page = await browser.newPage({ viewport, deviceScaleFactor: dpr, hasTouch: size === 'phone' });

    page.setDefaultTimeout(30000); page.on('pageerror', e => console.log('pageerror', e.message.slice(0, 300))); page.on('console', m => { if (m.type() === 'error') console.log('console', m.text().slice(0, 300)); });

    await page.goto(`http://127.0.0.1:${PORT}/${flag('query') ? `?${flag('query')}` : ''}`, { waitUntil: 'domcontentloaded' });

    await page.getByRole('button', { name: /Open restaurant/ }).waitFor();

    await page.evaluate(setup, { tier, level, dressed, sets, drinks, takeaway, banquet, upstairs });

    await page.getByText('Setting the tables…').waitFor({ state: 'detached', timeout: 60000 }).catch(() => undefined);

    await page.waitForTimeout(3500);

    const shot = async (name, clip) => writeFile(`${out}/${tag}-${name}.png`, await page.screenshot({ type: 'png', clip, timeout: 120000 }));

    const kitchen = async () => { await page.getByRole('button', { name: /Test Kitchen/ }).first().click(); await page.waitForTimeout(4000); return page.evaluate(async () => { const { engine } = await import(performance.getEntriesByType('resource').map(e => e.name).find(n => n.endsWith('/src/game/engine.ts'))); window.__k = engine; engine.state.progress.solo = engine.state.progress.solo.map(() => 99999); engine.notify(); }); };
    // X4 hazards and the kitchen menu on a phone: Last Call with every event in play.
    if (size === 'phone' && want('kitchenphone')) {
      await kitchen(); await page.waitForTimeout(1500); await shot('phone-kitchen-menu');
      await page.evaluate(() => { const e = window.__k; e.select(2, 'solo'); e.start(); e.state.elapsed = 139.9; e.state.time = 40; e.update(.05, []); e.update(.05, []); e.state.flicker = 0; e.state.messageTime = 0; e.notify(); });
      await page.waitForTimeout(2500); await shot('phone-hazards');
      // X8 frame-time check: the mean and slowest frame over four seconds of a shift.
      console.log('frames', flag('query') ?? 'default', await page.evaluate(() => new Promise(done => { const t = []; let last = performance.now(); const step = now => { t.push(now - last); last = now; if (t.length < 400 && t.reduce((a, b) => a + b, 0) < 4000) requestAnimationFrame(step); else { t.shift(); t.sort((a, b) => a - b); done({ frames: t.length, meanMs: Math.round(t.reduce((a, b) => a + b, 0) / t.length), p95Ms: Math.round(t[Math.floor(t.length * .95)]) }); } }; requestAnimationFrame(step); })));
      await page.close(); continue;
    }
    // P10: a service with the drinks bar: Pour rows on the pass (desktop and phone), then a bartender at the bar.
    const pourScene = async () => {
      await page.evaluate(async () => { const { restaurant } = await import(performance.getEntriesByType('resource').map(e => e.name).find(n => n.endsWith('/src/management/engine.ts'))); window.__r = restaurant; if (restaurant.state.tier === 7) { restaurant.state.history.push({ revenue: 0, ingredients: 0, served: 8, missed: 0, tips: 0, headline: null, challenges: [], day: 1, wages: 0, rent: 0, debtPayment: 0, research: 0, profit: 40, rating: 4 }); restaurant.setShift('banquet'); } restaurant.open(); const r = restaurant, s = r.state; for (let i = 0; i < 4000 && s.phase === 'service'; i++) { r.update(.1); if (Object.keys(s.drinks ?? {}).length >= 2 || s.guests.some(g => g.tableId === -2 && g.stage === 'ready') || (s.shift === 'banquet' && s.elapsed > 3 && s.guests.some(g => g.stage === 'waiting'))) break; } r.pause(true); });
      await page.waitForTimeout(1500);
    };
    if (size === 'phone' && want('drinksphone')) { await pourScene(); await shot('phone-drinks'); await page.close(); continue; }
    if (size === 'phone') { await shot('phone'); await page.close(); continue; }
    // X1 and X2: the tier picker, a Banquet briefing and the Banquet kitchen with every new station cooking.
    // X6: practice on Garden Party with "Show me" pressed.
    if (want('coach')) {
      await kitchen(); await page.evaluate(() => { const e = window.__k; e.select(3, 'solo'); e.start(true); e.state.orders = [{ id: 1, recipe: 'soup', remaining: 99, duration: 99 }]; e.notify(); });
      await page.waitForTimeout(1500); await page.getByRole('button', { name: 'Show me' }).click(); await page.waitForTimeout(1200); await shot('coach');
    }
    // K7: a hired chef washing up as the sous-chef, a level 3 grill and tier 5 plates, and the briefing line that says so.
    if (want('sous')) {
      await kitchen(); await page.evaluate(() => { const e = window.__k; e.house = { grill: 3, prep: 2, tier: 5 }; e.sous = 'Sage'; e.select(0, 'solo'); e.setPhase('briefing'); });
      await page.waitForTimeout(1500); await shot('sous-briefing');
      await page.evaluate(() => { const e = window.__k; e.start(); e.state.hazardNext = 99; e.state.dirty = 3; e.state.plates = 0; e.notify(); });
      await page.waitForTimeout(6000); await shot('sous');
    }
    // X7: the wardrobe's hat pins with enough kitchen stars for three of them, the crocodile wearing the crown.
    if (want('pins')) {
      await kitchen(); await page.evaluate(() => { const e = window.__k; e.state.progress.coop = e.state.progress.coop.map(() => 0); e.state.progress.solo = e.state.progress.solo.map((_, i) => i < 6 ? 99999 : 0); e.setOutfitPin(0, 'leaf'); e.notify(); });
      await page.getByRole('button', { name: /Your chefs/ }).first().click(); await page.waitForTimeout(2500); await shot('pins');
      await page.keyboard.press('Escape'); await page.evaluate(() => { const e = window.__k; e.state.progress.solo = e.state.progress.solo.map(() => 99999); e.state.progress.coop = e.state.progress.coop.map(() => 99999); e.setOutfitPin(0, 'crown'); e.select(0, 'solo'); e.start(true); });
      await page.waitForTimeout(2500); await shot('pin-crown');
    }
    // V4: the online co-op panel on the kitchen menu (on Reddit it is connected at boot; here a stand-in network that answers nothing).
    if (want('online')) {
      await kitchen();
      await page.evaluate(async () => { const m = await import('/src/client/kitchen-online.ts'); m.connectKitchenOnline(async () => ({ status: 200, body: { channel: 'kcoop_t2_you', level: 0, date: '2026-12-09', headline: 'rush', host: 'you', helper: null } }), () => undefined, () => undefined); });
      await page.getByRole('radio', { name: /Couch co-op/ }).click(); await page.waitForTimeout(1200); await shot('online');
      await page.getByRole('button', { name: 'Host online' }).click(); await page.waitForTimeout(800); await shot('online-waiting');
    }
    if (want('banquet')) {
      await kitchen(); await page.getByRole('tab', { name: /Tier 3/ }).click(); await page.waitForTimeout(1200); await shot('tiers');
      await page.evaluate(() => { window.__k.select(8, 'solo'); window.__k.setPhase('briefing'); }); await page.waitForTimeout(1500); await shot('banquet-briefing');
      await page.evaluate(() => { const e = window.__k; e.start(); e.state.hazardNext = 99; const put = (kind, item) => { const st = e.state.stations.find(s => s.kind === kind && !s.item); if (st) st.item = item; }; put('pot', { kind: 'tomato', state: 'cooked' }); put('oven', { kind: 'dough', state: 'cooked' }); put('fryer', { kind: 'potato', state: 'cooked' }); put('wok', { kind: 'noodles', state: 'cooked' }); put('grill', { kind: 'patty', state: 'cooked' }); put('counter', { kind: 'plate', parts: ['dough:cooked', 'tomato:chopped'] }); e.state.time = 150; e.notify(); });
      await page.waitForTimeout(3000); await shot('banquet');
    }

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

      await page.evaluate(setup, { tier, level, dressed, sets, drinks, takeaway, banquet, upstairs }); await page.getByRole('button', { name: 'Reset view' }).click(); await page.waitForTimeout(1500);

    }

    if (want('shop')) {
      await page.getByRole('button', { name: 'Build', exact: true }).click(); await page.waitForTimeout(900);
      await page.getByRole('button', { name: 'Decor', exact: true }).click(); await page.waitForTimeout(900); await shot('shop');
      await page.getByRole('button', { name: 'Close panel' }).click(); await page.waitForTimeout(500);
    }
    if (want('kitchen')) {
      await page.getByRole('button', { name: /Test Kitchen/ }).first().click(); await page.waitForTimeout(4000);
      await page.evaluate(async () => { const { engine } = await import(performance.getEntriesByType('resource').map(e => e.name).find(n => n.endsWith('/src/game/engine.ts'))); engine.garden = ['lettuce', 'tomato']; engine.setPhase('menu'); });
      await page.waitForTimeout(3000); await shot('kitchen');
      await page.keyboard.press('Escape'); await page.waitForTimeout(500);
    }
    if (want('drinks')) {
      await pourScene(); await shot('drinks');
      for (let i = 0; i < 2; i++) { await page.getByRole('button', { name: 'Zoom in' }).click().catch(() => undefined); await page.waitForTimeout(500); } await page.waitForTimeout(1200); await shot('drinks-close');
      await page.evaluate(() => { const r = window.__r; r.state.staff.push({ id: 301, name: 'Rye', role: 'bartender', level: 1, x: 9, z: 6, yaw: Math.PI, route: [], task: 'idle', guestId: null, stationId: null, timer: 0 }); r.notify(); });
      await page.waitForTimeout(1500); await shot('bartender');
    }
    // P13: the ground floor with its staircase, the second floor, Build on the second floor, and guests served upstairs.
    if (want('floors')) {
      await shot('floor1');
      await page.getByRole('button', { name: 'Show the second floor' }).click(); await page.waitForTimeout(1500); await shot('floor2');
      await page.getByRole('button', { name: 'Build', exact: true }).click(); await page.waitForTimeout(1200); await shot('floor2-build');
      await page.getByRole('button', { name: 'Close panel' }).click().catch(() => undefined); await page.waitForTimeout(600);
      await page.evaluate(async () => { const { restaurant } = await import(performance.getEntriesByType('resource').map(e => e.name).find(n => n.endsWith('/src/management/engine.ts'))); const r = restaurant, s = r.state; r.open(); for (let i = 0; i < 3000 && s.phase === 'service'; i++) { r.update(.1); if (s.guests.filter(g => g.x >= 14 && g.stage !== 'leaving').length >= 2) break; } r.pause(true); });
      await page.waitForTimeout(1500); await shot('floor2-service');
    }
    if (want('hazards')) {
      // X4: a Last Call shift with the clock moved on, so every hazard on its timetable is in play at once.
      await page.getByRole('button', { name: /Test Kitchen/ }).first().click(); await page.waitForTimeout(4000);
      console.log('menu main', await page.evaluate(() => { const r = document.querySelector('[data-testid="test-kitchen"] main')?.getBoundingClientRect(); return r ? [r.y, r.height] : 'none'; }));
      await page.evaluate(async () => { const { engine } = await import(performance.getEntriesByType('resource').map(e => e.name).find(n => n.endsWith('/src/game/engine.ts'))); window.__k = engine; engine.state.progress.solo = [9999, 9999, 9999]; engine.select(2, 'solo'); engine.start(); engine.state.elapsed = 139.9; engine.state.time = 40; engine.update(.05, []); engine.update(.05, []); });
      await page.waitForTimeout(1500); await shot('hazards-flicker');
      await page.evaluate(() => { window.__k.state.flicker = 0; window.__k.state.messageTime = 0; window.__k.notify(); }); await page.waitForTimeout(2500); await shot('hazards');
      await page.evaluate(() => { const e = window.__k; e.state.hazards = { spill: 1, flicker: 1, vip: 1, crate: 1, rush: 1 }; e.state.score = 640; e.state.time = 0; e.update(.05, []); });
      await page.waitForTimeout(2500); console.log('receipt', await page.evaluate(() => { const r = document.querySelector('.receipt')?.getBoundingClientRect(); return r ? [r.x, r.y, r.width, r.height, getComputedStyle(document.querySelector('.receipt')).opacity] : 'none'; })); await shot('hazards-results');
    }
    if (want('city')) { await page.getByRole('button', { name: 'Neighborhood view' }).click(); await page.waitForTimeout(2500); await shot('city'); }

    await page.close();

  }

  console.log('saved', tag);

} finally { await browser?.close(); server.kill(); }

