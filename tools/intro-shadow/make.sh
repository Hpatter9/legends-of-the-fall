#!/bin/sh
# INTRO-SHADOW (docs/notes/intro-shadow.md): renders the game's intro and finishes it into src/films/intro.mp4, with its contact sheet in
# docs/samples/intro-shadow/ (a review sample, never on main).
#   sh tools/intro-shadow/make.sh            the whole film
# Needs: npm install (the game's fonts), the installed Chromium with Playwright, ffmpeg, python3 with Pillow.
# The frames are drawn by the software GL driver, about a second each, so two renders run side by side on half the film each.
set -e
cd "$(dirname "$0")/../.."
W=tools/intro-shadow/work
OUT=docs/samples/intro-shadow
mkdir -p "$W" "$OUT"
python3 tools/intro-shadow/prep.py > /dev/null
node tools/shadow-play/render.mjs tools/intro-shadow --from 0 --to 18.2 --out "$W/a.mp4" > "$W/a.log" 2>&1 &
node tools/shadow-play/render.mjs tools/intro-shadow --from 18.2 --to 36.5 --out "$W/b.mp4" > "$W/b.log" 2>&1 &
wait
printf "file 'a.mp4'\nfile 'b.mp4'\n" > "$W/parts.txt"
ffmpeg -v error -y -f concat -safe 0 -i "$W/parts.txt" -c copy "$W/video.mp4"
# (the delivery encode: H.264 yuv420p about 6.2 MB with its sound, two passes so the glass keeps its edges and the dark keeps its steps)
ffmpeg -v error -y -i "$W/video.mp4" -c:v libx264 -preset slower -b:v 1225k -pass 1 -passlogfile "$W/x264" -pix_fmt yuv420p -an -f mp4 /dev/null
ffmpeg -v error -y -i "$W/video.mp4" -c:v libx264 -preset slower -b:v 1225k -pass 2 -passlogfile "$W/x264" -pix_fmt yuv420p -an "$W/video-small.mp4"
python3 tools/intro-shadow/sound.py "$W/video-small.mp4" src/films/intro.mp4
ffmpeg -v error -y -i src/films/intro.mp4 -vf "fps=4,scale=180:-1,tile=12x13" -frames:v 1 -q:v 3 "$OUT/intro-shadow-sheet.jpg"
ls -la src/films/intro.mp4
