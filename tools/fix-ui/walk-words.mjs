// FIX-UI, the `words` area's walk: every place a line that FIX-WORDS (0.792.0) lengthened is shown, at one phone's size a run: the long
// hero skill lines (hero page, unit card, deploy stats, fight sheets, codex), the long talents' card, the formation sheet, the king's
// spell cards with the longest passives, the quest board's longest papers, a level V Ember rune, the Vampire and Frontier trait cards, the
// codex's Terrain tab, the ailment tips, the speed button's lock and the quest board's waiting places.
//
//   FIXUI_ROOT=out/web-793 FIXUI_OUT=out/fix-ui/words timeout 280 node tools/fix-ui/walk-words.mjs [scene ...] [--w 393] [--list] [--css file]
//
// `--css <file>` injects a stylesheet into every page (to try a fix and take the "after" pictures; shots are then named `fix-...`).
import * as esbuild from 'esbuild';
import { readFileSync } from 'node:fs';
import { SIZES, open, clear, shot, finish, OUT } from './lib.mjs';

const args = process.argv.slice(2);
const flag = (n) => { const at = args.indexOf(n); return at >= 0 ? args[at + 1] : undefined; };
const W = Number(flag('--w') ?? 393);
const H = (SIZES.find((s) => s[0] === W) ?? [W, 852])[1];
const CSS = flag('--css') ? readFileSync(flag('--css'), 'utf8') : '';
const PRE = CSS ? 'fix-' : '';
const skip = new Set(['--w', '--css'].flatMap((n) => { const at = args.indexOf(n); return at >= 0 ? [at, at + 1] : []; }));
const picked = args.filter((a, i) => !a.startsWith('--') && !skip.has(i));

await esbuild.build({ entryPoints: ['tools/fix-ui/words-data.ts'], bundle: true, platform: 'node', format: 'esm', outfile: 'out/shots/fixUiWords.mjs', logLevel: 'error', loader: { '.png': 'empty', '.webp': 'empty' } });
const D = await import('../../out/shots/fixUiWords.mjs');

const wait = (page, ms) => page.waitForTimeout(ms);
const ev = (page, fn, arg) => page.evaluate(fn, arg);
const snap = (page, name, o) => shot(page, PRE + name, o);
/** A step that may fail without ending its scene. */
const step = async (name, fn) => { try { await fn(); } catch (e) { console.log(`  FAIL step ${name}: ${String(e?.message ?? e).split('\n')[0]}`); } };

/* ---------------------------------------------------------------------------------------------- the saves */
const TODAY = 20261021;
/** Every hero owned at the top level, twice awakened, with points to spend: every skill, ultimate and talent tier open. */
const rich = () => ({
  unlocked: [...D.ALL_HEROES], heroesSeen: [...D.ALL_HEROES],
  shards: Object.fromEntries(D.ALL_HEROES.map((k) => [k, 999])),
  xp: Object.fromEntries(D.ALL_HEROES.map((k) => [k, D.xpFor(D.MAX_LEVEL) + 5])),
  awakened: Object.fromEntries(D.ALL_HEROES.map((k) => [k, 2])),
  crowns: 9876543, stones: 123456,
});
/** The king at the cap with every spell learnt; `casts` behind each spell (500: every passive open; 0: every passive's lock line shown). */
const king = (casts = 500, level = D.KING_CAP) => {
  const trees = {}, cs = {};
  for (const id of D.SCHOOL_IDS) {
    const s = D.SCHOOLS[id];
    trees[id] = { nodes: Object.fromEntries(s.spells.map((sp) => [sp, { r: 2 }])), passives: {}, slots: s.spells.slice(0, 3) };
    for (const sp of s.spells) cs[sp] = casts;
  }
  return { king: { xp: D.KING_AT[level], told: level, converted: true, pcasts: true, quests: true, owned: [...D.SCHOOL_IDS], casts: cs, trees }, slotsTold: 4 };
};
/** A board holding six quests: `state` 'going' (read, half done), 'unread', or 'done' (stamped). */
const board = (ids, state = 'going') => ({
  quests: { active: ids.map((id) => ({ id, progress: state === 'done' ? 9999 : 0, more: state === 'done' ? [9999, 9999, 9999, 9999, 9999] : undefined, took: TODAY, v: 1, ...(state === 'unread' ? { unread: true } : {}) })), offers: [], board: ids, done: [], day: TODAY, stocked: TODAY },
});

