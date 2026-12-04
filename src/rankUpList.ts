// The small gold chevron that marks a hero with an upgrade ready, wherever a hero is drawn (TAVERN-RANKUP). HERO-FIELD 2
// (docs/notes/hero-field-2.md): the tavern's quick Upgrades list that lived here, with its "Upgrade all" and "Auto all talents", is gone
// from the game (the owner's call); a hero is upgraded one at a time, from its chevron or its sheet.

/** The gold up-chevron of a hero with an upgrade ready (ART-SWEEP: the owner's painted badge, drawn by `rankUps.css`): it bobs gently
 *  (still when motion is reduced), never blinks. */
export function upMark(cls = ''): HTMLElement {
  const i = document.createElement('i');
  i.className = `upMark${cls ? ` ${cls}` : ''}`;
  i.setAttribute('aria-hidden', 'true');
  return i;
}
