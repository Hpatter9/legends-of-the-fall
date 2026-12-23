#!/bin/sh
# EIDOLON-SHADOW (docs/notes/eidolon-calls.md): one of the attacks told as a film, with its sound, and a sheet of stills, into docs/samples/eidolon-calls/.
#   sh tools/eidolon-shadow/calls.sh nivra a 8.6       sh tools/eidolon-shadow/calls.sh askel long 8.6167 askel-calllong
set -e
cd "$(dirname "$0")/../.."; E=tools/eidolon-shadow; W=$E/work; O=${OUT:-docs/samples/eidolon-calls}; F=${4:-$1call-$2}; mkdir -p $O
for i in 0 1 2 3; do a=$(python3 -c "print(round($3*24*$i/4)/24)"); b=$(python3 -c "print(round($3*24*($i+1)/4)/24)"); node $E/render.mjs --film "$F" --from "$a" --to "$b" --out "$W/$F-$i.mp4" & done; wait
for i in 0 1 2 3; do echo "file '$F-$i.mp4'"; done > "$W/$F.txt"; ffmpeg -v error -y -f concat -safe 0 -i "$W/$F.txt" -c copy "$W/$F-all.mp4"
for p in 1 2; do ffmpeg -v error -y -i "$W/$F-all.mp4" -c:v libx264 -preset slower -b:v "$(python3 -c "print(round(min(3000, 14600/$3)))")k" -maxrate 5000k -bufsize 7000k -g 24 -pass $p -passlogfile "$W/$F-x264" -pix_fmt yuv420p -an "$W/$F-v.mp4"; done
python3 $E/sound.py "$F" "$W/$F-v.mp4" "$O/$1-$2.mp4"
ffmpeg -v error -y -i "$O/$1-$2.mp4" -vf "fps=18/$3,scale=240:-1,tile=6x3" -frames:v 1 -q:v 3 "$O/$1-$2-sheet.jpg"
ls -l $O | awk '{print $5, $9}'; ffprobe -v error -show_entries format=duration:stream=codec_type,nb_frames -of csv "$O/$1-$2.mp4"; python3 $E/flashes.py "$O/$1-$2.mp4"
