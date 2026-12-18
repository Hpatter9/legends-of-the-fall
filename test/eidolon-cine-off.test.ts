// EIDOLON-CINE-OFF (docs/notes/eidolon-cine-off.md): the Eidolon chains' films are off whatever the Cinematics setting says: a chain's
// prologue, its battles' stories (its parts and its trial) and its binding each show a plain card of the standard ornate menu saying
// what the film told; the films stay in the code behind `CHAIN_FILMS`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { battleCard, bindingCard, chainFoe, CHAIN_FILMS, isChainBattle, prologueCard } from '../src/eidolonCineRules';
import { CHAINS } from '../src/sim/eidolonChainData';
import { eidolonById } from '../src/sim/eidolons';
import { TRIALS } from '../src/sim/eidolonTrials';
import { QUEST_BATTLES } from '../src/sim/questBattleData';

const written = CHAINS.filter((c) => c.parts.length);

test('the chains\u2019 films are off by default, and their scripts are still there', () => {
  assert.equal(CHAIN_FILMS.on, false);
  assert.ok(written.length >= 2);
  for (const c of written) {
    assert.ok(c.prologue, `${c.id} keeps its prologue's script`);
    assert.ok(c.binding?.length, `${c.id} keeps its binding's beats`);
  }
});

test('a chain\u2019s prologue card names its giver, its Eidolon and every piece to find', () => {
  for (const c of written) {
    const card = prologueCard(c);
    const text = [card.title, card.sub, ...card.lines].join(' ');
    assert.ok(text.includes(c.giver.name), `${c.id}: the giver`);
    assert.ok(text.includes(eidolonById(c.eidolon)!.name), `${c.id}: the Eidolon`);
    for (const p of c.parts) assert.ok(text.includes(p.piece.name), `${c.id}: ${p.piece.name}`);
    assert.ok(card.lines.length <= 4, 'a few lines');
  }
});

test('each chain battle (its parts and its trial) has a card that names its foe; no other quest battle has one', () => {
  const battles = [...new Set([...written.flatMap((c) => c.parts.map((p) => p.goal)).flatMap((g) => ('battle' in g && g.battle ? [g.battle as string] : [])), ...TRIALS.map((t) => t.id)])];
  assert.ok(battles.length >= written.length, `${battles.length} chain battles`);
  for (const id of battles) {
    assert.ok(isChainBattle(id), id);
    const card = battleCard(id)!;
    const foe = chainFoe(id);
    assert.ok(foe, `${id}: a foe`);
    assert.ok(card.lines.join(' ').includes(foe!), `${id}: the card names ${foe}`);
  }
  for (const t of TRIALS) assert.match(battleCard(t.id)!.lines[0], /trial/i, `${t.id} is a trial`);
  for (const qb of QUEST_BATTLES) {
    assert.equal(isChainBattle(qb.id), false, `${qb.id} is a quest battle of the board`);
    assert.equal(battleCard(qb.id), undefined);
  }
});

test('a binding\u2019s card says the Eidolon is bound, with its card art', () => {
  for (const c of written) {
    const card = bindingCard(c);
    const name = eidolonById(c.eidolon)!.name;
    assert.equal(card.title, `${name} is bound`);
    assert.equal(card.art, c.eidolon);
    assert.ok(existsSync(`src/art/eidolons/${c.eidolon}-card.webp`), `${c.eidolon}'s card art`);
  }
});

test('the page shows the cards in the films\u2019 places, whatever the Cinematics setting says', () => {
  const home = readFileSync('src/home.ts', 'utf8');
  const main = readFileSync('src/main.ts', 'utf8');
  // (the prologue: the Summoner's plaque and the log's "read again" both go through chainStory, which shows the card with the films off)
  assert.match(home, /if \(!CHAIN_FILMS\.on\) return showChainCard\(prologueCard\(c\)\)/);
  assert.doesNotMatch(home, /onStory\?\.\(offer\.prologue\)/);
  // (the binding, and its replay from the Pact Gallery)
  assert.match(home, /if \(CHAIN_FILMS\.on\) await playBinding\(ready\);\s*else await showChainCard\(bindingCard\(ready\)\)/);
  assert.match(home, /CHAIN_FILMS\.on \? playBinding\(c, true\) : showChainCard\(bindingCard\(c\)\)/);
  // (a chain battle's story before its deploy, and after its win)
  assert.match(main, /const card = CHAIN_FILMS\.on \? undefined : battleCard\(id\);\s*if \(card\) await showChainCard\(card\);/);
  assert.match(main, /CHAIN_FILMS\.on \|\| !isChainBattle\(qb\.id\) \? this\.scenes\.play\(qb\.after/);
  // (none of it asks the Cinematics setting: on or off, the card shows and no film plays)
  for (const [src, fn] of [[home, 'chainStory'], [home, 'bind'], [main, 'tellQuestStory']] as const) {
    const at = src.indexOf(`private async ${fn}(`);
    assert.ok(at > 0, fn);
    const body = src.slice(at, src.indexOf('\n  }\n', at));
    assert.doesNotMatch(body, /cinematics/, `${fn} does not read the Cinematics setting`);
  }
});

test('the cards are cards of the standard ornate menu', () => {
  const view = readFileSync('src/eidolonCineCards.ts', 'utf8');
  assert.match(view, /ornateMenu\(/);
  assert.match(view, /menuFoot\(menu, \{ back: \{ word: 'close' \}/);
});
