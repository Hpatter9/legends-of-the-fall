# ANIME-PILOT: an army's introduction from a painting

What was made: a 6.6 s army introduction for the Lich King, `docs/samples/anime-pilot/army-intro.mp4`
(720x1280, 24 fps, H.264 with faststart, AAC audio), plus its contact sheet `army-intro-sheet.jpg`. Both are on this
branch only (review samples). The owner narrowed the plan to this one short film, so the intro's other six frames are
still waiting.

- **Clip:** one image-to-video clip from `start/2-lichKing.png`, made on the free Wan 2.2 image-to-video Hugging Face
  Space (ZeroGPU), 5 s long: 81 frames at 16 fps, 480x832 (`clips/2-lichKing.mp4`). It was made with
  `python3 tools/anime-pilot/gen.py 2-lichKing "<prompt>" 5`.
- **Prompt:** "anime film style, cinematic, the Lich King stands in a moonlit graveyard, his robes and frost swirling,
  blue soulfire flares on his staff, his eyes ignite, ghostly spirits rise from the graves around him, skeletal hands
  claw up from the earth, mist rolls in, slow camera push in to his face; his design, clothes and face unchanged".
  The negative prompt and the other settings are in `gen.py`: 6 steps, guidance 1 and 1.
- **Seed:** 1982842371, chosen at random by the Space. The first take was kept. Its face, crown, robes and staff hold
  true, with no melting and no extra limbs. Skeletal hands rise in the foreground, and at about 4.1 s the model cuts
  itself from the full figure to a close-up of the face. It reads as an edit, so I didn't retry.
- **Time and quota:** the clip took 62 s from call to file, so it used roughly a minute of the account's daily ZeroGPU
  allowance (well under a tenth of a free account's daily time).
- **Assembly** (ffmpeg): the clip was scaled to fill 720x1280, taken to 24 fps, and its last frame held for 1.5 s. A dark
  gradient rises at the foot from 3.9 s. Over it, "THE LICH KING" fades in at 4.2 s (Liberation Serif Bold), and
  "The dead march on the Last Keep" fades in at 4.7 s (Liberation Serif Italic). The audio is `src/films/intro.mp4`
  from 9 s to 15.6 s, faded in over 0.8 s and out over 1.3 s.

**The token, a fix to `gen.py`:** the Gradio client moves a token passed to it into an `x-hf-authorization` header.
The proxy fills only `Authorization`, so the Space saw the stand-in token, treated the call as anonymous and refused it
("exceeded your ZeroGPU runs limit"). The script now sends the stand-in in `Authorization`, where the proxy replaces it
with the owner's token. A fourth argument sets a fixed seed for a retry.
