// FIRST-HOUR-2 (docs/notes/first-hour-2.md): one class vocabulary a player can match. Two systems met a new player and never touched:
//
// - a hero's job on the field, its role (`CLASS_OF` / `CLASS_NAMES`: Front-liner, Striker, Shooter, Caster, Support; on the cards
//   `CARD_CLASS_NAMES`: Guardian, Fighter, Shooter, Mage, Support), which says where it stands;
// - a hero's class trait (`classOf`, the second of its traits: Guardian, Marksman, Warden, Support, Caster, Blade, Gunner, Bulwark,
//   Assassin, Vanguard, Trickster, Arcanist, Beast), which is what an army is weak to or resists (`ARMY_MATCH`), and a trait chip on deploy.
//
// They are truly two systems (a Warden and a Guardian are both Front-liners; a Marksman and a Gunner are both Shooters), so the bridge is
// to name the class trait wherever a hero is named for a player to choose it, beside its role, and to name the player's own heroes beside
// each class an army is weak to. Pure: no DOM.

import { classOf } from './sim/armyWeakness';
import { CLASS_NAMES, CLASS_OF } from './sim/starter';
import { traitById } from './sim/traits';

/** The class an army is weak to or resists, as a hero has it ("Guardian"); undefined for a hero with no class trait. */
export const weakClassName = (kind: string): string | undefined => {
  const c = classOf(kind);
  return c ? traitById(c)?.name ?? c : undefined;
};

/** A hero's role and class together, the one line the starter pick, the War Council and the hero's card share: "Front-liner · Guardian".
 *  A hero with only one of them shows that one. */
export function roleAndClass(kind: string): string {
  const role = CLASS_OF[kind] ? CLASS_NAMES[CLASS_OF[kind]] : undefined;
  const cls = weakClassName(kind);
  return [role, cls].filter((x, i, all) => !!x && all.indexOf(x) === i).join(' · ');
}

/** The heroes a player owns of a class (by kind, in the order given): the names shown beside an army's "Weak to" and "Resists". */
export function ownedOfClass(owned: readonly string[], cls: string): string[] {
  return owned.filter((k) => classOf(k) === cls);
}
