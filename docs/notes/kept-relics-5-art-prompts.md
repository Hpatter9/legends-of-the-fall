# Prompts for the two new Burning Boons (KEPT-RELICS 5)

KEPT-RELICS 5 folded the Phoenix Feather and the Ember of the Great Hall into the king's kept relics, so they left the run's Boons. Two new
Boons take their places in Chapter III, The Burning (`src/sim/relicSets.ts`): **The Hall's Bellows** (`bellows`) and **The Fire Warden's
Bucket** (`fireBucket`). Until their paintings land, each stands in as a recoloured copy of another Boon's painting (the Hourglass's, the
Cup's: `src/art/relics/bellows.webp`, `fireBucket.webp`).

Each is one painting, **256 x 256**, transparent background, saved under `art-source/relics/<id>.png` on the branch `art/burning-boons` of
`hpatter9/legends-of-the-fall`, in the painted Boon icons' style (`docs/notes/relic-art-prompts.md`, the shared prompt, with The Burning's
ember red-orange glow). The page draws the rarity frame, so none is painted. Look at `src/art/relics/warDrum.webp` and
`src/art/relics/dragonScale.webp` (the Burning's other two) and match them.

## The Hall's Bellows (`art-source/relics/bellows.png`)

```text
Repository hpatter9/legends-of-the-fall, branch art/burning-boons. Paint art-source/relics/bellows.png: 256 x 256 pixels, transparent background.
A single fantasy relic, painted game item icon, centred on a plain transparent background, three-quarter view, rich saturated colour, soft painted highlights, crisp clean silhouette, in the same style as the hand-painted relic icons in src/art/relics/ (look at src/art/relics/warDrum.webp and src/art/relics/dragonScale.webp and match them). The object is old and treasured, an artefact of a besieged keep's long history: worn gilding, patina, small chips and scratches, lit warmly as if by candlelight in a reliquary, with a faint ember red-orange glow behind it. Subject: a great hall's hearth bellows, dark oiled wood boards carved with a small gilded keep, cracked leather folds between them, a scorched brass nozzle with a few live sparks at its tip, a worn leather strap on the handles. Dark gothic fantasy, gilded brass and gold trim. No text, no letters, no frame, no hands, no background scene, no other objects. Original work, no logos, no watermark. 256 x 256.
```

## The Fire Warden's Bucket (`art-source/relics/fireBucket.png`)

```text
Repository hpatter9/legends-of-the-fall, branch art/burning-boons. Paint art-source/relics/fireBucket.png: 256 x 256 pixels, transparent background.
A single fantasy relic, painted game item icon, centred on a plain transparent background, three-quarter view, rich saturated colour, soft painted highlights, crisp clean silhouette, in the same style as the hand-painted relic icons in src/art/relics/ (look at src/art/relics/warDrum.webp and src/art/relics/dragonScale.webp and match them). The object is old and treasured, an artefact of a besieged keep's long history: worn gilding, patina, small chips and scratches, lit warmly as if by candlelight in a reliquary, with a faint ember red-orange glow behind it. Subject: a fire warden's leather water bucket, stitched and riveted, banded with blackened iron hoops and a gilded brass rim, the keep's crest painted small on its side and half scorched away, a coiled rope handle, a little water still trembling at its lip catching the ember light. Dark gothic fantasy, gilded brass and gold trim. No text, no letters, no frame, no hands, no background scene, no other objects. Original work, no logos, no watermark. 256 x 256.
```
