// NO-SCROLL: the shared harness of the no-scroll tools (docs/notes/no-scroll.md): a static server over out/web, a mid-game save (eight
// heroes, eleven spells known, the Chapel built), a page per size, the pages by name, and the scroll check itself.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');

export const SIZES = { 393: [393, 852], 360: [360, 780], 412: [412, 915] };
const types = { html: 'text/html', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json', webmanifest: 'application/json', ogg: 'audio/ogg', opus: 'audio/ogg', css: 'text/css', svg: 'image/svg+xml' };

export function serve(port, root = process.env.ROOT ?? 'out/web') {
  return createServer((q, r) => {
    const p = `${root}/` + (decodeURIComponent(q.url.split('?')[0].slice(1)) || 'index.html');
    if (!existsSync(p)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': types[p.split('.').pop()] ?? 'application/octet-stream' });
    r.end(readFileSync(p));
  }).listen(port);
}

export const launch = () => chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

const xpAt = (level) => Math.round(30 * (level - 1) * level * (level > 20 ? 4 : 1));
/** The mid-game save the director measured with: eight heroes, eleven spells known (four equipped), the Chapel built. */
export const HEROES = ['knight', 'samurai', 'kunoichi', 'archer', 'wizard', 'peasant', 'cleric', 'paladin'];
/** A fuller company, for a second page of Your company at every size. */
export const MANY_HEROES = [...HEROES, 'ninjaMonk', 'wanderer', 'lightningMage', 'kitsune', 'karasu', 'yamabushi', 'werewolf', 'minotaur', 'satyr', 'gorgon', 'samuraiCommander', 'druid', 'barbarian', 'ranger', 'warlock', 'illusionist', 'gunslinger'];
const PARTY = ['knight', 'cleric', 'wizard', 'archer', 'samurai'];
// (only the orcs cleared and no Mage Tower, so no milestone or tower teaches more spells than the eleven)
const ARMIES = ['orcs'];
const TUTORIALS = 'pause autoMerge traitPerks spellSlots daily eidolons castle autoRunes nemesis chapel talents secondSkill duels warHorn ultimates autoPlace tavern summoning council hunts spare tiers hall armyWeakness weeklyTrial shop'.split(' ');
const SPELLS = ['heal', 'meteor', 'haste', 'shield', 'smite', 'rally', 'lance', 'frost', 'chain', 'quake', 'bulwark'];

export async function openGame(browser, port, w, h, scale = 1, heroes = HEROES) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: scale, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
  await page.addInitScript(([owned, party, levels, armies, spells, tutorials]) => {
    let z = 0x2545f491;
    Math.random = () => ((z = (Math.imul(z ^ (z >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) | 0) >>> 0) / 4294967296;
    if (sessionStorage.getItem('ns-set')) return;
    sessionStorage.setItem('ns-set', '1');
    localStorage.clear();
    const cleared = { waves: 15, best: 15, won: 15, clears: 1, stars: { 0: 11, 1: 9 }, met: { 0: 7, 1: 7, 2: 3 } };
    localStorage.setItem('legends.meta', JSON.stringify({
      seed: 7, crowns: 25000, stones: 40, unlocked: owned, party, pulls: 40, dry: 0, dryMythic: 0,
      castle: { treasury: 5, barracks: 5, armoury: 4, mageTower: 0, stable: 4, library: 5, smithy: 3, chapel: 3, watchtower: 3, hall: 2 }, chapel: true,
      shards: Object.fromEntries(owned.map((k, i) => [k, i % 4 === 0 ? 30 : i % 3])), stars: {}, xp: Object.fromEntries(owned.map((k, i) => [k, levels[i % levels.length]])),
      bestStage: 40, tower: 9, stand: 12, calamity: { best: 3, clears: 1 }, daily: {}, bosses: ['orcWarlord'], achievements: ['firstWin'], armies: Object.fromEntries(armies.map((a) => [a, cleared])), armySeen: armies,
      stash: [], opened: [...armies, 'castle'], featuresTold: ['autoMerge', 'autoPlace'], scenes: ['opening'], tutorials,
      spellbook: { owned: spells, equipped: ['rally', 'shield', 'smite'], open: 'meteor', school: 'iron_stag', ranks: { rally: 2, shield: 1 }, slots: 4 },
    }));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('lotf-army-shown', '{}');
    localStorage.setItem('legends.settings', JSON.stringify({ music: 0, effects: 0, cinematics: false, quips: false, speed: 1 }));
  }, [heroes, PARTY, [32, 12, 45, 5, 21, 60, 1].map(xpAt), ARMIES, SPELLS, TUTORIALS]);
  await page.goto(`http://localhost:${port}/`);
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 90000 });
  await page.waitForTimeout(1800);
  await page.evaluate(() => document.getElementById('tipSkip')?.click());
  return { ctx, page };
}

export const wait = (page, ms = 600) => page.waitForTimeout(ms);
export async function home(page, tab) {
  await page.evaluate(() => {
    document.querySelectorAll('.omVeil').forEach((e) => e.remove());
    window.__game.home.closeSheet?.();
    window.__game.home.open();
  });
  await wait(page, 400);
  if (tab) { await page.evaluate((t) => window.__game.home.show(t), tab); await wait(page, 900); }
}

/** The pages the check knows, by name: each brings the page up from the camp. It grows as pages are brought under the rule. */
export const PAGES = {
  spells: (p) => home(p, 'spells'),
  roster: async (p) => { await home(p, 'heroes'); await p.evaluate(() => window.__game.home.openRoster()); await wait(p, 900); },
};

/** Every visible element that scrolls (overflow auto or scroll, with more inside than it shows), and the page itself. */
export function scrollers(page) {
  return page.evaluate(() => {
    const out = [];
    const se = document.scrollingElement;
    if (se && se.scrollHeight > innerHeight + 1) out.push(`the page (${se.scrollHeight} of ${innerHeight} px)`);
    for (const e of document.querySelectorAll('body *')) {
      if (!(e instanceof HTMLElement) || !e.getClientRects().length) continue;
      const s = getComputedStyle(e);
      if (s.visibility === 'hidden' || s.display === 'none') continue;
      const y = /(auto|scroll)/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 1;
      const x = /(auto|scroll)/.test(s.overflowX) && e.scrollWidth > e.clientWidth + 1;
      if (!y && !x) continue;
      const r = e.getBoundingClientRect();
      if (r.width < 2 || r.height < 2 || r.bottom <= 0 || r.top >= innerHeight) continue;
      // (an ancestor hidden by opacity or a hidden page holder does not count)
      let shown = true;
      for (let a = e; a; a = a.parentElement) if (a.hidden || getComputedStyle(a).display === 'none') { shown = false; break; }
      if (!shown) continue;
      // (one wholly under another layer, as the tavern under the roster's sheet, is not in view: the top of its middle must be itself)
      const cx = (Math.max(r.left, 0) + Math.min(r.right, innerWidth)) / 2, cy = (Math.max(r.top, 0) + Math.min(r.bottom, innerHeight)) / 2;
      const top = document.elementFromPoint(cx, cy);
      if (top && !e.contains(top) && !top.contains(e)) continue;
      const name = `${e.tagName.toLowerCase()}${e.id ? `#${e.id}` : ''}${e.className && typeof e.className === 'string' ? `.${e.className.trim().split(/\s+/).join('.')}` : ''}`;
      out.push(`${name} ${y ? `${e.scrollHeight} in ${e.clientHeight}` : `${e.scrollWidth} wide in ${e.clientWidth}`}`);
    }
    return out;
  });
}
