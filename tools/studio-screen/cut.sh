#!/usr/bin/env bash
# STUDIO-SCREEN (docs/notes/studio-screen.md): cuts the owner's studio film for a phone: its first 4.5 seconds (the smoke, then the eyes), stood in the
# middle of a taller picture so the name keeps a margin at both sides on any upright phone. What is round it is made from its own edge.
# The sound is brought to the films' level (-24 LUFS, src/filmGainRules.ts) and fades with the end. Run from the repo's root; needs ffmpeg.
set -euo pipefail
IN=art-source/studio/studio-pixel.mp4
OUT=src/art/studio
T=4.5
W=800 H=1864 X=40 Y=292
# (round the film: mirrored at the sides, so the smoke runs on; but beside the name its edge is only drawn out, or the letters would be mirrored too)
SIDES="fillborders=left=$X:right=$X:mode"
FILL="[0:v]pad=$W:$((H - 2 * Y)):$X:0,split=2[a][b];[a]$SIDES=mirror[mir];[b]$SIDES=smear,crop=$W:190:0:820[name];[mir][name]overlay=0:820"
# (above and below: the film's own dark, its outer rows faded into it)
BACK=0x0c171d
MASK="color=white:s=${W}x$((H - 2 * Y)):r=24:d=$T,format=gray,geq=lum='255*min(1,min(Y,H-1-Y)/130)'[m]"
ffmpeg -v error -y -t $T -i $IN -filter_complex \
  "$FILL[wide];$MASK;[wide][m]alphamerge[fg];color=$BACK:s=${W}x$H:r=24:d=$T[bg];[bg][fg]overlay=0:$Y:shortest=1,format=yuv420p[v];[0:a]volume=-5.5dB,afade=t=out:st=3.7:d=0.8[s]" \
  -map '[v]' -map '[s]' -t $T -c:v libx264 -profile:v high -preset slow -crf 24 -c:a aac -b:a 96k -movflags +faststart -map_metadata -1 $OUT/studio.mp4
# (the still: the first picture, up at once while the film is fetched, and alone where the phone asks for less motion)
ffmpeg -v error -y -i $OUT/studio.mp4 -frames:v 1 -c:v libwebp -quality 82 $OUT/studio.webp
