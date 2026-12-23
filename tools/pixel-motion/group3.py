"""Batch 2 of the rest: fifteen heroes (the form of `group2.py`). Every blow is one of the sheet's own painted keys."""
import group2
from group2 import F, B, I0, K0, K1, K2, K3, R
PAD = 8
GROUP = {}
def add(sheet, view, *a, **k):
    group2.add(sheet, view, *a, **k); GROUP[sheet] = group2.GROUP.pop(sheet)
def both(sheet, segs, before, after=('c',), **more):
    for s, v in ((sheet, F), (sheet + '_back', B)): add(s, v, segs, before, after); GROUP[s].update(more)
def three(a, b, c, guard=K3, mid=K2): return {'a': (guard, K0, 4, a), 'b': (K0, mid, 4, b), 'c': (K2, guard, None, c)}
def two(a, c, start=K0, hit=K2, guard=K3): return {'a': (start, hit, None, a), 'c': (hit, guard, None, c)}
RAISED = ['a', 'k0', 'b', 'k1']
both(R+'druid', three('the antlered red-haired druid lifts her green-gemmed wooden staff back over her shoulder', 'she brings the staff over and pushes its gem straight out to the right', 'she draws the staff back in front of her, hair and green cloak settling', mid=K1), RAISED)
both(R+'warlock', three('the purple-hooded warlock lifts his skull staff back over his shoulder', 'he brings the staff over and pushes the glowing skull straight out to the right', 'he draws the staff back upright at his side, robe settling', mid=K1), RAISED)
both(R+'illusionist', two('the lady in a plumed hat draws her thin wand back by her shoulder, then points it straight out to the right, hand mirror in her other hand', 'she draws the wand back to her side, hand mirror in her other hand'), ['k0', 'a'])
both(R+'gunslinger', two('the gunslinger in a brown hat levels one pistol straight out to the right and takes aim', 'she lowers the pistol to her side, coat settling'), ['k0', 'a', 'k2'], strike=2.6, key=1)
both(R+'shambler', three('the ragged zombie throws one bony arm up over its head', 'it brings both clawed hands forward and out to the right', 'it drags its arms back and slumps', mid=K1), RAISED)
add(R+'rifle_bot', F, two('the brass soldier robot brings its long rifle up to its shoulder and levels it to the right, taking aim', 'the rifle jolts back once, then the robot lowers it', start=I0, hit=K1, guard=I0), ['a', 'k1']); GROUP[R+'rifle_bot'].update(strike=2.6, key=2)
add(R+'rifle_bot_back', B, two('the brass soldier robot brings its long rifle up to its shoulder and takes aim', 'the rifle jolts back once, then the robot lowers it', start=I0, guard=I0), ['a'])
both(R+'mummy', two('the mummy draws its wrapped fist back, then punches straight out to the right, loose wrappings trailing from its wrist', 'the mummy draws its fist back in, the loose wrappings curling after it'), ['k0', 'a'])
both(R+'buccaneer', two('the pirate lifts his cutlass, then cuts across in front of him to the right, iron hook in his other hand', 'he draws the cutlass back to his side, iron hook in his other hand'), ['k0', 'a'])
both(R+'wolf_bard', two('the wolf minstrel in a red plumed hat lifts his hand and brings it down across the lute strings, leaning into the note', 'he holds the last chord and straightens up, tail settling'), ['k0', 'a'])
both(R+'kraken', three('the purple squid-headed sailor lifts his spear up over his shoulder', 'he drives the spear straight out level to the right', 'he draws the spear back in front of him', mid=K1), RAISED)
both(R+'lancer', two('the knight on the brown horse lowers his lance until it is level, then drives it straight out to the right as the horse leans in', 'the knight draws the lance back and raises it, the horse settling', hit=K1, guard=K0), ['k0', 'a'], ['k2', 'c'], key=1)
both(R+'reaper', three('the hooded reaper lifts his great scythe up high', 'he brings the great scythe down low and forward to the right', 'he lifts the great scythe back upright beside him, robe settling'), ['a', 'k0', 'b'])
both(R+'time_witch', two('the witch in a wide starry hat gathers her hourglass staff close, then lifts it and reaches her open hand out to the right', 'she lowers the hourglass staff to her side, white hair settling', start=K3), ['a'])
s = three('the armoured swordsman lifts his glowing blue greatsword back behind his head', 'he brings the glowing greatsword over and drives it straight out level to the right', 'he draws the greatsword back to low guard, purple cape settling')
add(R+'arc_blade', F, s, ['a', 'k0', 'b'])
add(R+'arc_blade_back', B, {**s, 'a': (I0, K0, 4, s['a'][3]), 'c': (K2, I0, None, s['c'][3])}, ['a', 'k0', 'b'])
add(R+'dread_pirate', F, three('the skeleton pirate in a green-plumed hat lifts his cutlass up behind him', 'he brings the cutlass over and forward to the right', 'he draws the cutlass back to low guard, green feather coat settling', mid=K1), RAISED)
add(R+'dread_pirate_back', B, two('the skeleton pirate in a green-plumed hat lifts his cutlass from his side to point up to the right', 'he draws the cutlass back to low guard, green feather coat settling', start=K3, hit=K1), ['a', 'k1'])
GROUP[R+'dread_pirate_back']['make']['c'][0] = K2

