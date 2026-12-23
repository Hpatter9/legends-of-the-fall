"""Batch 3 of the rest: fifteen heroes (the form of `group3.py`)."""
import group2
from group2 import F, B, I0, K0, K1, K2, K3, R
PAD = 8
GROUP = {}
def add(sheet, view, *a, **more):
    group2.add(sheet, view, *a); GROUP[sheet] = group2.GROUP.pop(sheet); GROUP[sheet].update(more)
def both(sheet, segs, before, after=('c',), **more):
    for s, v in ((sheet, F), (sheet + '_back', B)): add(s, v, segs, before, after, **more)
J0, J1, J2, J3 = (('attack2', i) for i in range(4))
both(R+'siege_bot', {'a': (K0, K1, 4, 'the heavy war robot braces its legs and levels its arm cannon to the right'), 'c': (K1, K3, 4, 'the heavy war robot rocks back once on its heels and settles, cannon arm lowering a little')}, ['k0', 'a', 'k1'], strike=2.6, key=2)
both(R+'priestess', {'a': (K3, K1, None, 'the golden-haired priestess in a tall mitre draws her one star staff in close to her chest, then pushes it straight out level to the right'), 'c': (K2, K3, 4, 'she draws the star staff back upright beside her, robe settling')}, ['a'], ('k2', 'c'), key=1)
s = {'b': (K1, K2, 4, 'the winged spearwoman drives her long spear straight out level to the right'), 'c': (K2, K3, 4, 'the winged spearwoman draws the long spear back upright at her side')}
add(R+'dragoon', F, s, ['k0', 'k0', 'k1', 'b']); add(R+'dragoon_back', B, {**s, 'b': (K0, K2, 4, 'the winged spearwoman tips her long spear level and drives it straight out to the right')}, ['k0', 'b'])
both(R+'juggernaut', {'a': (K3, K0, 4, 'the giant in iron armour pulls one great fist back behind his shoulder'), 'b': (K0, K1, 4, 'he punches the great fist straight out to the right, his whole body behind it'), 'c': (K2, K3, 4, 'he draws the great fist back in')}, ['a', 'k0', 'b'], ('k2', 'c'), key=1)
both(R+'sage', {'a': (K0, K2, None, 'the white-bearded sage gathers himself, then lifts his golden staff up high beside him, robe spreading'), 'c': (K2, K3, None, 'he lowers the golden staff back down to his side, robe settling')}, ['k0', 'a'])
s = {'a': (K3, K0, 4, 'the horned dark swordsman lifts his long red-edged sword up over his head'), 'b': (K0, K1, 4, 'he brings the long sword down and forward to the right, red cape behind him'), 'c': (K1, K3, 4, 'he draws the long sword back to low guard')}
add(R+'demon_swordsman', F, s, ['a', 'k0', 'b'], key=1)
add(R+'demon_swordsman_back', B, {'a': (I0, K0, 4, s['a'][3]), 'b': (K0, K2, 4, s['b'][3]), 'c': (K2, I0, 4, s['c'][3])}, ['a', 'k0', 'b'])
add(R+'tyrant', F, {'a': (K3, K2, None, 'the crowned tyrant holds his one sceptre upright, draws his free arm in, then flings it out to point to the right'), 'c': (K2, K3, None, 'the crowned tyrant draws his pointing arm back in, sceptre upright')}, ['a'])
add(R+'tyrant_back', B, {'a': (K3, J2, None, 'the crowned tyrant holds his one sceptre upright, draws his free arm in, then flings it out to point to the right'), 'c': (J2, K3, None, 'the crowned tyrant draws his pointing arm back in, sceptre upright')}, ['a'], hit='j2')
both(R+'vampire_lord', {'a': (K0, K1, 4, 'the white-haired vampire lord steps into a long lunge and thrusts his thin sword straight out to the right'), 'c': (K2, K3, None, 'he steps back from the lunge and lowers his thin sword to guard, cape settling')}, ['k0', 'a', 'k1'])
both(R+'hemomancer', {'a': (K0, K2, None, 'the lady in a red gown draws her free hand back, then throws it out to the right with a small red orb leaving her fingers, gold goblet in her other hand'), 'c': (K2, K3, None, 'she draws her hand back to her side, gold goblet in her other hand')}, ['k0', 'a'])
both(R+'nightstalker', {'a': (K1, K2, 4, 'the bat-winged night hunter springs forward from its crouch, both clawed hands reaching out to the right'), 'c': (K2, K3, 4, 'the bat-winged night hunter draws its claws back in and sinks into its crouch')}, ['k0', 'k1', 'a'])
both(R+'blood_gargoyle', {'a': (K0, K1, 4, 'the horned stone gargoyle raises both fists up over its head'), 'b': (K1, K2, 4, 'it brings both fists down to the ground in front of it on the right'), 'c': (K2, K3, 4, 'it straightens up, fists at its sides')}, ['k0', 'a', 'k1', 'b'])
both(R+'dhampir', {'a': (K0, K1, None, 'the hunter in a wide hat brings her crossbow up to her shoulder and levels it to the right'), 'c': (K2, K3, None, 'the crossbow jolts back a little, then she lowers it')}, ['k0', 'a', 'k1'])
both(R+'war_drummer', {'a': (J0, J1, 4, 'the drummer with a great drum in front of him lifts both thick sticks up high'), 'b': (J1, J2, 4, 'he brings both sticks down on to the skin of the great drum'), 'c': (J2, J3, 4, 'the sticks bounce away from the drum skin')}, ['j0', 'a', 'j1', 'b'], hit='j2')
both(R+'geomancer', {'a': (K0, K1, 4, 'the robed earth shaper lifts the heavy stone maul back over the shoulder'), 'b': (K1, K2, 4, 'the robed earth shaper brings the heavy stone maul down and forward to the right'), 'c': (K2, K3, None, 'the robed earth shaper draws the stone maul back upright')}, ['k0', 'a', 'k1', 'b'])
both(R+'bell_warden', {'a': (K0, K1, 4, 'the red-maned bell keeper with a bronze bell on his back draws the short log back past his hip'), 'b': (K1, K2, 4, 'he rams the end of the short log straight out to the right'), 'c': (K2, K3, 4, 'he draws the short log back in, bell swaying')}, ['k0', 'a', 'k1', 'b'])

