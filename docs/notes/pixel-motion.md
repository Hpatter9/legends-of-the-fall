# PIXEL-MOTION: fuller attacks from the game's own key poses

The board plays an attack with 8 to 15 cells where it had four (`src/render/swingArt.ts`, `src/art/swings/`). The ten heroes of
group 1 (`group1.py`: Barbarian, Paladin, Inquisitor, Cleric, Beastmaster, Mercenary, Ranger, Knight, Minotaur, Banneret), and batch 1 of the rest
(`group2.py`): the summoned grey, white and dire wolves and the wraith, and the Samurai, Kunoichi, Archer, Wizard, Peasant, Ninja Monk, Wanderer,
Lightning Mage, Kitsune, Karasu, Yamabushi, Werewolf (both shapes), Satyr, Gorgon and Samurai Commander; batch 2 (`group3.py`): the Druid, Warlock, Illusionist, Gunslinger, Shambler,
Rifle Bot, Mummy, Buccaneer, Wolf Bard, Kraken, Lancer, Reaper, Time Witch, Arc Blade and Dread Pirate; batch 3 (`group4.py`): the Siege Bot, Priestess, Dragoon, Juggernaut, Sage, Demon Swordsman, Tyrant,
Vampire Lord, Hemomancer, Nightstalker, Blood Gargoyle, Dhampir, War Drummer, Geomancer and Bell Warden; batch 4 (`group5.py`), the last: the Falconer, Astral Sphinx, Mirage Dancer, Plague Doctor, Bombardier,
Astrologer, Seraph, Corsair Surgeon, Harpooner, Sea Reaver, Vael, Astrax, Ilyra, Orrun and Nyxara. So all seventy heroes; each one from the front and from behind. Only
the `attack` row; `attack2`, the awakened forms, walks and deaths are as they were. 146 strips: 3.7 MB in the build, 64 MB on the graphics card if all
were drawn (about 0.5 MB a view; a fight holds its own fighters'). A strip is loaded with its sheet, before the fight, and handed to the graphics card
with it (`boardSources`), so a first swing never waits.

**Take the sheet the board draws**: `unitSheet`, never `UNITS`' own (a summon has its own, `summonArt.ts`, and a Blood Thrall wears the slain foe's). A
test holds every strip to one. Three made for the old wolves and ghost are `UNUSED` in `group1.py`.

## An attack makes sense first, and is smooth second

The owner: "make sure the attack animations make sense for what they're supposed to be doing". With no effects drawn, an attack reads as the thing the
hero does, in four beats: ready, wind-up, contact (or release) at the blow, recovery. A melee weapon is in the foe's place as the blow lands, never
overhead; an arrow is on the string, drawn to the cheek and gone at the release, the bow level; a caster gathers and pushes at the foe; the rear view does
what the front does. `tools/pixel-motion/intent.py` has a line of intent for each, written before it is made, and `beats.py out.png group1` lays the four
beats of every view beside it.

