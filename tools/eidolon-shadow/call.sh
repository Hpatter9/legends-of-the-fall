#!/bin/sh
# ASKEL-SHADOW-CALL (docs/notes/askel-shadow-call.md): the call's two films, silent, into src/callFilms/: `call` whole and `callshort`, each with its last picture held
# a little past its end, so the page never runs off it while it waits for the strike.          sh tools/eidolon-shadow/call.sh
set -e
cd "$(dirname "$0")/../.."; E=tools/eidolon-shadow; W=$E/work; mkdir -p src/callFilms
one() { # (film, its length, kilobits a second, the file)
  for i in 0 1 2 3; do a=$(python3 -c "print(round($2*24*$i/4)/24)"); b=$(python3 -c "print(round($2*24*($i+1)/4)/24)"); node $E/render.mjs --film "$1" --from "$a" --to "$b" --out "$W/$1-$i.mp4" & done; wait
  for i in 0 1 2 3; do echo "file '$1-$i.mp4'"; done > "$W/$1.txt"; ffmpeg -v error -y -f concat -safe 0 -i "$W/$1.txt" -c copy "$W/$1-all.mp4"
  for p in 1 2; do ffmpeg -v error -y -i "$W/$1-all.mp4" -vf tpad=stop_mode=clone:stop_duration=0.4 -c:v libx264 -preset slower -b:v "$3k" -maxrate 4500k -bufsize 5000k -g 12 -pass $p -passlogfile "$W/$1-x264" -pix_fmt yuv420p -an -movflags +faststart "src/callFilms/$4.mp4"; done
}
one askel-call 4.45 1650 askel
one askel-callshort 1.6 1900 askel-short
ls -l src/callFilms | awk '{print $5, $9}'; python3 $E/flashes.py src/callFilms/*.mp4
