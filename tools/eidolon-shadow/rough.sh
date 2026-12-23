#!/bin/sh
# EIDOLON-SHADOW: a rough cut of a film, small and silent, to judge its pace by.   sh tools/eidolon-shadow/rough.sh voltstorm-engine 8.8 out.mp4
set -e
cd "$(dirname "$0")"; F=$1; W=work; O=$3
for i in 0 1 2 3; do a=$(python3 -c "print(round($2*24*$i/4)/24)"); b=$(python3 -c "print(round($2*24*($i+1)/4)/24)"); node render.mjs --film "$F" --from "$a" --to "$b" --out "$W/$F-$i.mp4" & done; wait
for i in 0 1 2 3; do echo "file '$F-$i.mp4'"; done > "$W/$F.txt"; ffmpeg -v error -y -f concat -safe 0 -i "$W/$F.txt" -c copy "$W/$F-all.mp4"
ffmpeg -v error -y -i "$W/$F-all.mp4" -vf scale=360:-2 -c:v libx264 -preset slow -crf 24 -pix_fmt yuv420p -an -movflags +faststart "$O"
