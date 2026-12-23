"""The first group: what each sheet's swing is made of. A chain runs guard -> wind-up -> strike -> guard.
  strike   the attack key the blow lands on: the sheet's own cel, never replaced (the strip holds only what goes round it)
  before   the cells ahead of it: 'k0' the sheet's own attack key 0, 'name' a made segment's frames (its ends left out), 'name:1-4' some
  after    the cells behind it
  make     the segments asked for: name -> [first pose, last pose, frames, what he does]
"""
F = 'side view facing right: '
B = 'seen from behind, facing up and right: '
END = '. Feet stay planted. The figure alone on an empty background'
def job(first, last, n, words): return [first, last, n, words + END]
I0, K0, K1, K2, K3 = ('idle', 0), ('attack', 0), ('attack', 1), ('attack', 2), ('attack', 3)
def plain(view, a, b, c, guard=I0, wind=K0, strike=K2, nc=6):
    """Three segments through one wind-up key; `a` None: he starts from the wind-up itself (his guard is a key like it)."""
    s = int(strike[1]); w = 'k%d' % wind[1]
    make = {'b': job(wind, strike, 4, view + b), 'c': job(strike, guard, nc, view + c)}
    if a: make['a'] = job(guard, wind, 4, view + a)
    return {'strike': s, 'before': (['a'] if a else []) + [w, 'b'], 'after': ['c'], 'make': make}
