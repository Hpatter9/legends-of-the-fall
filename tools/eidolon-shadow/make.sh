#!/bin/sh
# EIDOLON-SHADOW (docs/notes/eidolon-shadow.md): renders films into src/films/, no larger than KB kilobytes each, with a contact sheet each.
#   sh tools/eidolon-shadow/make.sh askel-prologue:2650 askel-part:2700 ...
# Four renders side by side (one a core), each a quarter of a film.
set -e
cd "$(dirname "$0")/../.."
E=tools/eidolon-shadow; W=$E/work; S=docs/samples/eidolon-shadow; mkdir -p "$S"
[ -f "$W/askel-head.png" ] || python3 $E/prep.py
[ -f "$W/voltara.png" ] || python3 $E/prep_storm.py
[ -f "$W/lion.png" ] || python3 $E/prep_dawn.py
[ -f "$W/dragon.png" ] || python3 $E/prep_night.py
for job in "$@"; do
  f=${job%%:*}; kb=${job##*:}; D=$(python3 -c "import re;print(re.search(r\"'$f': \(([\d.]+)\", ''.join(open(p).read() for p in __import__('glob').glob('$E/sound*.py'))).group(1))")
  for i in 0 1 2 3; do
    a=$(python3 -c "print(round($D*24*$i/4)/24)"); b=$(python3 -c "print(round($D*24*($i+1)/4)/24)")
    node $E/render.mjs --film "$f" --from "$a" --to "$b" --out "$W/$f-$i.mp4" & eval "p$i=$!"
  done
  wait $p0; wait $p1; wait $p2; wait $p3
  for i in 0 1 2 3; do echo "file '$f-$i.mp4'"; done > "$W/$f.txt"
  ffmpeg -v error -y -f concat -safe 0 -i "$W/$f.txt" -c copy "$W/$f-all.mp4"
  rate=$(python3 -c "print(min(1500, int(($kb*8.0)/$D - 118)))")
  for p in 1 2; do ffmpeg -v error -y -i "$W/$f-all.mp4" -c:v libx264 -preset slower -b:v ${rate}k -maxrate 4000k -bufsize 6000k -pass $p -passlogfile "$W/$f-x264" -pix_fmt yuv420p -an -f mp4 "$W/$f-small.mp4"; done
  python3 $E/sound.py "$f" "$W/$f-small.mp4" "src/films/$f.mp4"
  ffmpeg -v error -y -i "src/films/$f.mp4" -vf "fps=2,scale=240:-1,tile=8x5:padding=4" -frames:v 1 -q:v 3 "$S/$f-sheet.jpg"
  ls -la "src/films/$f.mp4" | awk '{print $5, $9}'
done