/* ---------------------------------------------------------------------------------------------- the helpers */
const LONG_HEROES = ['bellWarden', 'paladin', 'werewolf', 'druid', 'warlock', 'tyrant', 'wolfBard'];
/** Into the deploy screen of an army's wave with a made run. */
async function deployOf(page, { army = 'orcs', stage = 3, party, grade = 3, tier = 0, arrange = true } = {}) {
  await ev(page, ([army, stage, party, grade, tier, arrange]) => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: tier ? { kind: 'army', army, tier } : { kind: 'army', army }, stage, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade, paid: 30 })), squad: [], nextId: 200 });
    document.getElementById('home').hidden = true;
    g.startRun(r);
    if (arrange) g.autoArrange(true);
  }, [army, stage, party, grade, tier, arrange]);
  await wait(page, 1500);
  for (let i = 0; i < 6; i++) { const sk = page.locator('button:visible', { hasText: /^Skip$/ }).first(); if (!(await sk.count())) break; await sk.click().catch(() => {}); await wait(page, 700); }
  await clear(page, 6);
  if (arrange) await ev(page, () => window.__game.autoArrange(true));
  await wait(page, 900);
}
/** How much a box's content is taller than it (0: it does not scroll), or null when it is not up. */
const overOf = (page, sel) => ev(page, (sel) => { const e = [...document.querySelectorAll(sel)].filter((x) => x.offsetParent || getComputedStyle(x).position === 'fixed').pop(); if (!e) return null; const r = e.getBoundingClientRect(); return { over: e.scrollHeight - e.clientHeight, top: Math.round(r.top), bottom: Math.round(r.bottom), vh: innerHeight }; }, sel);
/** A picture, and when `sel` scrolls another at its foot; says so in the log. */
async function shotBoth(page, name, sel) {
  await snap(page, name);
  const f = await overOf(page, sel);
  if (f && f.over > 3) {
    console.log(`   SCROLLS ${name}-${W}: ${sel} over by ${f.over}`);
    await ev(page, (sel) => { const e = [...document.querySelectorAll(sel)].filter((x) => x.offsetParent).pop(); e.scrollTop = e.scrollHeight; }, sel);
    await snap(page, name + '-foot');
  } else if (f && (f.top < 0 || f.bottom > f.vh + 1)) console.log(`   OFF SCREEN ${name}-${W}: ${JSON.stringify(f)}`);
  return f;
}
/** A scroller pictured a screen at a time, to its foot. */
async function scrollShots(page, name, sel, max = 5) {
  for (let i = 0; i < max; i++) {
    await snap(page, `${name}-${i + 1}`);
    const more = await ev(page, (sel) => { const e = [...document.querySelectorAll(sel)].filter((x) => x.offsetParent).pop(); if (!e) return false; const at = e.scrollTop; e.scrollTop = at + e.clientHeight - 60; return e.scrollTop > at + 4; }, sel);
    if (!more) break;
  }
}
/** Every card that is up, shut. */
async function shut(page) {
  await ev(page, () => {
    const seen = (e) => e && e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
    for (const v of [...document.querySelectorAll('.om')].reverse()) { const b = [...v.querySelectorAll('button')].find((x) => seen(x) && /^(Close|‹ Back|Got it)$/.test(x.textContent.trim())); b?.click(); }
    window.__game.info?.close?.();
    for (const b of document.querySelectorAll('.fsClose')) if (seen(b)) b.click();
  });
  await wait(page, 400);
}
/** Each text line of a box that is cut off by its own box or by an ancestor that clips (a closer look than the audit's). */
const cutOf = (page, sel) => ev(page, (sel) => {
  const out = [];
  for (const root of document.querySelectorAll(sel)) for (const e of [root, ...root.querySelectorAll('*')]) {
    if (!e.checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true })) continue;
    const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!own) continue;
    const r = e.getBoundingClientRect();
    const cs = getComputedStyle(e);
    const word = e.textContent.trim().slice(0, 40);
    if (e.scrollWidth > e.clientWidth + 1 && cs.overflowX !== 'visible') out.push(`cut-x ${e.className || e.tagName} ${e.scrollWidth}>${e.clientWidth} "${word}"`);
    if (e.scrollHeight > e.clientHeight + 2 && cs.overflowY !== 'visible' && !/auto|scroll/.test(cs.overflowY)) out.push(`cut-y ${e.className || e.tagName} ${e.scrollHeight}>${e.clientHeight} "${word}"`);
    let held = false;
    for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowX)) held = true;
    if (!held && r.width > 0 && (r.right > innerWidth + 1 || r.left < -1)) out.push(`off-x ${e.className || e.tagName} ${Math.round(r.left)}..${Math.round(r.right)} "${word}"`);
  }
  return out;
}, sel);
/** The buttons that lie over a line's own words (the words' boxes, not the line's box): [button, the word's box, the button's box]. */
const overWords = (page, sel) => ev(page, (sel) => {
  const out = [];
  for (const e of document.querySelectorAll(sel)) {
    if (!e.checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true })) continue;
    const range = document.createRange();
    range.selectNodeContents(e);
    const boxes = [...range.getClientRects()];
    for (const b of document.querySelectorAll('button, [role=button]')) {
      if (e.contains(b) || b.contains(e) || !b.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
      const r = b.getBoundingClientRect();
      const hit = boxes.find((w) => w.width > 0 && w.left < r.right - 1 && w.right > r.left + 1 && w.top < r.bottom - 1 && w.bottom > r.top + 1);
      if (hit) out.push(`${b.id || b.className} [${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)}] over "${e.textContent.trim().slice(0, 60)}" [${Math.round(hit.left)}..${Math.round(hit.right)}, ${Math.round(hit.top)}..${Math.round(hit.bottom)}] in ${e.id || e.className}`);
    }
  }
  return out;
}, sel);
const say = (name, list) => { for (const l of list ?? []) console.log(`   CUT ${name}-${W}: ${l}`); };

/* ---------------------------------------------------------------------------------------------- the scenes */
const scenes = {};
const scene = (name, kind, opts, fn) => { scenes[name] = { kind, opts, fn }; };

// ---- the hero page's Skills tab for each hero with a long line
for (const [name, kinds] of [['heroSkillsA', LONG_HEROES.slice(0, 4)], ['heroSkillsB', LONG_HEROES.slice(4)]])
  scene(name, 'late', () => ({ extra: rich() }), async (page) => {
    for (const kind of kinds) {
      await ev(page, (k) => window.__game.home.openSheet(k, 'skills'), kind);
      await wait(page, 1100);
      await ev(page, () => { for (const e of document.querySelectorAll('#hmSheetBox, #hmSheetBox *')) if (e.scrollTop) e.scrollTop = 0; });
      await scrollShots(page, `hero-${kind}-skills`, '#hmSheetBox', 5);
      say(`hero-${kind}-skills`, await cutOf(page, '#hmSheet'));
    }
  });

// ---- the unit card (a long press on the board, a tap on the bench) for each
for (const [name, kinds] of [['unitInfoA', LONG_HEROES.slice(0, 4)], ['unitInfoB', LONG_HEROES.slice(4)]])
  scene(name, 'late', () => ({ extra: rich() }), async (page) => {
    await deployOf(page, { party: [...kinds, 'knight', 'cleric'].slice(0, 5) });
    for (const kind of kinds) {
      await step(`info-${kind}`, async () => {
        await ev(page, (kind) => { const g = window.__game; g.openInfo(g.b.units.find((u) => u.def === kind)); }, kind);
        await wait(page, 800);
        await snap(page, `info-${kind}`);
        say(`info-${kind}`, await cutOf(page, '#unitInfo'));
        // (each tab or fold of the card, and its foot when it scrolls)
        const sc = await ev(page, () => { const c = document.querySelector('#unitInfo .uiCard'); if (!c) return 'no card'; const sc = [c, ...c.querySelectorAll('*')].find((e) => /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 4); if (!sc) return ''; sc.scrollTop = sc.scrollHeight; return `scrolls ${sc.scrollHeight}/${sc.clientHeight} ${sc.className}`; });
        if (sc) { console.log('   ', kind, sc); if (sc !== 'no card') await snap(page, `info-${kind}-foot`); }
        // (the long line itself brought to the middle of the card)
        const long = { bellWarden: 'Sanctuary Vault', paladin: 'Holy Nova', werewolf: 'Full Moon', druid: 'Wild Shape', warlock: 'Circle of Death', tyrant: 'Bane', wolfBard: 'Catchy Tune' }[kind];
        const found = await ev(page, (long) => { const c = document.querySelector('#unitInfo .uiCard'); const e = [...c.querySelectorAll('*')].filter((x) => !x.children.length && x.textContent.trim() === long).pop(); e?.scrollIntoView({ block: 'start' }); return !!e; }, long);
        if (found) await snap(page, `info-${kind}-long`);
        await ev(page, () => window.__game.info.close());
        await wait(page, 350);
      });
    }
  });

