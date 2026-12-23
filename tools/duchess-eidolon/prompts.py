"""DUCHESS-EIDOLON: writes her art prompts (docs/notes/duchess-eidolon-art-prompts.md) and copies them into docs/art-needed.md between its
two marks, so that she is described word for word the same in each. Run from the repository's root: python3 tools/duchess-eidolon/prompts.py
"""
import re
import textwrap

BRANCH = 'art/duchess-eidolon'
DIR = 'art-source/duchess-eidolon'

HER = """DUCHESS, the same in every image: a real, wild, long-coated white nanny goat. A long narrow face with a straight nose and a short
white beard; amber eyes, each with a level dark pupil (a flat bar, as a goat's is); ears held out to the sides; two ridged horns the
grey-brown of old roots, rising from the brow and sweeping back in one even curve; a shaggy white coat, warm white in the light and cool
grey-green in the shade, hanging in long locks from her neck, flanks and legs; dark cloven hooves; a short tail. Round her neck a plain, worn
brown leather collar with one small iron bell. Her face is calm, steady and older than anyone's. She is never cute, never smiling, never
cross, and never like a person: no eyelashes, no bow, no medallion, no clothes."""

BEAST = """HERE SHE IS THE GREAT BEAST: the same goat, vast, with the same calm face, amber eyes, beard, collar and small iron bell (now tiny at her
throat). Her horns have grown huge and gnarled, spreading like the roots of a fallen tree, hung with small pale silver-green lights and with
things people once gave her to carry: a ring on a thread, a child's shoe, a broken sword, a folded letter, a plain crown. Her coat falls to
the ground and turns to white mist and ash at its ends, with sprigs of wild thyme caught in it. No fire, no stone, no gold light, no wings."""

PIXEL = """STYLE: dark gothic fantasy painted pixel art, the game's production sprites: crisp hard pixel edges with no soft haze (every pixel fully
clear or fully solid), a bold dark outline, rich shading, a clean silhouette, lit from the top left. No ground, no cast shadow, no guides, no
text, no logo, no watermark; original work."""

PAINT = """STYLE: the game's painted style: dark gothic fantasy, hand-painted, rich colour, deep shadow, a clean silhouette, lit from the top left.
No text, no logo, no frame, no watermark; original work."""

CUTOUT = 'A fully transparent background (real alpha, no checkerboard), no ground and no cast shadow.'

TURN = f'{DIR}/turnaround.png'


def look(n, name, bound, high, text):
    return dict(
        id=f'look-{n}', title=f'Look {n}, {name} ({bound} Eidolons bound)',
        size='1536 x 1024', clear=True, grown=n >= 3,
        refs=f'{TURN} (its lower row, cel {n}: this very goat), src/art/units/duchess_goat.png (her old sheet: only how a goat this size reads on the board)',
        body=f"""A sprite sheet of Duchess {text}
THE GRID: 4 rows of 6 cels, each cel 256 x 256 px, touching, no gutter, all 24 cels filled. In every cel she is seen from the side, facing
RIGHT, centred, the same size and the same goat; her hooves stand on pixel row 239 of the cel (the top row is 0) and she is about {high} px from
hooves to horn tips when she stands. Nothing touches a cel's edge.
Row 1, WALK: one slow, sure, whole stride in 6 even steps, drawn walking in place, a seamless loop.
Row 2, STAND: 6 cels, a seamless loop: she stands square, breathing; one ear turns; the jaw moves a little as she chews.
Row 3, LIE DOWN: cels 1 to 4 she folds her forelegs, then her hind legs, and settles on the ground; cels 5 and 6 she lies with her legs under
her and her head up, breathing in and out.
Row 4, VIGIL: cels 1 to 3 she lowers her head until her muzzle is just above the ground before her, as if beside someone lying there; cels 4 to
6 she holds it, still, only breathing, her eyes half closed.""",
        style=PIXEL)


def strip(beat, n, text):
    return dict(
        id=f'motion-{beat}', title=f'The great beast: {beat}', size=f'{n * 384} x 384', clear=True, beast=True,
        refs=f'{DIR}/figure.png (the great beast: this very creature), {TURN}, art-source/eidolon-epic/aurelan-walk.png (how another Eidolon\'s strip is laid out and finished)',
        body=f"""A horizontal strip of {n} animation frames, each 384 x 384 px, touching, read left to right.
She is seen from the side, facing RIGHT, about 300 px from hooves to horn tips when she stands, her hooves on a line 44 px above the bottom of
each frame, centred left to right on her body, the same size in every frame. Draw the creature only: the game adds the mist, the streams of light
and the dust.
{text}
Each frame is a small even step from the last; no frame is repeated.""",
        style=PAINT)


