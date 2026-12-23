#!/bin/sh
# EIDOLON-CALLS 3 (docs/notes/eidolon-calls-3.md): Gorm's new films whole, with their sound and a sheet of stills, into docs/samples/eidolon-calls-3/.
#   sh tools/eidolon-shadow/gorm3.sh rise 1-rises 8.95        PACK=1 sh ... : only pack and mix what is already drawn        PARTS="2 3" sh ... : draw only those quarters again
set -e
cd "$(dirname "$0")/../.."; E=tools/eidolon-shadow; W=$E/work; O=docs/samples/eidolon-calls-3; F=gormnew-$1; N=gorm-$2; mkdir -p $O
[ -n "$PACK" ] || { for i in ${PARTS:-0 1 2 3}; do a=$(python3 -c "print(round($3*24*$i/4)/24)"); b=$(python3 -c "print(round($3*24*($i+1)/4)/24)"); node $E/render.mjs --film "$F" --from "$a" --to "$b" --out "$W/$F-$i.mp4" & done; wait; }
for i in 0 1 2 3; do echo "file '$F-$i.mp4'"; done > "$W/$F.txt"; ffmpeg -v error -y -f concat -safe 0 -i "$W/$F.txt" -c copy "$W/$F-all.mp4"
for p in 1 2; do ffmpeg -v error -y -i "$W/$F-all.mp4" -c:v libx264 -preset slower -b:v 3000k -maxrate 6000k -bufsize 8000k -g 24 -pass $p -passlogfile "$W/$F-x264" -pix_fmt yuv420p -an "$W/$F-v.mp4"; done
python3 $E/sound.py "$F" "$W/$F-v.mp4" "$O/$N.mp4"
ffmpeg -v error -y -i "$O/$N.mp4" -vf "fps=24/$3,scale=240:-1,tile=8x3" -frames:v 1 -q:v 3 "$O/$N-sheet.jpg"
ffprobe -v error -show_entries format=duration,size:stream=codec_type,width,height,nb_frames -of csv "$O/$N.mp4"; python3 $E/flashes.py "$O/$N.mp4"