R = 'hero_res_'
GROUP = {
  'wolf_grey': {'strike': 2, 'before': ['trial/wolf_attack:2-9'], 'after': ['trial/wolf_attack:11-15'], 'make': {}},
  'hk_ghost': {'strike': 1, 'before': ['trial/g1', 'k0', 'trial/g2'], 'after': ['trial/g3'], 'make': {}},
  'wolf_black': plain(F, 'the black wolf crouches low, gathering to spring', 'the black wolf springs forward to the right, jaws opening wide to bite', 'the black wolf lands from its leap and settles back to standing'),
  R+'barbarian': {'strike': 2, 'before': ['trial/hb1', 'k0', 'k1', 'trial/hb2'], 'after': ['trial/hb3'], 'make': {}},
  R+'barbarian_back': plain(B, 'the red-haired barbarian slowly lifts his great axe up from guard to high over his left shoulder', 'he brings the great axe over and lowers its head to the ground on the right', 'he heaves the axe up from the ground and returns to standing guard', strike=K3, nc=4),
  R+'paladin': plain(F, 'the armoured paladin lifts his spiked mace up from his side to over his head, shield held in front', 'he tips the spiked mace over his head until it points right, sinking lower on his knees, shield in front', 'he lowers the spiked mace back to his side and returns to guard behind his shield'),
  R+'paladin_back': plain(B, 'the armoured paladin in a blue sun cape lifts his spiked mace up from his side to over his head', 'he swings the spiked mace forward and out to the right, cape swinging', 'he lowers the spiked mace back to his side and returns to guard, cape settling'),
  R+'inquisitor': plain(F, None, 'the hooded woman brings her golden crossbow down to aim straight out to the right', 'the golden crossbow kicks from the shot and she raises it again, robe swaying', guard=K3),
  R+'inquisitor_back': plain(B, None, 'the hooded woman brings her golden crossbow down to aim straight out to the right', 'the golden crossbow kicks from the shot and she raises it again, robe swaying', guard=K3),
  R+'cleric': plain(F, 'the hooded priestess lifts her golden mace up behind her', 'she brings her one golden mace round in front and points it straight out to the right, her other hand empty', 'she draws the golden mace back to her side and stands at rest, robe settling', guard=K3),
  R+'cleric_back': plain(B, 'the priestess in a cream robe with green and gold trim lifts her mace up behind her', 'she steps in and swings the golden mace round to point straight out to the right', 'she draws the golden mace back to her side and stands at rest, robe settling', guard=K3),
  R+'beastmaster': {**plain(F, 'the huntress raises her whip up behind her head, the lash curling', 'she cracks the long whip out straight to the right, the lash unrolling', 'she draws the whip back in, the lash coiling into a loop by her hand', guard=K3)},
  R+'beastmaster_back': {**plain(B, 'the huntress raises her whip up behind her head, the lash curling', 'she cracks the long whip out straight to the right, the lash unrolling', 'she draws the whip back in, the lash coiling into a loop by her hand', guard=K3)},
  R+'mercenary': plain(F, 'the grey-haired mercenary swings his longsword up from his side to behind his head', 'he slashes the longsword down and forward to point straight out to the right', 'he draws the longsword back down to his side and stands at guard, cloak settling', guard=('walk', 2)),
  R+'mercenary_back': plain(B, 'the grey-haired mercenary swings his longsword up from his side to behind his head', 'he slashes the longsword down and forward to point straight out to the right', 'he lowers the longsword straight down on his right side, blade low and pointing right, and stands at guard'),
  R+'ranger': plain(F, None, 'the ranger draws the bowstring back to her cheek and looses, the bow held out to the right', 'the bow springs from the shot, her string hand drifts back and she lowers the bow a little', guard=K3),
  R+'ranger_back': plain(B, None, 'the ranger draws the bowstring back to her cheek and looses, the bow held out to the right', 'the bow springs from the shot, her string hand drifts back and she lowers the bow a little', guard=K3),
  'hero_soldier': plain(F, 'the knight raises his longsword from low guard to upright over his shoulder, shield in front', 'the knight brings the longsword down and thrusts it straight out to the right, stepping in', 'the knight draws the longsword back to low guard behind his shield', guard=K0, wind=K1, strike=K3, nc=4),
  'hero_soldier_back': plain(B, 'the knight raises his longsword from guard to high over his shoulder', 'the knight cuts and thrusts the longsword out to the upper right, stepping in, cape swinging', 'the knight draws the longsword back to guard, cape settling', guard=K0, wind=K1, strike=K3, nc=4),
  R+'minotaur': plain(F, 'the horned minotaur heaves his great double axe up from guard to over his head', 'he chops the great double axe down hard to the ground on the right', 'he heaves the great double axe back up across his body to guard'),
  R+'minotaur_back': plain(B, 'the horned minotaur heaves his great double axe up from guard to over his head', 'he chops the great double axe down hard to the ground on the right', 'he heaves the great double axe back up across his body to guard'),
  R+'banneret': plain(F, 'the armoured standard-bearer tips her banner lance forward from upright to level, the same blue flag on its shaft', 'she thrusts the banner lance forward to the right', 'she lifts the banner lance back upright and stands, the blue and gold flag unfurling', guard=K3),
  R+'banneret_back': plain(B, 'the armoured standard-bearer brings the banner lance down from upright to level', 'she thrusts the banner lance forward to the right', 'she lifts the banner lance back upright and stands, the blue and gold flag unfurling', guard=K3),
}
# (the wind-up and the crack are two keys each: the whip's painted crack goes between)
for s in ('beastmaster', 'beastmaster_back'):
    g = GROUP[R+s]; g['make']['b'][1] = K1; g['before'] = ['a', 'k0', 'b', 'k1']
# (the owner's rule: a cell whose weapon, face or cloth changed is left out; what is left of each segment)
for s, before, after in [
    ('banneret', ['a', 'k0', 'k1'], None), ('banneret_back', ['a', 'k0', 'k1'], None),
    ('barbarian_back', ['a', 'k0', 'b:1', 'b:3'], None),
    ('cleric', ['a:1-2', 'k0', 'b:1', 'k1'], ['c:1-2', 'c:5']), ('cleric_back', ['a:2', 'k0', 'b:1-2'], None),
    ('inquisitor', None, ['c:1-2', 'c:5']), ('inquisitor_back', None, ['c:1-2', 'c:5']),
    ('mercenary', ['a', 'k0', 'b:1-2', 'k1'], None), ('mercenary_back', None, ['c:1-2']),
    ('paladin', ['a', 'k0', 'b_first:1', 'b:3'], None), ('paladin_back', ['a', 'k0', 'b:1', 'b:3'], None)]:
    g = GROUP[R+s]; g['before'] = before or g['before']; g['after'] = after or g['after']
