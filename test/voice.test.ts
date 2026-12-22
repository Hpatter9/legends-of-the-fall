import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BANTER, HERO_QUIPS } from '../src/quipData';

// VOICE (docs/design/voice.md): the game's words are grave and plain, with no jokes. The files here are finished; a file is added as its words are.

/** Words only the old jokes used. */
const SILLY = /\b(biscuits?|turnips?|trousers|breeches|teacups?|tea|scones?|waffles?|porridge|marmalade|shortbread|paperwork|permits?|invoices?|promotions?|holidays?|pensions?|grievances?|photogenic|sulk(?:s|ed|ing)?|unimpressed|serviettes?|upholstery|incident report|human resources|refunds?|lunch(?:es)?|elevenses|bathtub|wig|eyebrows?|incompetence|Her Grace)\b/i;
const DONE = [
  'quipData', 'duchess', 'duchessFightLines', 'duchessFightView', 'trophyWall', 'achievementsView', 'camp', 'castle', 'eidolonRules', 'stallView', 'render/castleSpots', 'render/duchessRules',
  'sim/cineMoments', 'sim/eidolons', 'sim/eidolonTrials', 'rulerRules', 'recapView', 'titleBeat', 'sim/awakenMats', 'sim/bookData', 'sim/comeback', 'sim/events', 'sim/midEvents', 'sim/keptRelics', 'sim/relics', 'sim/relicSets', 'sim/stall', 'sim/traders', 'sim/achievements',
];

/** The words in quotes in a source file (its comments left out). */
const quoted = (src: string): string[] =>
  [...src.replace(/^\s*(?:\/\/|\/?\*).*$/gm, '').matchAll(/'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\\n]|\\.)*)`/g)].map((m) => m[1] ?? m[2] ?? m[3]).filter((t) => /[a-z]{3} [a-z]/i.test(t));

test('the finished files have none of the old jokes\' words', () => {
  for (const f of DONE) {
    let src: string;
    try {
      src = readFileSync(`src/${f}.ts`, 'utf8');
    } catch {
      assert.fail(`${f} is gone: take it off the list`);
    }
    for (const t of quoted(src)) assert.doesNotMatch(t, SILLY, f);
  }
});

test('no two heroes share a line, and no hero winks at the player in brackets', () => {
  const seen = new Map<string, string>();
  for (const [kind, d] of Object.entries(HERO_QUIPS)) for (const lines of Object.values(d)) for (const t of lines) {
    assert.ok(!seen.has(t.toLowerCase()), `${kind} and ${seen.get(t.toLowerCase())}: ${t}`);
    seen.set(t.toLowerCase(), kind);
    assert.doesNotMatch(t, /[()]/, `${kind}: ${t}`);
  }
  for (const [t, pairs] of Object.entries(BANTER)) for (const p of pairs) for (const l of p) assert.doesNotMatch(l, /[()]/, `${t}: ${l}`);
});

test('no nemesis shares a name with a hero, a quest giver or one of the quests\u2019 people', async () => {
  const { NEMESIS_NAMES } = await import('../src/sim/nemesisNames');
  const { heroName } = await import('../src/sim/heroNames');
  const { HEROES } = await import('../src/sim/units');
  const taken = new Set([...HEROES.map((k) => heroName(k)), 'Tallow', 'Pell', 'Quill', 'Sorrel', 'Sexton', 'Oswy', 'Maud', 'Dilly', 'Brigid']);
  for (const [army, names] of Object.entries(NEMESIS_NAMES)) {
    assert.equal(names.length, 40, army);
    assert.equal(new Set(names).size, 40, army);
    for (const n of names) for (const w of n.split(' ')) assert.ok(!taken.has(w), `${army}: ${n}`);
  }
});
