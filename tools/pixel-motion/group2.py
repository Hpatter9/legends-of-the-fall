"""The second group, batch 1: the summons' real sheets and fifteen heroes (the form of `group1.py`)."""
from group1 import F, B, I0, K0, K1, K2, K3, R
PAD = 8
END = '. Feet stay planted. The figure alone on an empty background'
GROUP = {}
def add(sheet, view, segs, before, after=('c',), strike=2, end=END):
    """segs: name -> (first, last, frames, words); a segment of None frames has 6, or 4 in a chain of three where 6 would cost a third generation (the service takes even counts only)."""
    from make import canvas
    w, h = canvas(sheet, PAD); most = 6 if 'b' not in segs or w * h * 6 <= 131072 else 4
    GROUP[sheet] = {'strike': strike, 'before': list(before), 'after': list(after),
        'make': {k: [a, b, n or most, view + t + end] for k, (a, b, n, t) in segs.items()}}
def both(sheet, segs, before, after=('c',), strike=2):
    add(sheet, F, segs, before, after, strike); add(sheet + '_back', B, segs, before, after, strike)
def three(a, b, c, wind=K0, guard=K3, strike=K2):
    return {'a': (guard, wind, 4, a), 'b': (wind, strike, 4, b), 'c': (strike, guard, None, c)}
def two(a, c, start=K0, guard=K3, strike=K2):
    return {'a': (start, strike, None, a), 'c': (strike, guard, None, c)}

LEAP = '. The animal alone on an empty background'
for s, who in (('summon_wolf', 'the grey wolf'), ('summon_wolf_white', 'the white wolf'), ('summon_direwolf', 'the great black wolf')):
    add(s, F, {'a': (I0, K0, 4, who + ' crouches low, gathering to spring'), 'b': (K0, K2, 4, who + ' springs forward to the right, jaws opening to bite'),
        'c': (K2, I0, None, who + ' lands from its leap and settles back to standing')}, ['a', 'k0', 'b'], end=LEAP)
add('summon_wraith', F, {'a': (K0, K1, 4, 'the hooded green spirit draws its scythe back behind it'), 'b': (K1, K3, 4, 'the hooded green spirit lifts its scythe up high over its head'),
    'd': (K3, ('attack', 4), 4, 'the hooded green spirit brings its scythe down and forward to the right, cloak streaming')}, ['a', 'k1', 'b', 'k3', 'd'], (), 4, '. The spirit alone on an empty background')