// ---- the deploy screen's stats (a tap on a hero: its moves listed) and the fight's sheets (a skill's, the ultimate's) for each
for (const [name, kinds] of [['liveA', LONG_HEROES.slice(0, 4)], ['liveB', LONG_HEROES.slice(4)]])
  scene(name, 'late', () => ({ extra: rich() }), async (page) => {
    await deployOf(page, { party: [...kinds, 'knight', 'cleric'].slice(0, 5) });
    for (const kind of kinds) {
      await step(`deploy-live-${kind}`, async () => {
        // (as a tap on the hero does: the page's own pick, so a hero standing under a button is still reached)
        await ev(page, (kind) => { const g = window.__game; const u = g.b.units.find((x) => x.def === kind && x.side === 'hero'); g.chosen = String(u.tag); g.syncInspect(true); }, kind);
        await wait(page, 900);
        if (!(await ev(page, () => document.body.classList.contains('deployInspect')))) return console.log('   (no stats panel for ' + kind + ')');
        say(`deploy-live-${kind}`, await cutOf(page, '#deployLive'));
        await ev(page, () => { document.getElementById('deployLive').scrollTop = 0; });
        await scrollShots(page, `deploy-live-${kind}`, '#deployLive', 6);
        await ev(page, () => { const g = window.__game; document.querySelector('#deployLive .fhlBack')?.click(); g.chosen = null; g.syncInspect(true); });
        await wait(page, 400);
      });
    }
    await ev(page, () => document.getElementById('fight').click());
    await wait(page, 900);
    await clear(page, 4);
    await ev(page, () => { const g = window.__game; for (const u of g.b.units) { u.maxHp = 1e9; u.hp = 1e9; } });
    await wait(page, 1500);
    for (const kind of kinds) {
      for (const which of [1, 2, 3, 'ult']) {
        await step(`fight-sheet-${kind}-${which}`, async () => {
          const ok = await ev(page, ([kind, which]) => { const g = window.__game; const u = g.b.units.find((x) => x.def === kind && x.side === 'hero'); try { g.hud.openInfo(u.id, which); } catch (e) { return String(e); } return true; }, [kind, which]);
          await wait(page, 500);
          const up = await ev(page, () => { const c = document.querySelector('.fsCard, #fightSheet, .fhSheet'); return [...document.querySelectorAll('body > *')].filter((e) => e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) && getComputedStyle(e).position === 'fixed').map((e) => e.id || e.className).join(','); });
          if (which === 1 && kind === kinds[0]) console.log('   fixed layers:', up, ok);
          await snap(page, `fight-sheet-${kind}-${which}`);
          await shut(page);
          await ev(page, () => window.__game.hud.closeInfo?.());
        });
      }
    }
    // (a hero's live stats in the fight, loaded with ailments; each ailment's tip)
    await step('ail', async () => {
      await ev(page, () => { const g = window.__game, b = g.b; for (const u of b.units) if (u.side === 'hero') { const t = b.t + 600000; u.ail = ['burn', 'poison', 'freeze', 'bleed', 'chill', 'shock', 'stun', 'weak', 'curse', 'silence', 'fear', 'blind'].map((kind) => ({ kind, until: t, stacks: 3 })); } g.hud.refresh(b); });
      await ev(page, () => document.querySelector('.fhRow .fhPic').click());
      await wait(page, 900);
      await snap(page, 'fight-live-ails');
      const n = await page.locator('.fhlEff').count();
      console.log('   effects', n);
      for (let i = 0; i < n; i++) {
        await ev(page, (i) => document.querySelectorAll('.fhlEff')[i].click(), i);
        await wait(page, 300);
        const t = await ev(page, () => { const p = document.querySelector('.fhlTip'); const r = p.getBoundingClientRect(); return { text: p.textContent, len: p.textContent.length, cutX: p.scrollWidth - p.clientWidth, cutY: p.scrollHeight - p.clientHeight, b: Math.round(r.bottom), h: Math.round(r.height) }; });
        if (t.cutX > 1 || t.cutY > 2) console.log('   CUT tip', JSON.stringify(t));
        console.log('   tip', i, t.len, t.h, t.text.slice(0, 30));
        if ([0, 3, 6, 9].includes(i) || t.cutX > 1 || t.cutY > 2) await snap(page, `fight-live-tip-${i}`);
      }
    });
  });

