// The codex page (from the Castle page's chips): a Bestiary of every foe and boss met and a gallery of the heroes, as tabs over a
// grid of cards; a tap opens the detail sheet, with the sprite on its idle. Unmet foes and unowned heroes are dark silhouettes.
// Only reads the meta and the codex rules (`sim/codex.ts`); the Claim buttons call back to the home screen, which pays and saves.

import { codexLegends } from './sim/legends';
import { ESCORT_CLUE, WEAKNESS, knownClues } from './sim/weakness';
import { roomOpen } from './sim/rooms';
import { hasSkill, KITS, type Kit } from './sim/abilities';
import { HERO_KITS, SKILL2_LEVEL, SKILL3_LEVEL } from './sim/heroKits';
import { codexLine } from './armyWeaknessRules';
import { armyById } from './sim/armies';
import { boonsFoundOf, ROAD_BOON_IDS, ROAD_BOONS } from './sim/roadBoons';
import { boonRows } from './codexBoons';
import { openRelicCard } from './relicCard';
import { menuFoot, ornateMenu } from './ornateMenu';
import { iconImg, relicIcon } from './render/items';
import { codexWaiting, COLLECTIONS, ladderOf, COLLECTION_NAMES, crownsClaimed, crownsTotal, crownsWaiting, shownEntries, gotOf, heroKnown, isMet, killsOf, milestoneClaimed, milestoneReached, milestonesOf, progressLine, stonesClaimed, stonesTotal, stonesWaiting, tipsOf, totalOf, whereMet, armiesOfEntry, type Collection, type FoeEntry } from './sim/codex';
import { FOE_LORE, HERO_STORY } from './sim/codexLore';
import { ALL_HEROES, UNITS } from './sim/units';
import { heroName, heroTitle } from './sim/heroNames';
import { titleLine } from './heroTitleView';
import { lockInfo } from './sim/contentHeroes';
import { comboHint, isSecret, SECRET_NAME } from './sim/secretHeroes';
import { secretFigure } from './secretView';
import { CLASS_NAMES, CLASS_OF } from './sim/starter';
import { TRAITS, traitsOf } from './sim/traits';
import type { Meta } from './sim/meta';
import { sceneList } from './sim/sceneRules';
import { settings } from './settings';
import { rulerWords } from './rulerRules';
import { LAYOUT_LIST, TERRAIN_INFO } from './sim/terrainInfo';
import { portrait, sprite, figureOf } from './render/sheets';
import { COMBOS, COMBO_NAME } from './sim/combos';
import { slotBrief } from './fightHudRules';
import { iconEl } from './sweepIcons';
import { foeFace } from './foeFace';
import { IDLE_MS } from './render/calmIdleRules';
import { ravens } from './ravenWords';
import { count } from './sim/numWords';
import { levelOfKind } from './sim/levels';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

const CLASS_LABEL: Record<FoeEntry['class'], string> = { common: 'Foe', boss: 'Boss', elite: 'Elite' };

/** The page's state that outlives a redraw: the tab it was on. */
type CodexTab = Collection | 'scenes' | 'combos' | 'terrain' | 'legends' | 'boons';
let tabNow: CodexTab = 'bestiary';

/** A speed word for a step time. */
const paceOf = (ms: number): string => (ms >= 900 ? 'Slow' : ms >= 650 ? 'Steady' : ms >= 450 ? 'Quick' : 'Very quick');

/** The sprite on its idle in a framed picture, at a whole-number scale (twice where the figure is small); a silhouette when `dark`. Returns the picture and its animation timer's stop. */
function livePicture(sheet: string, dark: boolean): { pic: HTMLElement; stop: () => void } {
  const pic = el('div', 'cxPic');
  const k = figureOf(sheet) * 2 <= 130 ? 2 : 1;
  const spr = sprite(sheet, 0, k);
  spr.canvas.style.transform = spr.faceRight ? 'translateX(-50%)' : 'translateX(-50%) scaleX(-1)';
  if (dark) spr.canvas.style.filter = 'brightness(0)';
  pic.append(spr.canvas);
  let n = 0;
  // (the idle only plays for a figure that can be seen; a silhouette holds still)
  // (CALM-IDLES: a hero at the cast's one idle tempo; a foe keeps its own)
  const timer = dark ? 0 : window.setInterval(() => (spr.canvas.isConnected ? spr.tick(++n) : stop()), /^(hero_|awakened_|mythic_|guest_)/.test(sheet) ? IDLE_MS : 140);
  const stop = () => clearInterval(timer);
  return { pic, stop };
}

