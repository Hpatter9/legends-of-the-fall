// UI-STANDARD (docs/notes/ui-standard.md): every menu is built with the standard ornate menu (`src/ornateMenu.ts`), the owner's standing
// rule. These check that the builder's classes are all styled, that a new dialog uses the builder (the menus from before it are listed
// below and may only leave the list), and the March orders' own rules, now chosen on the War Council.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { OM_CLASSES } from '../src/ornateMenu';
import { defaultPicks, marchLine, ordersOf } from '../src/marchCard';
import { curseFor } from '../src/sim/march';
import { newMeta } from '../src/sim/meta';

/** The dialogs built before the standard: each still draws its own card. Move one onto `ornateMenu` and take it off this list; never add one. */
const BEFORE_THE_STANDARD = [
  'chestStash.ts', 'earnedArrival.ts', 'eidolonBinding.ts', 'eidolonChainView.ts',
  'questCard.ts', 'revealCard.ts', 'shopView.ts', 'stallView.ts',
];

const sources = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? (f === 'sim' ? [] : sources(p)) : p.endsWith('.ts') ? [p] : [];
  });

test('every class the standard menu puts on the page is styled in ornateMenus.css', () => {
  const css = readFileSync('src/ornateMenus.css', 'utf8');
  for (const c of OM_CLASSES) assert.match(css, new RegExp(`\\.${c}\\b`), `.${c} has no rule in ornateMenus.css`);
  // (and the builder names no class it does not list)
  const src = readFileSync('src/ornateMenu.ts', 'utf8');
  const used = new Set([...src.matchAll(/'(om[A-Z][A-Za-z]*)\b/g)].map((m) => m[1]));
  for (const c of used) assert.ok((OM_CLASSES as readonly string[]).includes(c), `ornateMenu.ts uses .${c}, missing from OM_CLASSES`);
});

test('a dialog is built with the standard ornate menu (the menus from before it aside)', () => {
  const dialogs = sources('src').filter((p) => !p.endsWith('ornateMenu.ts') && /setAttribute\(\s*'role',\s*'dialog'\s*\)/.test(readFileSync(p, 'utf8')));
  for (const p of dialogs) {
    const name = p.split(/[\\/]/).pop()!;
    if (BEFORE_THE_STANDARD.includes(name)) continue;
    assert.fail(`${p} builds a dialog of its own: build it with ornateMenu (src/ornateMenu.ts, docs/notes/ui-standard.md)`);
  }
  // (the list only shrinks: a file on it that no longer draws a dialog of its own comes off)
  for (const name of BEFORE_THE_STANDARD)
    assert.ok(dialogs.some((p) => p.split(/[\\/]/).pop() === name), `${name} no longer builds its own dialog: take it off the list`);
});

// FIX-UI: the check above only sees a card that says role="dialog", and five hand-drawn cards slipped past it by not saying so. This one
// looks at what a card cannot leave out: the layer it stands in. It reads every stylesheet (src/*.css, the page's own <style>, and the
// styles written inside .ts files) and gathers
//   - every full-screen layer: a rule with `position: fixed` and `inset: 0`;
//   - every class or id named as a layer is usually named: ending in Overlay, Veil, Scrim, Modal, Popup, Dialog or Sheet.
// Each name found must be on one of three lists: built by the standard menu, a hand-drawn card from before it (this list may only
// shrink), or not a menu at all (a page, the stage, a film's or an effect's layer). A new layer on none of them fails, and whoever adds
// it has to say which it is.
// What it catches: a new veil, overlay or sheet with a card of its own, named or laid in the usual way.
// What it cannot: a card with no layer of its own (one laid `position: absolute` in a page under a plain name, or placed from script
// with `style.position`), and a name put on the wrong list: the lists are read by people, so each "not a menu" says what the thing is.
const STANDARD_LAYERS = ['.omVeil', '.omSheet', '.cxSheet', '.coVeil', '.kmBuildVeil', '.oddsSheet', '.sbOverlay', '#stallSheet', '#tomeSheet', '#tacticSheet', '#satchel', '#skillSheet', '#events', '#recap', '.rcSheet'];

/** Hand-drawn cards and popups from before the standard. Move one onto `ornateMenu` and take it off; never add one. */
const HAND_DRAWN_LAYERS = [
  // (rewards and reveals)
  '.ebLayer', '.ecnLayer',
];

/** Layers that are not menus, and what each is. */
const NOT_A_MENU: Record<string, string> = {
  '.fallRoot': 'the first fight\'s marks and lines: a ring, a chevron and one line, which take no tap (THE FALL)',
  '.fallDark': 'the first fight\'s end: the dark, three lines and the game\'s name',
  '.rtSheet': 'a raven’s strip of frames, in the Rookery’s room', '.chestShow': 'a chest opening, a show', '.unlock': 'a film’s end card, a full-screen show', '.earnedArrival': 'a hero’s arrival, a show a tap skips',
  '#home': 'the home page', '#hmSheet': 'the hero’s page', '#ptSheet': 'the hero’s page, over the War Council', '#party': 'the War Council page', '#gacha': 'the Rookery page', '#settings': 'the Settings pages',
  '.shopView': 'the Shop page', '.stallView': 'Hester’s Stall, a page', '#stage': 'the board’s canvas', '#sky': 'the sky behind the board',
  '#loading': 'the loading screen', '#studio': 'the studio’s film as the game opens, a show a tap ends', '#turnUp': 'the ask to hold the phone upright', '#coach': 'the guided run’s pointer layer',
  '#filmHost': 'an Eidolon’s film', '.filmClear': 'a film’s last picture, fading off what comes after it', '#bossCard': 'a boss’s walk-in, a cut-in', '.beLayer': 'a boss’s entrance', '.bmLayer': 'a boss’s moment',
  '.dsVeil': 'a duel’s walk-in', '.ecLayer': 'an Eidolon’s call', '.dbMoment': 'the goat’s bow, a wordless moment after a binding', '.tcLayer': 'a nemesis’s taunt, a cut-in', '.umLayer': 'an ultimate’s show',
  '.umVeil': 'the dim under an ultimate’s show', '.pcVeil': 'a painted film’s fade', '.plVeil': 'the shade over the War Council’s land',
  '.fhFx': 'the fight HUD’s effects', '.rsLayer': 'the plates over heroes who rose', '.hfLayer': 'the War Horn’s fan', '.sfNodes': 'the spell fan’s nodes',
  '.qbSheet': 'a quest’s paper read on the board, the owner’s painting',
  '#result': 'the short card over the march between waves, a notice that goes by itself (a fight’s full card is a standard menu, #resultCard)',
  '.dayCard': 'styles left from the Daily’s old card: nothing builds it now',
};

/** Every stylesheet's text: the .css files, the page, and the .ts files that write styles of their own. */
const styleTexts = (): string[] => [...readdirSync('src').filter((f) => f.endsWith('.css')).map((f) => join('src', f)), 'src/index.html', ...sources('src')].map((p) => readFileSync(p, 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''));

/** The layers the stylesheets hold: full-screen fixed ones, and those named as layers are. */
function layersFound(): Set<string> {
  const found = new Set<string>();
  const lastName = (sel: string): string | undefined => sel.trim().split('\n').pop()!.match(/[#.][A-Za-z_][\w-]*/g)?.pop();
  for (const text of styleTexts()) {
    for (const m of text.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if (!/position:\s*fixed/.test(m[2]) || !/inset:\s*0\s*(;|$)/.test(m[2])) continue;
      for (const part of m[1].split(',')) {
        const name = lastName(part);
        if (name) found.add(name);
      }
    }
  }
  for (const p of [...readdirSync('src').filter((f) => f.endsWith('.css')).map((f) => join('src', f)), 'src/index.html'])
    for (const m of readFileSync(p, 'utf8').matchAll(/[#.][A-Za-z][A-Za-z0-9]*(?:Overlay|Veil|Scrim|Modal|Popup|Dialog|Sheet)\b/g)) found.add(m[0]);
  return found;
}

test('every layer over the page is the standard menu, a listed hand-drawn card from before it, or not a menu (FIX-UI)', () => {
  const found = layersFound();
  assert.ok(found.has('.omVeil') && found.has('#home'), 'the search finds the layers it should');
  for (const name of found) {
    if (STANDARD_LAYERS.includes(name) || HAND_DRAWN_LAYERS.includes(name) || name in NOT_A_MENU) continue;
    assert.fail(`${name} is a layer over the page on no list: build a card with ornateMenu (docs/notes/ui-standard.md) and add its name to STANDARD_LAYERS, or, if it is no menu, say what it is in NOT_A_MENU`);
  }
  // (a name on the standard's list is put on a menu the builder made: some file names it and calls `ornateMenu`)
  const ts = sources('src').map((p) => readFileSync(p, 'utf8'));
  for (const name of STANDARD_LAYERS)
    assert.ok(ts.some((src) => new RegExp(`\\b${name.slice(1)}\\b`).test(src) && /ornateMenu\(/.test(src)), `${name} is named by no file that builds with ornateMenu`);
  // (the hand-drawn list only shrinks: one no longer found comes off; and no name is on two lists)
  for (const name of HAND_DRAWN_LAYERS) {
    assert.ok(found.has(name), `${name} is no longer a layer of its own: take it off HAND_DRAWN_LAYERS`);
    assert.ok(!STANDARD_LAYERS.includes(name) && !(name in NOT_A_MENU), `${name} is on two lists`);
  }
});

test('the hand-drawn cards FIX-UI moved are standard menus', () => {
  for (const [file, marker] of [['codexView.ts', 'function sheet('], ['tacticsView.ts', 'private openForms('], ['events.ts', '  openPack('], ['fightHud.ts', '  private buildInfo('], ['events.ts', '  private raise('], ['unitInfo.ts', '  open(v: UnitInfo'], ['recapView.ts', 'export function showRecap('], ['main.ts', '  private frameResult(']] as const) {
    const src = readFileSync(`src/${file}`, 'utf8');
    assert.match(src, /from '\.\/ornateMenu'/, `${file} imports the standard menu`);
    const body = src.slice(src.indexOf(marker));
    assert.ok(src.includes(marker), `${file} still has ${marker}`);
    assert.match(body.slice(0, /\n {0,2}\}\n/.exec(body)!.index), /ornateMenu\(/, `${marker} (${file}) builds its card with ornateMenu`);
  }
  // (the codex's sheet no longer has an overlay or a Close button of its own, nor the Formation card a card and Close of its own)
  assert.doesNotMatch(readFileSync('src/codexView.ts', 'utf8'), /cxOverlay|hsheet/);
  assert.doesNotMatch(readFileSync('src/tacticsView.ts', 'utf8'), /tacCard|tacClose/);
  // (nor the Satchel a card in the road cards' layer)
  assert.doesNotMatch(readFileSync('src/events.ts', 'utf8'), /evcard pack/);
  // (nor the road's card a layer of its own: `evcard` is only a class the standard card wears, for the guest's badge and the tools)
  assert.doesNotMatch(readFileSync('src/events.ts', 'utf8'), /el\('div', 'evcard|this\.root/);
  // (nor the fight's skill sheet a sheet, card and Close of its own)
  assert.doesNotMatch(readFileSync('src/fightHud.ts', 'utf8'), /fhSheet|fsCard|fsClose/);
});

// (KING-FIRST: the Spell Lectern was retired, test/lectern.test.ts; the other two stay standard menus)
test('the March orders are a standard menu (the Field Anvil went with the gear, KEPT-RELICS 5)', () => {
  const src = readFileSync('src/marchCard.ts', 'utf8');
  assert.match(src, /from '\.\/ornateMenu'/);
  for (const fn of ['openMarchOrders']) {
    const body = src.slice(src.indexOf(`export function ${fn}`));
    assert.match(body.slice(0, body.indexOf('\n}\n')), /ornateMenu\(/, `${fn} builds its card with ornateMenu`);
  }
});

test('the dialogs PR #386 restyled are standard menus (INT-386)', () => {
  for (const [file, fns] of [['autoAsk.ts', ['askAuto']], ['builtCard.ts', ['showBuilt']], ['tomeView.ts', ['openTomeSheet']], ['relicCard.ts', ['openRelicCard']]] as const) {
    const src = readFileSync(`src/${file}`, 'utf8');
    for (const fn of fns) {
      const body = src.slice(src.indexOf(`export function ${fn}`));
      assert.match(body.slice(0, body.indexOf('\n}\n')), /ornateMenu\(/, `${fn} (${file}) builds its card with ornateMenu`);
    }
  }
  // (the talent box and its Auto-spend confirm, and a ware's sheet at the stall, inside their pages)
  for (const [file, inner] of [['talentView.ts', 'const ask = '], ['talentView.ts', 'const autoAsk = '], ['stallView.ts', 'const warePage = ']] as const) {
    const src = readFileSync(`src/${file}`, 'utf8');
    const body = src.slice(src.indexOf(inner));
    assert.match(body.slice(0, body.indexOf('\n  };\n')), /ornateMenu\(/, `${inner.trim()} (${file}) builds its card with ornateMenu`);
  }
});

test('the standard has a bottom drawer, its veil is light, and a ware at the stall opens in it (MENU-POLISH)', () => {
  const css = readFileSync('src/ornateMenus.css', 'utf8');
  const src = readFileSync('src/ornateMenu.ts', 'utf8');
  assert.match(src, /kind\?: 'card' \| 'sheet' \| 'drawer'/);
  assert.match(src, /o\.kind === 'drawer' \? ' omDrawer'/);
  // (the drawer slides up, and stands still under reduced motion)
  assert.match(css, /\.omDrawer \.om \{[^}]*animation: omDrawerUp/);
  assert.match(css, /prefers-reduced-motion: reduce\) \{[^}]*\.omDrawer \.om/);
  // (the veil dims lightly and does not blur: the page reads through it)
  const veil = css.slice(css.indexOf('.omVeil {'), css.indexOf('}', css.indexOf('.omVeil {')));
  assert.doesNotMatch(veil, /backdrop-filter/);
  for (const a of [...veil.matchAll(/rgba\([^)]*,\s*([\d.]+)\)/g)].map((m) => Number(m[1]))) assert.ok(a <= 0.6, `the veil's dim ${a} is no more than 0.6`);
  // (the standard's body text is a step up from 13 px)
  const text = Number(/--om-text:\s*([\d.]+)px/.exec(css)?.[1]);
  assert.ok(text >= 14, `body text ${text}px`);
  const stall = readFileSync('src/stallView.ts', 'utf8');
  const ware = stall.slice(stall.indexOf('const warePage = '));
  assert.match(ware.slice(0, ware.indexOf('\n  };\n')), /ornateMenu\(\{[^}]*kind: 'drawer'/);
});

test('March orders: a plain march with nothing open gives no orders; the picks become the run orders', () => {
  const m = newMeta(7);
  const plain = defaultPicks(m);
  assert.equal(plain.chosen, 'plain');
  assert.equal(ordersOf(plain, 99), undefined, 'nothing open: a plain march');
  assert.equal(marchLine(plain), 'Plain march');
  // (a Cursed march carries the run's own curse, from its seed)
  assert.deepEqual(ordersOf({ chosen: 'cursed' }, 1234), { mod: 'cursed', curse: curseFor(1234) });
  // (the Vigil and the spare go with the march)
  assert.deepEqual(ordersOf({ chosen: 'forced', vigil: 'swift', spare: 'meteor' }, 5), { mod: 'forced', vigil: 'swift', spare: 'meteor' });
});

test('a note in a menu keeps the room its words need, however full the card', () => {
  // (`.omNote` sets its own min-height, so in the body's column it could be squeezed to one line and lie over the heading below it: the keep's card)
  const css = readFileSync('src/ornateMenus.css', 'utf8');
  assert.match(css, /\.omNote \{[^}]*min-height/);
  assert.match(css, /\.omBody > \.omNote, \.omSection > \.omNote \{ flex-shrink: 0; \}/);
});

// (FIX-UI: moving the road's cards to the standard menu once took a hundred of these rules out with the old card's, and no test saw it:
// the chests, runes and notes of every wave's, win's and loss's card were left bare)
test("the wave's result card and the run's recap are dressed: the classes they draw are styled in battleReports.css", () => {
  const css = readFileSync('src/battleReports.css', 'utf8');
  for (const sel of [
    '#result #waveNotes {', '#result #waveNotes .wn {', '#result #waveNotes .wn .wnHead {', '#result #waveNotes .wn.fell {', '#result #waveNotes .wg {', '#result #waveNotes .wgChip {', '#result #waveNotes .wgChest {',
    '#result.short #stars {', 'body #result.passing {', "body[data-phase='lost'] #resultCard {", '#recap .rcWaves {', '#recap .rcWave {', '.rcFound {', '.asumFinds {',
  ]) assert.ok(css.includes(sel), `${sel} is styled`);
});

// (FIX-UI: `.crSub` is the Castle header's line under its title and the Credits page's list of what an artist made: a rule for the first,
// one line and no wrap, once cut the second off at the page's edge)
test("the Castle header's one-line rule does not reach the Credits page's lists", () => {
  const css = readFileSync('src/castleRemake.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of css.matchAll(/([^{}]*\.crSub[^{}]*)\{([^}]*)\}/g)) if (/nowrap/.test(m[2])) for (const sel of m[1].split(',')) if (/\.crSub/.test(sel)) assert.match(sel, /\.crHead\s/, `"${sel.trim()}" is the header's alone`);
});

// (FIX-UI: the general rule for a pressed button gave every one the same padding, so a small button grew as it was pressed: the last chip of
// a full row wrapped to the next line under the finger, and the tap was lost)
test('a pressed button keeps its size: the general pressed rules move and shade it, and never resize it', () => {
  const css = [...readdirSync('src').filter((f) => f.endsWith('.css')), 'index.html'].map((f) => readFileSync(join('src', f), 'utf8')).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = [...css.matchAll(/(?:^|[}\n,])\s*(button:active(?::not\(:disabled\))?)\s*(?:,[^{}]*)?\{([^}]*)\}/g)];
  assert.ok(rules.length >= 4, `the general pressed rules are found (${rules.length})`);
  for (const [, sel, body] of rules) assert.doesNotMatch(body, /(?:^|[;\s])(padding|margin|border-width|font-size|min-height|height|width|letter-spacing)[\w-]*\s*:/, `"${sel}" resizes a pressed button`);
});