// ---- the codex: each hero's card, the Terrain tab to its foot
scene('codexHeroes', 'late', () => ({ extra: rich() }), async (page) => {
  await ev(page, () => window.__game.home.openCodex());
  await wait(page, 1200);
  const tabs = await page.locator('.cxTab').allTextContents();
  console.log('   tabs', tabs.join(' | '));
  await page.locator('.cxTab', { hasText: /Heroes/ }).first().click();
  await wait(page, 700);
  for (const kind of LONG_HEROES) {
    await step(`codex-${kind}`, async () => {
      const name = D.UNITS[kind].name;
      const c = page.locator('.cxCard', { hasText: name }).first();
      await c.scrollIntoViewIfNeeded();
      await c.click();
      await wait(page, 700);
      await snap(page, `codex-${kind}`);
      const sc = await ev(page, () => { const box = [...document.querySelectorAll('.cxSheet, .cxOver > *, .cxBox')].find((e) => e.offsetParent); const all = [...document.querySelectorAll('body *')].filter((e) => e.offsetParent && /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 4); const top = all.filter((e) => document.elementFromPoint(innerWidth / 2, innerHeight / 2) && e.contains(document.elementFromPoint(innerWidth / 2, innerHeight / 2))).pop(); if (!top) return ''; top.scrollTop = top.scrollHeight; return `scrolls ${top.scrollHeight}/${top.clientHeight} ${top.className}`; });
      if (sc) { console.log('   ', kind, sc); await snap(page, `codex-${kind}-foot`); }
      await ev(page, () => [...document.querySelectorAll('button')].filter((b) => b.offsetParent && /^Close$/.test(b.textContent.trim())).pop()?.click());
      await wait(page, 400);
    });
  }
});
scene('codexTerrain', 'late', () => ({ extra: rich() }), async (page) => {
  await ev(page, () => window.__game.home.openCodex());
  await wait(page, 1200);
  await page.locator('.cxTab', { hasText: /Terrain/ }).first().click();
  await wait(page, 700);
  const sel = await ev(page, () => { const r = document.querySelector('.scRow'); let p = r?.parentElement; while (p && !(/auto|scroll/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight + 4)) p = p.parentElement; if (!p) return null; p.setAttribute('data-fixui', 'sc'); return '[data-fixui=sc]'; });
  console.log('   scroller', sel);
  await scrollShots(page, 'codex-terrain', sel ?? '.cxGrid', 9);
  say('codex-terrain', await cutOf(page, '.scRow'));
});

// ---- the talent's card for the longest lines
const TALENTS = [['knight', 'Retaliation'], ['knight', 'Wrath of the Wall'], ['mercenary', 'Hired Protection'], ['cleric', 'Healing Font'], ['paladin', 'Retaliation']];
scene('talents', 'late', () => ({ extra: rich() }), async (page) => {
  const all = D.talents();
  for (const [kind, name] of TALENTS) {
    await step(`talent-${kind}-${name}`, async () => {
      const at = all.filter((t) => t[0] === kind).findIndex((t) => t[2] === name);
      await ev(page, (k) => window.__game.home.openSheet(k, 'talents'), kind);
      await wait(page, 1000);
      const open = page.locator('#hmSheet button', { hasText: /^Open talents$/ });
      if (await open.count()) { await open.first().click(); await wait(page, 500); }
      const tile = page.locator('#hmSheet .tTree > :not(svg):not(small)').nth(at);
      await tile.scrollIntoViewIfNeeded();
      await tile.click();
      await wait(page, 700);
      const tag = `talent-${kind}-${name.replace(/\W+/g, '')}`;
      const title = await ev(page, () => document.querySelector('#talentAsk .omTitle, #talentAsk h2, #talentAsk h3')?.textContent);
      if (title !== name) console.log(`   (wanted ${name}, the card says ${title})`);
      await shotBoth(page, tag, '#talentAsk .omBody');
      say(tag, await cutOf(page, '#talentAsk'));
      await ev(page, () => document.querySelector('#talentAsk .omBack')?.click());
      await wait(page, 400);
    });
  }
});

