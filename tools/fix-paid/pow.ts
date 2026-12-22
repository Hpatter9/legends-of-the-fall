// FIX-PAID 2: what each talent's `pow` really gives. A talent's `pow` is added to the strength a skill is cast at, so one number is a
// different share of every skill. For every hero and every such talent: the talent's own number, the share it is of the skill the talent's
// words name (at skill level 1, as the words say it, and at level 5), and the least and most among the hero's other skills. Furthest from
// its own number first. Reading only.
//   node tools/fix-paid/pow.mjs
import { HERO_KITS } from '../../src/sim/heroKits';
import { heroName } from '../../src/sim/heroNames';
import { powAt } from '../../src/sim/skillLevels';
import { DEEP_KITS } from '../../src/sim/talentsDeep';
import { TREES } from '../../src/sim/talents';
import { ALL_HEROES } from '../../src/sim/units';
import { keyOf } from '../../src/sim/abilities';

const pc = (x: number): string => `${Math.round(x * 100)}%`;
const rows = ALL_HEROES.flatMap((kind) =>
  TREES[kind].nodes.filter((n) => n.tal?.pow).map((n) => {
    const pow = n.tal!.pow!;
    const slots = HERO_KITS()[kind].slots;
    const own = slots.find((s) => s.skill.name === DEEP_KITS[kind]?.skill) ?? slots[0];
    const at = (s: (typeof slots)[number], lv: number): number => pow / (s.tune * powAt(keyOf(s.skill), lv, kind));
    const others = slots.filter((s) => s !== own).map((s) => at(s, 1));
    return { kind, id: n.id, pow, name: own.skill.name, one: at(own, 1), five: at(own, 5), lo: Math.min(...others), hi: Math.max(...others), text: n.text };
  }),
).sort((a, z) => Math.abs(Math.log(z.one / z.pow)) - Math.abs(Math.log(a.one / a.pow)) || (a.id < z.id ? -1 : 1));
console.log('| Hero | Talent | Its number | The skill it names | Really gives (level 1) | At level 5 | The hero\'s other skills (level 1) |');
console.log('| --- | --- | --- | --- | --- | --- | --- |');
for (const r of rows) console.log(`| ${heroName(r.kind)} | ${r.id.split(':')[1] ?? r.id} | ${pc(r.pow)} | ${r.name} | ${pc(r.one)} | ${pc(r.five)} | ${r.lo === r.hi ? pc(r.lo) : `${pc(r.lo)} to ${pc(r.hi)}`} |`);
console.error(`${rows.length} talents of ${new Set(rows.map((r) => r.kind)).size} heroes`);
