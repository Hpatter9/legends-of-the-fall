// KEEP-LEAN (docs/notes/keep-lean.md): records which of the large kept sheets (the royal spell atlases, `spell-sheet-<session>`, and the
// core Blender atlases, `bfx-px-<n>`) each content draws, and writes src/render/keptNeedsData.ts. A fight keeps only the sheets its
// content is known to draw (`predictKept`), plus any drawn in it or the fight before.
//
//   npm run web && node tools/keep-lean/record.mjs [--secs 30]
//
// Each hero fights the orcs alone, at level 34 with its skill and ultimate filled every five seconds (CHARGE_MAX, 100); each army is met by two heroes in turn;
// each royal spell is cast in a fight of the knight's. The page's clock is stepped by hand (33 ms a frame). What the orcs draw in every
// hero's fight is the orcs' own; what every army draws is every fight's; the rest of a fight is its hero's, of a cast the spell's.
import { writeFileSync } from 'node:fs';
import { serve, playwright, chromiumPath } from '../hero-field/lib.mjs';
import { settled } from '../lib/settledSave.mjs';

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const SECS = Number(opt('--secs', '30'));
const ONLY = opt('--heroes', '');
const ARMIES = ['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres', 'infernal', 'yokai', 'golems'];
const server = serve();
const port = server.address().port;
const browser = await playwright.chromium.launch({ executablePath: chromiumPath(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
const page = await ctx.newPage();
let errors = 0;
page.on('pageerror', (e) => { errors++; console.log('PAGE ERROR', e.message); });
const xp = 30 * 33 * 34 * 4;
await page.addInitScript(([xp, settledParts]) => {
  let z = 0x2545f491;
  Math.random = () => ((z = (Math.imul(z ^ (z >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) | 0) >>> 0) / 4294967296;
  window.__run = (ms) => { const g = window.__game; for (let t = 0; t < ms; t += 33) g.frame(33, 33); };
  if (sessionStorage.getItem('kl')) return;
  sessionStorage.setItem('kl', '1');
  localStorage.clear();
  localStorage.setItem('legends.meta', JSON.stringify({ seed: 7, crowns: 99999, unlocked: ['knight'], party: ['knight'], xp: { knight: xp }, bestStage: 30, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], opened: [], ultAuto: true, spellAuto: false, shards: {}, stars: {}, ...settledParts }));
  localStorage.setItem('lotf-tips-off', '1');
  localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, quips: false, music: 0, effects: 0 }));
}, [xp, settled({ castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 7, stable: 0, library: 0 } })]);
await page.goto(`http://localhost:${port}/`);
await page.waitForFunction(() => !!window.__game?.home && !!window.__kept, null, { timeout: 240000 });
await page.waitForTimeout(6000);
const { heroes, spells, armies } = await page.evaluate(() => ({ heroes: window.__kept.heroes, spells: window.__kept.spells, armies: Object.keys(window.__game.meta.armies ?? {}) }));
void armies;

/** One fight: the run set up with these heroes against this army, the clock stepped by hand; returns the lean sheets it drew and the
 *  board's unit kinds. With `cast`, each spell is cast in turn and what each drew is returned. */
async function fight(roster, army, seed, cast = []) {
  return page.evaluate(async ([roster, army, seed, cast, xp, secs]) => {
    const g = window.__game;
    const shut = () => document.querySelectorAll('.omVeil:not(#resultCard, #recap)').forEach((v) => v.dispatchEvent(new Event('omclose')));
    shut();
    for (const k of roster) { if (!g.meta.unlocked.includes(k)) g.meta.unlocked.push(k); g.meta.xp[k] = xp; }
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed, mode: { kind: 'army', army }, stage: 4, over: false, cleared: false, gold: 0, event: undefined, duel: undefined, roster: roster.map((kind, i) => ({ id: 100 + i, kind, grade: 3, paid: 30 })), squad: [], nextId: 200 });
    document.getElementById('home').hidden = true;
    g.app.ticker.stop();
    g.startRun(r);
    window.__run(600);
    g.autoArrange(true);
    window.__run(300);
    shut();
    window.__kept.forget();
    document.getElementById('bossCard')?.click();
    document.getElementById('fight').click();
    for (let i = 0; i < 5; i++) { const c = document.getElementById('tutorialCard'); if (c && !c.hidden && c.offsetParent) [...c.querySelectorAll('button')].pop()?.click(); document.getElementById('bossCard')?.click(); }
    shut();
    const kinds = new Set(g.b.units.map((u) => u.def));
    const out = { kinds: [...kinds], casts: {} };
    if (cast.length) {
      window.__run(1500);
      for (const id of cast) {
        const b = g.b;
        if (b.phase !== 'fight') { out.ended = id; break; }
        b.spells.mana = 999;
        for (const k of Object.keys(b.spells.ready ?? {})) b.spells.ready[k] = 0;
        b.spells.ready[id] = 0;
        const foes = b.units.filter((u) => u.alive && u.side === 'foe');
        const heroes = b.units.filter((u) => u.alive && u.side === 'hero');
        for (const u of foes) u.hp = Math.max(u.hp, u.maxHp ?? u.hp);
        window.__kept.forget();
        const at = foes[0] ?? heroes[0];
        let ok = false;
        for (const t of [at, heroes[0], { u: 3, v: 5 }]) if (t && !ok) ok = window.__castSpell(b, id, t.u, t.v);
        for (let t = 0; t < 3000; t += 500) {
          for (const u of b.units) if (u.alive) u.hp = u.maxHp;
          window.__run(500);
          shut();
        }
        out.casts[id] = ok ? Object.keys(window.__kept.state().used) : null;
      }
      return out;
    }
    for (let t = 0; t < secs * 1000 && g.b.phase === 'fight'; t += 1000) {
      // (the skill and the ultimate filled now and then, so each is played within the fight)
      if (t % 5000 === 1000) for (const u of g.b.units) if (u.side === 'hero' && u.alive) { u.charge = 100; if (u.charge2 !== undefined) u.charge2 = 100; }
      for (const u of g.b.units) if (u.side === 'hero' && u.alive) u.hp = u.maxHp;
      window.__run(1000);
      // (an ultimate's show runs on the real clock: it is given its time, or the ultimate waits behind it)
      await new Promise((ok) => setTimeout(ok, 400));
      shut();
    }
    out.used = Object.keys(window.__kept.state().used);
    window.__run(2000);
    return out;
  }, [roster, army, seed, cast, xp, SECS]);
}

