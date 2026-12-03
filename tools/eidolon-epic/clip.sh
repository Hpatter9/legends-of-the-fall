#!/bin/sh
# EIDOLON-EPIC's clips (docs/notes/eidolon-epic.md): the frames `shots.mjs --clip` films, made an H.264 MP4 at 30 frames a second that a
# phone plays (yuv420p, the index at the front).
#   sh tools/eidolon-epic/clip.sh <frames dir> <id> <out.mp4> [crf]
ffmpeg -loglevel error -y -framerate 31.25 -i "$1/$2-clip-%04d.png" -r 30 -c:v libx264 -preset slow -crf "${4:-24}" -pix_fmt yuv420p \
  -profile:v high -level 4.1 -movflags +faststart -an "$3"
