"""Batch 4, the last of the seventy: fifteen heroes (the form of `group4.py`)."""
import group2
from group2 import F, B, I0, K0, K1, K2, K3, R
PAD = 8
GROUP = {}
def both(sheet, segs, before, after=('c',), **more):
    for s, v in ((sheet, F), (sheet + '_back', B)): group2.add(s, v, segs, before, after); GROUP[s] = group2.GROUP.pop(s); GROUP[s].update(more)
M = 'mythic_'
both(R+'falconer', {'a': (K0, K1, 4, 'the red-haired archer with a white falcon at her shoulder lifts her bow level and draws the string back to her cheek'), 'c': (K2, K0, 4, 'the red-haired archer lowers her bow and her string hand, the white falcon folding its wings')}, ['k0', 'a', 'k1'])
both(R+'astral_sphinx', {'a': (K0, K1, 4, 'the winged purple sphinx springs up from its crouch, forepaws reaching forward to the right'), 'c': (K2, K3, 4, 'the winged purple sphinx lands on its forepaws and folds its wings')}, ['k0', 'a', 'k1'])
both(R+'mirage_dancer', {'a': (K0, K1, 4, 'the veiled dancer steps forward and brings one curved blade out to the right'), 'c': (K2, K3, None, 'the veiled dancer draws both curved blades back low at her sides, veil settling')}, ['k0', 'a', 'k1'])
both(R+'plague_doctor', {'a': (K0, K1, 4, 'the beaked plague doctor draws a small green vial from his coat and lifts it back beside his head'), 'b': (K1, K2, 4, 'the beaked plague doctor throws the small vial forward to the right, arm following'), 'c': (K2, K3, None, 'the beaked plague doctor draws his empty hand back to his side')}, ['k0', 'a', 'k1', 'b'])
both(R+'bombardier', {'a': (K0, K1, 4, 'the goggled bombardier lifts his short brass mortar and aims it up to the right'), 'c': (K1, K0, 4, 'the goggled bombardier rocks back and lowers his short brass mortar')}, ['k0', 'a', 'k1'], strike=2.6, key=2)
both(R+'astrologer', {'a': (K0, K1, 4, 'the star reader draws her white quill back by her shoulder, gold astrolabe in her other hand'), 'b': (K1, K2, 4, 'the star reader brings the white quill forward and points it straight out to the right'), 'c': (K2, K3, 4, 'the star reader draws the white quill back to her side, gold astrolabe in her other hand')}, ['k0', 'a', 'k1', 'b'])
both(R+'seraph', {'a': (K0, K2, None, 'the winged warrior with a halo brings her one golden halberd from low behind her round and out level to the right'), 'c': (K2, K3, None, 'the winged warrior draws her one golden halberd back upright beside her, wings folding')}, ['k0', 'a'])
both(R+'corsair_surgeon', {'a': (K0, K1, None, 'the pirate surgeon draws a pistol from his red sash and levels it straight out to the right at arm length'), 'c': (K1, K3, 4, 'the pirate surgeon tips the pistol up and brings it back in')}, ['k0', 'a', 'k1'], strike=2.6, key=2)
both(R+'harpooner', {'a': (K0, K1, 4, 'the big whaler in a fur-lined coat steps forward with his harpoon held level over his shoulder'), 'c': (K2, K3, 4, 'the big whaler catches the running rope in both hands and hauls on it')}, ['k0', 'a', 'k1'])
# (ONE-FIGURE: the Sea Reaver's strips were made from another man than his sheet's; they are laid from his own painted cels by
# tools/one-figure/mend.py now, so this is kept out of the group, for the record only)
# both(R+'sea_reaver', {'a': (K0, K1, None, 'the tattooed sea warrior swings the anchor on its chain from low behind him round and out level to the right'), 'c': (K2, K0, None, 'the tattooed sea warrior hauls the anchor back on its chain to low behind him')}, ['k0', 'a', 'k1'])
both(M+'vael', {'a': (K1, K2, 4, 'the dark knight with an eclipse halo thrusts his gold-edged greatsword straight out level to the right'), 'c': (K2, K3, 4, 'the dark knight draws his gold-edged greatsword back to low guard, white cloak settling')}, ['k0', 'k1', 'a'])
both(M+'astrax', {'a': (K0, K1, 4, 'the horned purple dragon raises its head, its glowing chest swelling with breath'), 'c': (K3, K1, 4, 'the horned purple dragon closes its jaws and draws its head back')}, ['k0', 'a', 'k1'], ['k3', 'c'])
both(M+'ilyra', {'a': (K0, K2, 4, 'the white-haired spearwoman steps forward and brings her spear up and over towards the right'), 'c': (K3, K0, 4, 'the white-haired spearwoman steps back and draws her spear upright beside her')}, ['k0', 'a', 'k2'], key=3)
both(M+'orrun', {'a': (K1, K2, 4, 'the great antlered forest beast lunges, throwing its lowered antlers up and forward to the right'), 'c': (K2, K0, 4, 'the great antlered forest beast plants all four hooves and lifts its head')}, ['k0', 'k1', 'a'])
both(M+'nyxara', {'a': (K0, K1, 4, 'the purple-robed moon witch brings her small scythe staff forward to the right, crystal arms drifting behind her'), 'c': (K2, K0, 4, 'the purple-robed moon witch draws her small scythe staff back in')}, ['k0', 'a', 'k1', 'k2'], key=3)