/** The card of a foe or hero in the grid: its portrait (a silhouette when unknown), name and a small line. */
function card(sheet: string, grade: number, name: string, line: string, known: boolean): HTMLButtonElement {
  const b = el('button', `cxCard${known ? '' : ' dark'}`);
  // (RELEASE-ART: one not yet known shows the painted fog-and-silhouette tile, `ui/release/codex-unknown.webp`, never a black square)
  const pic: HTMLElement = known ? portrait(sheet, 52, grade) : el('i');
  pic.className = known ? 'cxPort' : 'cxPort cxUnknown';
  b.append(pic, el('b', '', known ? name : '???'), el('small', '', line));
  return b;
}

function stat(box: HTMLElement, rows: readonly (readonly [string, string])[]): void {
  const g = el('div', 'hstats');
  for (const [name, v] of rows) {
    const c = el('div');
    c.append(el('b', '', v), el('small', '', name));
    g.append(c);
  }
  box.append(g);
}

/** A kit's lines (a hero's too lists the level its ultimate unlocks at; since the skills overhaul's batch 3 a rank no longer changes a skill). */
function kitLines(box: HTMLElement, kit: Kit | undefined, hero?: string, level = 0): void {
  if (!kit) return;
  // (a hero: its two skills and what they cost from its pool, COMBAT-002; a foe: its one skill)
  const hk = hero ? HERO_KITS()[hero] : undefined;
  const rows: [string, { name: string; text: string }, number?][] = hk
    ? [
        [`Skill 1 (${slotBrief(hk, hk.s1)})`, hk.s1.skill],
        [`Skill 2 (${slotBrief(hk, hk.s2)})`, hk.s2.skill, SKILL2_LEVEL],
        ...(hk.s3 ? ([[`Skill 3 (${slotBrief(hk, hk.s3)})`, hk.s3.skill, SKILL3_LEVEL]] as [string, { name: string; text: string }, number][]) : []),
      ]
    : hasSkill(kit)
      ? [['Skill', kit.skill]]
      : [];
  if (kit.ultimate) rows.push(['Ultimate', kit.ultimate, hero ? kit.ultimate.unlock : undefined]);
  rows.push(['Passive', kit.passive]);
  for (const [label, a, unlock] of rows) {
    const p = el('p');
    p.append(el('i', '', `${label} · ${a.name}: `), a.text);
    // (FIX-RULES: said only while it is still shut: a hero past the level read "Unlocks at level 10" for good)
    if (unlock && level < unlock) p.append(el('span', 'ultLock', ` Unlocks at level ${unlock}.`));
    box.append(p);
  }
}

/** One kind of a foe entry in a line: its role, its skill (if it has one) and its passive (FOE-STYLES). */
function kindLine(id: string): string {
  const k = KITS[id];
  return `${UNITS[id].role}. ${hasSkill(k) ? `${k.skill.name}: ${k.skill.text}. ` : ''}${k.passive.name}: ${k.passive.text}.`;
}

/** Whether the combo has been seen in a fight. */
const comboSeen = (m: Meta, id: string): boolean => (m.combosSeen ?? []).includes(id);

const section = (box: HTMLElement, title: string, lines: readonly string[]): void => {
  box.append(el('h4', 'cxH', title));
  const ul = el('ul', 'cxList');
  for (const l of lines) ul.append(el('li', '', l));
  box.append(ul);
};

/** A boss's Weakness block (DEPTH-BUILD, `weakness.ts`): its three clues, each written or a dark bar saying how to learn more, and the
 *  five tiers' Hunter's marks as crack badges. With the Library's Archive any clue found is written in full. */