s = {**three('the samurai in a horned helmet lifts his long katana up over his head', 'he brings the katana over and down to point forward to the right', 'he draws the katana back to low guard in front of him'), 'b': (K0, K1, 4, 'he brings the katana over his head and forward to point to the right')}
both(R+'samurai', s, ['a', 'k0', 'b', 'k1'])
both(R+'kunoichi', three('the ponytailed ninja woman draws her daggers back, coiling', 'she steps in and thrusts one dagger straight out to the right', 'she draws the dagger back to guard, red scarf settling'), ['a', 'k0', 'b'])
add('hero_samurai_archer', F, {'a': (K3, K1, None, 'the archer nocks an arrow and draws the bowstring back to her cheek, bow held out to the right'), 'c': (K2, K3, None, 'the bow springs from the shot and she lowers her string hand to rest')}, ['a', 'k1'])
add('hero_samurai_archer_back', B, {'a': (K0, K2, None, 'the archer nocks an arrow and draws the bowstring back, bow held out to the right'), 'c': (K2, K0, None, 'the bow springs from the shot, the arrow is gone, and she lowers her string hand to rest')}, ['k0', 'a'])
both(R+'wizard', two('the red-robed wizard lifts his flame-tipped staff up behind him and reaches his open hand out to the right', 'he lowers his staff to stand at his side and drops his hand, robe settling'), ['a', 'k1'])
both(R+'peasant', two('the straw-hatted spearman pulls his spear back to his hip, then steps in and thrusts it out to the right', 'he pulls the spear back and returns to guard', guard=K0), ['k0', 'a'])
both(R+'ninja_monk', {'a': (K0, K2, None, 'the bald monk pulls his fist back to his hip, then punches it straight out to the right'), 'c': (K2, K3, 4, 'he draws the fist in and lifts his leg into a front kick to the right')}, ['k0', 'a'], ('c', 'k3'))
both(R+'wanderer', {'a': (K0, K1, 4, 'the green-hooded alchemist lifts a small red flask up over his shoulder, ready to throw'), 'c': (K2, K0, None, 'his empty throwing hand comes back in and he stands with his crooked wooden staff in front of him')}, ['k0', 'a', 'k1'])
both(R+'lightning_mage', two('the purple-robed sorceress lifts her crystal staff up high and reaches her open hand out to the right', 'she lowers the staff to stand in front of her, white hair and robe settling'), ['a'])
both(R+'kitsune', two('the fox-eared woman sweeps her red fan round and out to the right, tail swaying', 'she draws the fan back in to her side, sleeve and tail settling', guard=K0), ['k0', 'a'])
s = {'a': (K3, K0, 4, 'the crow-headed warrior lifts his curved sword up over his head, black wings opening'), 'b': (K0, K1, 4, 'he brings the sword over and forward to the right, wings folding back')}
add(R+'karasu', F, s, ['a', 'k0', 'b', 'k1'], ('k3',))
add(R+'karasu_back', B, {**s, 'c': (K2, K3, None, 'he draws the sword back to low guard and folds his black wings')}, ['a', 'k0', 'b', 'k1'])
both(R+'yamabushi', three('the long-nosed white-bearded mountain priest lifts his green leaf fan up behind his head', 'he brings the leaf fan over and out to the right', 'he draws the leaf fan back in front of him, sleeves and black wings settling'), ['a', 'k0', 'b'])
s = three('the white werewolf lifts one clawed hand up high behind his head', 'he brings the raised claw over and out to the right', 'he draws his claws back in and settles into a crouched guard')
add(R+'werewolf', F, {**s, 'b': (K0, K1, 4, 'he brings the raised claw over and out to the right, jaws open')}, ['a', 'k0', 'b', 'k1'])
add(R+'werewolf_back', B, two('the white werewolf draws one arm back, then reaches his claw out to the right', 'he draws his claw back in and settles into a crouched guard', start=K3), ['a'])
both(R+'werewolf_brute', three('the black werewolf lifts one great clawed hand up high behind his head', 'he brings the raised claw over and out to the right, leaning in', 'he draws his claws back in and settles into a crouched guard'), ['a', 'k0', 'b'])
add(R+'satyr', F, two('the young horned satyr lifts his knee, then kicks his hoof straight out to the right, pipes in his hand', 'he lowers his hoof to the ground and stands ready, pipes in his hand'), ['k0', 'a'], end='. The figure alone on an empty background')
add(R+'satyr_back', B, {'a': (K0, K1, 4, 'the young horned satyr lifts his knee, then kicks his hoof out to the right, pipes in his hand'), 'c': (K2, K3, None, 'he lowers his hoof to the ground and stands ready, pipes in his hand')}, ['k0', 'a', 'k1'], end='. The figure alone on an empty background')
both(R+'gorgon', two('the snake-tailed woman with green hair tips her long golden staff forward from upright until it points out to the right', 'she lifts the golden staff back upright, tail coiling gently', guard=K0), ['k0', 'a'])
add(R+'samurai_commander', F, {**three('the armoured commander with a red banner on his back lifts his katana up over his head', '', 'he draws the katana back to low guard'), 'b': (K0, K1, 4, 'he brings the katana over and down in front of him to the right')}, ['a', 'k0', 'b', 'k1'])
add(R+'samurai_commander_back', B, {'a': (K3, K1, 4, 'the armoured commander with a red banner on his back lifts his one katana from low guard to point up to the right'), 'b': (K1, K2, 4, 'he thrusts the katana straight out to the right'), 'c': (K2, K3, None, 'he draws the katana back to low guard')}, ['a', 'k1', 'b'])