| Who | What the attack is |
| --- | --- |
| `hero_res_barbarian` | Two-handed great axe: heaved up behind the head, chopped down through the foe to the ground, dragged back low to guard. |
| `hero_res_paladin` | Spiked mace, right hand: lifted overhead, smashed out and down in front of the shield, drawn back to his side. |
| `hero_res_inquisitor` | Hand crossbow (range 3): levelled at the foe, shot, a short kick, level again. |
| `hero_res_cleric` | Gold mace (range 2, a bolt of prayer): drawn back, pushed out at the foe, back to her side. |
| `hero_res_beastmaster` | Whip: whirled up behind her, cracked out straight at the foe, gathered in. |
| `hero_res_mercenary` | Longsword: raised behind the head, cut down and forward level through the foe, back to low guard. |
| `hero_res_ranger` | Bow (range 5): arrow on the string, drawn to the cheek, loosed with the bow level, the hand comes down. |
| `hero_soldier` | Longsword and shield: raised, brought down and thrust level into the foe, stepping in, back to guard. |
| `hero_res_minotaur` | Great double axe: heaved overhead, chopped down into the foe, dragged back low to guard. |
| `hero_res_banneret` | Banner lance (range 2): brought down level, thrust out at the foe, lifted upright. |
| `summon_wolf` | A bite: crouches, springs, jaws on the foe, lands. |
| `summon_wolf_white` | A bite: crouches, springs, jaws on the foe, lands. |
| `summon_direwolf` | A bite: crouches, springs, jaws on the foe, lands. |
| `summon_wraith` | Scythe: drawn back, raised high, reaped down and forward through the foe. |
| `hero_res_samurai` | Katana: raised overhead, cut down and forward through the foe, back to low guard. |
| `hero_res_kunoichi` | Two daggers: coils, steps in and stabs straight into the foe, draws back. |
| `hero_samurai_archer` | Longbow (range 5): nocks, draws to the cheek, looses with the bow level, the hand comes down. |
| `hero_res_wizard` | Flame staff (range, fire): the staff gathers behind, the open hand throws the fire at the foe, the staff comes down. |
| `hero_res_peasant` | Spear: point kept on the foe, drawn back, jabbed out level, back to guard. |
| `hero_res_ninja_monk` | Fists: fist cocked, punched straight into the foe, a front kick after. |
| `hero_res_wanderer` | A flask (range, fire): lifted over the shoulder, thrown at the foe, the arm follows, back to the staff. |
| `hero_res_lightning_mage` | Crystal staff (range, bolt): gathered, pushed up and out at the foe, lowered. |
| `hero_res_kitsune` | Fan: drawn in, swept out across the foe, drawn back. |
| `hero_res_karasu` | Curved sword: raised with the wings open, cut forward and down through the foe, back to low guard. |
| `hero_res_yamabushi` | Leaf fan: raised behind the head, swept out at the foe, drawn in. |
| `hero_res_werewolf` | Claws: one lifted high, raked forward and down through the foe, back to a crouch. |
| `hero_res_werewolf_brute` | Claws: one great hand lifted, driven out into the foe with the whole body, drawn back. |
| `hero_res_satyr` | Hooves: the knee comes up, a kick straight into the foe, the hoof down. |
| `hero_res_gorgon` | Long staff (range, bolt): upright, tipped forward to point at the foe, back upright. |
| `hero_res_samurai_commander` | Katana: raised overhead, driven out level through the foe at the chest, back to low guard. |
| `hero_res_druid` | Living staff (range 3, leaf): swept back over the shoulder, pushed out at the foe, drawn in. |
| `hero_res_warlock` | Skull staff (range 3, curse): lifted back, thrust out level at the foe, back to his side. |
| `hero_res_illusionist` | Wand: drawn back, darted straight into the foe, back to her side; the mirror stays in the other hand. |
| `hero_res_gunslinger` | Pistol (range 6): one gun levelled at the foe, the shot at the release, a kick, lowered. |
| `hero_res_shambler` | Dead hands: one arm thrown up, both clawed down and out on to the foe, dragged back. |
| `hero_res_rifle_bot` | Long rifle (range 4): brought to the shoulder and levelled, the shot at the release, a kick, lowered. |
| `hero_res_mummy` | Fist and wrappings: fist cocked, punched out, the wrappings lashing over the foe, gathered in. |
| `hero_res_buccaneer` | Cutlass: raised behind him, slashed across through the foe, back to his side; the hook stays in the other hand. |
| `hero_res_wolf_bard` | Lute (range 3): the hand lifted, struck down across the strings as the note leaves, the last chord held. |
| `hero_res_kraken` | Boarding spear: raised overhead, driven out level through the foe, back to guard. |
| `hero_res_lancer` | Lance on horseback: couched, driven out level as the horse steps in, raised. |
| `hero_res_reaper` | Great scythe: raised, reaped low and forward through the foe, back upright. |
| `hero_res_time_witch` | Hourglass staff (range 3): gathered at her side, lifted as the open hand sends the bolt out, lowered. |
| `hero_res_arc_blade` | Charged greatsword: raised behind the head, driven out level through the foe, back to low guard. |
| `hero_res_dread_pirate` | Cutlass: raised, slashed forward and down through the foe, back to low guard. |
| `hero_res_siege_bot` | Arm cannon (range 5): braced and levelled, the shot at the release, a heavy kick, settled. |
| `hero_res_priestess` | Sun staff (range 4, holy): gathered in, pushed out level at the foe, drawn back upright. |
| `hero_res_dragoon` | Long spear: drawn back past the hip, driven out level through the foe, back upright at her side. |
| `hero_res_juggernaut` | Iron fist: drawn back, punched straight out into the foe with the whole body, drawn in. |
| `hero_res_sage` | Star staff (range 4, fire): gathered at his side, lifted high so the star leaves its head, lowered. |
| `hero_res_demon_swordsman` | Demon blade: raised overhead, cut down and forward through the foe, back to low guard. |
| `hero_res_tyrant` | Judgement (range 2): the sceptre planted, the arm flung out to point at the condemned, the arm drawn in. |
| `hero_res_vampire_lord` | Rapier: held low, a long lunge straight into the foe, back to guard. |
| `hero_res_hemomancer` | Blood from the goblet (range 3, curse): the free hand drawn back, thrown out with the blood in it, drawn in. |
| `hero_res_nightstalker` | Claws: crouched with the wings folded, both hands raked out into the foe, back to the crouch. |
| `hero_res_blood_gargoyle` | Fists: both raised overhead, slammed down on the foe, straightens up. |
| `hero_res_dhampir` | Crossbow (range 4): brought up and levelled, shot, a short kick, lowered. |
| `hero_res_war_drummer` | War drum: swung to the front, both sticks raised, the drum struck as the beat lands, the sticks lifted away. |
| `hero_res_geomancer` | Stone maul: raised behind the head, swung down and forward through the foe, back upright. |
| `hero_res_bell_warden` | The bell's striking log: drawn back, rammed straight out into the foe, drawn in. |
| `hero_res_falconer` | Bow (range 5), her falcon at her shoulder: arrow on the string, drawn to the cheek, loosed with the bow level, the hand comes down. (She sends the bird itself in her second attack.) |
| `hero_res_astral_sphinx` | A pounce: crouched flat, springs with both forepaws out on to the foe, lands. |
| `hero_res_mirage_dancer` | Two curved blades: crossed high, one swept forward through the foe as she steps, both drawn low. |
| `hero_res_plague_doctor` | A vial (range 3, curse): taken from the coat, drawn back by the ear, thrown at the foe, the hand comes back. |
| `hero_res_bombardier` | Hand mortar (range 4): lifted and aimed, the shot at the release, a kick, lowered. |
| `hero_res_astrologer` | Star quill (range 4, fire): drawn back by her shoulder, pointed straight at the foe with the star at its tip, back to her side. |
| `hero_res_seraph` | Winged halberd: drawn low behind her, driven out level through the foe, back upright. |
| `hero_res_corsair_surgeon` | Pistol (range 4): drawn from the sash, levelled at arm’s length, the shot at the release, tipped up, lowered. |
| `hero_res_harpooner` | Harpoon (range 4): held overhead, a step, thrown with the line running after it, the line hauled. |
| `hero_res_sea_reaver` | Anchor on a chain: drawn low behind him, swung out level into the foe, hauled back. |
| `mythic_vael` | Eclipse greatsword: held low behind, thrust out level through the foe, back to low guard. |
| `mythic_astrax` | Starfire breath (range 4): crouched, the chest swelling, the head thrust out as the fire leaves the mouth, the head drawn back. |
| `mythic_ilyra` | Mercy spear: tipped back, driven out level through the foe with a long step, back to her side. |
| `mythic_orrun` | Antlers: head lowered, a lunge up and forward that gores the foe, all four hooves down again. |
| `mythic_nyxara` | Moon scythe (range 3, curse): gathered in, swept forward, the curse bursting from the blade, drawn in. |

