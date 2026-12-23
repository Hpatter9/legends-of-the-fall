// RAVENS 2b (docs/notes/ravens-2b.md): Starfall, the bought look ("Starfall ravens", `starfall_summons`), is worn on the Rookery's flight,
// and only while it is owned and chosen: its burst on the seal and on each reply, its trail on the ravens, its burst on an answering hero's
// arrival. Before, the tarot's card backs and the chamber's reveal drew it, and from 0.775 nothing a draw reached did.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { entitledHere, OWNED_KEY, ownedFrom, productById } from '../src/iapRules';

const code = (f: string): string => readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');

test('Starfall is worn only while its entitlement is held and it is chosen', () => {
  const starfall = code('src/starfall.ts');
  assert.match(starfall, /STARFALL_ENTITLEMENT = 'starfall_summons'/);
  assert.match(starfall, /starfallWorn = \(\): boolean => settings\(\)\.starfall === true && entitledHere\(STARFALL_ENTITLEMENT\)/);
  // (the entitlement is the store's word alone: held, then refunded)
  const data: Record<string, string> = { [OWNED_KEY]: JSON.stringify(ownedFrom(['starfall_summons'])) };
  (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => data[k] ?? null, setItem: (k: string, v: string) => void (data[k] = v) };
  assert.equal(entitledHere('starfall_summons'), true);
  data[OWNED_KEY] = JSON.stringify(ownedFrom([]));
  assert.equal(entitledHere('starfall_summons'), false);
  delete (globalThis as { localStorage?: unknown }).localStorage;
  assert.equal(entitledHere('starfall_summons'), false);
  assert.deepEqual(productById('look_starfall')!.entitlements, ['starfall_summons']);
  assert.doesNotMatch(productById('look_starfall')!.blurb ?? '', /card/i, 'the product no longer promises the cards that are gone');
});

test('the flight reads it: the seal, the ravens and each reply wear it only when it is worn', () => {
  const view = code('src/rookeryView.ts');
  assert.match(view, /import \{ starfallBurst, starfallWorn \} from '\.\/starfall';/);
  assert.match(view, /private readonly starfall = starfallWorn\(\);/);
  assert.match(view, /if \(this\.starfall\) this\.root\.classList\.add\('starfall'\);/);
  assert.match(view, /if \(seal === 'pressed' && this\.starfall\) starfallBurst\(this\.seal, 'sfBurstSeal'\);/);
  assert.match(view, /if \(this\.starfall\) starfallBurst\(row, 'sfBurstRow'\);/);
  // (every burst behind the one check: none is drawn unguarded)
  assert.equal((view.match(/starfallBurst\(/g) ?? []).length, 2);
  const room = code('src/rookeryTowerView.ts');
  assert.match(view, /this\.room\.starfall = this\.starfall;/);
  assert.match(room, /if \(this\.starfall && air\) \{/, 'the trail');
  assert.match(room, /this\.starfall \? glow\(name, 'starfall'\)/, 'the glow');
  // (its bursts are placed for the seal and the rows, and none plays with motion reduced)
  const starfall = readFileSync('src/starfall.ts', 'utf8');
  assert.match(starfall, /\.sfBurstSeal \{/);
  assert.match(starfall, /\.sfBurstRow \{/);
  assert.match(starfall, /if \(reduced\(\)\) return;/);
});

test('a hero who answered arrives in its burst only when it is worn; one earned by a deed never wears it', () => {
  const arrival = code('src/earnedArrival.ts');
  assert.match(arrival, /if \(n === 3 && raven && starfallWorn\(\)\) starfallBurst\(stage, 'sfBurstHero'\);/);
  assert.equal((arrival.match(/starfallBurst\(/g) ?? []).length, 1);
});
