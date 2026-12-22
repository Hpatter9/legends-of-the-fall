// FIX-UI: what the `words` walk reads from the sim: where each long line lives (which hero, which spell, which quest).
import { KITS } from '../../src/sim/abilities';
import { TREES } from '../../src/sim/talents';
import { SPELL_PASSIVES } from '../../src/sim/spellPassives';
import { SCHOOLS, SCHOOL_IDS } from '../../src/sim/schools';
import { QUESTS } from '../../src/sim/questData';
import { TERRAIN_INFO, LAYOUT_LIST } from '../../src/sim/terrainInfo';
import { TRAITS, traitsOf } from '../../src/sim/traits';
import { ALL_HEROES, UNITS } from '../../src/sim/units';
import { xpFor, MAX_LEVEL } from '../../src/sim/levels';
import { KING_AT, KING_CAP } from '../../src/sim/king';
export { traitsOf, xpFor, MAX_LEVEL, ALL_HEROES, UNITS, KING_AT, KING_CAP, SCHOOLS, SCHOOL_IDS, TRAITS, QUESTS, TERRAIN_INFO, LAYOUT_LIST };

/** Every hero skill line: [hero, slot, name, length]. */
export const skills = () => Object.entries(KITS).flatMap(([k, kit]) => [['skill', kit.skill], ['ult', kit.ultimate], ['passive', kit.passive]].filter(([, s]) => s && (s as any).text).map(([slot, s]) => [k, slot, (s as any).name, (s as any).text.length] as const));
/** Every talent node: [hero, id, name, tier, length]. */
export const talents = () => Object.entries(TREES).flatMap(([k, t]) => t.nodes.map((n) => [k, n.id, n.name, n.tier, n.text.length] as const));
/** Every spell passive: [school, spell, n, name, length]. */
export const passives = () => SCHOOL_IDS.flatMap((s) => SCHOOLS[s].spells.flatMap((sp) => (SPELL_PASSIVES[sp] ?? []).map((p, i) => [s, sp, i + 1, p[0], p[1].length] as const)));
export const quests = () => QUESTS.map((q) => [q.id, q.title, q.text.length, q.giver, (q.steps ?? []).length] as const);
