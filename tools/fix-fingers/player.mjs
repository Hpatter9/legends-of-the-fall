// FIX-FINGERS (docs/notes/fix-fingers.md): a seeded, repeatable player with careless fingers, let loose on the built game. It taps what
// can be tapped (mostly), taps twice at once, puts two fingers on two things, drags heroes and cards off the edge of the screen or has
// the drag taken away (touchcancel), pinches, holds, and presses the phone's Back without looking, most of all at a moment of change (a
// card opening or closing, a page changing, a fight beginning or ending). After every step it checks what must always hold:
//   fault     no error on the page or the console
//   dead      never a screen with nothing that answers a tap
//   flows     never two flow screens up at once
//   left      nothing left lit, lifted, dragged, aimed or paused after what held it has gone
//   clock     the fight's clock running when nothing should hold it
// Each flag is written with its seed, the steps before it and a picture, under out/fix-fingers/.
//
//   npm run web && node tools/fix-fingers/player.mjs [--seeds 1,2,3] [--saves new,mid,rich] [--sizes 393,360] [--steps 500] [--jobs 3]
//       [--until N] replays a seed's first N steps only (to shrink a fault)   [--start run|home] begins in a run, or at the camp
import { mkdirSync, writeFileSync } from 'node:fs';
import { serve, launch, phone, rng, SAVES } from './lib.mjs';

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const SEEDS = opt('--seeds', '1,2,3').split(',').map(Number);
const SAVE_NAMES = opt('--saves', 'mid,rich,new').split(',');
const SIZES = opt('--sizes', '393,360').split(',').map(Number);
const STEPS = Number(opt('--steps', '400'));
const UNTIL = Number(opt('--until', '0')) || STEPS;
const JOBS = Number(opt('--jobs', '3'));
const START = opt('--start', '');
const VERBOSE = args.includes('-v');
const OUT = opt('--out', 'out/fix-fingers');
const H = { 393: 852, 360: 780, 412: 915 };
mkdirSync(OUT, { recursive: true });

const server = serve(process.env.ROOT || 'out/web');
const base = `http://localhost:${server.address().port}/`;
const browser = await launch();

/** What of a look says "the screen changed": the next step comes fast, and is likelier a careless one. */
const face = (l) => [l.phase, l.homeUp, l.tab, l.veils?.join(','), l.cine?.join(','), l.flows?.join(','), l.paused, l.fanOpen, l.top].join('|');

/** How long a leftover may stand before it is flagged (ms): animations settle, a card's close takes a moment. */
const LEFT_MS = 3500;
const CLOCK_MS = 7000;
const DEAD_MS = 6000;

