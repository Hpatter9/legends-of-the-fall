# ONE-FIGURE: a hero is one figure in every cel

The owner: "Soraya slips between two styles in her walking animation when I got her from the rookery. And her attack animation."

**The cause.** `tools/heroes-20/pack-sheets.py` let single painted frames (`art-source/heroes-20/sprites/<hero>/`) take the place of a hero's whole painted sheet
(`art-source/heroes-20/sheets/<hero>/`), frame by frame. For three heroes the singles were of another figure and never finished, so one sheet held two people.

**Which figure is right** was told by the portrait, the awakened form and the attacks: in each case the whole sheet's. It holds every pose, so nothing had to be drawn and no
art is asked for.

| Sheet | What was wrong | Now |
| --- | --- | --- |
| Inquisitor (Soraya), front and back | idle and walk 1 to 6 (rear: 1 to 8) a tall figure; the rest the small hooded judge | the hooded judge throughout |
| Inquisitor awakened, back | walk 7 and 8 a slimmer figure | her own walk 3 and 4 close the stride |
| Sea Reaver, front and back | idle, half the walk and the first attack a barefoot, tattooed man; the rest the man in boots with the chained anchor | the man in boots throughout |
| Nightstalker (the Strigoi), front | idle and walk a purple figure in shorts | the red-winged one of his attacks |
| Nightstalker, back | idle and walk 1 to 4 without the gold-edged cape he has from walk 5 on | caped throughout |

The Sea Reaver's fuller attack (`src/art/swings/`) and its in-betweens had been made from the wrong man. They are laid again from his own painted cels: lifted, drawn back, over the
head, the blow, down, low.

- `tools/one-figure/mend.py` lays the cels (each sheet keeps its cel size, its feet and every cel that was right); `--check` is run by `test/one-figure.test.ts`.
- The packer now leaves those singles out (`OTHER_FIGURE`), so a packing cannot mix them in again.
- `tools/one-figure/sweep.py` points at idle and walk cels that stand apart in size or colour. `tools/summon-smooth/idle-boxes.py` now skips the swing strips, which share the
  sheets' names (it was dropping half the table).

**The sweep.** All 304 hero, awakened and mythic sheets were looked at by eye and then by `sweep.py`. Left as they are, for the owner to choose:

- The calmer idles painted for CALM-IDLES are the same person in a softer hand than the walk; it shows most on the Satyr (front and back) and the Arc Blade (front). The idles before them
  match the walk, but the Satyr's pipes and the Arc Blade's hand jumped about, which is why they were painted again.
- Some rear hurt and fallen cels are a little too large or small: the Kunoichi (hurt 4, fallen 2 and 3; awakened hurt 2 to 4), the Archer (fallen 1 and 2), the awakened Banneret and
  Demon Swordsman, the Barbarian (attack 3).
