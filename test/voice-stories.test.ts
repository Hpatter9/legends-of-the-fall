import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { bossWords, BOSS_WORD_IDS } from '../src/bossWords';
import { HERO_LETTERS } from '../src/ravenLetters';
import { FOE_LORE, HERO_STORY } from '../src/sim/codexLore';
import { PHASE2 } from '../src/sim/bossPhases';
import { DUEL_LINES } from '../src/sim/duelLines';
import { KEPT } from '../src/sim/keptRelics';
import { LEGEND_LIST } from '../src/sim/legendBases';
import { HUNT_TAUNTS, MOMENT_TAUNTS, REPLIES, STUDY_TAUNTS, TAUNTS } from '../src/sim/nemesisLines';
import { RELICS } from '../src/sim/relics';
import { SETS } from '../src/sim/relicSets';
import { SCENES } from '../src/sim/sceneScripts';

// VOICE B (docs/design/voice.md): everything told (the stories, the lore, the letters, the scenes, the taunts, the flavour of a Boon or a
// relic) is grave and plain, with no jokes. The words are read as the game holds them, so a new line is held to it too.

/** Words that only the old jokes used, and the guide keeps out. */
const SILLY =
  /\b(biscuits?|tea|turnips?|trousers|breeches|soup|broth|paperwork|permits?|invoices?|clauses?|notary|triplicate|protests? filed|queues?|promotions?|holidays?|pensions?|wages?|refunds?|receipts?|lunch(?:eon)?|parsnips?|porridge|jigs?|bipeds|acorns|plumes?|administrative|bureaucratic|percussive|dispatch officer|gift shop|terms and conditions|darlings?|poofy|tax ?man|grievances?|WAAAGH|Hrrngh|Her Grace)\b/i;
/** Rule 10: no "thee" and "thou", no filler, no em dash. */
const FANCY = /\b(thee|thou|thy|ancient ones|destiny)\b|—/i;

/** Every string in a table of words, with where it was found. */
function* words(v: unknown, at: string): Generator<[string, string]> {
  if (typeof v === 'string') yield [at, v];
  else if (Array.isArray(v)) for (const [i, x] of v.entries()) yield* words(x, `${at}.${i}`);
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) yield* words(x, `${at}.${k}`);
}

const TOLD: Record<string, unknown> = {
  story: HERO_STORY,
  foe: FOE_LORE,
  letter: Object.fromEntries(Object.entries(HERO_LETTERS).map(([k, h]) => [k, h.lines])),
  scene: Object.fromEntries(Object.entries(SCENES).map(([id, s]) => [id, [s.title, s.blurb, ...s.shots.flatMap((h) => [h.caption ?? '', ...(h.lines ?? []).map((l) => l.text)])]])),
  form: Object.fromEntries(Object.entries(PHASE2).map(([k, p]) => [k, p.line])),
  boss: Object.fromEntries(BOSS_WORD_IDS.map((k) => [k, bossWords(k)])),
  taunt: [TAUNTS, MOMENT_TAUNTS, HUNT_TAUNTS, STUDY_TAUNTS, REPLIES, DUEL_LINES],
  boon: Object.fromEntries(Object.entries(RELICS).map(([k, r]) => [k, [r.name, r.lore ?? '']])),
  hoard: Object.fromEntries(Object.entries(SETS).map(([k, s]) => [k, [s.name, s.story]])),
  relic: Object.fromEntries(Object.entries(KEPT).map(([k, r]) => [k, [r.name, r.lore]])),
  legend: Object.fromEntries(LEGEND_LIST.map((l) => [l.id, l.legend!.verses])),
};

test('nothing told has the old jokes\' words, a wink in brackets or fantasy filler', () => {
  let n = 0;
  for (const [at, t] of words(TOLD, 'told')) {
    n++;
    assert.doesNotMatch(t, SILLY, at);
    assert.doesNotMatch(t, FANCY, at);
    // (the Scenes list's label for the short oath says so in brackets)
    if (!/^told\.scene\.oathcut:.*\.0$/.test(at)) assert.doesNotMatch(t, /[()]/, `${at}: no aside in brackets`);
  }
  assert.ok(n > 2000, `${n} lines read`);
});