function weakBlock(box: HTMLElement, m: Meta, id: string | undefined): void {
  if (!id) return;
  const rec = m.weak?.[id];
  const { lines } = knownClues(id, rec, roomOpen(m.castle, 'archive'));
  const wrap = el('div', 'cxWeak');
  wrap.append(el('h4', '', 'Weakness'));
  const dark = ['Meet it in battle to learn more', `Fell ${ESCORT_CLUE} of its escorts, or lose to it`, 'Lose to it again to learn the rest'];
  lines.forEach((line, i) => wrap.append(line ? el('p', 'cxClue', line) : el('p', 'cxClue dark', dark[i])));
  const marks = el('div', 'cxMarks');
  ['Normal', 'Hard', 'Elite', 'Legendary', 'Mythic'].forEach((t, i) => {
    const got = !!rec?.marks.includes(i);
    const badge = iconEl('span', `cxMark${got ? ' got' : ''}`, got ? '✦' : '◇');
    badge.title = `Hunter's mark · ${t}${got ? '' : ': win with its weakness used'}`;
    marks.append(badge);
  });
  wrap.append(el('small', '', 'Hunter\'s marks'), marks);
  box.append(wrap);
}

/** The detail sheet over the page. Returns the function that closes it. */
function openFoe(m: Meta, e: FoeEntry): void {
  const def = UNITS[e.defs[0]];
  const met = isMet(m, e);
  const { box, head, words } = sheet(met ? e.name : '???', met ? `${CLASS_LABEL[e.class]}${e.epithet ? ` · ${e.epithet}` : ''} · ${def.role}` : 'not yet met');
  const { pic, stop } = livePicture(def.sheet, !met);
  closers.push(stop);
  if (met) words.append(el('span', 'lv', `Felled: ${killsOf(m, e)}`));
  head.insertBefore(pic, words);
  if (!met) {
    box.append(el('p', 'cxLore', 'A shape in the dark. Meet it in battle and it is yours to read.'));
  } else {
    box.append(el('p', 'cxLore', FOE_LORE[e.id]));
    stat(box, [['HP', String(def.hp)], ['Attack', String(def.atk)], ['Defence', String(def.def)], ['Range', String(def.range)], ['Walk', paceOf(def.moveMs)], ['Jump', def.flies ? 'Flies' : String(def.jump)], ['Blows', paceOf(def.atkMs * 0.8)]]);
    box.append(el('p', 'hint', 'Base stats: foes grow stronger the deeper you go.'));
    kitLines(box, KITS[e.defs[0]]);
    // (FOE-STYLES: an entry's other kinds fight their own ways; one line each, the first being the kit above)
    const kinds = e.defs.slice(1).filter((d) => KITS[d] && KITS[d] !== KITS[e.defs[0]]);
    if (kinds.length) section(box, 'Its other kinds', kinds.map((d) => kindLine(d)));
    section(box, 'Weaknesses and tips', tipsOf(def, KITS[e.defs[0]]));
    weakBlock(box, m, e.defs.find((d) => WEAKNESS[d]));
    section(box, 'Where it is met', whereMet(e));
    // (ARMY-WEAKNESS: a line for each army it marches with: what that army is weak to and resists)
    const lines = armiesOfEntry(e).map((id) => `${armyById(id)?.name ?? id}: ${codexLine(id) ?? ''}`).filter((l) => !l.endsWith(': '));
    if (lines.length) section(box, 'Its army’s weaknesses', lines);
  }
}

