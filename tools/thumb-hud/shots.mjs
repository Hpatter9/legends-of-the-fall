// THUMB-HUD's browser check and photographs (docs/notes/thumb-hud.md). At each upright size:
//   fight-closed, fight-open      the fight with the king's spell button shut, and its fan open (the nodes burst out of it)
//   aiming                        a node tapped (Meteor): the other nodes step back, the button shows the cross, the tiles show under a finger
//   dragcast                      press on the button, drag out over a node and on to the board (the icon over the finger, the tiles lit),
//                                 then let go: the spell is cast (the mana falls) and the fan shuts
//   merge-held                    a bench knight held over the board: drawn lifted over the finger, its match pulsing gold
//   merge-snap                    the finger let a finger's width off the match: the held knight snaps onto it with "Merge → ★★"; let go,
//                                 it merges (the check)
//   merge-tap                     tap to merge: an archer's card tapped, its match lit, and the Merge button on the cards
// It exits 1 on a failed check. With TAG=before (a build of main as ROOT) it takes the same moments as the old HUD has them.
//
//   npm run web && node tools/thumb-hud/shots.mjs
//   ROOT=<a build of main> TAG=before node tools/thumb-hud/shots.mjs
import { mkdirSync } from 'node:fs';
import { serve, launch } from '../calmap/lib.mjs';

const ROOT = process.env.ROOT ?? 'out/web';
const OUT = process.env.OUT ?? 'docs/samples/thumb-hud';
const TAG = process.env.TAG ?? 'after';
const after = TAG !== 'before';
const PORT = Number(process.env.PORT ?? 8143);
const ALL = [[393, 852], [360, 780], [412, 915]];
const SIZES = process.env.SIZES ? ALL.filter(([w]) => process.env.SIZES.split(',').includes(String(w))) : ALL;
mkdirSync(OUT, { recursive: true });

const PARTY = ['knight', 'cleric', 'archer', 'wizard', 'samurai'];
const SPELLS = ['heal', 'meteor', 'haste', 'shield', 'chain', 'frost', 'rally', 'quake', 'smite', 'resurrect', 'poison', 'cleanse', 'blink', 'hex', 'lance', 'renewal'];
const ARMIES_WON = Object.fromEntries(['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres'].map((id) => [id, { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 255, 1: 255, 2: 255, 3: 255, 4: 255 }, hard: { 1: { won: 15, clears: 1 }, 2: { won: 15, clears: 1 } } }]));
const TUTORIALS = ['pause', 'autoMerge', 'traitPerks', 'spellSlots', 'daily', 'eidolons', 'castle', 'autoRunes', 'nemesis', 'chapel', 'talents', 'secondSkill', 'duels', 'warHorn', 'ultimates', 'autoPlace', 'tavern', 'summoning', 'council', 'hunts', 'spare', 'tiers', 'hall', 'armyWeakness', 'weeklyTrial', 'shop'];
const META = { seed: 7, crowns: 0, unlocked: PARTY, party: PARTY, chapel: true, xp: Object.fromEntries(PARTY.map((k) => [k, 99999])), spellbook: { owned: SPELLS }, spellAuto: false,
  // (KING-FIRST: the fight's spells are the king's slots: the Steel king's free Shield Bash, Pike Wall and Shield, paid and cast on a tile; none
  // casts over the whole field, which a drag out to Shield would set off on its way)
  king: { xp: 0, told: 1, converted: true, owned: ['iron_stag', 'ash_empress', 'sun_viper'], trees: { iron_stag: { nodes: { shieldBash: { r: 1 }, pikeWall: { r: 1 }, shield: { r: 1 } }, passives: {}, slots: ['shieldBash', 'pikeWall', 'shield'] } } },
  eidolons: { horn: 1000, bound: ['gorm'], chosen: 'gorm', confirmed: true }, armies: ARMIES_WON, featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'], bestStage: 14, opened: ['undead', 'beasts', 'castle'], tutorials: TUTORIALS };
const QUIET = '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip, .toast, .coach, #coach { display: none !important; }';

const srv = serve(ROOT, PORT);
const browser = await launch();
let bad = 0;
let errors = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++; };
const wait = (page, ms) => page.waitForTimeout(ms);
const shot = (page, name, w) => page.screenshot({ path: `${OUT}/${TAG}-${name}-${w}.png` });

