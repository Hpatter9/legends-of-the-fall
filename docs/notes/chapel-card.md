# CHAPEL-CARD: the Chapel's words, and other lines left over from removed features

TUTORIAL-REFRESH noticed that the Chapel's building card still said it "Opens the Spells tab", though the King page has been open from
the start since KING-FIRST 4. The Chapel now keeps only its rooms, which watch over the fallen: Vigil at level 2 and Last Rites at level 3.
This change fixes that card, and greps the building cards and page text for the same kind of stale line: the Spells tab, the Roster,
Upgrade all, the tavern, the War Room and the spell switch.

## Fixed

- **The Chapel's card** (`CHAMBERS` in `src/castle.ts`): "Rooms for the fallen", "Opens rooms", and a lore line naming Vigil, then Last
  Rites. (Only its picture is drawn today, but the words should not lie when they are.)
- **The Chapel's finished-build card** (`builtWords` in `src/render/castleSpots.ts`): it read "The spellbook is open: study the ruler's
  spells." It now reads "The Chapel stands: as it grows, its rooms keep watch over your fallen."
- **The Chapel's reveal after its film** (`sceneReveal.ts`): it was "The Spellbook", with a button to the spells. It is now "The Chapel",
  Built, naming its rooms, with a button to the castle.
- **The Mage Tower** (its card in `src/castle.ts`, and its blurb in `castleSpots.ts`): it said "spells hit harder" and "+12% Mana / Lv". It
  now says it quickens the mana and teaches the king new spells, as `sim/castle.ts` has it.

## Checked and left

- **"The War Room"** is still the name of the Armies page (the war table's eyebrow), so it stays.
- **"Tavern"** in quest givers' and heroes' lines (Gwen's tavern, Duchess eating its menu) is the keep's tavern in the story, not a page.
- **"Roster"** in the code is the run's list of heroes, not the removed page. `tavern.ts` (the old Tavern page with its "All heroes"
  button) is no longer built anywhere: the Heroes tab is the Hero Field.
- **The release notes** (`src/updates.ts`) are history, so their old words stay.
- **The tutorials** were brought up to date in TUTORIAL-REFRESH (0.705).

## Tests

`test/scene-reveal.test.ts` and `test/castleScene.test.ts` pinned the old Spellbook words. Since the owner's King-page change, they check
the Chapel's own (its rooms, no spells). `npm test -- castle keep-map scene-reveal unlock-tell`: 80 pass.
