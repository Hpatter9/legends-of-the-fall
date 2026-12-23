#!/bin/sh
# EIDOLON-SHADOW (docs/notes/eidolon-calls-3-aurelan.md): a rough moving cut of one of Aurelan's three new attacks, small, with its sound sketched in, into docs/samples/eidolon-calls-3/.
#   sh tools/eidolon-shadow/calls3.sh a 9.2 1-mane-is-the-sun          (a fourth word, full: the finished film, 720x1280)
set -e
cd "$(dirname "$0")/../.."; E=tools/eidolon-shadow; W=$E/work; O=docs/samples/eidolon-calls-3; F=aurelan3-$1; mkdir -p $O; if [ "$4" = full ]; then Z=720:1280; Q=20; N=$O/aurelan-$3.mp4; else Z=432:768; Q=23; N=$O/aurelan-$3-rough.mp4; fi
for i in 0 1 2 3; do a=$(python3 -c "print(round($2*24*$i/4)/24)"); b=$(python3 -c "print(round($2*24*($i+1)/4)/24)"); node $E/render.mjs --film "$F" --from "$a" --to "$b" --out "$W/$F-$i.mp4" & done; wait
for i in 0 1 2 3; do echo "file '$F-$i.mp4'"; done > "$W/$F.txt"; ffmpeg -v error -y -f concat -safe 0 -i "$W/$F.txt" -c copy "$W/$F-all.mp4"
ffmpeg -v error -y -i "$W/$F-all.mp4" -vf scale=$Z -c:v libx264 -preset slow -crf $Q -pix_fmt yuv420p -an "$W/$F-v.mp4"
python3 $E/sound.py "$F" "$W/$F-v.mp4" "$N"; python3 $E/flashes.py "$N"; ls -l "$N"