# What is kept: white rings, flames and glows, a second lance, a lost blade or a hidden face left out, the painted keys in their place
for s, before, after in [
    ('warlock', ['a', 'k0', 'b:1', 'b:3', 'k1'], ['c:1-2', 'k3']), ('warlock_back', None, ['c:1-3', 'k3']), ('druid_back', None, ['c:1', 'k3']),
    ('illusionist', ['k3', 'k0', 'k0', 'a:5'], ['c:4-5']), ('illusionist_back', ['k3', 'k0', 'k0', 'k1'], ['c:4-5']),
    ('gunslinger_back', ['k0', 'a:2-5', 'k2'], None), ('shambler', ['a', 'k0', 'b:1-2', 'k1'], ['c:1-3', 'c:5']),
    ('mummy', None, ['c:1-4']), ('mummy_back', ['k0', 'a:1', 'k0', 'a:2-3'], None), ('buccaneer', ['k0', 'a:1-4'], ['c:1', 'c:4-5']), ('buccaneer_back', None, ['c:3-5']), ('wolf_bard_back', None, ['c:1-2', 'k3']),
    ('kraken', ['a:2-3', 'k0', 'b:1-2', 'k1'], ['c:1-2', 'k3']), ('kraken_back', ['a', 'k0', 'b:1-2', 'k1'], None), ('lancer', ['k0', 'a:1', 'k0'], ['k2', 'k0']),
    ('arc_blade', ['a', 'k0', 'k1'], None), ('arc_blade_back', ['a', 'k0', 'b:1-2'], None), ('dread_pirate', ['a', 'k0', 'b:1', 'k1'], None)]:
    g = GROUP[R+s]; g['before'] = before or g['before']; g['after'] = after or g['after']
def made(sheet):
    group2.GROUP[sheet] = GROUP[sheet]; out = group2.made(sheet); del group2.GROUP[sheet]; return out
MEND = {R+s: {'tone': made(R+s)} for s in ('rifle_bot_back', 'reaper_back', 'dread_pirate_back')}

# DRAWN AGAIN (the owner's yes; see group2.py)
def redo(sheet, seg, first, last, n, words): GROUP[sheet]['make'][seg] = [first, last, n, words + group2.END]
redo(R+'lancer', 'couch2', K0, K1, 4, F + 'the knight on the brown horse lowers his one lance until it points level to the right, the horse leaning in')
redo(R+'lancer', 'back2', K1, K0, 4, F + 'the knight on the brown horse draws his one lance back a little and tips it up, the horse settling')
for s, v in ((R+'illusionist', F), (R+'illusionist_back', B)):
    redo(s, 'dart2', K0, K2, 4, v + 'the lady in a plumed hat holds a short thin stick, pulls her hand back to her shoulder, then pokes the stick straight out to the right')
    redo(s, 'back2', K2, K3, 4, v + 'the lady in a plumed hat lowers the short thin stick to her side and straightens up')
redo(R+'arc_blade', 'cut2', K0, K2, 4, F + 'the armoured swordsman brings his solid blue crystal sword over and forward until it points level to the right, the blade keeping its straight shape')
GROUP[R+'lancer'].update(before=['k0', 'couch2:1-3'], after=['back2:1', 'k0']); GROUP[R+'arc_blade'].update(before=['a', 'k0', 'cut2:1', 'cut2:3'])
GROUP[R+'illusionist'].update(before=['k0', 'dart2:1-3'], after=['back2:1-3']); GROUP[R+'illusionist_back'].update(before=['k0', 'dart2:1-3'], after=['back2:1', 'back2:3'])
for s, v in ((R+'time_witch', F), (R+'time_witch_back', B)):
    redo(s, 'cast2', K0, K2, 6, v + 'the witch in a wide starry hat holds her hourglass staff close, free hand folded in against her chest, gathering herself, and only at the end lifts the staff and throws her open hand out to the right')
GROUP[R+'time_witch'].update(before=['k3', 'k3', 'cast2:1', 'cast2:1', 'cast2:2', 'cast2:3']); GROUP[R+'time_witch_back'].update(before=['k3', 'k3', 'k3', 'a:1', 'a:2'])
# From behind the painted rifle points up: turned level for the shot, with the flash of the front view's
TURNS = {R+'rifle_bot_back': ((84, 42), (83, 20, 118, 50))}
GROUP[R+'rifle_bot_back'].update(before=['a:1-3', 'k2', 'k2@13', 'k2@26'], hit='k2@26', strike=2.6, after=['k2@26', 'k2@13', 'c:3-5'])
MEND[R+'rifle_bot_back'] = {'tone': made(R+'rifle_bot_back'), 'under': {-1: ('attack', 2, [(104, 28), (139, 28), (139, 60), (104, 60)], 13, -5, R+'rifle_bot')}}
