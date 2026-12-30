# HEAVY-SHOTS: guns and magic with weight

The owner: ranged and magic look weakest; the Siege Bot fired the same bullet as five others. A real cannon shot for it, a power sniper shot
for the Gunslinger, magic with size and weight.

- **Which hero shoots what** is one table, `src/render/heavyShotRules.ts` (`HEAVY`): the burst where it leaves, the missile and its arc, what it
  sheds, its landing, how far the shooter is driven back and the struck thrown, the stop as it lands (34 ms at most) and its sounds. Looks only:
  the fight's times, blows and damage are untouched. `fx.ts` `greatShot` and `greatLanding` draw it; `soundRules.ts` asks it.
- **The Siege Bot**: fire and powder smoke at the barrel, an iron ball as large as a head trailing smoke, the ground thrown up where it lands.
- **The Gunslinger**: a needle of light at the muzzle, a fire-sheathed slug drawing a thin line that hangs a moment, in one side and out the other.
- **The Fire Wizard**: a wheel of fire thrown open at the staff, a comet, a mass of flame with a ring of fire run out over the ground.
- **The other 19**: the Bombardier lobs a shell that bursts, the Rifle Bot and the Corsair Surgeon have a rifle's and a pistol's shot of their own size, and every caster
  throws its element's missile and burst larger, with a ring struck over the ground (the Lightning Mage: a bolt from the sky). The foes are as they were.
- **The bows and the rest** (a follow-up): the Archer's war arrow tears the air, the Ranger's trails thorn and leaf, the Falconer's flies with a
  hawk's wings, the Dhampir's is a silver bolt with a red wake, the Harpooner's harpoon runs out on its rope, the Risen Archer's bone turns end over
  end in the grave's light, and the Sentry Turret's small quick shot is blue. Each lands with its own burst.
- **The pictures** are painted by code in the battle effects' own hand (`tools/battle-fx/heavy.py`, sharing `paint.py`'s brush), on a sheet of
  their own as `brush.webp` is full: `src/art/fx/brush/heavy.webp`, half-size for a phone short of memory. No paid drawing was used. `python3
  tools/battle-fx/heavy.py --sheet <file.jpg>` lays every frame out to look at.
- The screen still never shakes (OWNER-LIST D); the weight is in the size, the recoil, the throw and the sound.
- **Until the sheet is in** (or while it wakes) a hero's shot is the older one.

**Measured** (`film.mjs --cost`, the same fight, processor held to a quarter, one run of each build): drawing a frame 27.0 ms before, 26.5 after; working the effects
out 2.2 and 2.3; 19 draws a frame in both. Memory on the graphics card about 12 MB more, download about 1.5 MB more (the bows' pictures with it). Looked at with the closer
battle camera at 393x852, and with reduced motion, battery saver and the half sheets at 360x780. Not on a real phone.

`test/heavy-shots.test.ts` holds every hero who shoots or throws to an entry: a new one must be given one.
