# PORTRAIT-STRAYS: five heroes' portraits without a sliver of their neighbour

The heroes' portraits (`src/art/heroes/<kind>-portrait.webp`) were cut from sheets of several heroes, and five of them kept a strip of the hero
beside them at one side: a robot's leg by the Shambler, a spear by the Werewolf, a line of specks by the Karasu and the Wanderer, a red speck
and a sliver by the Mummy. They showed wherever a portrait is drawn whole (the hero page, the War Council, the quest papers, the king's court).

`tools/portrait-strays/clean.py` clears them by hand-set edges (`STRIPS`: rows and columns, everything outside the line made transparent, one
pixel soft at the line) and writes the five files over; it is safe to run twice. Nothing of the heroes themselves was cut but a pixel or two at
the tip of the Karasu's tassel and the Mummy's finger.

Looked for by eye and by measure over all 70: each portrait's loose parts (anything not joined to the figure) were listed, and no other
portrait has one that is not the hero's own (a strand of hair, a claw, a droplet).

Sixteen portraits ended in a straight upright edge where a wing, a cape or an arm met the side of its painting (the Yamabushi and the Karasu
most of all). `tools/portrait-strays/fade.py` fades each cut out softly; only a wider painting would give back what was cut.