GROUP['hero_soldier']['before'] = ['a', 'k1', 'b:1-2', 'k2']
GROUP['hk_ghost']['after'] = ['trial/g3:1-4']   # (a blue ball touches the hood in the fifth)
for s in ('minotaur_back',): GROUP[R+s]['before'] = ['a:1-2', 'k0', 'b:1-2']
# the sheets whose figures have a dark outline all round, so a white swipe on the edge can be peeled off
PEEL = {R+s for s in ('paladin', 'minotaur', 'inquisitor_back', 'barbarian')}
# Mends by hand on made cells (counted from 0 along the strip, the strike key not among them), in the sheet's own cel's pixels:
# `wipe` boxes to clear, `gild` outlines whose silver takes the sheet's gold, `match` cells brought to the strike key's colours.
MEND = {
  R+'barbarian_back': {
    'wipe': {3: [(66, 125, 100, 133)], 4: [(62, 125, 100, 133)], 5: [(56, 124, 78, 133), (97, 124, 106, 133), (79, 131, 96, 133)]},
    'match': [0, 1, 2, 3, 4],
  },
  R+'paladin': {
    'gild': {3: [[(98, 73), (104, 71), (108, 75), (110, 81), (109, 88), (105, 90), (100, 89), (98, 85), (94, 79)]], 4: [[(102, 72), (106, 71), (109, 75), (110, 89), (107, 88), (103, 86), (100, 83), (100, 77)]]},
  },
  R+'paladin_back': {
    'gild': {2: [[(26, 73), (32, 75), (35, 81), (33, 86), (28, 90), (22, 90), (23, 81)]], 3: [[(38, 69), (41, 72), (41, 85), (38, 88), (33, 92), (26, 92), (28, 81), (33, 74)], [(74, 73), (82, 76), (86, 82), (84, 88), (78, 89), (72, 87), (72, 78)], [(82, 89), (85, 91), (92, 96), (94, 106), (85, 109), (78, 111), (77, 102), (82, 99)]], 4: [[(36, 74), (39, 77), (40, 82), (36, 88), (33, 91), (26, 93), (26, 84), (29, 76)], [(72, 75), (82, 76), (86, 81), (84, 88), (78, 89), (72, 87)], [(83, 90), (86, 91), (93, 99), (96, 107), (86, 110), (79, 112), (77, 103), (83, 99)]], 5: [[(61, 73), (68, 75), (72, 81), (71, 87), (64, 89), (59, 87), (59, 79)], [(66, 89), (69, 92), (75, 100), (81, 102), (81, 108), (68, 110), (60, 111), (60, 103), (66, 99)]]},
  },
  R+'inquisitor_back': {
    'wipe': {4: [(122, 39, 124, 42)], 5: [(120, 42, 122, 49)]},
  },
  R+'cleric': {
    'wipe': {6: [(125, 41, 129, 48)]},
  },
  R+'ranger_back': {
    'wipe': {5: [(118, 35, 135, 40)]},
  },
}
# The board never draws these three: the Beastmaster's wolves and the Reaper's wraith have sheets of their own (`summon_wolf`, `summon_wolf_white`,
# `summon_direwolf`, `summon_wraith`: `src/render/summonArt.ts`), and a Blood Thrall wears the slain foe's. Made, kept here, not packed.
UNUSED = {s: GROUP.pop(s) for s in ('wolf_grey', 'wolf_black', 'hk_ghost')}