async function play(saveName, size, seed) {
  const name = `${saveName}-${size}-s${seed}`;
  const r = rng(seed * 7919 + size);
  const p = await phone(browser, base, { w: size, h: H[size], save: SAVES[saveName]() });
  const flags = [];
  const trail = [];
  const since = new Map();
  let clockAt = null;
  let deadAt = null;
  let step = 0;
  let bounces = 0;
  let guard = { eaten: 0, ghosts: 0, on: [] };
  let atHome = 0;
  const flag = async (kind, what, l) => {
    const key = `${kind}: ${what}`;
    if (flags.some((f) => f.key === key)) return;
    const shot = `${OUT}/${name}-${flags.length}-${kind}.png`;
    await p.page.screenshot({ path: shot }).catch(() => {});
    flags.push({ key, kind, what, step, face: l ? face(l) : '', trail: trail.slice(-14), shot });
    console.log(`FLAG ${name} step ${step} ${key}`);
  };
  const held = async (key, on, l, ms = LEFT_MS) => {
    if (!on) return void since.delete(key);
    if (!since.has(key)) return void since.set(key, Date.now());
    if (Date.now() - since.get(key) > ms) await flag('left', key, l);
  };
  const judge = async (l, targets) => {
    for (const e of l.errors ?? []) await flag('fault', e.replace(/\d{3,}/g, 'N').slice(0, 260), l);
    if (l.dead) return void (await flag('dead', `the page does not answer (${l.dead})`, l));
    if (!l.game) return;
    // (nothing that answers a tap: no button, no board, no show that a tap skips)
    const board = !l.homeUp && (l.phase === 'deploy' || l.phase === 'fight');
    if (!targets.length && !board && !l.cine.length && !l.loading) {
      deadAt ??= Date.now();
      if (Date.now() - deadAt > DEAD_MS) await flag('dead', `nothing to tap for ${DEAD_MS / 1000} s (top: ${l.top}; veils ${l.veils.join(',') || 'none'})`, l);
    } else deadAt = null;
    // (two flow screens at once; Settings and a film lie over any of them)
    // (nor the Rookery, which is laid over the camp)
    const flows = l.flows.filter((f) => f !== '#settings' && f !== '#cutscene' && f !== '#gacha');
    await held(`flows ${flows.join(' + ')}`, flows.length >= 2, l, 2500);
    for (const k of [...since.keys()]) if (k.startsWith('flows ') && k !== `flows ${flows.join(' + ')}`) since.delete(k);
    // (left behind)
    const fight = l.phase === 'fight' && !l.homeUp;
    await held('a hero\'s ghost on the screen with no finger down', l.ghost, l);
    await held('a drag still held with no finger down', l.drag, l);
    await held('the Merge tag up with no drag', l.mergeTag && !l.drag, l);
    await held('something lit for a tip with no tip up', l.tipLit > 0 && !l.tip, l);
    await held('the spell fan open outside a fight', l.fanOpen && !fight, l);
    await held('a spell being aimed outside a fight', !!l.spell && !fight, l);
    await held('the fight slowed for aiming with nothing aimed', fight && !l.paused && !(l.holds && Object.values(l.holds).some(Boolean)) && l.aimPace !== 1 && !l.fanOpen && !l.spell, l);
    await held('the fight paused outside a fight', !!l.paused && !fight, l);
    for (const [c, ok] of [['heroLift', l.drag || l.cls.includes('deployInspect') || !!l.lift], ['spellFanOpen', l.fanOpen], ['inspectPaused', fight], ['deployInspect', l.phase === 'deploy'], ['gamePaused', !!l.paused], ['revealUp', l.cine.length > 0 || l.veils.length > 0 || l.cls.includes('revealUp') && l.top !== 'stage']]) await held(`the page still marked "${c}"`, l.cls.split(' ').includes(c) && !ok, l);
    // (the fight's clock)
    const free = fight && !l.paused && !l.cardUp && !l.cine.length && !l.veils.length && !l.hidden && !l.fanOpen && !l.spell && l.aimPace === 1 && !l.tip && l.holds && !Object.values(l.holds).some(Boolean);
    if (!free) clockAt = null;
    else if (!clockAt || clockAt.bt !== l.bt) clockAt = { bt: l.bt, at: clockAt && clockAt.bt === l.bt ? clockAt.at : Date.now() };
    else if (Date.now() - clockAt.at > CLOCK_MS) await flag('clock', `the fight's clock stood at ${l.bt} for ${CLOCK_MS / 1000} s with nothing holding it`, l);
  };

  await p.page.goto(base);
  await p.page.waitForFunction(() => !!window.__game?.home || !!document.querySelector('.omVeil') || /Could not start/.test(document.querySelector('#loading')?.textContent ?? ''), null, { timeout: 120000 }).catch(() => {});
  await p.wait(1200);
  // (where it begins: the camp, or already in a run so the deploy, the fight and its cards get their share of fingers. A seed's place
  // is fixed by the seed, so it is the same every time)
  const start = saveName === 'new' ? 'home' : START || ['home', 'army', 'fight', 'road', 'daily', 'fight'][seed % 6];
  if (start !== 'home') {
    await p.page.evaluate(([start, seed]) => {
      const g = window.__game;
      for (const v of document.querySelectorAll('.omVeil .omBack, .omVeil .omPrimary')) v.click();
      if (start === 'road') return g.home.go(g.home.hooks.onRoad);
      if (start === 'daily') return g.home.go(g.home.hooks.onDaily);
      const r = JSON.parse(JSON.stringify(g.run));
      Object.assign(r, { seed: 1000 + seed, mode: { kind: 'army', army: ['orcs', 'undead', 'beasts'][seed % 3] }, stage: [1, 5, 8, 15][seed % 4], gold: 400 });
      g.home.go(() => g.startRun(r));
    }, [start, seed]).catch((e) => console.log(`${name}: could not begin at ${start}: ${String(e).split('\n')[0]}`));
    await p.wait(900);
    if (start === 'fight') {
      await p.page.evaluate(() => { for (let i = 0; i < 4; i++) document.getElementById('summon')?.click(); window.__game.autoArrange(true); }).catch(() => {});
      await p.wait(300);
      await p.page.evaluate(() => document.getElementById('fight')?.click()).catch(() => {});
    }
  }
  const seen = { faces: new Set(), veils: new Set(), phases: new Set(), cine: new Set(), tabs: new Set() };
  let last = await p.look();
  let lastFace = face(last);
  const edge = () => r.pick([{ x: -30, y: r.int(p.h) }, { x: p.w + 30, y: r.int(p.h) }, { x: r.int(p.w), y: -30 }, { x: r.int(p.w), y: p.h + 30 }]);
  const anywhere = () => ({ x: 4 + r.int(p.w - 8), y: 4 + r.int(p.h - 8) });
  for (step = 1; step <= UNTIL; step++) {
    const targets = await p.targets();
    const board = await p.board();
    const changed = step > 1 && face(last) !== lastFace;
    lastFace = face(last);
    // (a way on is pressed more often than a way out, so the player gets somewhere; Back and Close still have their share)
    // (in a run the ways out of the run are pressed seldom, or every player ends at the camp within a minute)
    const inRun = !last.homeUp && (last.phase === 'deploy' || last.phase === 'fight' || last.phase === 'won' || last.phase === 'lost');
    const weight = (t) => (/leave|give up|abandon|go home|to the camp|retreat|settings|pause/i.test(t.w) ? (inRun ? 0.15 : 1) : /back|close|skip|later|not now|cancel|^‹/i.test(t.w) ? 1 : /fight!|^fight|march to battle|continue|next|hire|auto|ultimate|skill|horn|resume|tap to continue/i.test(t.w) ? (inRun ? 9 : 5) : /battle|claim|buy|build|send|merge|rank|begin|start|go|ok|take|open|upgrade|march/i.test(t.w) ? 5 : 3);
    const pickTarget = () => {
      if (!targets.length) return anywhere();
      let n = r.next() * targets.reduce((s, t) => s + weight(t), 0);
      for (const t of targets) if ((n -= weight(t)) <= 0) return t;
      return targets[0];
    };
    const roll = r.next();
    const careless = changed ? 0.5 : 0.25;
    // (a player that has drifted back to the camp from a run goes back in after a while, as a person who came to play does)
    if (start !== 'home' && last.homeUp && !last.veils.length) {
      atHome++;
      if (atHome > 25) {
        atHome = 0;
        await p.page.evaluate(() => { const g = window.__game; const h = g.home.hooks; if (h.hasRun()) g.home.go(h.onContinue); }).catch(() => {});
        trail.push(`${step}: (Continue, from the camp)`);
        await p.wait(500);
      }
    } else atHome = 0;
    let did;
    if (roll < careless * 0.3) { const t = pickTarget(); const gap = r.int(50); bounces++; did = `double "${t.w ?? ''}" ${t.x},${t.y} (${gap} ms)`; await p.fingers.double(t, gap); }
    else if (roll < careless * 0.55) { const a = pickTarget(); const b = pickTarget(); did = `two fingers "${a.w ?? ''}" ${a.x},${a.y} + "${b.w ?? ''}" ${b.x},${b.y}`; await p.fingers.two(a, b, r.int(20)); }
    else if (roll < careless * (inRun ? 0.6 : 0.72)) { did = 'Back'; await p.fingers.back(); }
    else if (roll < careless * 0.86) {
      const from = board.length && r.chance(0.7) ? r.pick(board) : pickTarget();
      const to = r.chance(0.5) ? edge() : board.length && r.chance(0.5) ? r.pick(board) : anywhere();
      const end = r.chance(0.35) ? 'cancel' : 'drop';
      did = `drag ${from.x},${from.y} to ${Math.round(to.x)},${Math.round(to.y)} (${end})`;
      await p.fingers.drag(from, to, end);
    }
    else if (roll < careless * 0.93) { const c = anywhere(); did = `pinch at ${c.x},${c.y}`; await p.fingers.pinch(c, 30, r.chance(0.5) ? 110 : 12); }
    else if (roll < careless) { const t = r.chance(0.5) && board.length ? r.pick(board) : pickTarget(); did = `long press ${t.x},${t.y} "${t.w ?? ''}"`; await p.fingers.long(t); }
    else if (roll < careless + 0.12) {
      // (a board on the screen: a hero dragged onto the field, or off it)
      const from = board.length ? r.pick(board) : anywhere();
      const to = board.length && r.chance(0.4) ? r.pick(board) : { x: 40 + r.int(p.w - 80), y: Math.round(p.h * (0.3 + 0.4 * r.next())) };
      did = `drag ${from.x},${from.y} to ${to.x},${to.y}`;
      await p.fingers.drag(from, to, 'drop');
    }
    else if (roll < careless + 0.2) { const t = anywhere(); did = `tap ${t.x},${t.y}`; await p.fingers.tap(t); }
    else { const t = pickTarget(); did = `tap "${t.w ?? ''}" ${t.x},${t.y}`; await p.fingers.tap(t); }
    trail.push(`${step}: ${did}`);
    if (VERBOSE) console.log(`${name} ${step}: ${did}   [${lastFace}]`);
    // (a moment of change is pressed again at once; a still screen is given a breath)
    await p.wait(changed ? r.int(90) : 120 + r.int(380));
    last = await p.look();
    // (what the page's tap guard swallowed in this step: a bounce only of a stutter this player made; a ghost is looked at by eye)
    const g = await p.page.evaluate(() => { const g = window.__tapGuard; const o = { eaten: g?.eaten.splice(0) ?? [], ghosts: g?.ghosts?.splice(0) ?? [] }; return o; }).catch(() => ({ eaten: [], ghosts: [] }));
    if (g.eaten.length && !did.startsWith('double')) await flag('tap', `a meant tap was swallowed as a bounce: ${did}`, last);
    guard.eaten += g.eaten.length;
    guard.ghosts += g.ghosts.length;
    for (const x of g.ghosts) guard.on.push(`${step} ${did.slice(0, 40)} -> ${x.on.slice(0, 24)}`);
    await judge(last, await p.targets());
    seen.faces.add(face(last));
    for (const v of last.veils ?? []) seen.veils.add(v);
    for (const v of last.cine ?? []) seen.cine.add(v);
    seen.phases.add(`${last.homeUp ? 'home' : last.phase}`);
    if (last.homeUp) seen.tabs.add(last.top);
  }
  // (a last look after a rest: what is left behind shows once the screen has settled)
  for (let i = 0; i < 4; i++) { await p.wait(1200); last = await p.look(); await judge(last, await p.targets()); }
  writeFileSync(`${OUT}/${name}.json`, JSON.stringify({ name, seed, start, steps: step - 1, flags, end: { face: face(last), wallet: last.wallet }, trail }, null, 1));
  await p.context.close();
  return { name, flags, bounces, guard, end: face(last), start, seen: { faces: seen.faces.size, veils: [...seen.veils], phases: [...seen.phases], cine: [...seen.cine] } };
}

