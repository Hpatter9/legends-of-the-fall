#!/bin/sh
# WITCH-SHADOW (docs/samples/witch-shadow/README.md): renders the sample into docs/samples/witch-shadow/.   sh tools/witch-shadow/make.sh
# The page and its glass are here; the puppets' joints, the frame stepper and the sheet are the intro's (tools/intro-shadow/).
set -e
cd "$(dirname "$0")/../.."
W=tools/witch-shadow/work; OUT=docs/samples/witch-shadow; K=tools/intro-shadow
mkdir -p "$W" "$OUT"
python3 tools/witch-shadow/prep.py
node $K/render.mjs --film witch-shadow --from 0 --to 9.4 --out "$W/a.mp4" > "$W/a.log" 2>&1 &
node $K/render.mjs --film witch-shadow --from 9.4 --to 18.8 --out "$W/b.mp4" > "$W/b.log" 2>&1 &
node $K/render.mjs --film witch-shadow --from 18.8 --to 27.6 --out "$W/c.mp4" > "$W/c.log" 2>&1 &
wait
printf "file 'a.mp4'\nfile 'b.mp4'\nfile 'c.mp4'\n" > "$W/parts.txt"
ffmpeg -v error -y -f concat -safe 0 -i "$W/parts.txt" -c copy "$W/video.mp4"
for p in 1 2; do ffmpeg -v error -y -i "$W/video.mp4" -c:v libx264 -preset slower -b:v 1500k -pass $p -passlogfile "$W/x264" -pix_fmt yuv420p -an -f mp4 "$W/small.mp4"; done
python3 tools/witch-shadow/sound.py "$W/small.mp4" "$OUT/witch-shadow.mp4"
python3 $K/sheet.py "$OUT/witch-shadow.mp4" "$OUT/witch-shadow-sheet.jpg" 4 12
ls -la "$OUT"