test('no two heroes share a line of their letters, their awakening or their reply', () => {
  const seen = new Map<string, string>();
  for (const [at, t] of words({ letter: TOLD.letter, reply: REPLIES, awaken: Object.fromEntries(Object.keys(HERO_STORY).map((k) => [k, SCENES[`awaken:${k}`].shots[1].lines![0].text])) }, 'hero')) {
    assert.ok(!seen.has(t.toLowerCase()), `${at} and ${seen.get(t.toLowerCase())}: ${t}`);
    seen.set(t.toLowerCase(), at);
  }
});

test('the armies\' scenes agree with the words painted into their films', () => {
  // (`src/films/<army>-warlord.mp4`, read off the pictures by eye; the falls' films are being made again and take their words from here)
  const FILM: Record<string, [march: RegExp, falls: string]> = {
    orcs: [/^Smoke on the horizon\. Drums\./, 'Orc Warband: Routed'],
    undead: [/^The graves along the old road have been opened from the inside\./, 'Undead Legion: Laid to Rest'],
    beasts: [/the grass lies flat in a line that points at the keep\./, 'Beast Packs: Dispersed'],
    wildwood: [/The roots are listening\./, 'The Wildwood: Felled'],
    labyrinth: [/labyrinth/i, 'The Labyrinth: Broken'],
    ogres: [/The ground knew it first\./, 'Ogre Clans: Sent Home'],
    infernal: [/red/, 'Infernal Host: Cast Down'],
    yokai: [/lanterns/, 'Night Parade: Concluded'],
    golems: [/forge/, 'Golem Forge: Cold'],
  };
  for (const [army, [march, falls]] of Object.entries(FILM)) {
    assert.match(SCENES[`intro:${army}`].shots[0].lines![0].text, march, army);
    assert.equal(SCENES[`clear:${army}`].title, falls);
    assert.match(SCENES[`clear:${army}`].shots[0].lines![0].text, /^The [A-Z][A-Za-z ]+ falls\b/, army);
  }
});

// ---- every file of the game ----

/** Files still being rewritten (VOICE A and VOICE C): a file comes off this list as its words are done. */
const PENDING: readonly RegExp[] = [
  // VOICE A
  /^quipData\.ts$/, /^trophyWall\.ts$/, /[dD]uchess\w*\.ts$/, /^unitInfoRules\.ts$/, /^sim\/awakenMats\.ts$/, /^sim\/units\.ts$/,
  // VOICE C
  /^sim\/questData/, /^sim\/questRetune/, /^sim\/questBattleData/, /^sim\/taleBattleData\.ts$/, /^sim\/eidolonChainData\.ts$/,
];
/** Files whose words are not the game's voice: the record of past releases, the credits, and notes in code that no player reads. */
const NOT_VOICE = [/^updates\.ts$/, /credits/i, /^render\/tavernLife\.ts$/, /Manifest\.ts$/, /ArtData\.ts$/];

/** The same words, but for those a rule may use in earnest (a skill that refunds, a book queued, a mercenary's wages). */
const SILLY_ANYWHERE = new RegExp(SILLY.source.replace(/\|(?:queues\?|wages\?|refunds\?|receipts\?)(?=\|)/g, ''), 'i');

/** The sentences (four words or more) in a source file's quotes, its comments left out. */
const sentences = (src: string): string[] =>
  [...src.replace(/^\s*(?:\/\/|\/?\*).*$/gm, '').matchAll(/'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\\n]|\\.)*)`/g)]
    .map((m) => m[1] ?? m[2] ?? m[3])
    .filter((s) => s.split(/\s+/).length >= 4);

test('no file of the game has the old jokes\' words, but for those still being rewritten', () => {
  const files = (readdirSync('src', { recursive: true }) as string[]).map((f) => f.replace(/\\/g, '/')).filter((f) => f.endsWith('.ts') && !NOT_VOICE.some((r) => r.test(f)));
  assert.ok(files.length > 300, `${files.length} files`);
  const found: string[] = [];
  for (const f of files) {
    if (PENDING.some((r) => r.test(f))) continue;
    for (const s of sentences(readFileSync(`src/${f}`, 'utf8'))) if (SILLY_ANYWHERE.test(s)) found.push(`${f}: ${s.slice(0, 120)}`);
  }
  assert.deepEqual(found, []);
});
