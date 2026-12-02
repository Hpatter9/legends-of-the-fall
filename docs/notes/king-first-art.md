# King First: the new spells' own art, the Lectern retired, the groups (KING-FIRST)

The director's list after the full `npm test` of phases 1 to 5: the 45 new king's spells (16 in phase 1, 29 in phase 5) wore borrowed looks,
which the art tests forbid; the Spell Lectern was to be retired with a refund; and the full suite had to pass.

## Each new spell's own art

- **Blender-rendered cast and hit** (`tools/blender-fx/effects.py`, the "KING-FIRST" block): 91 recipes, each a scene, element and size of
  its own (where a scene repeats, it is in another element with other options). Rendered by `tools/king-first/bfx_render.py` (only these,
  about 4 minutes on four cores; the existing effects are not rendered again) and packed by `tools/king-first/bfx_pack.py` into atlases of
  their own appended after the existing ones (`px-91`, `px-92`, `soft-1`), every existing atlas and clip kept byte for byte; the manifest
  (`blenderFxData.ts`) gains their clips, and each clip's cover of the fighter's body is measured into `render/bodyCover.ts` (ON-FIGHTER's
  `body_cover.py`, run by the packer as by the main build). The fight plays a spell's own clip (`spellBfx`); the borrowed look stays only as the fallback of a spell
  that has none.
- **A painted ability cell** each (`src/art/fx/abilities/atlas-14` to `16`, 192 px cells; `catalogue.json` rows with a motif in words), made
  from its own renders by `tools/king-first/ability_art.py` (the cast's fullest frame, the hit's laid over its corner).
- **A 64 px icon** each (`src/art/ui/combat-icon-kf-<id>.png`, `kingFirstIcons.ts`, `KING_SPELL_MOTIFS`), the same painting on a dark
  disc with a brass rim: the orbs, the King page and the spellbook show it.
- **A release shape of its own** (`src/render/kingShapes.ts`): 45 layouts (polygon, star, line, column, arc, zigzag, grid, spiral, cross,
  rays, wave), each with its own count, reach, motion and order, drawn by `signatureFx.ts`; each spell's signature names its own painting.
- The sounds stay borrowed for now (no test or note asks otherwise). A hand-painted emblem per spell is listed in `docs/art-needed.md`.

## The Spell Lectern, retired

The king's three slots are swapped freely out of a fight, so the Mage Tower's Lectern room (a spare spell for the mid-boss camp) is gone: no
room, no march-card choice, no camp prompt. A save whose Mage Tower had opened it (level 3 or more) is paid **300 crowns** once as it loads and
told so (`src/sim/lectern.ts`: `settleLecternGone`, `Meta.lecternGone`); a new save is born settled. Its room icon went too.

## The starting groups, again

The full suite's army-weakness rule (the first two armies' weaknesses are covered by every starter group) and the Eidolon chains' rule (their
battles cast only starter heroes, from every group) met the new groups:

- **The Beasts became the Yokai** (Yamabushi, Kitsune, Gorgon): every Beast is of the Beast class, which the Orc Warband resists, so no
  weakness pair could cover them. The owner's "3 monsters" stays monsters (the night parade's spirits).
- **The Samurai take the War Drummer** at the back instead of the Archer, so each group's back-liner is of its own class (support, caster,
  shooter): Samurai, Kunoichi, War Drummer clear the first army in about 1.4 runs (the Archer's group 1.3); the Yokai about 1.9, the Dead 2.0
  (heroes alone, `tools/starter-packs/run.mjs`).
- **Army weaknesses**: the Orc Warband is weak to Trickster and Arcanist, the Undead Legion to Trickster and Warden (both covering all three
  groups); the Beast Packs to Support and Caster, the Ogre Clans to Marksman and Vanguard, the Infernal Host to Arcanist and Guardian, so every
  class stays some army's weakness (the director's option (a)). The Orc Warlord had stopped being a wall at level 1 (34 of 96 level-1 tries
  cleared with the new lists, 36 with the old: the bot's free Basics had already eased it), so the Warlord was tuned, not the bound: the
  Warlord (the Orc army's last boss) has 3150 HP and 84 attack (from 2630 and 74), 24 of 96 clear, and `test/armies.test.ts` pins a new eight-run window drawn the
  same way (`docs/notes/army-weakness.md`).
- **The chains' battles** take the new groups' heroes as stand-ins; the two former packs (`FORMER_PACKS`, still held by old saves) are kept,
  and the chain tests check both.

## With the thumb HUD (main 0.648.0)

Main's spell button and fan (THUMB-HUD) were merged in: the fan's nodes are the king's three slots (`kingCastList`, in place of the old
spellbook's list), a Basic's badge reads "Free" (`costWord` in `spellFan.ts`), and the Auto spells switch stays until the hand-cast phase.
`tools/thumb-hud/shots.mjs` gives its save the Steel king's slots (Shield Bash, Pike Wall, Shield) and casts Shield, a paid spell on a
tile, since its checks read the mana falling; all its checks pass at 393 x 852, 360 x 780 and 412 x 915. Seen on the way: a drag out of
the button that passes over a node for a spell over the whole field (Rally) casts it, which the hand-cast phase looks at.

## Checks

- Changed to the new content: `individual-ability-fx` (248 painted abilities, the 45 added), `lectern` (the retirement and the refund in place of
  the swap), `ui-standard` (the Lectern's card gone), `king-first-4` and `starter` (the groups), the six Eidolon chain and trial tests (the former
  packs named; every group can fill each slot).
- `npm run typecheck`; the art tests (`individual-ability-fx`, `combat-icon-coverage`, `blender-fx`, `fx-place`, `spell-sfx`, `king-spells-b5`,
  `king-first`) pass; the full suite: see the director's report.