const inter = (sets) => sets.reduce((a, s) => new Set([...a].filter((x) => s.has(x))));
const minus = (s, ...others) => [...s].filter((x) => !others.some((o) => o.has(x))).sort();
const heroRuns = {};
const list = ONLY ? ONLY.split(',') : heroes;
for (const [i, h] of list.entries()) {
  const r = await fight([h], 'orcs', 1000 + i * 7919);
  heroRuns[h] = new Set(r.used);
  console.log(`hero ${h}: ${r.used.join(' ')}`);
}
const orcs = inter(Object.values(heroRuns));
const armyRuns = { orcs };
const rawRuns = [...Object.values(heroRuns)];
for (const [i, a] of ARMIES.entries()) {
  const runs = [];
  for (const h of ['knight', 'archer']) {
    const r = await fight([h], a, 5000 + i * 31);
    rawRuns.push(new Set(r.used));
    runs.push(minus(new Set(r.used), heroRuns[h] ?? new Set()));
  }
  if (a !== 'orcs') armyRuns[a] = inter(runs.map((x) => new Set(x)));
  console.log(`army ${a}: ${[...armyRuns[a]].join(' ')}`);
}
// (what every fight drew, whoever fought whom)
const always = inter(rawRuns);
// (a fight that ends mid-list is followed by another, from the spell it ended at)
const castRun = { casts: {} };
for (let left = spells, n = 0; left.length && n < 40; n++) {
  const r = await fight(['knight'], 'orcs', 4242 + n, left);
  Object.assign(castRun.casts, r.casts);
  left = r.ended ? left.slice(left.indexOf(r.ended)) : [];
  if (r.ended && !Object.keys(r.casts).length) left = left.slice(1);
}
const spellNeeds = {};
for (const id of spells) {
  const used = castRun.casts[id];
  if (!used) { console.log(`spell ${id}: not cast`); continue; }
  spellNeeds[id] = minus(new Set(used), always, heroRuns.knight ?? new Set(), orcs);
  console.log(`spell ${id}: ${spellNeeds[id].join(' ')}`);
}
const heroNeeds = Object.fromEntries(Object.entries(heroRuns).map(([h, s]) => [h, minus(s, always, orcs)]));
const armyNeeds = Object.fromEntries(Object.entries(armyRuns).map(([a, s]) => [a, minus(s, always)]));
const keep = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v.length));
const data = { always: [...always].sort(), hero: keep(heroNeeds), spell: keep(spellNeeds), army: keep(armyNeeds) };
const lines = (o) => Object.entries(o).map(([k, v]) => `    ${/^[a-z]\w*$/i.test(k) ? k : JSON.stringify(k)}: ${JSON.stringify(v)},`).join('\n');
writeFileSync('src/render/keptNeedsData.ts', `// KEEP-LEAN: what each content is known to draw of the large kept sheets (written by \`node tools/keep-lean/record.mjs\`; see
// \`texReadyRules.ts\` \`predictKept\` and docs/notes/keep-lean.md). A hero's kind, a royal spell's id, an army's id. Only the lean sheets
// (\`LEAN_SHEETS\`) are read; the record names every large sheet drawn.
import type { KeptNeeds } from './texReadyRules';

export const KEPT_NEEDS: KeptNeeds = {
  always: ${JSON.stringify(data.always)},
  hero: {
${lines(data.hero)}
  },
  spell: {
${lines(data.spell)}
  },
  army: {
${lines(data.army)}
  },
};
`);
console.log(`written; page errors ${errors}`);
await browser.close();
server.close();