function openHero(m: Meta, kind: string): void {
  // (SECRET-HEROES: a secret hero's page is the dark figure, "???" and its vague hint, nothing more)
  if (isSecret(m, kind)) {
    const { box, head, words } = sheet(SECRET_NAME, 'a secret, for now');
    const pic = el('div', 'cxPic');
    pic.append(secretFigure(96));
    head.insertBefore(pic, words);
    box.append(iconEl('p', 'cxLore locked', `🔒 ${lockInfo(m, kind)!.line}.`));
    return;
  }
  const def = UNITS[kind];
  const known = heroKnown(m, kind);
  const { box, head, words } = sheet(heroTitle(kind), `${def.name} · ${CLASS_NAMES[CLASS_OF[kind]]} · ${def.role}`);
  const { pic, stop } = livePicture(def.sheet, !known);
  closers.push(stop);
  // (the title's own spans: the name, and its epithet on a line under it)
  words.querySelector('.omTitle')!.replaceWith(titleLine(kind, 'h2', 'omTitle', true));
  const marks = traitsOf(kind).map((t) => TRAITS[t].name).join(' · ');
  if (marks) words.append(el('span', 'lv', marks));
  head.insertBefore(pic, words);
  if (!known) {
    box.append(iconEl('p', 'cxLore locked', `🔒 Their story is locked. ${lockInfo(m, kind)!.line}.`));
  } else {
    box.append(el('p', 'cxLore', HERO_STORY[kind]));
    stat(box, [['HP', String(def.hp)], ['Attack', String(def.atk)], ['Defence', String(def.def)], ['Range', String(def.range)], ['Walk', paceOf(def.moveMs)], ['Jump', def.flies ? 'Flies' : String(def.jump)], ['Blows', paceOf(def.atkMs * 0.8)]]);
    kitLines(box, KITS[kind], kind, known ? levelOfKind(m, kind) : 0);
    const mine = COMBOS.filter((c) => c.heroes.includes(kind));
    if (mine.length) section(box, `${COMBO_NAME} (five heroes together)`, mine.map((c) => (comboSeen(m, c.id) ? `${c.name}: ${c.heroes.map((k) => UNITS[k].name).join(', ')}` : `${c.name}: not yet seen`)));
  }
}

/** The open sheet's animation timers (stopped when it closes or the page is redrawn). */
let closers: (() => void)[] = [];
const stopAll = () => {
  for (const c of closers) c();
  closers = [];
};

/** The entry sheet's id (one at a time; a standard ornate menu, `ornateMenu.ts`). */
const SHEET_ID = 'cxSheet';

/** Take the open entry sheet away (the page is drawn again or left). */
const dropSheet = (): void => void document.getElementById(SHEET_ID)?.dispatchEvent(new Event('omclose'));

/** An entry's sheet, a standard ornate menu: the name is its title, the line under the name its sub, and "Close" its foot. `words` is
 *  the header's column of words beside the picture (the caller puts the picture before it); `box` is the body's column. */
function sheet(title: string, sub: string): { box: HTMLElement; head: HTMLElement; words: HTMLElement; close: () => void } {
  stopAll();
  const menu = ornateMenu({ id: SHEET_ID, title, sub, asked: true, onClose: stopAll });
  menu.card.classList.add('cxSheet');
  const head = menu.card.querySelector<HTMLElement>('.omHead')!;
  // (the picture stands beside the name, as it did: the title and its line in a column of their own)
  const words = el('div', 'cxWords');
  words.append(head.querySelector('.omTitle')!, head.querySelector('.omSub')!);
  head.insertBefore(words, head.querySelector('.omRule'));
  const box = el('div', 'cxEntry');
  menu.body.append(box);
  menuFoot(menu, { back: { word: 'close' } });
  // (a tap on the veil closes it, as before)
  menu.root.addEventListener('click', (ev) => ev.target === menu.root && menu.close());
  return { box, head, words, close: menu.close };
}

/**
 * The Codex page: the progress with its milestone rewards, the two tabs, and the grid. `claim` is called with a milestone's id when
 * its Claim is tapped (the home screen pays, saves, and draws the page again). `root` is the sub-page's box (an entry's sheet is a standard menu over the page).
 * The third tab lists the cinematics (seen ones can be watched again with `watch`).
 */