PLACE = """A stone arch in the keep's Eidolon shrine, seen straight on, wide and low: old grey masonry, a deep dark recess, a stone floor
before it with a little hay swept against one side and a small round hearth of field stones at the left. Dark all round the edges. The arch's
middle, where she will lie, is at the middle of the picture and takes up about half its width."""

ITEMS = [
    dict(id='turnaround', title='The turnaround', size='1536 x 1024', clear=True, grown=True, group='A',
         refs='src/art/quests/duchess-face.png and src/art/units/duchess_goat.png (the old Duchess: only that she is a white goat with curved horns; not her face, her bow or her smile)',
         body="""A character turnaround: the master sheet that every later picture of her is matched to. 2 rows of 4 cels, each cel 384 x 512 px, touching, no
gutter, one whole goat in each cel, nothing touching a cel's edge, every hoof on a line 40 px above the cel's bottom.
Row 1, the grown goat turned, standing still, the same size in all four (about 330 px from hooves to horn tips): 1 side view facing right; 2
three-quarters from the front, facing right; 3 straight from the front; 4 three-quarters from behind, facing right.
Row 2, the same goat at four ages, all side views facing right, drawn to one scale so that they can be compared: 1 a KID (about 200 px tall):
short soft coat, horns only two small nubs, no beard, long legs; the collar a little loose. 2 YOUNG (about 260 px): horns as long as her ears, a
rough short coat, the beginning of a beard. 3 GROWN (about 330 px): the same goat as row 1. 4 OLD AND NEARLY HERSELF (about 400 px): horns long,
thick and beginning to twist at the tips like roots, the coat reaching almost to the ground, a dozen small pale silver-green lights, no bigger
than seeds, resting in the coat and along the horns.
Her markings, eyes, collar and bell are the same in all eight.""", style=PAINT),
    look(1, 'the kid', 'no', 120, 'as a KID: small and long-legged, a short soft white coat, horns only two small nubs, no beard, the collar a little loose. Sturdy and watchful, not sweet: a young animal with old eyes.'),
    look(2, 'the young goat', 'two', 150, 'YOUNG: half grown, horns as long as her ears, a rough short white coat, the beginning of a beard.'),
    look(3, 'the grown goat', 'four', 180, 'GROWN: exactly as described above, the horns sweeping back over her neck, the long locks reaching her knees.'),
    look(4, 'nearly herself', 'all six', 210, 'OLD AND NEARLY HERSELF: the goat described above with longer, thicker horns beginning to twist at the tips like roots, a coat reaching almost to the ground, and a dozen small pale silver-green lights, no bigger than seeds, resting in the coat and along the horns (small solid pixels, no glow round them; the same places in every cel).'),
    dict(id='face', title='Her face, for quests and stories', size='1024 x 1024', clear=True, grown=True,
         refs=f'{TURN} (this very goat), src/art/quests/shepherd-face.png (a quest face\'s framing and finish), src/art/quests/duchess-face.png (the face it replaces: the place in the frame only)',
         body="""Her portrait: head, neck and the top of her shoulders, three-quarters from the front, facing right, looking a little past us. The head fills most
of the canvas, horn tips and both ears whole inside it, the collar and its bell seen at the bottom; the shoulders end cleanly at the bottom edge.
It is shown as small as 40 px across, so the eye, the level pupil and the horns must read at that size. Mouth closed.""", style=PAINT),
    dict(id='figure', title='The Eidolon: her figure', size='1536 x 1536', clear=True, beast=True, group='B',
         refs=f'{TURN} (the same face, eyes, collar and coat), src/art/eidolons/gorm-figure.webp and src/art/eidolons/aurelan-figure.webp (the size, weight and finish of the Eidolons she stands beside)',
         body="""The painting of the seventh Eidolon, shown almost as tall as a phone. The whole beast from horns to hooves, standing, three-quarters from the
front, facing right, seen from a little below, so that she towers over us; her head turned to look down at us, calm. She fills the canvas's height
with a small clear margin; the horns are the widest part. Mist lies round her legs and hides parts of them, fading softly to nothing: it must be
part of the cut-out, with no edge where the canvas ends.""", style=PAINT),
    dict(id='card', title='The Eidolon: her card', size='1024 x 1024', clear=False, beast=True,
         refs=f'{DIR}/figure.png (this very creature), src/art/eidolons/gorm-card.webp and src/art/eidolons/vaelkhar-card.webp (the framing and the plain dark ground)',
         body="""Her card: head and shoulders, close, three-quarters from the front, facing right, both eyes seen and looking at us, the roots of the horns with
their small lights rising out of the top of the picture, the tiny iron bell at the bottom. An opaque plain near-black ground, a little lighter
behind her head, dark at all four edges. It is shown as small as 56 px across: the face must read at that size.""", style=PAINT),
    strip('gather', 24, """GATHERING: she stands with her head level. Frames 1 to 14: she lifts her head slowly, the horns rising, the coat stirring as if in a wind from
the ground, and the lights on her horns kindle a few at a time, from three to all of them. Frames 15 to 24: her jaws open in one long low bleat,
the throat trembling, the bell swinging once, and close again on the last frame."""),
    strip('lower', 18, """LOWERING: from the last pose of the gathering strip (head level, mouth closed, all her lights lit) she lowers her head until the great horns
point forward and the beard almost brushes the ground (frames 1 to 9), draws back on her haunches and scrapes the ground once with a forehoof
(frames 10 to 14), and gathers herself, every leg bent, on the point of running (frames 15 to 18)."""),
    strip('charge', 24, """THE CHARGE: a full gallop with the head held low and the horns pointing forward: two whole strides (12 frames each), heavy and sure, the long
coat and the things on her horns streaming back, mist torn off the ends of the coat. Drawn running in place: the game moves her across the field.
A seamless loop: the last frame runs back into the first."""),
    dict(id='place-bare', title='The seventh place, bare', size='1536 x 768', clear=False, group='C', who=False,
         refs='src/art/eidolons/gorm-card.webp (the darkness and finish of the pictures beside it)',
         body=PLACE + """
IT IS BARE: no one is there. The hearth is cold, grey ash and two burnt sticks. A line of small cloven hoof prints, a goat's, crosses the ash and
dust of the floor from the front of the picture and stops before the arch. A little cold grey light from the upper left, nothing else lit. No
animal, no person.""", style=PAINT),
    dict(id='place-filled', title='The seventh place, filled', size='1536 x 768', clear=False, grown=True,
         refs=f'{DIR}/place-bare.png (paint over this very picture: the same arch, stones, hay and view), {TURN} (its lower row, cel 4: this very goat)',
         body=PLACE + """
SHE HAS COME: the same picture as place-bare.png, stone for stone, but a small fire burns in the hearth and warms the arch's left side, and Duchess
lies in the arch with her legs folded under her and her head up, three-quarters from the front, facing the fire, about 330 px tall to the horn tips.
She is at her last age: horns long, thick and beginning to twist at the tips like roots, the coat spread on the floor round her, a dozen small pale
silver-green lights resting in it.""", style=PAINT),
    dict(id='pieces', title='The five things she carries', size='1536 x 1024', clear=True, who=False,
         refs='src/art/gear/gear-128.webp (the game\'s painted icons: the angle, the light, the dark outline)',
         body="""Five keepsakes as painted icons, for a quest: things that people once gave away with their grief. 2 rows of 3 cels, each cel 512 x 512 px,
touching, no gutter; one object in each cel, whole, centred, filling about 400 px, seen three-quarters from above; the sixth cel is left empty.
Each is shown as small as 40 px across, so one bold, simple shape each. All are old, worn and handled, none shines like treasure.
1 A RING: a plain thin wedding ring of dull gold, hung on a knotted grey thread.
2 A CHILD'S SHOE: one small shoe of brown leather, its lace undone, the toe scuffed.
3 A BROKEN SWORD: the hilt and a hand's length of a plain soldier's sword, the break jagged, a strip of cloth tied round the grip.
4 A LETTER: a folded, yellowed letter, its dark red wax seal never broken, one corner stained by rain. No writing on it.
5 A CROWN: a plain narrow iron crown with five low points, one bent, no jewels, a sprig of dry thyme caught in it.""", style=PAINT),
    dict(id='fight-beast', title='Fight sheet: the great beast', size='1920 x 1600', clear=True, beast=True,
         refs=f'{DIR}/figure.png (this very creature), {TURN}, src/art/units/hires/golem_stone.png (how a very large fighter is drawn for the board)',
         body="""A sprite sheet for the battlefield, where she is seen small, among fighters. 5 rows of 6 cels, each cel 320 x 320 px, touching, no gutter, all 30
cels filled. In every cel she is seen from the side, facing RIGHT, centred, the same size; her hooves stand on pixel row 303 of the cel (the top
row is 0), about 270 px from hooves to horn tips when she stands, and no cel's edge cuts her. Keep the horns, their lights and the hanging things
bold and few, so they read when she is 100 px tall. The mist at the ends of her coat is a few pale solid locks, not haze.
Row 1, WALK: one slow heavy stride in 6 even steps, in place, a seamless loop.
Row 2, ATTACK: 1 head level, 2 and 3 the head drawn down and back, 4 the lunge, horns driven forward (the blow), 5 the horns thrown up, 6 back to
standing.
Row 3, STAND: 6 cels breathing, a seamless loop.
Row 4, HURT: cels 1 and 2 flinching, the head turned aside; 3 to 6 recovering step by step to standing.
Row 5, FALL: cels 1 to 5 her forelegs give, then her hind legs, and she sinks to the ground; 6 she lies on her folded legs, her head down, her
eyes closed, her lights out. No blood.""", style=PIXEL),
    dict(id='fight-goat', title='Fight sheet: the goat', size='1536 x 1024', clear=True, grown=True,
         refs=f'{DIR}/look-4.png (this very goat, the same size, place in the cel and pixel finish), {TURN}',
         body="""A sprite sheet of the goat in a fight, to go with her sheet look-4.png: OLD AND NEARLY HERSELF, the goat described above with longer, thicker horns
beginning to twist at the tips like roots, a coat reaching almost to the ground, and a dozen small pale silver-green lights, no bigger than seeds,
resting in the coat and along the horns.
THE GRID: 4 rows of 6 cels, each cel 256 x 256 px, touching, no gutter, all 24 cels filled. In every cel she is seen from the side, facing RIGHT,
centred, the same size; her hooves stand on pixel row 239 of the cel (the top row is 0), about 210 px from hooves to horn tips when she stands.
Nothing touches a cel's edge.
Row 1, ATTACK: 1 head level, 2 and 3 the head drawn down and back, 4 the lunge, horns driven forward (the blow), 5 the head thrown up, 6 back to
standing.
Row 2, HURT: cels 1 and 2 flinching, the head turned aside; 3 to 6 recovering step by step to standing.
Row 3, FALL: cels 1 to 5 her forelegs give, then her hind legs, and she sinks to the ground; 6 she lies on her folded legs, her head down, her
eyes closed. No blood.
Row 4, BLEAT: cels 1 to 3 she lifts her head and her mouth opens; 4 a long bleat held; 5 and 6 the mouth closes and the head comes level.""",
         style=PIXEL),
    dict(id='keepsakes', title='Three things hung on her', size='768 x 256', clear=True, who=False,
         refs=f'{DIR}/look-3.png (row 2, cel 1: the goat they are hung on; match its size, angle and pixel finish, but do not draw her)',
         body="""Three things that people have hung round a goat's neck, drawn alone, without the goat, to be laid over her sprite. One row of 3 cels, each cel
256 x 256 px, touching, no gutter. The goat they fit is look-3.png, row 2, cel 1 (seen from the side, facing RIGHT, hooves on pixel row 239): draw
each thing at the exact place and size it would have on her in that cel, and leave out what her neck would hide.
1 A GARLAND: a loose ring of wild thyme and small white and dull-purple hill flowers round the neck and chest, tied by a child's hand.
2 A MOURNING RIBBON: a long, plain black ribbon tied once round the neck, its two ends hanging, a little frayed.
3 AN IRON BELL: a heavy old gate bell of dark iron on a plaited rope, hanging low on her chest, about three times the size of the small bell she
always wears.""", style=PIXEL),
]




