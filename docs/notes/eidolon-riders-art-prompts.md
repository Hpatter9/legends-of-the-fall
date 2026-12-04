# EIDOLON-RIDERS: art prompts

The blind is a new ailment (Aurelan's call blinds the foes it leaves standing, `docs/notes/eidolon-riders.md`). Until its painted sheet
lands it shows stand-ins: the silence's ring and the curse's eye recoloured gold-white (`tools/status-fx/blind-standin.py`). The sheet
follows the ailments' brief (`docs/notes/status-fx-art-brief.md`: its format, its angle and its shared opening). Once it lands, put it in
the folder with the other eleven sheets and run `python3 tools/status-fx/import-status-art.py <folder>`, which packs `blind.halo` and
`blind.icon` under the same keys with no code change.

### Blinded (`blind.png`, 2 rows)

1. `blind.halo`, halo, size 0.46: dazzling light over the eyes, just over and in front of the head.
2. `blind.icon`, icon: an eye struck by a burst of light.

References: `src/art/fx/status/atlas.png`, row 7 (`stun.halo`: the size and placing of a halo) and row 10 (`silence.halo`: the style of
a soft painted loop); the brief's own sheets for the brushwork.

```text
Repo Hpatter9/legends-of-the-fall, branch art/eidolon-riders. Save one sprite sheet, art-source/eidolon-riders/blind.png: 1536 x 512 px, a grid of square 256 x 256 cells on a FULLY TRANSPARENT background, two rows. Cinematic hand-painted fantasy game visual effect, the same painted style as a high-end mobile RPG's spell effects: soft painterly brushwork, glowing cores, crisp readable silhouettes, luminous colour, bold shapes that read at a small size. Viewed from a 3/4 isometric angle (camera about 30 degrees above the ground), matching small pixel-art fighters about 40 to 60 px tall on the phone. Each effect centred in its cell with about 8% clear margin. ROW 1 (six cells, a seamless loop, played at about 120 ms a frame): "Blinded", a halo that sits over a fighter's eyes and brow: a dazzling band of gold-white sunlight across where the eyes would be, with two or three short rays flaring out at each side and small bright motes swirling round it, pulsing brighter and softer through the loop so it reads as a glare that will not clear. Keep it open and light, never a solid bar: the fighter's head shows through it. ROW 2 (one cell, the first cell of the row; leave the other five empty): the icon, drawn about 14 px across inside a dark round chip with a gold rim (the game draws the chip): a single bold symbol filling the cell, an open eye with a starburst of white-gold light striking across it, with a dark edge so it reads at that size. Palette: dawn gold #ffe08a, white-gold core #fff6d8, warm amber #d89a2a, soft dark edge. No characters, no ground, no background, no text, no frame borders. Original work.
```
