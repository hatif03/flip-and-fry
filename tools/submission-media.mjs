// Authoring-time only: the Devpost submission's media, from the running game with a stand-in daily post (as tools/look-shot.mjs does).
// Usage: node tools/submission-media.mjs [stills|video|all] [outdir]
//   stills -> {outdir}/thumbnail.png and {outdir}/gallery/NN-name.png, all 1500x1000 (3:2)
//   video  -> {outdir}/flip-and-fry-game-cut.mp4 (under a minute) and {outdir}/flip-and-fry-full-tour.mp4, 1280x720, captioned
//             (the demo, flip-and-fry-demo.mp4, mixes the game cut's shots with footage filmed on Reddit, so this never writes it: docs/build-log.md, 5 Dec)
// The video is cut with the ffmpeg from the ffmpeg-static dev dependency (or the one on the PATH).
import { chromium } from 'playwright';
import { spawn, execFileSync } from 'node:child_process';
import { mkdir, rm, writeFile, readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const PORT = 5199, what = process.argv[2] ?? 'all', out = path.resolve(process.argv[3] ?? 'docs/submission');
const URL = `http://127.0.0.1:${PORT}/`;
const ffmpeg = await import('ffmpeg-static').then(m => m.default).catch(() => null) ?? 'ffmpeg';
const font = f => `data:font/woff2;base64,${readFileSync(path.resolve(`node_modules/@fontsource/${f}`)).toString('base64')}`;

/** A Reddit day without Reddit: today's headline, a garden world, the stand-in session the docs screenshots use. Options grow the restaurant. */
const standIn = async ({ tier = 0, bar = false, window: takeaway = false, upstairs = false, banquet = false, cash = 1840 } = {}) => {
  const { restaurant } = await import('/src/management/engine.ts');
  const { createDailyHeadline } = await import('/src/management/daily-headline.ts');
  const headline = createDailyHeadline('2026-12-09');
  restaurant.reset(); restaurant.welcome(); restaurant.state.cash = cash;
  if (tier) { restaurant.state.tier = tier; restaurant.state.expanded = tier >= 2; }
  if (bar) restaurant.state.furniture.push({ id: 300, kind: 'bar', x: 9, z: 5, rotation: 0 });
  if (takeaway) restaurant.state.furniture.push({ id: 302, kind: 'window', x: 9, z: 7, rotation: 0 });
  if (upstairs) restaurant.state.furniture.push({ id: 310, kind: 'stairs', x: 9, z: 9, rotation: 0 }, { id: 311, kind: 'table', x: 16, z: 4, rotation: 0 }, { id: 312, kind: 'table', x: 19, z: 1, rotation: 0 }, { id: 313, kind: 'plant', x: 15, z: 1, rotation: 0 }, { id: 314, kind: 'lamp', x: 21, z: 6, rotation: 0 });
  restaurant.remote = { open: async () => restaurant.open(), today: { type: 'today', date: '2026-12-09', headline, rev: 1, park: restaurant.state, open: null, run: null, streak: 4, community: { opens: 5, locks: 2 }, neighborhood: 'Maple Street' }, result: null, dismissResult() {} };
  const t = Date.now(), order = (index, name, species, wants, reward, xp, done, canFill) => ({ index, name, species, wants, reward, xp, done, canFill });
  const view = { type: 'world', now: t, xp: 52, level: 2, nextXp: 80, slots: 2, cash, pantry: { tomato: 2, lettuce: 3 }, workshop: [{ good: 'stock', name: 'Stock', level: 2, seconds: 7200, yield: 2, inputs: [{ crop: 'tomato', n: 2 }, { crop: 'basil', n: 1 }], readyAt: null, unlocked: true, canStart: false }, { good: 'dough', name: 'Dough', level: 3, seconds: 3600, yield: 2, inputs: [{ crop: 'lettuce', n: 1 }, { crop: 'basil', n: 1 }], readyAt: null, unlocked: false, canStart: false }], builders: { count: 1, rushUsed: false, jobs: [{ furnitureId: 2, name: 'Charcoal grill', toLevel: 2, readyAt: t + 1200000, rushCost: 40 }] }, stations: [{ id: 1, kind: 'prep', name: 'Prep counter', level: 1, next: { toLevel: 2, cost: 120, seconds: 1800, levelNeeded: 2 } }, { id: 2, kind: 'grill', name: 'Charcoal grill', level: 1, next: { toLevel: 2, cost: 180, seconds: 1800, levelNeeded: 2 } }], plots: [
    { index: 0, crop: 'lettuce', plantedAt: t - 1500000, readyAt: t + 2100000, watered: true, ready: false, wilted: false, yield: 3 },
    { index: 1, crop: 'tomato', plantedAt: t - 1500000, readyAt: t - 300000, watered: false, ready: true, wilted: false, yield: 3 }],
    orders: [order(0, 'Mochi', 'rabbit', [{ crop: 'tomato', n: 2 }, { crop: 'lettuce', n: 1 }], 30, 16, false, true), order(1, 'Pickle', 'bear', [{ crop: 'basil', n: 2 }], 21, 14, false, false), order(2, 'Hazel', 'mouse', [{ crop: 'tomato', n: 3 }], 27, 12, true, false)] };
  view.block = { party: { week: '2026-12-07', stars: 17, mine: 3, tiers: [{ at: 12, reward: 100, reached: true, claimed: false, canClaim: true }, { at: 40, reward: 200, reached: false, claimed: false, canClaim: false }, { at: 100, reward: 300, reached: false, claimed: false, canClaim: false }] }, fridge: { items: { basil: 2 }, left: false, took: false } };
  restaurant.remote.world = { peek: () => ({ view, offset: 0 }), load: async () => view, act: async () => view };
  if (banquet) restaurant.setShift('banquet');
  restaurant.notify();
};
/** The server's verdict on the night, as the result card shows it. */
const resultCard = async () => {
  const { restaurant } = await import('/src/management/engine.ts');
  const park = restaurant.state, report = { revenue: 412, tips: 46, ingredients: 148, served: 17, missed: 2, headline: 'rain', challenges: [], day: 1, wages: 60, rent: 30, debtPayment: 0, research: 0, profit: 220, rating: 4.3 };
  restaurant.state.phase = 'planning'; restaurant.remote.board = async () => ({ type: 'board', date: '2026-12-09', total: 9, entries: [{ rank: 1, name: 'a neighbor', stars: 3, rating: 4.8, profit: 410, you: false }, { rank: 2, name: 'you', stars: 2, rating: 4.3, profit: 220, you: true }, { rank: 3, name: 'maple_cook', stars: 2, rating: 4.1, profit: 180, you: false }], you: { rank: 2, stars: 2, profit: 220 } });
  restaurant.remote.postResult = async () => null; restaurant.remote.previewComment = async () => ({ text: 'x', reply: true }); restaurant.remote.wearFlair = async () => null; restaurant.remote.follow = async () => null; restaurant.remote.social = { posted: false, flair: null, followed: false };
  restaurant.remote.result = { type: 'lock', hash: 'h', official: true, replaced: false, streak: 5, freezes: 1, rev: 2, park, report, stars: { stars: 2, goal: true, challenges: 2, beatPrevious: false, goalText: 'Finish with a rating of 4.0 or better' }, night: { neighbors: [{ name: 'maple_cook', outcome: 'served', tip: 4, wait: 11, quality: 3 }], card: { welcome: 72, speed: 64, value: 88 }, award: { id: 'warm', title: 'Warmest room', text: 'A cozy room and almost nobody walked out.' }, companyValue: 2400, best: { value: 2400, day: 1 }, newBest: true, avgWait: 12, pathLength: 9 } };
  restaurant.notify();
};
/** Into the Test Kitchen, then a real shift played by the pilot and replayed on screen. */
const kitchenWatch = async level => { const { engine } = await import('/src/game/engine.ts'); const { pilotLog } = await import('/src/game/kitchen-pilot.ts'); engine.watch(pilotLog(level).log, 'Basil'); };
/** Jump a watched run forward by `seconds` of shift time. */
const kitchenAdvance = async seconds => { const { engine } = await import('/src/game/engine.ts'); const { FIXED_BASIS } = await import('/src/game/kitchen-replay.ts'); for (let i = 0; i < seconds * 20; i++) engine.update(.05, [], FIXED_BASIS); };
const ready = async page => {
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: /Open restaurant/ }).waitFor({ timeout: 60000 });
};
const tap = async (page, name, exact = true) => { await page.getByRole('button', { name, exact }).first().click({ timeout: 15000 }); };
/** A title card in the game's own type and colours (the thumbnail, and the first and last frames of the video). */
const card = (shot, title, line, small) => `<!doctype html><html><head><style>
  @font-face { font-family: Fredoka; src: url('${font('fredoka/files/fredoka-latin-700-normal.woff2')}'); font-weight: 700; }
  @font-face { font-family: Nunito; src: url('${font('nunito/files/nunito-latin-800-normal.woff2')}'); font-weight: 800; }
  html,body { margin:0; width:100%; height:100%; overflow:hidden; background:#224F4A; }
  .bg { position:absolute; inset:0; background:url('${shot}') center/cover; filter:saturate(1.05); }
  .shade { position:absolute; inset:0; background:linear-gradient(90deg, rgba(34,79,74,.92) 0%, rgba(34,79,74,.75) 38%, rgba(34,79,74,0) 70%); }
  .text { position:absolute; left:6%; top:50%; transform:translateY(-50%); max-width:52%; }
  h1 { margin:0; font: 700 ${small ? 7.5 : 9.5}vw/0.9 Fredoka; color:#FFF2D7; transform:rotate(-3deg); -webkit-text-stroke: .5vw #233D3B; paint-order: stroke fill; filter: drop-shadow(0 .6vw 0 #233D3B); }
  h1 span { color:#F2B743; }
  p { margin:2.2vw 0 0; display:inline-block; font: 800 ${small ? 2 : 2.3}vw/1.25 Nunito; color:#233D3B; background:#FFF2D7; border:.35vw solid #233D3B; border-radius:1.4vw; padding:.8vw 1.4vw; box-shadow:0 .5vw 0 #233D3B; }
</style></head><body><div class="bg"></div><div class="shade"></div><div class="text"><h1>${title}</h1><p>${line}</p></div></body></html>`;

