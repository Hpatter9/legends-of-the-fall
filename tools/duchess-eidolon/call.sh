#!/bin/sh
# DUCHESS-EIDOLON: her call's two films (tools/shadow-play/films/call-duchess and -short, drawn first by `make.py film`), silent, into src/callFilms/, each with its last
# picture held a little past its end (as tools/eidolon-shadow/call.sh does the others).          sh tools/duchess-eidolon/call.sh
set -e
cd "$(dirname "$0")/../.."
one() { # (film, kilobits a second, the file)
  W=tools/shadow-play/films/$1/work
  for p in 1 2; do ffmpeg -v error -y -i "$W/video.mp4" -vf tpad=stop_mode=clone:stop_duration=0.4 -c:v libx264 -preset slower -b:v "$2k" -maxrate 4500k -bufsize 5000k -g 12 -pass $p -passlogfile "$W/x264g" -pix_fmt yuv420p -an -movflags +faststart "src/callFilms/$3.mp4"; done
}
one call-duchess 1500 duchess
one call-duchess-short 2200 duchess-short
ls -l src/callFilms | awk '{print $5, $9}'; python3 tools/eidolon-shadow/flashes.py src/callFilms/duchess*.mp4