def costume(name, title, worn):
    """The Shop's costumes on her: whole sheets, since a cape or a helm cannot be hung on her as the garland is."""
    return dict(
        id=f'costume-{name}', title=title, size='1536 x 1024', clear=True, grown=True, branch='art/duchess-costumes-2',
        refs=f'{DIR}/look-3.png (this very sheet: paint over it, cel for cel), src/art/duchess/duchess_{name}.png (the costume as it is sold today: what it is, not how the goat under it looks)',
        body=f"""The sheet look-3.png again, the same goat in the same 24 poses, WEARING {worn}
THE GRID: exactly look-3.png's: 4 rows of 6 cels, each cel 256 x 256 px, touching, no gutter. In every cel her pose, size, place, face, collar and
bell are look-3.png's, pixel for pixel wherever the costume does not cover her; her hooves stand on pixel row 239. The costume is the same in all 24
cels, sits on her as real cloth or metal would in each pose (row 3 she lies down, row 4 her head goes down to the ground), and no cel's edge cuts it.
Her dignity is kept: it is worn, not dressed up in. In row 4, cels 3 to 6, keep the coat and the dark outline as warm and as bold as in row 2.""",
        style=PIXEL)


COSTUMES = [
    costume('regalia', 'Her costume: the Royal Regalia', 'a deep red velvet cape with an ermine edge, fastened at the neck and lying over her back, and a small old gold crown between her horns.'),
    costume('knight', 'Her costume: the Little Knight', 'a plain steel helm, polished, open at the face, her horns and ears coming out through it, with a short dark red plume.'),
    costume('lantern', 'Her costume: the Lantern', 'a little brass lantern hung on a cord from her near horn, its candle lit, throwing a small warm light on her cheek and neck.'),
]


