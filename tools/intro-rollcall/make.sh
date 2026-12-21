#!/bin/sh
# INTRO-ROLLCALL: the whole film from nothing (run from the repo's root, after `npm install` and `pip install opencv-python-headless`).
set -e
python3 tools/intro-rollcall/prep.py
node tools/intro-rollcall/music.mjs out/intro-rollcall/music.wav
node tools/intro-rollcall/render.mjs
node tools/intro-rollcall/sound.mjs --crf 24 --out out/intro-rollcall/rollcall-2.mp4
python3 tools/intro-rollcall/sheet.py out/intro-rollcall/frames out/intro-rollcall/sheet.jpg --step 3 --cols 19 --w 110