# What is kept of each: a cell with a second blade, a lost hat, banner or fan, a glow, a flipped spear or a changed head is left out, and the
# sheet's own keys stand in
for s, before, after in [
    ('summon_wraith', ['a:1', 'k1', 'b:1', 'b:3', 'k3', 'd:3'], None),
    (R+'kunoichi', ['a', 'k0', 'b:1-2'], None), (R+'wanderer', ['k0', 'a:1-2', 'k1'], None),
    (R+'peasant', ['k0', 'a:1', 'k1'], ['c:1', 'c:5']), (R+'peasant_back', ['k0', 'a:1', 'k1'], ['k1', 'k0']),
    (R+'ninja_monk', ['k0', 'a:1', 'k1'], None), (R+'ninja_monk_back', ['k0', 'a:1', 'k1'], None), (R+'satyr', None, ['c:1-2', 'c:4-5']),
    (R+'samurai_commander_back', ['a:1-2', 'k1', 'b'], None), (R+'lightning_mage', ['k0', 'a:1', 'k1'], None),
    (R+'werewolf_back', None, ['c:1', 'k3']),
    (R+'karasu', ['a:1', 'a:3', 'k0', 'b:1-2', 'k1'], None), (R+'karasu_back', ['a:1', 'a:3', 'k0', 'b:1-2', 'k1'], None),
    (R+'yamabushi', ['a', 'k0', 'b:1-2'], ['c:1-2']), (R+'yamabushi_back', ['a:2-3', 'k0', 'b:1-2'], None),
    (R+'werewolf_brute', ['a', 'k0', 'b:1-2'], None), (R+'werewolf_brute_back', ['a:1', 'k0', 'b'], None),
    (R+'satyr_back', ['k0', 'a:1', 'k1'], None), (R+'samurai_commander', ['a:1-2', 'k0', 'b:1-2', 'k1'], None)]:
    g = GROUP[s]; g['before'] = before or g['before']; g['after'] = after or g['after']
def made(sheet):
    """The places in the strip of the made cells (the painted keys left alone)."""
    out = []; g = GROUP[sheet]; at = 0
    for x in g['before'] + g['after']:
        if x[0] == 'k': at += 1; continue
        seg, _, span = x.partition(':'); lo, hi = (int(v) for v in (span.split('-') * 2)[:2]) if span else (1, g['make'][seg][2] - 1)
        out += range(at, at + hi - lo + 1); at += hi - lo + 1
    return out
MEND = {s: {'tone': made(s)} for s in (R+'werewolf_back', R+'kunoichi_back', 'hero_samurai_archer_back', R+'kitsune', R+'kitsune_back')}
PEEL = {R+'werewolf_brute_back'}

# MAKE SENSE: contact at the blow, the arrow gone at the release (group1.py says how)
GROUP['summon_wraith'].update(strike=3, key=4)
GROUP['hero_samurai_archer'].update(hit='c:1', after=['c:2-5'])
GROUP['hero_samurai_archer_back'].update(before=['k0', 'a', 'k2'], key=1, after=['c:3-5'])
MEND['hero_samurai_archer_back'] = {'tone': made('hero_samurai_archer_back')}
GROUP[R+'kitsune'].update(before=['k0', 'a:1-2']); GROUP[R+'werewolf_back'].update(before=['a:1-3']); GROUP[R+'wanderer'].update(after=['c:2-5'])
GROUP[R+'karasu'].update(before=['a:1', 'a:3', 'k0', 'b:1-2'], key=1, after=['k2', 'k3'])
for s in (R+'werewolf_back', R+'kitsune'): MEND[s] = {'tone': made(s)}
GROUP['hero_samurai_archer'].update(after=['c:2-4'])
b = len(GROUP['hero_samurai_archer']['before']) + 4   # (the wind-up is `a`'s five cells and the drawn key)
MEND['hero_samurai_archer'] = {'unstring': {-1: [(84, 8, 103, 28), (80, 58, 104, 88)], b: [(84, 8, 103, 28), (80, 58, 102, 88)], b + 1: [(86, 9, 105, 30)], b + 2: [(82, 10, 100, 58)]},
    'bow': {-1: ((104, 7), (107, 90), None, None), b: ((104, 6), (104, 90), None, None), b + 1: ((106, 8), (100, 88), None, None), b + 2: ((101, 9), (97, 83), None, None)}}