export function drawCodex(body: HTMLElement, m: Meta, claim: (id: string) => void, _root: HTMLElement = body.parentElement ?? body, watch?: (sceneId: string) => void): void {
  stopAll();
  dropSheet();
  const head = el('div', 'cxHead');
  // (LOOSE-ENDS: each collection's reward ladder stands under its own tab's entries, not over every tab: `ladderOf`)
  const ladders = new Map<Collection, HTMLElement>();
  for (const c of COLLECTIONS) {
    const block = el('div', 'cxProg');
    ladders.set(c, block);
    const got = gotOf(m, c);
    const total = totalOf(c);
    block.append(el('b', '', progressLine(m, c)));
    const bar = el('div', 'xpbar');
    const fill = el('span');
    fill.style.width = `${(got / total) * 100}%`;
    bar.append(fill);
    block.append(bar);
    // (the rewards, one row each: what it pays, what it takes, and whether it is taken, ready or still to earn)
    block.append(el('p', 'cxPays', `Each new entry counts towards a reward. Paid ${crownsClaimed(m, c)} of ${count(crownsTotal(c), 'crown')} and ${stonesClaimed(m, c)} of ${stonesTotal(c)} ravens.`));
    const list = el('div', 'cxRewards');
    for (const ms of milestonesOf(c)) {
      const done = milestoneClaimed(m, ms);
      const ready = milestoneReached(m, ms) && !done;
      const row = el('div', `cxReward${done ? ' done' : ready ? ' ready' : ''}`);
      row.append(el('span', 'cxWhat', `${ms.percent}%: ${ms.need} ${c === 'bestiary' ? 'foes' : 'heroes'}`), el('span', 'cxPay', `+${count(ms.crowns, 'crown')}, +${ravens(ms.stones)}`));
      if (ready) {
        const go = el('button', 'primary', 'Claim');
        go.addEventListener('click', () => claim(ms.id));
        row.append(go);
      } else row.append(iconEl('span', 'cxState', done ? 'Claimed ✓' : `${ms.need - got} to go`));
      list.append(row);
    }
    block.append(list);
  }
  // (one button takes everything that waits: the milestones)
  const waiting = codexWaiting(m);
  if (waiting.length) {
    const stones = stonesWaiting(m);
    const crowns = crownsWaiting(m);
    const all = el('button', 'primary cxClaimAll', `Claim rewards: ${crowns ? `+${count(crowns, 'crown')}, ` : ''}+${ravens(stones)}`);
    all.addEventListener('click', () => {
      waiting.forEach((ms) => claim(ms.id));
    });
    head.prepend(all);
  }
  body.append(head);

  const tabs = el('div', 'cxTabs');
  const grid = el('div', 'cxGrid');
  const foot = el('div', 'cxFoot');
  const fill = () => {
    grid.replaceChildren();
    const ladder = ladderOf(tabNow);
    foot.replaceChildren(...(ladder ? [ladders.get(ladder)!] : []));
    const listed = tabNow === 'scenes' || tabNow === 'combos' || tabNow === 'terrain' || tabNow === 'legends' || tabNow === 'boons';
    grid.classList.toggle('scList', listed);
    grid.classList.toggle('cxGrid', !listed);
    if (tabNow === 'boons') {
      // (ROAD-BOONS: the Boons the Long Road's mid-bosses offer, by hoard, then the Storied ones; each found once taken, `boonRows`)
      const found = boonsFoundOf(m);
      grid.append(el('small', 'cxSub', `Found ${found.length} of ${ROAD_BOON_IDS.length}: offered after each mid-boss on the Long Road`));
      for (const g of boonRows(found)) {
        grid.append(el('small', 'cxSub', g.head));
        for (const r of g.rows) {
          const row = el('div', `scRow cxBoon${r.found ? '' : ' locked'}`);
          if (r.found) row.append(iconImg(relicIcon(r.id), r.name));
          else row.append(el('i', 'cxChip cxBoonDark'));
          const text = el('div');
          text.append(el('b', '', r.found ? r.name : '???'), el('small', '', r.found ? r.text : 'Not found yet.'));
          row.append(text);
          if (r.found) row.addEventListener('click', () => openRelicCard({}, r.id));
          grid.append(row);
        }
      }
    } else if (tabNow === 'legends') {
      // (the named legends, as story: KEPT-RELICS 5, the owner's wish that their verses stay in the codex with the gear gone; each with its
      // name and every verse, `codexLegends`)
      for (const l of codexLegends(m)) {
        const row = el('div', 'scRow');
        const text = el('div');
        text.append(el('b', '', l.name));
        for (const verse of l.verses) text.append(el('small', 'cxVerse', verse));
        row.append(text);
        grid.append(row);
      }
    } else if (tabNow === 'terrain') {
      // (the ground a battlefield can have, then the shapes it can take: what each does, always shown)
      for (const t of TERRAIN_INFO) {
        const row = el('div', 'scRow');
        const chip = el('i', 'cxChip');
        chip.style.background = t.swatch;
        const text = el('div');
        text.append(el('b', '', t.name), el('small', '', t.tip));
        row.append(chip, text);
        grid.append(row);
      }
      grid.append(el('small', 'cxSub', 'Battlefields'));
      for (const l of LAYOUT_LIST) {
        const row = el('div', 'scRow');
        const text = el('div');
        text.append(el('b', '', l.name), el('small', '', l.tip));
        row.append(text);
        grid.append(row);
      }
    } else if (tabNow === 'combos') {
      // (a combo is listed once it has been seen in a fight; until then a locked row gives the first hero as a hint)
      for (const c of COMBOS) {
        const seen = comboSeen(m, c.id);
        const row = el('div', `scRow${seen ? '' : ' locked'}`);
        const text = el('div');
        if (seen) text.append(el('b', '', `${c.name}: ${c.move}`), el('small', '', `${c.heroes.map((k) => UNITS[k].name).join(', ')}. ${c.text}.`));
        // (SECRET-HEROES: the hint names its first hero only when that hero is no secret)
        else text.append(el('b', '', '???'), el('small', '', comboHint(m, c.heroes)));
        row.append(text);
        grid.append(row);
      }
    } else if (tabNow === 'scenes') {
      for (const sc of sceneList(m)) {
        const row = el('div', `scRow${sc.seen ? '' : ' locked'}`);
        const text = el('div');
        text.append(el('b', '', sc.title), el('small', '', rulerWords(sc.more ? `${sc.text} (${sc.more} to find)` : sc.text, settings().ruler)));
        row.append(text);
        if (sc.seen && watch) {
          const b = el('button', '', 'Watch');
          b.addEventListener('click', () => watch(sc.id));
          row.append(b);
        }
        grid.append(row);
      }
    } else if (tabNow === 'bestiary') {
      for (const e of shownEntries()) {
        const met = isMet(m, e);
        const def = UNITS[e.defs[0]];
        const c = card(def.sheet, 1, e.name, met ? `Felled ${killsOf(m, e)}` : 'not met', met);
        const port = c.querySelector<HTMLCanvasElement>('canvas.cxPort');
        if (met && port) {
          // (FOE-HIRES: a foe with a painting shows its painted face, its sheet's crop until it loads)
          const face = foeFace(e.defs[0], 52, port);
          if (face !== port) {
            face.classList.add('cxPort');
            port.replaceWith(face);
          }
        }
        c.classList.add(e.class);
        c.addEventListener('click', () => openFoe(m, e));
        grid.append(c);
      }
    } else {
      for (const k of ALL_HEROES) {
        const known = heroKnown(m, k);
        const def = UNITS[k];
        if (isSecret(m, k)) {
          const c = el('button', 'cxCard secret');
          c.append(secretFigure(52), el('b', '', SECRET_NAME), el('small', '', 'a secret'));
          c.addEventListener('click', () => openHero(m, k));
          grid.append(c);
          continue;
        }
        // (a hero met goes by its own name, its class under it)
        const c = card(def.sheet, 1, known ? heroName(k) : def.name, known ? def.name : 'locked', true);
        if (!known) c.classList.add('dark');
        c.addEventListener('click', () => openHero(m, k));
        grid.append(c);
      }
    }
  };
  const buttons = new Map<CodexTab, HTMLButtonElement>();
  const tabList: CodexTab[] = [...COLLECTIONS, 'combos', 'scenes', 'terrain', 'legends', ...(ROAD_BOONS.on ? (['boons'] as const) : [])];
  if (!tabList.includes(tabNow)) tabNow = 'bestiary';
  for (const c of tabList) {
    const t = el('button', `cxTab${c === tabNow ? ' on' : ''}`, c === 'scenes' ? 'Scenes' : c === 'terrain' ? 'Terrain' : c === 'combos' ? `${COMBO_NAME}s` : c === 'legends' ? 'Legends' : c === 'boons' ? 'Boons' : COLLECTION_NAMES[c]);
    t.addEventListener('click', () => {
      tabNow = c;
      for (const [k, b] of buttons) b.classList.toggle('on', k === c);
      fill();
      body.scrollTop = 0;
    });
    buttons.set(c, t);
    tabs.append(t);
  }
  tabs.classList.toggle('many', buttons.size > 6);
  fill();
  body.append(tabs, grid, foot);
}

/** Close any open sheet's timers (the page was left). */
export const stopCodex = (): void => {
  stopAll();
  dropSheet();
};
