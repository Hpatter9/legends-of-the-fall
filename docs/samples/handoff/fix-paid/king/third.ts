// Scratch measure: what "every third paid spell costs no mana" is worth to the hand-casting bot, with and without the Key Passive.
import { battleTap, type Battle } from '../../../../../src/sim/battle';
import { newCastle } from '../../../../../src/sim/castle';
import { mixSeed } from '../../../../../src/sim/rng';
import { noMods, SPELLS, type SpellId } from '../../../../../src/sim/spells';
import { botSpells, playArmy, savedAt } from '../../../../../tools/autoplay';

const SEEDS = Number(process.argv[2] ?? 20);
const KEY = process.argv[3] === 'key';
const party = ['knight', 'paladin', 'archer', 'warlock', 'cleric'];
const cells = (process.env.CELLS ?? 'labyrinth:35:0,ogres:45:0,orcs:40:2').split(',').map((c) => {
  const [army, level, tier] = c.split(':');
  return { army, level: Number(level), tier: Number(tier) };
});
const loadouts = (process.env.LOADOUTS ?? 'meteor,inferno,starfall;shield,rally,unbroken').split(';').map((l) => l.split(',') as SpellId[]);
let casts = 0, fights = 0, free = 0, saved = 0, spent = 0;
const seen = new WeakSet<Battle>();
const paidOf = new WeakMap<Battle, number>();
battleTap.fn = (b, ev) => {
  if (!seen.has(b)) {
    seen.add(b);
    b.spells.kingFx = { ranks: {}, enh: {}, mods: { ...noMods(), thirdFree: KEY } };
  }
  for (const e of ev) if (e.kind === 'spell') {
    casts++;
    const id = (e as { id: SpellId }).id;
    const was = paidOf.get(b) ?? 0;
    const now = b.spells.paid ?? 0;
    if (KEY && now !== was && now % 3 === 0) { free++; saved += SPELLS[id].cost; } else spent += SPELLS[id].cost;
    paidOf.set(b, now);
  }
  if (ev.some((e) => e.kind === 'end')) fights++;
};
botSpells.on = true;
for (const loadout of loadouts) {
  botSpells.loadout = loadout;
  for (const c of cells) {
    casts = fights = free = saved = spent = 0;
    let cleared = 0, waves = 0;
    for (let i = 0; i < SEEDS; i++) {
      const seed = mixSeed(i + 1, 0xa0c5);
      const r = playArmy(savedAt(c.level, party, seed), c.army, seed, party, newCastle(), true, c.tier);
      cleared += Number(r.cleared);
      waves += r.won;
    }
    const f = Math.max(1, fights);
    console.log(`${KEY ? 'key ' : 'none'} | ${loadout.join(',').padEnd(26)} | ${`${c.army} lv ${c.level} t${c.tier}`.padEnd(20)} | cleared ${Math.round((cleared / SEEDS) * 100)}% | waves ${(waves / SEEDS).toFixed(2)} | casts/fight ${(casts / f).toFixed(2)} | free/fight ${(free / f).toFixed(2)} | mana paid/fight ${(spent / f).toFixed(2)} | mana's worth free/fight ${(saved / f).toFixed(2)}`);
  }
}