# From behind she nocks, draws (the string runs back behind her to the cheek) and looses; the cells with her bow arm folded are left out
GROUP['hero_samurai_archer_back'].update(before=['k0', 'a:1', 'k1', 'k2'], hit='k1', after=['c:3', 'c:5', 'k0'])
MEND['hero_samurai_archer_back'] = {'tone': made('hero_samurai_archer_back'), 'behind': True, 'wipe': {4: [(100, 38, 112, 40)], 5: [(97, 38, 112, 40)]}, 'bow': {
    0: ((98, 3), (106, 84), None, None), 1: ((96, 3), (105, 77), (88, 50), (118, 49)), 2: ((104, 3), (112, 74), (90, 42), (124, 39)), 3: ((101, 3), (105, 74), (80, 37), (124, 34)),
    4: ((104, 5), (106, 78), None, None), 5: ((102, 3), (106, 78), None, None), 6: ((98, 3), (106, 84), None, None), -1: ((104, 3), (112, 74), None, None)}}
# The fan drawn in, then swept out at shoulder height; the Commander straight from overhead to the thrust at the chest
GROUP[R+'kitsune_back'].update(before=['a:3-5', 'k2', 'c:2'], key=0, after=['c:4', 'c:1', 'k2'])
MEND[R+'kitsune_back'] = {'tone': made(R+'kitsune_back')}
GROUP[R+'samurai_commander'].update(before=['a:1-2', 'k0', 'b:1-2'])

# DRAWN AGAIN (the owner: "yes, redo the drawings that came out wrong, within the 750 limit"), under names of their own beside the first tries
def redo(sheet, seg, first, last, n, words): GROUP[sheet]['make'][seg] = [first, last, n, words + END]
for s, v in ((R+'peasant', F), (R+'peasant_back', B)):
    redo(s, 'pull', K0, K1, 4, v + 'the straw-hatted spearman pulls his spear straight back past his hip, elbow behind him, the spear point staying on the right')
    redo(s, 'lunge', K2, K0, 8, v + 'the straw-hatted spearman lunges far forward, arms fully stretched out, body leaning behind the spear, the spear level and reaching far out to the right, holds it, then steps back to guard, the spear point staying on the right')
redo(R+'lightning_mage', 'cast2', K0, K2, 6, F + 'the sorceress in a purple witch hat draws her crystal staff in close to her chest, then pushes it up and forward to the right with her open hand reaching out, her hat stays on, same height')
redo(R+'ninja_monk', 'punch2', K0, K2, 6, F + 'the tanned bald monk draws his fist back beside his hip, then punches it straight out to the right, same skin colour')
redo(R+'ninja_monk_back', 'punch2', K0, K2, 6, 'seen from behind, only the back of his bald head shows, never his face: the monk draws his elbow back, then punches his fist out to the right')
redo(R+'werewolf_back', 'down2', K2, K3, 4, B + 'the white werewolf lowers his arm to his side and crouches, bushy tail still')
redo('hero_samurai_archer_back', 'draw2', K0, K2, 6, B + 'the archer sets an arrow on the string, lifts the bow level and pulls the string back to her cheek, her right elbow drawn far back behind her')
for s, v in ((R+'wizard', F), (R+'wizard_back', B)):
    redo(s, 'cast2', K0, K2, 6, v + 'the red-robed wizard hugs his flame-tipped staff close, his other hand held in against his chest, gathering himself, and only at the end lifts the staff and thrusts his open hand out to the right')
for s in (R+'peasant', R+'peasant_back'):
    GROUP[s].update(before=['k0', 'pull:3', 'pull:3', 'k1'], hit='lunge:2', after=['lunge:4', 'lunge:6-7']); MEND[s] = {'shift': {3: 4, -1: 9, 4: 7, 5: 3}}
GROUP[R+'lightning_mage'].update(before=['cast2:1-5']); GROUP[R+'werewolf_back'].update(after=['down2']); MEND[R+'werewolf_back'] = {'tone': made(R+'werewolf_back')}
GROUP[R+'ninja_monk'].update(before=['k0', 'k0', 'punch2:1', 'k1']); GROUP[R+'ninja_monk_back'].update(before=['k0', 'punch2:1', 'punch2:5', 'k1'])
GROUP[R+'wizard'].update(before=['cast2:1-5']); GROUP[R+'wizard_back'].update(before=['cast2:1', 'cast2:1', 'cast2:2', 'cast2:3'])