async function open(w, h) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { errors++; console.log('PAGE ERROR', e.message); });
  await page.addInitScript(() => {
    let z = 0x2545f491;
    Math.random = () => ((z = (Math.imul(z ^ (z >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) | 0) >>> 0) / 4294967296;
  });
  await page.goto(`http://localhost:${PORT}/?x=1`);
  await page.evaluate((meta) => {
    localStorage.clear();
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1 }));
    localStorage.setItem('legends.meta', JSON.stringify(meta));
  }, META);
  await page.goto(`http://localhost:${PORT}/`);
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 60000 });
  await wait(page, 1200);
  await page.addStyleTag({ content: QUIET });
  return { ctx, page };
}

/** A beasts army's wave 5, the five placed; a second knight and a second archer wait on the bench. */
const deploy = (page) => page.evaluate(async (party) => {
  const g = window.__game;
  const r = JSON.parse(JSON.stringify(g.run));
  const kinds = [...party, 'knight', 'archer'];
  Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'beasts' }, stage: 5, over: false, cleared: false, gold: 0, event: undefined, roster: kinds.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
  document.getElementById('home').hidden = true;
  g.startRun(r);
  await new Promise((res) => setTimeout(res, 600));
  g.autoArrange(true);
  await new Promise((res) => setTimeout(res, 600));
}, PARTY);

/** A box's middle. */
const mid = (b) => ({ x: b.x + b.width / 2, y: b.y + b.height / 2 });

/** A fielded hero's feet on the screen, by roster id. */
const feetOf = (page, tag) => page.evaluate((tag) => {
  const g = window.__game;
  const u = g.b.units.find((x) => x.tag === tag);
  const sp = g.sprites.get(u.id);
  const p = sp.root.getGlobalPosition();
  const c = g.app.canvas.getBoundingClientRect();
  return { x: c.left + p.x, y: c.top + p.y, tall: sp.tall * g.world.scale.x };
}, tag);

const roster = (page) => page.evaluate(() => window.__game.run.roster.map((x) => `${x.id}:${x.kind}${x.grade}`).join(' '));

/** Drag with the mouse in `n` steps, holding at the end (not let go). */
async function dragTo(page, from, to, n = 12) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  for (let i = 1; i <= n; i++) await page.mouse.move(from.x + ((to.x - from.x) * i) / n, from.y + ((to.y - from.y) * i) / n);
}