# DRAWN AGAIN (the owner's yes; see group2.py)
def redo(sheet, seg, first, last, n, words): GROUP[sheet]['make'][seg] = [first, last, n, words + group2.END]
redo(R+'astrologer_back', 'back2', K0, K1, 4, B + 'the star reader draws her white feather back by her shoulder, plain gold disc in her other hand, nothing else moves')
redo(R+'astrologer_back', 'low2', K2, K3, 4, B + 'the star reader lowers the white feather to her side, plain gold disc in her other hand')
for s, v in ((M+'vael', F), (M+'vael_back', B)): redo(s, 'step2', K0, K1, 4, v + 'the dark knight crouches lower and gathers himself, greatsword held low and still, white cloak shifting')
for s, v in ((M+'astrax', F), (M+'astrax_back', B)): redo(s, 'rise2', K0, K1, 4, v + 'the horned purple dragon slowly raises its head and neck with its mouth closed, breathing in')
redo(M+'astrax_back', 'down2', K1, K0, 4, B + 'the horned purple dragon slowly lowers its neck with its mouth closed')
redo(M+'orrun_back', 'gore2', K0, K2, 4, B + 'the great antlered forest beast lowers its head and lunges forward to the right, antlers first')
redo(M+'nyxara_back', 'sweep2', K0, K1, 4, B + 'the purple-robed woman moves her small curved blade forward to the right, crystals drifting quietly behind her')
for s, v in ((R+'astral_sphinx', F), (R+'astral_sphinx_back', B)): redo(s, 'land2', K2, K0, 4, v + 'the purple sphinx comes down on to its forepaws and sinks into a crouch, wings staying folded along its back')
redo(R+'seraph', 'sweep2', K0, K2, 4, F + 'the winged woman with a halo carries her long golden axe round in front of her from left to right, the axe always in view')
LOOSE = {M+s+b for s in ('ilyra', 'orrun', 'nyxara') for b in ('', '_back')}
# What is kept: flames, rings, a second bird's wings, a lost axe or sword left out, the painted keys in their place
for s, before, after in [
    (R+'falconer', ['k0', 'a:1', 'a:3', 'k1'], ['c:1', 'c:3']), (R+'falconer_back', ['k0', 'a:2-3', 'k1'], ['c:1', 'c:3']),
    (R+'astral_sphinx', None, ['land2']), (R+'astral_sphinx_back', None, ['land2']),
    (R+'plague_doctor_back', ['k0', 'a', 'k1', 'b:1', 'b:3'], None),
    (R+'astrologer', ['k0', 'a', 'k1', 'k1', 'b:3'], ['c:1', 'c:3']), (R+'astrologer_back', ['k0', 'back2:3', 'k1', 'k1'], ['low2:1', 'k3']),
    (R+'seraph', ['k0', 'k0', 'sweep2:3', 'a:4-5'], ['c:1-2', 'k3']), (R+'seraph_back', ['k0', 'a:1-2', 'a:5'], None),
    (R+'corsair_surgeon', ['k0', 'a:1-2', 'a:5', 'k1'], None), (R+'corsair_surgeon_back', ['k0', 'a:1-3', 'a:5', 'k1'], None),
    (R+'harpooner', None, ['c:1', 'k3']), (R+'harpooner_back', None, ['c:1', 'k3']),
    (M+'vael', ['k0', 'step2', 'k1', 'k1'], ['c:1', 'k3']), (M+'vael_back', ['k0', 'step2:1', 'k1', 'k1'], None),
    (M+'astrax', ['k0', 'k0', 'k1', 'k1'], ['k3', 'c:3']), (M+'astrax_back', ['k0', 'rise2:1', 'k1', 'k1'], ['k3', 'k1', 'down2']),
    (M+'orrun_back', ['k0', 'gore2'], None), (M+'nyxara', ['k0', 'a:1-2', 'k1'], None), (M+'nyxara_back', ['k0', 'sweep2:1-2', 'k1'], None)]:
    g = GROUP[s]; g['before'] = before or g['before']; g['after'] = after or g['after']
def made(sheet):
    group2.GROUP[sheet] = GROUP[sheet]; out = group2.made(sheet); del group2.GROUP[sheet]; return out
MEND = {s: {'tone': made(s)} for s in (R+'astral_sphinx_back', M+'astrax_back', M+'orrun_back')}
MEND[M+'nyxara'] = {'wipe': {1: [(87, 14, 98, 27)], 2: [(85, 5, 95, 18)]}}
GROUP[M+'nyxara_back']['before'] = ['k0', 'k0', 'sweep2:1', 'k1']; MEND[M+'nyxara_back'] = {'wipe': {2: [(89, 16, 100, 28), (120, 55, 131, 61)]}}
# The Falconer's arrow on the string, drawn, and gone at the release
for s in (R+'falconer', R+'falconer_back'): GROUP[s]['hit'] = 'k2'
MEND[R+'falconer'] = {'unstring': {-1: [(82, 24, 90, 50), (83, 57, 92, 80)]}, 'bow': {1: ((88, 18), (90, 88), (83, 53), (107, 53)), 2: ((84, 15), (90, 78), (62, 45), (110, 46)), 3: ((86, 20), (89, 81), (62, 48), (112, 50)), -1: ((91, 21), (93, 81), None, None)}}
MEND[R+'falconer_back'] = {'behind': True, 'unstring': {-1: [(83, 36, 90, 48)]}, 'bow': {2: ((81, 13), (89, 74), (70, 42), (110, 41)), 3: ((82, 19), (90, 78), (66, 47), (112, 49)), -1: ((91, 19), (94, 80), None, None)}}