let server, browser;
try {
  await mkdir(path.join(out, 'gallery'), { recursive: true });
  server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
  for (let i = 0; i < 120; i++) { try { if ((await fetch(URL)).ok) break; } catch { /* starting */ } await new Promise(r => setTimeout(r, 250)); }
  // Chrome's own headless mode on the real GPU draws the game at full speed; the software renderer manages about 4 frames a second, too few to film.
  browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] })
    .catch(() => chromium.launch({ headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] }));

  if (what === 'stills' || what === 'all') {
    // 1500x1000: a 1200x800 window at 1.25x, the HUD's desktop layout.
    const page = await browser.newPage({ viewport: { width: 1200, height: 800 }, deviceScaleFactor: 1.25 });
    page.setDefaultTimeout(30000);
    const still = async (name, settle = 1200) => { await page.waitForTimeout(settle); await writeFile(path.join(out, 'gallery', `${name}.png`), await page.screenshot({ type: 'png' })); console.log('still', name); };
    await ready(page); await page.evaluate(standIn, {}); await page.waitForTimeout(3500);
    await still('01-the-rooftop');
    await tap(page, 'Build'); await page.getByRole('button', { name: /Preview Bistro table/ }).click(); await tap(page, 'Move furniture right'); await still('02-build');
    await tap(page, 'Cancel placement'); await tap(page, 'Garden'); await still('03-garden');
    await tap(page, 'Close panel'); await tap(page, 'Team'); await still('04-team');
    await tap(page, 'Close panel');
    await page.evaluate(async () => { const { restaurant } = await import('/src/management/engine.ts'); restaurant.open(); restaurant.setSpeed(3); });
    await still('05-service', 9000);
    await page.evaluate(resultCard); await still('06-result-card', 1800);
    await ready(page); await page.evaluate(standIn, {}); await page.waitForTimeout(2500);
    await tap(page, 'Neighborhood view'); await still('07-the-neighborhood', 2500);
    await ready(page); await page.evaluate(standIn, { tier: 4, bar: true, window: true, cash: 6400 }); await page.waitForTimeout(2500); await tap(page, 'Zoom in'); await tap(page, 'Zoom in'); await still('08-bar-and-takeaway', 2500);
    await ready(page); await page.evaluate(standIn, { tier: 6, upstairs: true, cash: 9100 }); await page.waitForTimeout(2500);
    await tap(page, 'Show the second floor'); await still('09-second-floor', 2000);
    await ready(page); await page.evaluate(standIn, {}); await page.waitForTimeout(1500);
    await page.getByRole('button', { name: /Test Kitchen/ }).first().click(); await page.getByRole('button', { name: /Let.s cook/ }).waitFor(); await still('10-test-kitchen', 2500);
    await page.evaluate(kitchenWatch, 1); await page.evaluate(kitchenAdvance, 40); await still('11-cooking', 2500);
    await page.evaluate(kitchenWatch, 2); await page.evaluate(kitchenAdvance, 75); await still('12-last-call', 2500);
    await page.close();
    // Three phones on the game's teal: planning, a service, the result card.
    const phone = await browser.newPage({ viewport: { width: 375, height: 760 }, deviceScaleFactor: 2, hasTouch: true });
    const shots = [];
    await ready(phone); await phone.evaluate(standIn, {}); await phone.waitForTimeout(3500); shots.push(await phone.screenshot({ type: 'png' }));
    await phone.evaluate(async () => { const { restaurant } = await import('/src/management/engine.ts'); restaurant.open(); restaurant.setSpeed(3); }); await phone.waitForTimeout(9000); shots.push(await phone.screenshot({ type: 'png' }));
    await phone.evaluate(resultCard); await phone.waitForTimeout(1800); shots.push(await phone.screenshot({ type: 'png' }));
    await phone.close();
    const strip = await browser.newPage({ viewport: { width: 1500, height: 1000 } });
    await strip.setContent(`<body style="margin:0;height:1000px;display:flex;gap:56px;align-items:center;justify-content:center;background:#224F4A">${shots.map(b => `<img src="data:image/png;base64,${b.toString('base64')}" style="height:880px;border:8px solid #233D3B;border-radius:44px;box-shadow:0 14px 0 #142f2c">`).join('')}</body>`);
    await strip.waitForTimeout(500); await writeFile(path.join(out, 'gallery', '13-on-a-phone.png'), await strip.screenshot({ type: 'png' })); console.log('still 13-on-a-phone');
    // The thumbnail: the rooftop with the name on it.
    const bg = `data:image/png;base64,${(await readFile(path.join(out, 'gallery', '01-the-rooftop.png'))).toString('base64')}`;
    await strip.setContent(card(bg, 'Flip<br><span>and Fry</span>', 'A rooftop restaurant, one night a day,<br>inside a Reddit post.'));
    await strip.waitForTimeout(800); await writeFile(path.join(out, 'thumbnail.png'), await strip.screenshot({ type: 'png' })); console.log('thumbnail');
    await strip.close();
  }

  if (what === 'video' || what === 'all') {
    // Each clip is its own recording; it is trimmed from the moment its scene is set, then the clips are joined.
    const tmp = path.join(out, '.clips'); await rm(tmp, { recursive: true, force: true }); await mkdir(tmp, { recursive: true });
    const caption = (page, text) => page.evaluate(t => {
      let el = document.getElementById('demo-caption');
      if (!el) { el = document.createElement('div'); el.id = 'demo-caption'; el.setAttribute('aria-hidden', 'true'); Object.assign(el.style, { position: 'fixed', left: '50%', top: '14px', transform: 'translateX(-50%)', zIndex: 9999, font: '600 24px Fredoka, sans-serif', color: '#fff', background: '#DC533C', border: '3px solid #233D3B', borderRadius: '999px', padding: '6px 20px', boxShadow: '0 4px 0 #233D3B', textShadow: '0 2px #9e362b', whiteSpace: 'nowrap', pointerEvents: 'none', transition: 'opacity .3s' }); document.body.appendChild(el); }
      el.textContent = t; el.style.opacity = t ? '1' : '0';
    }, text);
    const clips = [];
    /**
     * Record one clip: set the scene up unfilmed, then film `seconds` from Chrome's own screencast. Playwright's built-in recorder fell
     * seconds behind while the dev build loaded; the screencast starts when the scene is set and every frame carries its capture time.
     */
    const clip = async (name, seconds, scene, { width = 1280, height = 720 } = {}) => {
      const page = await browser.newPage({ viewport: { width, height }, hasTouch: width < 640 }); page.setDefaultTimeout(30000);
      const cdp = await page.context().newCDPSession(page), frames = [];
      cdp.on('Page.screencastFrame', f => { frames.push({ data: f.data, t: f.metadata.timestamp }); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => undefined); });
      let from = 0;
      await scene(page, async () => { from = Date.now() / 1000; await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, maxWidth: width, maxHeight: height, everyNthFrame: 1 }); }, t => caption(page, t));
      const until = Date.now() / 1000; await cdp.send('Page.stopScreencast').catch(() => undefined); await page.close();
      // Frames to files, each shown until the next one (the screen sends a frame only when something changed).
      const dir = path.join(tmp, name); await mkdir(dir, { recursive: true });
      const kept = frames.filter(f => f.t >= from - .05).sort((a, b) => a.t - b.t), lines = [];
      if (!kept.length) throw new Error(`no frames for ${name}`);
      for (const [k, f] of kept.entries()) {
        const file = path.join(dir, `${String(k).padStart(5, '0')}.jpg`).replace(/\\/g, '/');
        await writeFile(file, Buffer.from(f.data, 'base64'));
        lines.push(`file '${file}'`, `duration ${Math.max(.001, (kept[k + 1]?.t ?? until) - Math.max(f.t, from)).toFixed(4)}`);
      }
      lines.push(`file '${path.join(dir, `${String(kept.length - 1).padStart(5, '0')}.jpg`).replace(/\\/g, '/')}'`);
      await writeFile(path.join(dir, 'frames.txt'), lines.join('\n'));
      clips.push({ name, list: path.join(dir, 'frames.txt'), seconds, width, height }); console.log('clip', name, kept.length, 'frames', (until - from).toFixed(1), 's');
    };
    const title = (shot, big, line, s) => async (page, go) => { await page.setContent(card(shot, big, line, true)); await page.waitForTimeout(700); await go(); await page.waitForTimeout(s * 1000 + 300); };
    const shot1 = `data:image/png;base64,${(await readFile(path.join(out, 'gallery', '01-the-rooftop.png'))).toString('base64')}`;
    await clip('title', 3.5, title(shot1, 'Flip<br><span>and Fry</span>', 'A rooftop restaurant, one night a day, on Reddit', 3.5));
    await clip('headline', 6, async (page, go, cap) => { await ready(page); await page.evaluate(standIn, {}); await page.waitForTimeout(3500); await go(); await cap('Every day, a new neighborhood headline'); await page.waitForTimeout(3000); await tap(page, 'Rotate view'); await page.waitForTimeout(3300); });
    await clip('build', 9, async (page, go, cap) => { await ready(page); await page.evaluate(standIn, {}); await page.waitForTimeout(3500); await go(); await cap('Build your rooftop'); await page.waitForTimeout(800); await tap(page, 'Build'); await page.waitForTimeout(1500); await page.getByRole('button', { name: /Preview Bistro table/ }).click(); await page.waitForTimeout(1300); await tap(page, 'Move furniture right'); await page.waitForTimeout(700); await tap(page, 'Move furniture right'); await page.waitForTimeout(1000); await page.getByRole('button', { name: 'Confirm' }).click(); await page.waitForTimeout(3200); });
    await clip('service', 11, async (page, go, cap) => { await ready(page); await page.evaluate(standIn, {}); await page.waitForTimeout(3500); await go(); await cap('Open the doors for one night'); await page.waitForTimeout(1200); await page.getByRole('button', { name: 'Open restaurant' }).click(); await page.evaluate(async () => { const { restaurant } = await import('/src/management/engine.ts'); restaurant.setSpeed(3); }); await page.waitForTimeout(4500); await cap('Seat, cook and serve, or let your crew do it'); await page.waitForTimeout(5800); });
    await clip('card', 5, async (page, go, cap) => { await ready(page); await page.evaluate(standIn, {}); await page.waitForTimeout(2500); await page.evaluate(resultCard); await page.waitForTimeout(1500); await go(); await cap('Reddit replays your night: up to three stars'); await page.waitForTimeout(5300); });
    await clip('garden', 6, async (page, go, cap) => { await ready(page); await page.evaluate(standIn, {}); await page.waitForTimeout(3500); await go(); await cap('Between nights: a garden on real timers'); await page.waitForTimeout(800); await tap(page, 'Garden'); await page.waitForTimeout(5500); });
    await clip('kitchen', 10, async (page, go, cap) => { await ready(page); await page.evaluate(standIn, {}); await page.waitForTimeout(1500); await page.getByRole('button', { name: /Test Kitchen/ }).first().click(); await page.getByRole('button', { name: /Let.s cook/ }).waitFor(); await page.waitForTimeout(2500); await go(); await cap('The Test Kitchen: cook by hand'); await page.waitForTimeout(2000); await page.evaluate(kitchenWatch, 1); await page.evaluate(kitchenAdvance, 12); await page.waitForTimeout(8300); });
    await clip('neighbors', 5, async (page, go, cap) => { await ready(page); await page.evaluate(standIn, {}); await page.waitForTimeout(3500); await go(); await cap('Visit neighbors, cook together online'); await page.waitForTimeout(700); await tap(page, 'Neighborhood view'); await page.waitForTimeout(4600); });
    await clip('grow', 6, async (page, go, cap) => { await ready(page); await page.evaluate(standIn, { tier: 6, upstairs: true, bar: true, cash: 9100 }); await page.waitForTimeout(3500); await go(); await cap('Seven tiers: a bar, a second floor, a chef’s table'); await page.waitForTimeout(2600); await tap(page, 'Show the second floor'); await page.waitForTimeout(3700); });
    await clip('end', 3, title(shot1, 'Flip<br><span>and Fry</span>', 'Play today’s post on r/flip_and_fry_dev', 3));
    // The full tour: the same clips, plus the rest of the game.
    await clip('panels', 12, async (page, go, cap) => { await ready(page); await page.evaluate(standIn, {}); await page.waitForTimeout(3500); await go(); await cap('Hire and train your crew'); await tap(page, 'Team'); await page.waitForTimeout(3500); await cap('Set the menu and the prices'); await tap(page, 'Menu'); await page.waitForTimeout(3500); await cap('Goals, today’s round and the books'); await tap(page, 'Goals'); await page.waitForTimeout(4500); });
    await clip('lastcall', 14, async (page, go, cap) => { await ready(page); await page.evaluate(standIn, {}); await page.waitForTimeout(1500); await page.getByRole('button', { name: /Test Kitchen/ }).first().click(); await page.getByRole('button', { name: /Let.s cook/ }).waitFor(); await page.waitForTimeout(1500); await page.evaluate(kitchenWatch, 2); await page.evaluate(kitchenAdvance, 50); await page.waitForTimeout(800); await go(); await cap('Nine shifts, with spills, flickers and VIP rushes'); await page.waitForTimeout(14300); });
    await clip('online', 6, async (page, go, cap) => { await ready(page); await page.evaluate(standIn, {}); await page.waitForTimeout(1500); await page.getByRole('button', { name: /Test Kitchen/ }).first().click(); await page.getByRole('button', { name: /Let.s cook/ }).waitFor(); await page.evaluate(async () => { const m = await import('/src/client/kitchen-online.ts'); m.connectKitchenOnline(async () => ({ status: 200, body: { channel: 'kcoop_demo', level: 0, date: '2026-12-09', headline: 'rush', host: 'you', helper: null } }), () => undefined, () => undefined); }); await page.getByRole('radio', { name: /Couch co-op/ }).click(); await page.waitForTimeout(1500); await go(); await cap('Two chefs on two devices, in lockstep'); await page.waitForTimeout(6300); });
    await clip('banquet', 7, async (page, go, cap) => { await ready(page); await page.evaluate(standIn, { tier: 7, banquet: true, cash: 12000 }); await page.waitForTimeout(3500); await go(); await cap('Sundays at tier 7: the chef’s table'); await page.waitForTimeout(1500); await page.getByRole('button', { name: 'Open restaurant' }).click(); await page.evaluate(async () => { const { restaurant } = await import('/src/management/engine.ts'); restaurant.setSpeed(2); }); await page.waitForTimeout(5800); });
    await clip('phone', 9, async (page, go, cap) => { await ready(page); await page.evaluate(standIn, {}); await page.waitForTimeout(3500); await go(); await page.waitForTimeout(2500); await tap(page, 'Build'); await page.waitForTimeout(2500); await tap(page, 'Close panel'); await page.waitForTimeout(600); await page.getByRole('button', { name: 'Open restaurant' }).click(); await page.evaluate(async () => { const { restaurant } = await import('/src/management/engine.ts'); restaurant.setSpeed(3); }); await page.waitForTimeout(3700); }, { width: 390, height: 720 });

    // Cut and join. Every clip becomes 1280x720 at 30 fps (a phone clip is centred on the game's teal), then the two edits are concatenated.
    const cut = async (c, seconds = c.seconds) => {
      const file = path.join(tmp, `${c.name}-${seconds}.mp4`);
      const fit = c.width === 1280 ? 'scale=1280:720' : 'scale=-2:720,pad=1280:720:(ow-iw)/2:0:color=0x224F4A';
      execFileSync(ffmpeg, ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', c.list, '-t', String(seconds), '-vf', `${fit},fps=30,format=yuv420p`, '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', file]);
      return file;
    };
    const join = async (names, target) => {
      const list = path.join(tmp, `${path.basename(target)}.txt`), files = [];
      for (const n of names) { const [name, seconds] = Array.isArray(n) ? n : [n]; files.push(await cut(clips.find(c => c.name === name), seconds)); }
      await writeFile(list, files.map(f => `file '${f.replace(/\\/g, '/')}'`).join('\n'));
      execFileSync(ffmpeg, ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', '-movflags', '+faststart', target]);
      console.log('video', target);
    };
    await join([['title', 3], ['headline', 5], ['build', 7.5], ['service', 9.5], ['card', 4.5], ['garden', 5], ['kitchen', 9], ['neighbors', 4], ['grow', 5.5], ['end', 3]], path.join(out, 'flip-and-fry-game-cut.mp4')); // 56 seconds: judges stop at one minute
    await join(['title', 'headline', 'build', 'panels', 'service', 'card', 'garden', 'kitchen', 'lastcall', 'online', 'neighbors', 'grow', 'banquet', 'phone', 'end'], path.join(out, 'flip-and-fry-full-tour.mp4'));
    await rm(tmp, { recursive: true, force: true });
  }
} finally { await browser?.close(); server?.kill(); }
