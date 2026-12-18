#!/bin/sh
# INTRO-FILM (docs/notes/intro-film.md): renders the intro and finishes it into docs/samples/intro-film/.
#   sh tools/intro-film/make.sh                    the 720 x 1280 film (RESUME=1 carries on a render cut short)
#   W=1080 H=1920 TAG=intro-1080 sh tools/intro-film/make.sh      the store cut
#   SPLIT_A=plea,ravens SPLIT_B=beats RESUME=1 ...  another split of the shots between the two renders (to re-render a few shots)
# Two renders run side by side, each on half the shots (the software driver uses under two of the four cores), each in chunks of sixty
# frames a process (the driver gives way after a hundred or so), carrying on from the last frame on disk. Needs what
# tools/eidolon-film/make.sh needs: pip install bpy numpy pillow fonttools brotli; ffmpeg; lavapipe; npm install (the game's fonts).
set -e
cd "$(dirname "$0")/../.."
export VK_ICD_FILENAMES="${VK_ICD_FILENAMES:-/opt/lavapipe/lvp_icd.json}"
export SAMPLES="${SAMPLES:-4}"
# (the volumes on their fine grid: crisp flame and smoke, docs/notes/intro-film-v2.md)
export VTILE="${VTILE:-2}"
TAG="${TAG:-intro}"
FRAMES_DIR="out/intro-film/frames-$TAG"
OUT=docs/samples/intro-film
mkdir -p "$FRAMES_DIR" "$OUT"
start=$(date +%s)
[ -n "$RESUME" ] || rm -rf "$FRAMES_DIR/intro"

worker() {
  tries=0
  while :; do
    set +e
    SHOTS="$1" CHUNK=60 RESUME=1 python3 tools/intro-film/film.py intro "$FRAMES_DIR" > "out/intro-film/$TAG-$2.log" 2>&1
    code=$?
    set -e
    [ $code -eq 0 ] && break
    tries=$((tries + 1))
    [ $tries -gt 60 ] && { echo "worker $2: gave up after $tries chunks"; return 1; }
  done
}

worker "${SPLIT_A:-siege,table,lichKing,demonLord,orcWarlord,plea}" a &
worker "${SPLIT_B:-ravens,heroes,beats,title}" b &
wait
rendered=$(date +%s)
# (finished by the Eidolon films' own post.py, with this film's script and only the MP4)
FILM_SCRIPT=tools/intro-film/script.py ENCODINGS=mp4 python3 tools/eidolon-film/post.py intro "$FRAMES_DIR" out/intro-film "$TAG"
cp "out/intro-film/$TAG.mp4" "$OUT/"
echo "$TAG: rendered in $((rendered - start)) s, finished in $(( $(date +%s) - rendered )) s"
python3 tools/intro-film/sheet.py out/intro-film "$OUT" "$TAG"
