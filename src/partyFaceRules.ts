// OWNER-LIST D (docs/notes/owner-list-d.md, the owner: "The party building screen should use the heroes' picture art to show the heroes up
// top to be selected"): which painted tile the War Council's grid shows for a hero. Pure: no DOM, so the tests read it.
//
// Each hero's tile is its painting cut to its face and shoulders (`tools/owner-list-d/cut.py`, at the face HUD-FACES found: `HUD_FACES`),
// one from the plain art and one from the awakened form, served as `party-faces/<kind>.webp` and `party-faces/awakened-<kind>.webp`.

import { hasFace } from './heroFaceRules';

/** The heroes with no painting to cut a tile from: they keep their pixel sprite on the grid. Every hero has one today (`cut.py` lists any
 *  it leaves out); the list is here so a new hero without art yet falls back by itself. */
export const NO_PARTY_FACE: readonly string[] = [];

/** The painted tile a hero's grid cell shows (its awakened form's once it has awakened), or null for its sprite. */
export function partyFaceUrl(kind: string, awakened: number): string | null {
  if (!hasFace(kind) || NO_PARTY_FACE.includes(kind)) return null;
  return `party-faces/${awakened > 0 ? 'awakened-' : ''}${kind}.webp`;
}