const jobs = [];
for (const s of SAVE_NAMES) for (const size of SIZES) for (const seed of SEEDS) jobs.push(() => play(s, size, seed).catch((e) => ({ name: `${s}-${size}-s${seed}`, flags: [{ key: `the player itself failed: ${String(e).split('\n')[0]}`, kind: 'tool' }], end: '' })));
const results = [];
let next = 0;
await Promise.all(Array.from({ length: Math.min(JOBS, jobs.length) }, async () => { while (next < jobs.length) results.push(await jobs[next++]()); }));
const byKey = new Map();
for (const res of results) for (const f of res.flags) byKey.set(f.key, [...(byKey.get(f.key) ?? []), `${res.name}@${f.step ?? '?'}`]);
console.log(`\n${results.length} players, ${STEPS} steps each: ${byKey.size} kinds of flag`);
for (const [k, where] of [...byKey].sort((a, b) => b[1].length - a[1].length)) console.log(`- [${where.length}] ${k}\n      ${where.slice(0, 6).join(', ')}`);
for (const res of results) console.log(`  ${res.name} (from ${res.start}): ${res.seen?.faces} screens; ${res.seen?.phases.join(', ')}; cards ${res.seen?.veils.join(', ') || 'none'}; shows ${res.seen?.cine.join(', ') || 'none'}`);
const sum = (f) => results.reduce((n, x) => n + (f(x) ?? 0), 0);
console.log(`bounces made ${sum((x) => x.bounces)}, clicks swallowed as bounces ${sum((x) => x.guard?.eaten)}, as ghosts ${sum((x) => x.guard?.ghosts)}`);
for (const x of results) for (const w of x.guard?.on ?? []) console.log(`  ghost ${x.name} step ${w}`);
const all = { veils: new Set(), cine: new Set() };
for (const res of results) { for (const v of res.seen?.veils ?? []) all.veils.add(v); for (const v of res.seen?.cine ?? []) all.cine.add(v); }
console.log(`cards met: ${[...all.veils].sort().join(', ')}\nshows met: ${[...all.cine].sort().join(', ')}`);
await browser.close();
server.close();
process.exit(byKey.size ? 1 : 0);
