# The shadow-play kit, for whoever draws with it next

The kit is `tools/shadow-play/`: its [README](../../tools/shadow-play/README.md) has every command, rule, lesson and the table of looks taken. This note is
the short of it for someone who wants the look somewhere else, live in the painted scenes' player for one. Everything here is plain canvas and WebGL2, no library.

## The picture, back to front

One WebGL pass draws the **glass** (`GLASS` in `glass.js`), a second lays the **planes** and the **air** over it (`AIR`), a third treats the whole as a page
and lays the words (`PAGE`). The planes are ordinary 2D canvases holding black paper with a clear ground, so a scene is drawn with `drawImage` and paths:

| Plane | What goes on it | How it comes out |
| --- | --- | --- |
| `far` | hills, distant figures | its paper takes `uFarTint`, a dark shade of the glass's own colour, never black: this is the haze |
| `behind`, `mid` | the actors, the ground | black |
| `clear` | ice, water, ghosts (green is how thick) | the glass, tinted and bent |
| `nearRaw` | grass, a branch, before the lens | black, out of focus by what the scene returns |
| `glow` | eyes, fires, lamps | added light |

## How a puppet is cut from a painting

1. Take the painting's **alpha alone** (`paper` in `make.py`): blur it 2 to 3 px at 1024 px, pull it hard to black or clear with one soft pixel of edge. The blur is
   what turns a painting's fringe into something cut with a knife. No colour of the painting is used.
2. **Joint it** (`buildRig` in `puppet.js`): a part is a polygon in the painting's pixels and a pivot. The polygon is cut out of the body into a canvas of its own;
   `r` leaves a disc of black at the joint on both, so nothing opens as it turns; `patch` puts black back into the body where a hole would show.
   Three or four parts are enough: the head, the arm that acts, its weapon with it, the cloak.
3. **Cloth** (`keep: true, wave`) is the same part drawn in strips a few pixels high, each pushed sideways by a wave that grows with its distance from the pivot.
4. `drawPuppet(ctx, rig, { x, y, scale, rot, sy, parts: { head: { rot, dx, dy } } }, t)`. The point `foot` stands at x, y. It hands back each part's matrix, and
   `at(m.head, [x, y])` finds a point of it on the screen: that is where the eye's light goes.
5. A battle sheet's row is a **walk** (`strips` in film.json, `drawFrame`): the same cut, frame by frame.
6. The **lit windows** of a painting of a building can be taken alone (`lights` in film.json) and laid on `glow`.
   A figure can be **pierced** the same way (`pierced` in film.json): what shines in its sheet, the gold, the ermine, a blade, is cut through the paper and lit from
   behind, so a dark figure seen close is somebody. Draw it on `glow` in the very pose of the paper one (`films/the-ending`, the rulers).

A live player can cut its paper once, as a painting is decoded, on a canvas: `filter: blur`, then the alpha's curve. The joints are data (`cast.js` in
each film's folder has a rig for every warlord, `films/the-ending/film.js` one arm for every ruler).

## The glass

One shader: a pattern of panes (`uPat`: 0 shards, 1 diamonds, 2 courses, 3 scales, 4 hexagons, 5 a web round a point, 6 a maze), each pane taking one colour from
the land's painting, very blurred (`uTexA`, `uTexB`), mixed with four colours of the scene's own (`uPal0` to `uPal3`, by `uPalMix`), under a light
(`uLight`, its reach `uLightR`, its strength `uLightI`), with lead between. `films/swatches` shows all of them by number. A live player at a phone's pixels does not
need the shader every frame: a land's glass can be drawn once and only its light moved over it.

What costs most, in order: the pane search a pixel (patterns 0 and 6), the air's shafts, large blurs on 2D canvases. None of it has been timed on a phone: here it is
drawn slowly, a frame at a time, on a computer.

## What makes a shot read

- **One black shape against the brightest glass.** Put the light behind the head or the hand that acts. If two black things overlap, one of them moves to `far`.
- **Let light through the body**: between the arm and the side, the weapon and the arm. A figure with no gap in it is a lump until it moves.
- **A profile, or a horn, a staff, a crown.** A painting that looks straight at us has no face as a shadow: only its eye's light and its outline.
- **The eye is a point of light**, small. Too large, and it is a lamp.
- **Weight**: a little back before the blow, past the mark, and settle (`back`, `jolt`). Cloth arrives late. The shake goes to what lands, not to what swings.
- **Something always moves**: breath in the shoulders, the light's flicker, the weather. A held painting looks like a fault within a second.
- **Change the scene inside the picture** (a gust, a cloak, a flash), never with a bare cut.
- A phone of 412 by 915 shows the middle 576 px of 720: faces, hands and words inside the middle 550.
- Words at the foot, 42 px at 720 wide, on black: darken the ground under them if the glass comes down that far.
