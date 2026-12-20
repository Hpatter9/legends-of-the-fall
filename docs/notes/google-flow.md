# GOOGLE-FLOW: how the owner makes generated video

The owner makes generated anime clips in Google Flow (the web app), not through the free Hugging Face Space. Write every
Flow prompt to fit how it works:

- **Lengths:** one clip is 3 to 15 seconds with Omni 1.2 Flash (the length is picked exactly), or 8 seconds with Veo 3.1 Lite.
- **Say the length:** a prompt that doesn't state its length comes out at 4 s or less. Every prompt starts with its
  length ("A 15-second clip"), times each beat ("0-3 s: ..."), and the owner sets the length picker to match.
- **Extend:** a clip can be extended by 3 to 10 seconds at a time while the source is under 30 seconds, so a longer
  sequence (up to about 30 s and a little over) can be built as one continuous shot. Clips can be trimmed inline.
- **Input:** Flow takes text, images and videos only, never documents: give prompts as text to paste and references as
  separate image files. Frames to Video starts from a picture; Ingredients to Video takes up to three reference images.
- **Upright:** the owner wants every clip upright (9:16). Say so in the prompt and remind them to set the aspect ratio.
- **Style:** the owner wants proper 2D anime animation and action (cel shading, ink lines, speed lines, impact frames,
  smears, held poses). Prompts say so plainly and rule out 3D, CGI and realism; "more anime" is the fix when it drifts.
- **Words and music:** leave captions, titles and music out of the clips; the director adds the game's own in the cut.

See the Flow app's changelog ("Pick exact video lengths and trim clips inline", "Extend videos") and Google's help
article "Create videos in Google Flow".
