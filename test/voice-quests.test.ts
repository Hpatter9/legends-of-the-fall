// VOICE C (docs/design/voice.md): every quest, its battle and Gwen's idle words are told in earnest. The words of the old jokes stay out,
// Duchess only bleats (no translations), and nobody writes with a dash or shouts without cause.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { saidLine, toldPlainly } from '../src/questBoardRules';
import { idleLine } from '../src/questCard';
import { startedMeta } from '../src/sim/meta';
import { QUEST_BATTLES } from '../src/sim/questBattles';
import { GWEN_REMARKS } from '../src/sim/questData/gwen';
import { GIVERS, QUESTS } from '../src/sim/questData';
import { CHAINS } from '../src/sim/eidolonChainData';

/** The guide's silly words, and the props the old quests' jokes were built on. */
const SILLY = /\b(biscuits?|tea|teacups?|tea-towel|turnips?|trousers|breeches|paperwork|permits?|forms? in triplicate|triplicate|queues?|promotions?|holidays?|pay ?slips?|cushions?|cabbages?|spoons?|haiku|napkins?|pamphlets?|abacus|invoices?|receipts?|audit(s|or|ors)?|footnotes?|insurance|policy-holders?|tabs?|plaques?|snacks?|hat stand|menus?|goose|geese|socks?|insufferable|chandelier|certificates?|landlubbers?|kettle-lid)\b/i;

/** Everything a player reads of the quests, each with where it stands. */
function lines(): [string, string][] {
  const out: [string, string][] = [];
  for (const q of QUESTS) for (const l of [q.title, ...q.offer, q.going, ...q.done, q.reward.keepsake ?? '']) out.push([q.id, l]);
  for (const g of Object.values(GIVERS)) out.push([g.id, g.title]);
  for (const [id, l] of Object.entries(GWEN_REMARKS)) out.push([`remark ${id}`, l]);
  for (const qb of QUEST_BATTLES) {
    out.push([qb.id, qb.title], [qb.id, qb.blurb], [qb.id, qb.boss?.name ?? ''], [qb.id, qb.boss?.title ?? '']);
    const cast = qb.cast.map((s) => s.heroes[0]);
    for (const sc of [qb.before(cast), qb.after(cast)]) for (const s of sc.shots) for (const l of [s.caption ?? '', ...(s.lines ?? []).map((x) => x.text)]) out.push([qb.id, l]);
  }
  for (const c of CHAINS) {
    out.push([c.id, c.title], [c.id, c.giver.title], [c.id, c.call?.line ?? '']);
    for (const p of c.parts) out.push([p.id, p.title], [p.id, p.begin], [p.id, p.piece.name], [p.id, p.piece.lines[0]], [p.id, p.piece.lines[1]]);
    for (const s of c.prologue?.shots ?? []) for (const l of s.lines ?? []) out.push([`${c.id} prologue`, l.text]);
    for (const b of c.binding ?? []) out.push([`${c.id} binding`, b.text ?? '']);
  }
  return out;
}

test('no quest is built on a joke: the silly words of the guide are out of every one', () => {
  const all = lines();
  assert.ok(all.length > 2000, `${all.length} lines read`);
  assert.deepEqual(all.filter(([, l]) => SILLY.test(l)).map(([id, l]) => `${id}: ${l}`), []);
});

test('no dash, no comic aside in brackets', () => {
  assert.deepEqual(lines().filter(([, l]) => /[—–]/.test(l) || /\([^)]*\)/.test(l)).map(([id, l]) => `${id}: ${l}`), []);
});

test('Duchess is a goat: she bleats, and nobody translates it; her papers say plainly what has happened', () => {
  for (const [id, l] of lines()) if (/\bme+h/i.test(l)) assert.equal(l, 'Mehh.', id);
  assert.equal(idleLine(startedMeta(7), 'duchess'), 'Mehh.');
});

test('a paper on the board shows the whole of its offer, and told words wear no speech marks', () => {
  // (the board shows an offer's first two lines, `questBoard.ts`: a third would never be read there)
  for (const q of QUESTS) assert.ok(q.offer.length <= 2, `${q.id}: ${q.offer.length} lines`);
  for (const q of QUESTS.filter((x) => x.giver === 'duchess' || x.giver === 'spoils')) assert.ok(toldPlainly(q), q.id);
  assert.equal(toldPlainly({ giver: 'lost', hero: 'samurai' }), false, 'a hero tells their own');
  assert.equal(saidLine('The mark reads "sold".', true), 'The mark reads “sold”.');
  assert.equal(saidLine('Come in.'), '“Come in.”');
});