**The rule** (`swingCell` in `motionRules.ts`): the contact pose comes up at half of the swing, as the sheet's third key always did, and is held until
the blow has landed; sooner where the hit is told first (`toldAt`, FIX-RUNS): the board is drawn a tick behind the fight, so a number, a sound or a shot comes up a tick before
the tick its blow falls on, and the pose used to be 41 ms behind it on a common swing and up to 100 ms on a quick one. Now it is up with it. The made cells share the time before and after.
A cell shows for 33 ms of the fight or more, so a quick swing skips some and none is longer. The sim, `sheets.json`, sizes and feet are untouched.
Reduced motion, a strip that will not load and every other sheet draw as before.

A gun's contact (`strike` 2.6) waits for the shot itself, so its painted flash comes with the ball.

**Contact poses that are not the painted third key**, where that one was wrong: the Paladin (both views: the mace out at the foe, from his second attack), the
Knight (front: his thrust, painted fourth and shown after the blow until now; rear: the same key with arm and sword turned level, `k3@37`), the Barbarian
from behind (the axe down, painted fourth), the wraith (the scythe down, painted fifth), Karasu from the front (his cut, painted second), the Kitsune from behind (the fan out, painted first), and the Lancer (his
lance out, painted second), the Gunslinger (the flash, painted second), the Rifle Bot
from behind (his rifle turned level, the front view's flash), and the Archer and Ranger (both views: arrow gone, string straight: `bow` and `unstring` in `MEND` draw and clear them).

## The next group

1. Write `tools/pixel-motion/group2.py` like `group1.py`: per sheet a guard, a wind-up and the strike key, and a line of words for each segment.
   Look at the sheet first: take a crisp guard (a soft idle: a walk cel, or the attack's last key if it is a rest), and one shaped like the attack.
2. `python3 tools/pixel-motion/make.py group2 --cap <generations>` (`--dry` prices it first: one for each 65,536 pixels, frames times canvas,
   so 3 to 6 a view with `PAD = 8`; even frame counts only, 20 jobs at once on the account; `spent.json` keeps the count over all groups,
   and the cap is on that count). `--again sheet/b` makes one once more.
3. `python3 tools/pixel-motion/pack.py group1 group2 --check --look look.png`, look (`--check` names the cells whose colours, size or ground stand apart), and leave out bad cells in the group's `before` / `after` (`'b:1-2'`). Small mends (a speck, a
   shadow, a lost colour) go in its `MEND`; `tone` there brings made cells to the strike key's light and colour.
4. `python3 tools/pixel-motion/clip.py out.mp4 group2` lays old and new side by side.

What was learnt: asking for "no trails" brings white trails, so say nothing of them; "swing" and "chop" bring them too ("lifts", "lowers" do not).
A figure turned away loses which side the weapon is on: say "on his right side". `PEEL` takes swipes off a sheet drawn with a dark outline.
A painted effect in a key (a flash, a flame) is drawn on into the cells beside it as rings and blobs: ask from keys without one, and leave the key itself in.
Say the thing plainly ("a short thin stick", not a wand; "plain dark round hat"): a magic word draws magic. A floating halo is kept by `LOOSE`.
All of it cost 805 generations (`spent.json`): 139 the first group, 666 the rest, second tries included. A second try is saved under a name of its own.

**Where the raw cells are.** The cells as they were drawn (27 MB) are kept on the branch `claude/pixel-motion` (`tools/pixel-motion/raw/`, commit 16c68c64), not on
main: the game never reads them. To pack a strip again: `git checkout origin/claude/pixel-motion -- tools/pixel-motion/raw`, then `pack.py`.
Never delete that branch: each cell was paid for.