# MAKE SENSE (the owner: "make sure the attack animations make sense for what they're supposed to be doing"): the segments made for it, under names of
# their own (nothing made before is written over)
J2 = ('attack2', 2)
GROUP[R+'paladin']['make']['down'] = job(J2, I0, 6, F + 'the armoured paladin lets his spiked mace drop on down to the ground in front of his shield on the right, then draws it back to his side and stands on guard')
GROUP[R+'paladin_back']['make']['down'] = job(J2, I0, 6, B + 'the armoured paladin lets his spiked mace drop on down to the ground in front of him on the right, then draws it back to his side and stands on guard')
GROUP['hero_soldier_back']['make']['cut'] = job(K1, K0, 10, B + 'the knight brings his raised sword down and across in front of him until the blade points level straight out to the right at chest height, arm fully stretched, leaning into it, holds it there, then draws the sword back to guard')
# What each now does: contact at the blow, the weapon at the foe (the lines of intent are in docs/notes/pixel-motion.md)
def set_(sheet, **kw): GROUP[sheet].update(kw)
set_(R+'paladin', before=['a', 'k0', 'b_first:1', 'k2'], hit='j2', after=['down:1-2', 'down:4-5'])
set_(R+'paladin_back', before=['a', 'k0', 'b:1', 'b:3', 'k2'], hit='j2', after=['down'])
set_('hero_soldier', strike=2, key=3)
set_('hero_soldier_back', strike=2, before=['a', 'k1', 'k2', 'k3'], hit='k3@37', after=['k3@52', 'cut:8-9'])
set_(R+'barbarian_back', strike=2, key=3)
set_(R+'inquisitor', after=['c:2', 'c:1', 'k1']); set_(R+'inquisitor_back', after=['c:2', 'c:1', 'k1'])
set_(R+'ranger', before=['k3', 'k0', 'b:1', 'b:3', 'k1'], hit='k2', after=['k0', 'k3']); set_(R+'ranger_back', before=['k3', 'k0', 'b:1', 'k1'], hit='k2', after=['k0', 'k3'])
TURNS = {'hero_soldier_back': ((86, 57), (89, 0, 152, 72))}
m = MEND[R+'inquisitor_back']['wipe']; m[4], m[5] = m[5], m[4]
MEND[R+'paladin_back']['gild'].pop(6, None)
# (tips of the bow, the drawing hand, the arrow's head; -1 the contact pose)
MEND[R+'ranger'] = {'bow': {0: ((109, 22), (106, 99), None, None), 1: ((105, 29), (100, 101), (79, 60), (114, 68)), 2: ((102, 23), (102, 96), (80, 55), (113, 62)), 3: ((101, 22), (102, 91), (77, 52), (113, 55)),
    4: ((106, 25), (106, 90), (79, 54), None), 5: ((105, 29), (100, 101), None, None), 6: ((109, 22), (106, 99), None, None), -1: ((109, 25), (110, 90), None, None)}}
MEND[R+'ranger_back'] = {'behind': True, 'bow': {0: ((105, 26), (100, 100), None, None), 1: ((105, 28), (103, 95), (84, 52), (120, 56)), 2: ((102, 22), (103, 95), (84, 48), (117, 55)),
    3: ((107, 28), (105, 85), (80, 50), (124, 50)), 4: ((105, 28), (103, 95), None, None), 5: ((105, 26), (100, 100), None, None), -1: ((110, 25), (108, 87), None, None)}}
# The shield, which his contact pose was painted without, kept on his far arm behind the blow
_shield = [(103, 55), (112, 62), (119, 72), (123, 82), (123, 111), (119, 112), (108, 104), (98, 94), (92, 84), (91, 76), (95, 66)]
MEND[R+'paladin']['under'] = {-1: ('idle', 0, _shield, -14, 3), 6: ('idle', 0, _shield, -14, 3), 7: ('idle', 0, _shield, -10, 2)}
# The great axes dragged back low from the ground to guard, never overhead a second time
set_(R+'barbarian', after=['k3', 'trial/hb3:1', 'trial/hb1:2', 'trial/hb1:1']); set_(R+'barbarian_back', after=['c:1', 'a:1'])
set_(R+'minotaur', after=['c:1', 'k3']); set_(R+'minotaur_back', after=['c:1', 'k3'])