# DRAWN AGAIN (the owner's yes; see group2.py)
def redo(sheet, seg, first, last, n, words): GROUP[sheet]['make'][seg] = [first, last, n, words + group2.END]
redo(R+'dragoon', 'thrust2', K1, K2, 4, F + 'the winged spearwoman turns her one and only spear level in both hands and pushes it forward to the right')
for s, v in ((R+'dhampir', F), (R+'dhampir_back', B)): redo(s, 'aim2', K0, K1, 4, v + 'a quiet hunter in a plain dark round hat raises her small crossbow to shoulder height, nothing else moves')
redo(R+'dhampir', 'low2', K2, K3, 4, F + 'a quiet hunter in a plain dark round hat lowers her small crossbow to her waist, nothing else moves')
# What is kept: a second or stretched spear, flames, rings and lost blades left out, the painted keys in their place
for s, before, after in [
    ('priestess', ['a:1', 'a:2', 'a:2', 'a:3', 'a:4'], None), ('priestess_back', ['a:1', 'a:1', 'a:2', 'a:3', 'a:4'], None),
    ('dragoon', ['k0', 'k0', 'k1', 'k1'], ['c:1', 'k3']), ('dragoon_back', ['k0', 'b:1', 'k1'], ['c:1', 'k3']), ('juggernaut_back', ['a:1', 'k0', 'b'], None),
    ('demon_swordsman_back', ['a:1', 'k0', 'b'], None), ('vampire_lord', ['k0', 'a:1', 'k1'], ['c:3-5']), ('vampire_lord_back', None, ['k3', 'a:3', 'a:2']),
    ('hemomancer', ['k0', 'a:1-4'], ['c:1', 'k3']), ('hemomancer_back', ['k0', 'a:1-2', 'a:4-5'], ['c:2-3', 'k3']), ('nightstalker', None, ['c:1-2', 'k3']), ('nightstalker_back', None, ['c:1-2', 'k3']),
    ('blood_gargoyle', ['k0', 'a', 'k1', 'b:1'], None), ('dhampir', ['k0', 'aim2', 'k1'], ['low2']), ('dhampir_back', ['k0', 'aim2', 'k1'], ['c:1', 'c:4-5']), ('bell_warden_back', ['k0', 'a:3', 'k1', 'b'], None)]:
    g = GROUP[R+s]; g['before'] = before or g['before']; g['after'] = after or g['after']
def made(sheet):
    group2.GROUP[sheet] = GROUP[sheet]; out = group2.made(sheet); del group2.GROUP[sheet]; return out
MEND = {R+s: {'tone': made(R+s)} for s in ('demon_swordsman_back', 'vampire_lord_back', 'dhampir_back')}