def wrap(s, w=140):
    """Each line of `s` that runs over is wrapped; short lines are kept."""
    return '\n'.join(l if len(l) <= w + 12 else '\n'.join(textwrap.wrap(l, w, break_on_hyphens=False)) for l in s.split('\n'))


def prompt(i):
    who = '' if i.get('who') is False else (HER + '\n' + (BEAST + '\n' if i.get('beast') else ''))
    if i.get('branch'):
        who = who.replace('no eyelashes, no bow, no medallion, no clothes.', 'no eyelashes, no bow, and nothing on her but what is told next.')
    if who and not i.get('grown') and not i.get('beast'):
        who += 'THAT IS HER FULLY GROWN. In this image she is younger, as told next; everything else about her holds.\n'
    ground = CUTOUT if i['clear'] else 'An opaque picture that fills the whole canvas.'
    return wrap(f"""Repository hpatter9/legends-of-the-fall, branch {i.get('branch', BRANCH)}. Save as {DIR}/{i['id']}.png, exactly {i['size']} px. {ground}
References to open first: {i['refs']}.
{who}{i['body']}
{i['style']}""")


def fenced(i, n, level):
    return f"{'#' * level} {n}. {i['title']} (`{i['id']}.png`, {i['size']})\n\n```text\n{prompt(i)}\n```\n"