// ---- the formation sheet (the deploy screen's Formation button), and the fight's tactic sheet beside it
scene('formation', 'late', () => ({ extra: rich() }), async (page) => {
  await deployOf(page, { party: ['knight', 'paladin', 'archer', 'cleric', 'wizard'] });
  await snap(page, 'formation-deploy');
  await page.locator('#formBtn').click();
  await wait(page, 800);
  const f = await shotBoth(page, 'formation-sheet', '#tacticSheet .tacCard');
  console.log('   formation', JSON.stringify(f));
  say('formation-sheet', await cutOf(page, '#tacticSheet'));
  // (the Hollow Square picked, the sheet opened again: its row lit; and the fight's tactic sheet)
  const sq = page.locator('#tacticSheet .tacForm[data-form="square"]');
  console.log('   forms', (await page.locator('#tacticSheet .tacForm').evaluateAll((l) => l.map((b) => `${b.dataset.form}:${b.querySelector('span')?.textContent.length}:${Math.round(b.getBoundingClientRect().height)}`))).join(' '));
  if (await sq.count()) { await sq.click(); await wait(page, 900); await snap(page, 'formation-square-set'); await page.locator('#formBtn').click(); await wait(page, 700); await shotBoth(page, 'formation-square-picked', '#tacticSheet .tacCard'); }
  await ev(page, () => { const s = document.getElementById('tacticSheet'); s.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
  await shut(page);
  await wait(page, 500);
  await snap(page, 'formation-after');
  say('formation-after traitHint', await overWords(page, '#traitHint'));
});

// ---- the king's spell cards with the longest passives: each passive open (casts behind it), and each shut (its lock line under it)
const SPELLS = [['rose_duchess', 'snare'], ['iron_stag', 'rally'], ['ash_empress', 'hearthfire'], ['gilded_necromancer', 'raisedead'], ['sun_viper', 'radiance'], ['ash_empress', 'meteor'], ['sun_viper', 'smite'], ['iron_stag', 'quake'], ['storm_corsair', 'gale'], ['iron_stag', 'ironSkin'], ['moon_oracle', 'blink'], ['iron_stag', 'shield']];
const kingCards = async (page, tag, school) => {
  await page.locator('#hmKing').click();
  await wait(page, 1200);
  await clear(page, 4);
  for (const [s, id] of SPELLS.filter((x) => x[0] === school)) {
    await step(`king-${id}`, async () => {
      const node = page.locator(`.kgNode[data-spell="${id}"]`);
      if (!(await node.count())) return console.log('   no node ' + id);
      await node.evaluate((e) => e.scrollIntoView({ inline: 'center', block: 'nearest' }));
      await wait(page, 250);
      await node.click();
      await wait(page, 600);
      const f = await ev(page, () => { const c = document.querySelector('#kgNodeCard'); if (!c) return null; const r = c.getBoundingClientRect(); const sc = [c, ...c.querySelectorAll('*')].filter((e) => e.scrollHeight > e.clientHeight + 2 && getComputedStyle(e).overflowY !== 'visible').map((e) => `${e.className}:${e.scrollHeight}>${e.clientHeight}`); return { top: Math.round(r.top), bottom: Math.round(r.bottom), vh: innerHeight, sc }; });
      if (!f || f.sc.length || f.top < 0 || f.bottom > f.vh + 1) console.log(`   CARD ${tag}-${id}-${W}: ${JSON.stringify(f)}`);
      await snap(page, `king-${tag}-${id}`);
      say(`king-${tag}-${id}`, await cutOf(page, '#kgNodeCard'));
      // (each passive tapped: the chosen one's look)
      if (tag === 'open') {
        const n = await page.locator('#kgNodeCard .kgPass').count();
        for (let i = 0; i < n; i++) {
          await page.locator('#kgNodeCard .kgPass').nth(i).click().catch(() => {});
          await wait(page, 350);
        }
        await snap(page, `king-${tag}-${id}-picked`);
        say(`king-${tag}-${id}-picked`, await cutOf(page, '#kgNodeCard'));
      }
      await ev(page, () => { const v = [...document.querySelectorAll('.omVeil:not(#resultCard, #recap)')].pop(); (v?.querySelector('.omBack') ?? document.querySelector('#kgNodeCard .omBack, #kgNodeCard .kgClose'))?.click(); });
      await wait(page, 350);
    });
  }
};
for (const school of [...new Set(SPELLS.map((s) => s[0]))]) {
  scene(`king-${school}`, 'late', () => ({ extra: king(500), settings: { ruler: school } }), (page) => kingCards(page, 'open', school));
  scene(`kingShut-${school}`, 'late', () => ({ extra: king(0, 2), settings: { ruler: school } }), (page) => kingCards(page, 'shut', school));
}

// ---- the quest board's longest papers, six a board: read and under way, then stamped Complete
const LONGEST = () => [...D.quests()].sort((a, b) => b[2] - a[2]).map((q) => q[0]);
const NAMED = ['duchessNotForSale', 'cartInRiver', 'boxThatTicks', 'pilgrimsEscort', 'longWayRound3', 'provGreenCompany', 'provGraduation', 'glassLord', 'apprenticeWanted'];
const SETS = () => { const rest = LONGEST().filter((id) => !NAMED.includes(id)); return [NAMED.slice(0, 6), [...NAMED.slice(6), ...rest.slice(0, 3)], rest.slice(3, 9), rest.slice(9, 15)]; };
const boardScene = (n, state) => async (page) => {
  await ev(page, () => window.__game.home.show('battle'));
  await wait(page, 400);
  await ev(page, () => window.__game.home.openQuests('board'));
  await wait(page, 1500);
  const ids = SETS()[n];
  const up = await ev(page, () => window.__game.meta.quests.board);
  console.log('   board', JSON.stringify(up));
  await shotBoth(page, `quest-${state}${n}-board`, '#questBoard .omBody');
  say(`quest-${state}${n}-board`, await cutOf(page, '#questBoard'));
  const papers = await page.locator('.qbPaper').count();
  for (let i = 0; i < papers; i++) {
    await step(`paper-${i}`, async () => {
      await page.locator('.qbPaper').nth(i).click();
      await wait(page, state === 'unread' ? 1500 : 800);
      const id = up.filter(Boolean)[i] ?? `p${i}`;
      const f = await shotBoth(page, `quest-${state}${n}-${id}`, '#questBoard .omBody');
      // (the words are shrunk until they fit, `fitWords`: how small they went, whether they still run over, the Follow button's size)
      const fit = await ev(page, () => { const w = document.querySelector('.qbSheet .qbWords'); if (!w) return null; const b = w.querySelector('.qbTrack')?.getBoundingClientRect(); const sh = document.querySelector('.qbSheet').getBoundingClientRect(); return { kind: document.querySelector('.qbSheet').className, fit: w.style.getPropertyValue('--fit'), font: getComputedStyle(w).fontSize, task: getComputedStyle(w.querySelector('.qbTask')).fontSize, small: getComputedStyle(w.querySelector('.qbRules, .qbFrom')).fontSize, over: w.scrollHeight - w.clientHeight, sheet: `${Math.round(sh.width)}x${Math.round(sh.height)}`, words: `${Math.round(w.clientWidth)}x${Math.round(w.clientHeight)}`, track: b ? `${Math.round(b.width)}x${Math.round(b.height)}` : '' }; });
      console.log(`   PAPER ${state}${n}-${id}-${W}: ${JSON.stringify(fit)}`);
      say(`quest-${state}${n}-${id}`, await cutOf(page, '#questBoard'));
      await page.locator('#questBoard .omBack').click();
      await wait(page, 500);
    });
  }
};
for (let n = 0; n < 4; n++) {
  scene(`quests${n}`, 'late', () => ({ extra: board(SETS()[n], 'going') }), boardScene(n, 'going'));
  scene(`questsDone${n}`, 'late', () => ({ extra: board(SETS()[n], 'done') }), boardScene(n, 'done'));
}
// (papers that would read the same, up together: each shows its chain's name in small letters, and "Wanted" stands small over the name)
const TWINS = [['mythic-vael-trace', 'mythic-astrax-trace', 'mythic-ilyra-rite', 'mythic-orrun-rite', 'wantedAlphaAlive', 'wantedDevilLeader'], ['taleStarMargins', 'kqWitch1', 'mythic-orrun-trial', 'mythic-nyxara-trial', 'wantedBoneCaptain1', 'borderSurvey1']];
for (const [n, ids] of TWINS.entries()) for (const state of ['going', 'unread']) {
  scene(`questsTwins${n}-${state}`, 'late', () => ({ extra: board(ids, state) }), async (page) => {
    await ev(page, () => window.__game.home.show('battle'));
    await wait(page, 400);
    await ev(page, () => window.__game.home.openQuests('board'));
    await wait(page, 1500);
    await shotBoth(page, `quest-twins${n}-${state}`, '#questBoard .omBody');
    console.log('   TWINS', JSON.stringify(await ev(page, () => [...document.querySelectorAll('.qbPaper')].map((p) => [p.className, p.querySelector('.qbChain, .qbWanted')?.textContent, p.querySelector('.qbTitle')?.textContent, [...p.querySelectorAll('.qbChain, .qbTitle')].map((e) => [e.scrollWidth - e.clientWidth, e.scrollHeight - e.clientHeight])]))));
    say(`quest-twins${n}-${state}`, await cutOf(page, '#questBoard'));
  });
}
scene('questsUnread0', 'late', () => ({ extra: board(SETS()[0], 'unread') }), boardScene(0, 'unread'));

// ---- every quest's paper read once, to see how small `fitWords` shrinks its words (the list goes to quest-scan-<w>.tsv)
scene('questScan', 'late', () => ({ extra: board(SETS()[0], 'going') }), async (page) => {
  const { writeFileSync } = await import('node:fs');
  const all = D.quests();
  const rows = [];
  for (let from = 0; from < all.length; from += 40) {
    const ids = all.slice(from, from + 40).map((q) => q[0]);
    const got = await ev(page, async ([ids, today]) => {
      const g = window.__game, out = [];
      const frame = () => new Promise((r) => setTimeout(r, 60));
      for (const id of ids) {
        g.meta.quests = { active: [{ id, progress: 0, took: today, v: 1 }], offers: [], board: [id, null, null, null, null, null], done: [], day: today, stocked: today };
        try { g.home.openQuests('board', id); } catch (e) { out.push([id, 'error', String(e).slice(0, 60)]); continue; }
        await frame();
        const w = document.querySelector('.qbSheet .qbWords'), sh = document.querySelector('.qbSheet');
        if (!w) out.push([id, 'no paper']);
        else {
          const row = [id, (sh.className.match(/k-(\w+)/) ?? [])[1], w.style.getPropertyValue('--fit'), getComputedStyle(w).fontSize, w.scrollHeight - w.clientHeight, `${Math.round(sh.getBoundingClientRect().width)}x${Math.round(sh.getBoundingClientRect().height)}`, w.textContent.length];
          // (the same words on an upright paper, the notice's shape and room: how small they would be there)
          if (Number(row[2]) < 0.8) {
            sh.style.height = `${Math.round(sh.offsetWidth * 740 / 600)}px`;
            Object.assign(w.style, { left: '11%', top: '14%', right: '11%', bottom: '12%' });
            let size = 1;
            w.style.setProperty('--fit', '1');
            for (let i = 0; i < 12 && w.scrollHeight > w.clientHeight + 1; i++) { size -= 0.05; w.style.setProperty('--fit', size.toFixed(2)); }
            row.push(size.toFixed(2));
          }
          out.push(row);
        }
        document.querySelectorAll('#questBoard').forEach((v) => v.dispatchEvent(new Event('omclose')));
        await frame();
        document.querySelectorAll('#questBoard').forEach((v) => v.remove());
      }
      return out;
    }, [ids, TODAY]);
    rows.push(...got);
    console.log(`   scanned ${rows.length}/${all.length}`);
  }
  writeFileSync(`${OUT}/${PRE}quest-scan-${W}.tsv`, rows.map((r) => r.join('\t')).join('\n') + '\n');
  const small = rows.filter((r) => Number(r[2]) < 0.8);
  console.log(`   ${rows.length} papers; ${small.length} shrunk under 0.8; ${rows.filter((r) => Number(r[2]) < 0.7).length} under 0.7; ${rows.filter((r) => r[4] > 1).length} still run over`);
  const by = {};
  for (const r of rows) { const k = r[1]; by[k] ??= { n: 0, small: 0, min: 1 }; by[k].n++; if (Number(r[2]) < 0.8) by[k].small++; by[k].min = Math.min(by[k].min, Number(r[2]) || 1); }
  console.log('   by kind', JSON.stringify(by));
});

// ---- every quest's title, on its paper on the board (under way and sealed) and on the paper read: its painted words against the paper's
// room (the face's box on the board, the words' box read), sideways and downwards
scene('titleScan', 'late', () => ({ extra: board(SETS()[0], 'going') }), async (page) => {
  const ids = D.quests().map((q) => q[0]);
  const bad = await ev(page, async ([ids, today]) => {
    const g = window.__game, out = [], cut = { going: 0, sealed: 0 };
    const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const shut = async () => { document.querySelectorAll('#questBoard').forEach((v) => v.dispatchEvent(new Event('omclose'))); await frame(); document.querySelectorAll('#questBoard').forEach((v) => v.remove()); };
    // (laid out unturned: a paper's tilt would widen the boxes)
    const st = document.createElement('style'); st.textContent = '.qbPaper, .qbFace, .qbSheet { transform: none !important; animation: none !important; }'; document.head.append(st);
    const over = (t, room) => { const r = document.createRange(); r.selectNodeContents(t); const b = room.getBoundingClientRect(); let x = 0; for (const c of r.getClientRects()) x = Math.max(x, b.left - c.left, c.right - b.right); const tb = t.getBoundingClientRect(); return [Math.round(x * 10) / 10, Math.round((tb.bottom - b.bottom) * 10) / 10]; };
    for (const unread of [false, true]) for (let i = 0; i < ids.length; i += 6) {
      const six = ids.slice(i, i + 6);
      g.meta.quests = { active: six.map((id) => ({ id, progress: 0, took: today, v: 1, ...(unread ? { unread: true } : {}) })), offers: [], board: [...six, null, null, null, null, null].slice(0, 6), done: [], day: today, stocked: today };
      g.home.openQuests('board'); await frame();
      for (const t of document.querySelectorAll('.qbCork .qbPaper .qbTitle')) { const [x, y] = over(t, t.closest('.qbFace')); const paper = t.closest('.qbPaper').className.match(/k-(\w+)/)?.[1]; if (t.scrollHeight > t.clientHeight + 2) { cut[unread ? 'sealed' : 'going']++; (cut.names ??= []).push(`${unread ? 'sealed' : 'going'} | ${paper} | ${t.textContent} | ${Math.round(t.scrollHeight / parseFloat(getComputedStyle(t).lineHeight))} lines`); } if (x > 0.5 || y > 1) out.push([unread ? 'sealed' : 'going', paper, t.textContent, x, y, getComputedStyle(t).fontSize]); }
      await shut();
    }
    let read = 0;
    for (const id of ids) {
      g.meta.quests = { active: [{ id, progress: 0, took: today, v: 1 }], offers: [], board: [id, null, null, null, null, null], done: [], day: today, stocked: today };
      g.home.openQuests('board', id); await frame();
      const t = document.querySelector('.qbSheet .qbTitle'); if (t) { read++; const [x] = over(t, t.closest('.qbWords')); if (x > 0.5) out.push(['read', document.querySelector('.qbSheet').className.match(/k-(\w+)/)?.[1], t.textContent, x, 0, getComputedStyle(t).fontSize]); }
      await shut();
    }
    st.remove();
    return { out, read, cut };
  }, [ids, TODAY]);
  console.log(`   ${ids.length} titles on the board, sealed and under way; ${bad.read} read; ${bad.out.length} run past their paper; shortened with an ellipsis on the board: ${bad.cut.going} under way, ${bad.cut.sealed} sealed`);
  for (const r of bad.out) console.log('   ' + r.join(' | '));
  for (const r of bad.cut.names ?? []) console.log('   ... ' + r);
});

// ---- QUEST-WAIT: the board's empty places counting down, one, three and all six at once
scene('questWait', 'mid', () => ({ extra: board(SETS()[0], 'going'), fixed: false }), async (page) => {
  const H1 = 3600000;
  const empty = (lefts) => ev(page, ([lefts, H1]) => {
    const g = window.__game, s = g.meta.quests, now = Date.now();
    s.emptied = s.board.map(() => null);
    lefts.forEach((left, at) => { if (left === null) return; s.active = s.active.filter((a) => a.id !== s.board[at]); s.board[at] = null; s.emptied[at] = now - (4 * H1 - left); });
    s.offers = [];
    // (the day's turn out of the way: the board was stocked today, by the device's own date)
    const d = new Date();
    s.stocked = s.day = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  }, [lefts, H1]);
  const openB = async () => { await ev(page, () => window.__game.home.openQuests('board')); await wait(page, 1400); };
  const closeB = async () => { await page.locator('#questBoard .omBack').click().catch(() => {}); await wait(page, 500); };
  await ev(page, () => window.__game.home.show('battle'));
  for (const [name, lefts] of [['one', [null, null, 2 * H1 + 14 * 60000 + 30000]], ['three', [3 * H1 + 59 * 60000 + 30000, null, null, 14 * 60000 + 20000, null, 2 * H1 + 14 * 60000]], ['six', [4 * H1 - 1000, 3 * H1 + 59 * 60000 + 30000, 2 * H1 + 14 * 60000 + 30000, H1 + 5000, 59 * 60000 + 30000, 40000]]]) {
    await step(`wait-${name}`, async () => {
      await empty(lefts);
      await openB();
      const lines = await ev(page, () => [...document.querySelectorAll('.qbTomorrow')].map((l) => { const r = l.getBoundingClientRect(), p = l.parentElement.getBoundingClientRect(); return `${l.textContent} [${Math.round(r.left - p.left)},${Math.round(p.right - r.right)} of ${Math.round(p.width)}; h ${Math.round(r.height)}; font ${getComputedStyle(l).fontSize}; cut ${l.scrollWidth - l.clientWidth}]`; }));
      console.log(`   ${name}:`, lines.join(' | '), '| sub:', await ev(page, () => document.querySelector('#questBoard .omSub')?.textContent));
      await shotBoth(page, `quest-wait-${name}`, '#questBoard .omBody');
      say(`quest-wait-${name}`, await cutOf(page, '#questBoard'));
      await closeB();
    });
  }
});

// ---- RUNE-FLOAT: a level V Ember rune's card, the hero's stats with it worn, its sockets card; the other kinds at V
const KINDS = ['ember', 'hawk', 'wellspring'];
scene('runes', 'late', () => ({ extra: rich() }), async (page) => {
  await deployOf(page, { party: ['knight', 'paladin', 'archer', 'cleric', 'wizard'] });
  const kinds = await ev(page, () => { const g = window.__game; let id = 1; const all = ['ember', 'hawk', 'wellspring', 'bulwark', 'gale', 'tide', 'storm', 'stone', 'frost', 'fang']; return { has: !!g.run.runes, keys: Object.keys(g.run.runes ?? {}) }; });
  console.log('   runes', JSON.stringify(kinds));
  await ev(page, () => {
    const g = window.__game;
    let id = 1;
    const runes = { bag: [{ id: id++, kind: 'ember', lv: 5 }, { id: id++, kind: 'ember', lv: 4 }, { id: id++, kind: 'hawk', lv: 5 }], worn: { knight: [{ id: id++, kind: 'ember', lv: 5 }, { id: id++, kind: 'ember', lv: 5 }, { id: id++, kind: 'hawk', lv: 5 }] }, next: 0 };
    runes.next = id;
    g.run.runes = runes;
    g.refitRunes(['knight']);
  });
  await wait(page, 3200);
  await snap(page, 'rune-deploy');
  const n = await page.locator('#runeBand .rfRune').count();
  for (let i = 0; i < n; i++) {
    await step(`rune-card-${i}`, async () => {
      await ev(page, (i) => { const g = window.__game; const r = g.run.runes.bag[i]; (g.runeFloat ?? g.runes ?? g.float)?.openRune?.(r.id); }, i);
      await wait(page, 300);
      if (!(await page.locator('#runeInfo').count())) { const r = await page.locator('#runeBand .rfRune').nth(i).boundingBox(); await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); await wait(page, 900); }
      await shotBoth(page, `rune-card-${i}`, '#runeInfo .omBody');
      say(`rune-card-${i}`, await cutOf(page, '#runeInfo'));
      await shut(page);
    });
  }
  // (the hero wearing them: its stats on the deploy screen, the runes listed with their lines; then its sockets card)
  await step('rune-live', async () => {
    await ev(page, () => { const g = window.__game; const u = g.b.units.find((x) => x.def === 'knight' && x.side === 'hero'); g.chosen = String(u.tag); g.syncInspect(true); });
    await wait(page, 900);
    await snap(page, 'rune-live');
    await ev(page, () => { const root = document.querySelector('#deployLive'); root.querySelector('.fhlRunes')?.scrollIntoView({ block: 'end' }); });
    await snap(page, 'rune-live-foot');
    // (the bench's own line of a hero's runes, under its name in the tray, where there is one)
    console.log('   rune lines', JSON.stringify(await ev(page, () => [...document.querySelectorAll('.fhlRune small, .rtLine, [class*=runeLine]')].map((e) => `${e.className}:${e.textContent.length}:${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`))));
    say('rune-live', await cutOf(page, '#deployLive'));
    const stone = page.locator('#deployLive .fhlWornStone').first();
    if (await stone.count()) { await stone.click(); await wait(page, 400); await snap(page, 'rune-live-tip'); say('rune-live-tip', await cutOf(page, '#deployLive')); }
    const so = page.locator('#deployLive .fhlSockets').first();
    if (await so.count()) { await so.click(); await wait(page, 800); await shotBoth(page, 'rune-sockets', '#runeSockets .omBody'); say('rune-sockets', await cutOf(page, '#runeSockets')); await shut(page); }
  });
  // (the Satchel: every hero's runes, each hero's line of what its runes add up to)
  await step('satchel', async () => {
    await ev(page, () => { const g = window.__game; document.querySelector('#deployLive .fhlBack')?.click(); g.chosen = null; g.syncInspect(true); });
    await wait(page, 400);
    await ev(page, () => document.getElementById('satchelBtn').click());
    await wait(page, 900);
    await shotBoth(page, 'rune-satchel', '.om .omBody');
    say('rune-satchel', await cutOf(page, '.om'));
    console.log('   satchel lines', JSON.stringify(await ev(page, () => [...document.querySelectorAll('.rnWords small')].map((e) => `${e.textContent.length}:${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}:${e.scrollWidth - e.clientWidth}`))));
    await shut(page);
  });
});

// ---- the trait cards: Vampire (its third tier's long rule) and Frontier
scene('traits', 'late', () => ({ extra: rich() }), async (page) => {
  const by = (t) => D.ALL_HEROES.filter((k) => D.traitsOf(k).includes(t));
  const v = by('vampire'), f = by('frontier');
  console.log('   vampires', v.join(','), '| frontier', f.join(','));
  for (const [name, party, chip] of [['vampire', [...v, ...f, 'knight', 'cleric', 'archer'].slice(0, 5), /Vampire/], ['frontier', [...f, ...v, 'knight', 'cleric', 'archer'].slice(0, 5), /Frontier/]]) {
    await step(`trait-${name}`, async () => {
      await deployOf(page, { party });
      await snap(page, `trait-${name}-deploy`);
      say(`trait-${name}-deploy traitHint`, await overWords(page, '#traitHint'));
      console.log('   traitLine', JSON.stringify(await ev(page, () => ['traitLine', 'traitHint', 'runeRow', 'satchelBtn', 'mergeAll'].map((id) => { const e = document.getElementById(id), r = e.getBoundingClientRect(), c = getComputedStyle(e); return `${id} [${Math.round(r.left)}..${Math.round(r.right)}] ${c.display} flex:${c.flex} minW:${c.minWidth} pad:${c.paddingLeft}/${c.paddingRight} ov:${c.overflowX} ws:${c.whiteSpace} sw:${e.scrollWidth}/${e.clientWidth}`; }))));
      console.log('   chips', (await page.locator('#traits .trait').allTextContents()).join(' | '));
      await page.locator('#traits .trait', { hasText: chip }).first().click();
      await page.locator('#traitCard').waitFor({ state: 'visible', timeout: 5000 });
      await wait(page, 600);
      await shotBoth(page, `trait-${name}-card`, '#traitCard .omBody');
      say(`trait-${name}-card`, await cutOf(page, '#traitCard'));
      await shut(page);
    });
  }
});

// ---- SPEED-LOCK: the speed button shut (under seven army stars), the tap's words; and open
for (const stars of [3, 7])
  scene(stars < 7 ? 'speedLocked' : 'speedOpen', 'mid', () => {
    const armies = {};
    let left = stars;
    for (const id of ['undead', 'beasts', 'orcs']) { const got = Math.min(3, left); if (got > 0) armies[id] = { best: 10, won: 10, clears: 1, stars: {}, met: { 0: (1 << got) - 1 } }; left -= got; }
    return { extra: { armies, opened: ['undead', 'beasts'], fastTold: false }, settings: { speed: 2 } };
  }, async (page) => {
    const tag = stars < 7 ? 'locked' : 'open';
    await deployOf(page, { party: ['knight', 'cleric', 'wizard', 'archer', 'samurai'], grade: 1 });
    await snap(page, `speed-${tag}-deploy`, { wait: 200 });
    await ev(page, () => document.getElementById('fight').click());
    await wait(page, 700);
    await clear(page, 4);
    await ev(page, () => { const g = window.__game; for (const u of g.b.units) { u.maxHp = 1e9; u.hp = 1e9; } });
    await wait(page, 3500);
    const read = () => ev(page, () => { const b = document.getElementById('speed'); const r = b.getBoundingClientRect(); const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { speed: window.__game.speed, locked: b.hasAttribute('data-locked'), label: b.getAttribute('aria-label'), box: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], onTop: t === b || b.contains(t), text: b.textContent }; });
    console.log('   speed', JSON.stringify(await read()));
    await snap(page, `speed-${tag}-fight`);
    await ev(page, () => document.getElementById('speed').click());
    await wait(page, 700);
    const toast = await ev(page, () => [...document.querySelectorAll('.toast')].map((t) => { const r = t.getBoundingClientRect(); return { text: t.textContent.trim(), box: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], cutX: t.scrollWidth - t.clientWidth, cutY: t.scrollHeight - t.clientHeight }; }));
    console.log('   toast', JSON.stringify(toast));
    await snap(page, `speed-${tag}-tapped`, { wait: 0 });
    await page.screenshot({ path: `${OUT}/${PRE}speed-${tag}-top-${W}.png`, clip: { x: 0, y: 0, width: W, height: 150 } });
  });

/* ---------------------------------------------------------------------------------------------- the run */
if (args.includes('--list')) { console.log(Object.keys(scenes).join('\n')); process.exit(0); }
try {
  for (const [name, sc] of Object.entries(scenes)) {
    if (picked.length && !picked.includes(name)) continue;
    console.log(`== ${name} (${W})`);
    let ctx;
    try {
      const o = sc.opts();
      const got = await open(W, H, sc.kind, o);
      ctx = got.ctx;
      if (CSS) await got.page.addStyleTag({ content: CSS });
      await sc.fn(got.page);
    } catch (e) {
      console.log(`FAIL scene ${name}: ${String(e?.message ?? e).split('\n')[0]}`);
    } finally { await ctx?.close().catch(() => {}); }
  }
} finally { await finish('words' + (picked.length ? '-' + picked.join('-').slice(0, 60) : '') + '-' + W + (CSS ? '-fix' : '')); }
