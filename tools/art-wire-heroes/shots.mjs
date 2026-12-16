// ART-WIRE heroes (docs/notes/art-wire-heroes.md): the art of PR #836 and #837 in the game, at the three upright phones, into
// docs/samples/art-wire-heroes/: the Heroes tab with the calm idles (`field-<w>`), a fight seen from behind with the new rears
// (`fight-<w>`, the party close up `fight-<w>-close`), and an attack held on a drawn in-between (`attack-<w>`, with the hero's crop `attack-<w>-<kind>-close`):
// the fight is paused on the frame a hero's body shows a drawn step, found from the sprite's own texture (a strip is one row of two
// cels). Fails on a page error, or when no in-between is seen. Shots are written as PNG; the samples kept are those turned to WebP
// (quality 82) to keep the repository light.
//
//   npm run web && node tools/art-wire-heroes/shots.mjs [393 360 412]
import { mkdirSync } from 'node:fs';
import { serve, openGame, toField, playwright, chromiumPath, midSave } from '../hero-field/lib.mjs';

const OUT = process.env.OUT ?? 'docs/samples/art-wire-heroes';
mkdirSync(OUT, { recursive: true });
const ALL = { 393: 852, 360: 780, 412: 915 };
const SIZES = (process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(ALL)).map((w) => [Number(w), ALL[w]]);
// (the heroes whose idles were painted calm, owned, so the field shows them)
const CALM = ['mercenary', 'beastmaster', 'cleric', 'kraken', 'samurai', 'reaper', 'arcBlade', 'astrax', 'barbarian', 'gunslinger', 'satyr', 'warlock', 'shambler', 'dreadPirate', 'rifleBot', 'nightstalker'];
// (a party with new rears and rear in-betweens: the Arc Blade and Astrax drawn again, the Knight, Reaper and Archer's steps)
const PARTY = ['arcBlade', 'knight', 'reaper', 'archer', 'astrax'];
const save = () => { const s = midSave(); s.unlocked = [...new Set([...CALM, ...PARTY, ...s.unlocked])]; s.party = PARTY; s.xp = Object.fromEntries(s.unlocked.map((k) => [k, 99999])); return s; };

const server = serve();
const port = server.address().port;
const browser = await playwright.chromium.launch({ executablePath: chromiumPath(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let bad = 0;
for (const [w, h] of SIZES) {
  const { context, page, errors } = await openGame(browser, port, { width: w, height: h, scale: 2, save: save() });
  await toField(page);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${OUT}/field-${w}.png` });
  // (a fight: the party deployed on the near rows, walking up the board away from the camera)
  await page.evaluate(async (party) => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'beasts' }, stage: 5, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
    document.getElementById('home').hidden = true;
    g.startRun(r);
    await new Promise((res) => setTimeout(res, 600));
    g.autoArrange(true);
    await new Promise((res) => setTimeout(res, 600));
  }, PARTY);
  await page.evaluate(() => document.getElementById('fight').click());
  for (let i = 0; i < 6; i++) {
    const had = await page.evaluate(() => { const c = document.getElementById('tutorialCard'); if (!c || c.hidden || !c.offsetParent) return false; const b = [...c.querySelectorAll('button')].pop(); b?.click(); return !!b; });
    if (!had) break;
    await page.waitForTimeout(400);
  }
  await page.evaluate(() => { for (const u of window.__game.b.units) if (u.side === 'foe') { u.maxHp = Math.max(u.maxHp, 1e6); u.hp = u.maxHp; } });
  await page.waitForTimeout(1800);
  await page.screenshot({ path: `${OUT}/fight-${w}.png` });
  // (and the party close up: the box round every hero on the board)
  const party = await page.evaluate(() => {
    const g = window.__game;
    const r = g.app.canvas.getBoundingClientRect();
    const k = r.width / g.app.screen.width;
    const boxes = [...g.sprites].filter(([id]) => g.b.units.find((u) => u.id === id && u.side === 'hero' && u.alive)).map(([, s]) => s.root.getBounds());
    if (!boxes.length) return null;
    const x0 = Math.min(...boxes.map((b) => b.minX)), x1 = Math.max(...boxes.map((b) => b.maxX)), y0 = Math.min(...boxes.map((b) => b.minY)), y1 = Math.max(...boxes.map((b) => b.maxY));
    return { x: r.left + x0 * k, y: r.top + y0 * k, w: (x1 - x0) * k, h: (y1 - y0) * k };
  });
  if (party) {
    const x = Math.max(0, party.x - 20), y = Math.max(0, party.y - 20);
    await page.screenshot({ path: `${OUT}/fight-${w}-close.png`, clip: { x, y, width: Math.min(w - x, party.w + 40), height: Math.min(h - y, party.h + 40) } });
  }
  // (an attack held on its drawn step: each frame, any hero whose body shows a strip's cel pauses the fight)
  await page.evaluate(() => {
    const g = window.__game;
    window.__tween = null;
    const look = () => {
      if (window.__tween) return;
      for (const [id, s] of g.sprites) {
        const u = g.b.units.find((x) => x.id === id);
        const t = s.body?.texture;
        if (!u || u.side !== 'hero' || !t?.source) continue;
        if (t.source.height === t.frame.height && t.source.width === 2 * t.frame.width && t.frame.y === 0) {
          g.paused = 'tips';
          const box = s.root.getBounds();
          const r = g.app.canvas.getBoundingClientRect();
          const k = r.width / g.app.screen.width;
          window.__tween = { kind: u.def, cel: t.frame.x === 0 ? 'wind-up' : 'follow-through', x: r.left + box.minX * k, y: r.top + box.minY * k, w: (box.maxX - box.minX) * k, h: (box.maxY - box.minY) * k };
          return;
        }
      }
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  const seen = await page.waitForFunction(() => window.__tween, null, { timeout: 30000 }).then((x) => x.jsonValue()).catch(() => null);
  if (!seen) { console.log(`FAIL ${w}: no in-between seen`); bad++; }
  else {
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${OUT}/attack-${w}.png` });
    const pad = 30;
    const clip = { x: Math.max(0, seen.x - pad), y: Math.max(0, seen.y - pad), width: Math.min(w, seen.w + 2 * pad), height: Math.min(h, seen.h + 2 * pad) };
    await page.screenshot({ path: `${OUT}/attack-${w}-${seen.kind}-close.png`, clip });
    console.log(`ok   ${w}: ${seen.kind}'s ${seen.cel} in-between held`);
    await page.evaluate(() => { window.__game.paused = null; });
  }
  if (errors.length) { console.log(`FAIL ${w}: page errors`, errors); bad++; }
  await context.close();
}
await browser.close();
server.close();
if (bad) process.exit(1);