for (const [w, h] of SIZES) {
  /* ---------------------------------------------------------------- the spells */
  {
    const { ctx, page } = await open(w, h);
    await deploy(page);
    await page.evaluate(() => document.getElementById('fight').click());
    await wait(page, 1200);
    // (full mana, every cooldown over, Auto spells off)
    // (and the foes made to last, so the fight is still on for every step)
    const fill = () => page.evaluate(() => { const b = window.__game.b; b.spells.mana = 10; for (const k of Object.keys(b.spells.ready)) b.spells.ready[k] = 0; for (const u of b.units) if (u.side === 'foe' && u.alive) { u.maxHp = Math.max(u.maxHp, 1e6); u.hp = u.maxHp; } });
    await fill();
    await wait(page, 300);
    await shot(page, 'fight-closed', w);
    if (after) {
      const btn = await page.locator('#spellBtn').boundingBox();
      const panel = await page.evaluate(() => document.getElementById('panel').getBoundingClientRect().top);
      const horn = await page.evaluate(() => { const e = document.querySelector('#panel > .ehFight'); const r = e?.getBoundingClientRect(); return r && r.width ? { x: r.left, y: r.top, right: r.right } : null; });
      check(!!btn && w - (btn.x + btn.width) <= 10 && btn.y + btn.height <= panel && panel - (btn.y + btn.height) <= 14, `spells-${w}: the button sits low on the right (COMBAT-KING), on the hero rows' edge (${btn && Math.round(btn.x)}, ${btn && Math.round(btn.y)}, panel ${Math.round(panel)})`);
      check(btn && btn.y > h * 0.55, `spells-${w}: in the lower part of the screen, a thumb's reach (${btn && Math.round(btn.y)} of ${h})`);
      check(!horn || horn.right + 40 < btn.x, `spells-${w}: clear of the War Horn`);
      const top = await page.evaluate(() => document.querySelectorAll('#hudSpells .spell, #spellCards').length);
      check(top === 0, `spells-${w}: no spell orbs left in the top row`);
      const ready = await page.evaluate(() => document.getElementById('spellBtn').classList.contains('ready'));
      check(ready, `spells-${w}: the button glows when a spell is ready`);
      // (tap it: the fan opens)
      await page.locator('#spellBtn').click();
      await wait(page, 600);
      await fill();
      await shot(page, 'fight-open', w);
      const nodes = await page.evaluate(() => [...document.querySelectorAll('.sfNodes .sfNode')].map((n) => { const r = n.getBoundingClientRect(); return { id: n.dataset.id, free: n.querySelector('.sfCost')?.textContent === 'Free', x: r.left + r.width / 2, y: r.top + r.height / 2, l: r.left, r: r.right, t: r.top, b: r.bottom, o: getComputedStyle(n).opacity }; }));
      check(nodes.length >= 3 && nodes.every((n) => n.o === '1' && n.l >= 0 && n.r <= w && n.t >= 0 && n.b <= panel), `spells-${w}: ${nodes.length} nodes out, on the screen, over the board (${nodes.map((n) => `${n.id}@${Math.round(n.x)},${Math.round(n.y)}`).join(' ')})`);
      // (KING-FIRST 6, hand casting: no Auto spells switch anywhere: the spells are cast by hand)
      const spellAuto = await page.evaluate(() => document.querySelectorAll('.sfAuto, .fhAutoSpell').length);
      check(spellAuto === 0, `spells-${w}: no Auto spells switch, beside the button or in the HUD (${spellAuto})`);
      // (tap the button again: it shuts)
      await page.locator('#spellBtn').click();
      await wait(page, 300);
      check(await page.evaluate(() => !document.body.classList.contains('spellFanOpen') && document.querySelector('.sfNodes').hidden), `spells-${w}: a second tap shuts it`);
      // (tap it, tap Meteor: it waits for its tile; a finger over the board shows where)
      await page.locator('#spellBtn').click();
      await wait(page, 450);
      await fill();
      // (KING-FIRST: the king's slots lead with a free Basic, which costs no mana: the checks read the mana falling, so a paid spell cast on a
      // tile is taken)
      const meteor = nodes.find((n) => n.id === 'lance') ?? nodes.find((n) => n.id === 'meteor') ?? nodes.find((n) => n.id === 'shield') ?? nodes.find((n) => !n.free) ?? nodes[0];
      await page.mouse.click(meteor.x, meteor.y);
      await wait(page, 250);
      const target = await page.evaluate(() => {
        const g = window.__game;
        const foe = g.b.units.find((u) => u.side === 'foe' && u.alive && g.sprites.get(u.id));
        const sp = g.sprites.get(foe.id);
        const p = sp.root.getGlobalPosition();
        const c = g.app.canvas.getBoundingClientRect();
        return { x: c.left + p.x, y: c.top + p.y };
      });
      await page.mouse.move(target.x, target.y);
      await wait(page, 200);
      const armed = await page.evaluate(() => ({ spell: document.querySelector('.sfNode.armed')?.dataset.id, x: document.getElementById('spellBtn').classList.contains('aiming'), hint: document.getElementById('spellHint').textContent }));
      await shot(page, 'aiming', w);
      check(armed.spell === meteor.id && armed.x && /cancel/.test(armed.hint), `spells-${w}: ${meteor.id} chosen, the button's cross and the line say how to put it back ("${armed.hint}")`);
      const mana0 = await page.evaluate(() => window.__game.b.spells.mana);
      await page.mouse.click(target.x, target.y);
      await wait(page, 300);
      const mana1 = await page.evaluate(() => window.__game.b.spells.mana);
      check(mana1 < mana0 - 0.5 && (await page.evaluate(() => !document.body.classList.contains('spellFanOpen'))), `spells-${w}: a tap on the board casts it (mana ${mana0.toFixed(1)} → ${mana1.toFixed(1)}) and the fan shuts`);
      // (in one motion: press on the button, out over a node, on to a foe; held there for the photograph, then let go)
      await fill();
      await wait(page, 200);
      const b0 = mid(await page.locator('#spellBtn').boundingBox());
      await page.mouse.move(b0.x, b0.y);
      await page.mouse.down();
      // (the burst done: the nodes where they settle)
      await wait(page, 550);
      const fanned = await page.evaluate(() => [...document.querySelectorAll('.sfNodes .sfNode')].map((n) => { const r = n.getBoundingClientRect(); return { id: n.dataset.id, x: r.left + r.width / 2, y: r.top + r.height / 2 }; }));
      const pick = fanned.find((n) => n.id === meteor.id);
      for (let i = 1; i <= 8; i++) await page.mouse.move(b0.x + ((pick.x - b0.x) * i) / 8, b0.y + ((pick.y - b0.y) * i) / 8);
      await wait(page, 60);
      const t2 = await page.evaluate(() => {
        const g = window.__game;
        const foe = g.b.units.find((u) => u.side === 'foe' && u.alive && g.sprites.get(u.id));
        const p = g.sprites.get(foe.id).root.getGlobalPosition();
        const c = g.app.canvas.getBoundingClientRect();
        return { x: c.left + p.x, y: c.top + p.y + 24 };
      });
      // (out over open board first, clear of the fan (a foe may stand under a node), then on to the foe)
      const via = { x: Math.min(w - 40, pick.x + 150), y: pick.y - 120 };
      for (let i = 1; i <= 6; i++) await page.mouse.move(pick.x + ((via.x - pick.x) * i) / 6, pick.y + ((via.y - pick.y) * i) / 6);
      for (let i = 1; i <= 8; i++) await page.mouse.move(via.x + ((t2.x - via.x) * i) / 8, via.y + ((t2.y - via.y) * i) / 8);
      await wait(page, 120);
      const mid2 = await page.evaluate(() => ({ ghost: !document.querySelector('.sfGhost').hidden, hint: document.getElementById('spellHint').textContent }));
      await shot(page, 'dragcast', w);
      const m2 = await page.evaluate(() => window.__game.b.spells.mana);
      await page.mouse.up();
      await wait(page, 300);
      const m3 = await page.evaluate(() => window.__game.b.spells.mana);
      check(mid2.ghost && m3 < m2 - 0.5, `spells-${w}: drag-cast in one motion: the icon rides over the finger ("${mid2.hint}"), and letting go casts (mana ${m2.toFixed(1)} → ${m3.toFixed(1)})`);
      // (the fight runs at a quarter pace while the fan is open: KING-FIRST 6, the design's figure; THUMB-HUD had a half)
      await page.locator('#spellBtn').click();
      await wait(page, 1200);
      const pace = await page.evaluate(() => window.__game.aimPace);
      await page.locator('#spellBtn').click();
      await wait(page, 1200);
      const pace2 = await page.evaluate(() => window.__game.aimPace);
      check(pace === 0.25 && pace2 === 1, `spells-${w}: the fight eases to a quarter pace while the fan is open, and back (${pace}, ${pace2})`);
    } else {
      // (before: the orbs under the top bar; one tapped, aiming)
      const orb = await page.locator('#spellCards .spell').nth(1).boundingBox();
      await page.mouse.click(orb.x + orb.width / 2, orb.y + orb.height / 2);
      await wait(page, 300);
      await shot(page, 'aiming', w);
    }
    await ctx.close();
  }

  /* ---------------------------------------------------------------- merging */
  {
    const { ctx, page } = await open(w, h);
    await deploy(page);
    await wait(page, 500);
    // (the fielded knight (100) and its match on the bench (105))
    const k = await feetOf(page, 100);
    const card = mid(await page.locator('#bench .card[data-id="105"]').boundingBox());
    // (held over open ground above the rows, away from the knight)
    const away = { x: k.x > w / 2 ? k.x - 130 : k.x + 130, y: k.y - 40 };
    await dragTo(page, card, away);
    await wait(page, 250);
    await shot(page, 'merge-held', w);
    if (after) {
      const held = await page.evaluate(() => { const g = window.__game; const c = g.app.canvas.getBoundingClientRect(); const s = g.app.screen.width / c.width; return { y: c.top + g.ghost.y / s, vis: g.ghost.visible }; });
      check(held.vis && away.y - held.y >= 40, `merge-${w}: the held hero's feet are drawn ${Math.round(away.y - held.y)} px over the finger`);
      const lit = await page.evaluate(() => [...window.__game.sprites.values()].filter((s) => s.mergeLit).map((s) => s.unit.tag));
      check(lit.includes(100), `merge-${w}: its match on the board glows (${lit})`);
    }
    // (now a finger's width off the knight: a point round its feet that the old reach (EASY-MERGE: its body padded 28 px, the finger and
    // the feet 24 px over it) misses and the new one (padded 40 px, the feet 44 px over) takes, off every other hero's body: open ground
    // beside the match, as a thumb lands short of a hero it cannot see)
    const off = await page.evaluate(({ k }) => {
      const g = window.__game;
      const sc = g.world.scale.x;
      const box = { x: k.x - 16 * sc, y: k.y - k.tall, w: 32 * sc, h: k.tall + 6 * sc };
      const near = (x, y, pad) => x >= box.x - pad && x <= box.x + box.w + pad && y >= box.y - pad && y <= box.y + box.h + pad;
      const other = (x, y) => { const u = g.unitAtScreen(x, y); return u && u.tag !== 100; };
      for (let r = 30; r <= 80; r += 2)
        for (let a = 0; a < 360; a += 10) {
          const x = k.x + r * Math.cos((a * Math.PI) / 180);
          const y = k.y + r * Math.sin((a * Math.PI) / 180);
          const was = near(x, y, 28) || near(x, y - 24, 28);
          const now = near(x, y, 40) || near(x, y - 44, 40);
          if (was || !now || other(x, y) || other(x, y - 44) || other(x, y - 24)) continue;
          return { x, y, r, a };
        }
      return { x: k.x + 40, y: k.y + 20, r: 0, a: 0 };
    }, { k });
    for (let i = 1; i <= 8; i++) await page.mouse.move(away.x + ((off.x - away.x) * i) / 8, away.y + ((off.y - away.y) * i) / 8);
    await wait(page, 250);
    const tag = await page.evaluate(() => { const t = document.getElementById('mergeTag'); return t.hidden ? null : (t.dataset.words ?? t.textContent); });
    await shot(page, 'merge-snap', w);
    await page.mouse.up();
    await wait(page, 900);
    const r1 = await roster(page);
    if (after) {
      check(tag === 'Merge → ★★', `merge-${w}: a finger's width off the match (${off.r} px from its feet at ${off.a}°, past the old reach) snaps, "${tag}"`);
      check(r1.includes('100:knight2') && !r1.includes('105:knight'), `merge-${w}: letting go there merges (${r1})`);
    } else console.log(`before merge-${w}: tag ${tag}; ${r1.includes('100:knight2') ? 'merged' : 'not merged'} (${r1})`);
    // (tap to merge: the archer's card tapped, its match lit; then the Merge button on the cards)
    const c106 = await page.locator('#bench .card[data-id="106"]').boundingBox();
    await page.mouse.click(c106.x + c106.width / 2, c106.y + c106.height * 0.6);
    await wait(page, 350);
    await shot(page, 'merge-tap', w);
    if (after) {
      const lit = await page.evaluate(() => [...window.__game.sprites.values()].filter((s) => s.mergeLit).map((s) => s.unit.tag));
      check(lit.includes(102), `merge-${w}: a tapped card lights its match on the board (${lit})`);
      const a = await feetOf(page, 102);
      await page.mouse.click(a.x, a.y - a.tall * 0.5);
      await wait(page, 900);
      const r2 = await roster(page);
      check(r2.includes('102:archer2') && !r2.includes('106:archer'), `merge-${w}: a tap on the lit match merges them (${r2})`);
      // (the Merge button: two paladins, merged by the card's button)
      await page.evaluate(async () => {
        const g = window.__game;
        g.run.roster.push({ id: 300, kind: 'paladin', grade: 1, paid: 30 }, { id: 301, kind: 'paladin', grade: 1, paid: 30 });
        g.refresh();
        await new Promise((res) => setTimeout(res, 300));
      });
      const btn = page.locator('#bench .card[data-id="300"] .mergeBtn');
      const shown = (await btn.count()) > 0;
      await shot(page, 'merge-button', w);
      if (shown) await btn.click({ force: true });
      await wait(page, 900);
      const r3 = await roster(page);
      check(shown && /30[01]:paladin2/.test(r3) && !r3.includes('paladin1'), `merge-${w}: the card's Merge button merges the pair (${r3})`);
    }
    const sideways = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    check(!sideways, `merge-${w}: no sideways scroll`);
    await ctx.close();
  }
}

await browser.close();
srv.close();
check(errors === 0, `no page errors (${errors})`);
console.log(bad ? `${bad} failed` : 'all passed');
process.exit(bad ? 1 : 0);