HEAD = open('tools/duchess-eidolon/prompts-head.md', encoding='utf-8').read()
note = HEAD + '\n## The prompts\n\n' + '\n'.join(fenced(i, n + 1, 3) for n, i in enumerate(ITEMS + COSTUMES))
open('docs/notes/duchess-eidolon-art-prompts.md', 'w', encoding='utf-8').write(note)

A, B = '<!-- duchess-eidolon -->', '<!-- /duchess-eidolon -->'
p = 'docs/art-needed.md'
s = open(p, encoding='utf-8').read()
# (the seventeen have landed: only the costumes are open)
block = (f"{A}\n### DUCHESS-COSTUMES 2 (`art/duchess-costumes-2`, files under `{DIR}/`; the reasoning in `docs/notes/duchess-eidolon-art-prompts.md`)\n\n"
         + '\n'.join(fenced(i, n + 1, 4) for n, i in enumerate(COSTUMES)) + f'{B}\n')
s, n = re.subn(re.escape(A) + r'.*?' + re.escape(B) + r'\n', lambda _: block, s, flags=re.S)
if not n:
    mark = "### OWNER-LIST D: the Iron Stag, one look (`art/iron-stag`"
    assert s.count(mark) == 1
    s = s.replace(mark, block + '\n' + mark)
open(p, 'w', encoding='utf-8').write(s)
print(len(ITEMS), 'images landed,', len(COSTUMES), 'open')
