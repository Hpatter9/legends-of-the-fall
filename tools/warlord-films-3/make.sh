#!/bin/sh
# WARLORD-FILMS-3 (docs/notes/warlord-films-3.md): renders the three warlords' arrivals and finishes them into
# docs/samples/warlord-films-3/.
#   sh tools/warlord-films-3/make.sh [film ...]     (default: all three; RESUME=1 carries on a render cut short)
# As EIDOLON-FILM's make.sh (its needs: pip install bpy numpy pillow fonttools brotli; ffmpeg; lavapipe and libEGL on a machine with no
# graphics card), with a finer volume grid (VTILE=4: the mist's light read as a chequer at 8).
set -e
cd "$(dirname "$0")/../.."
export VK_ICD_FILENAMES="${VK_ICD_FILENAMES:-/opt/lavapipe/lvp_icd.json}"
export SAMPLES="${SAMPLES:-4}"
export VTILE="${VTILE:-4}"
FRAMES_DIR=out/warlord-films-3/frames
OUT=docs/samples/warlord-films-3
mkdir -p "$FRAMES_DIR" "$OUT"
FILMS="${*:-infernal-warlord yokai-warlord golems-warlord}"
for film in $FILMS; do
  start=$(date +%s)
  [ -n "$RESUME" ] || rm -rf "${FRAMES_DIR:?}/$film"
  tries=0
  while :; do
    set +e
    CHUNK=60 RESUME=1 python3 tools/warlord-films-3/film.py "$film" "$FRAMES_DIR"
    code=$?
    set -e
    [ $code -eq 0 ] && break
    tries=$((tries + 1))
    [ $tries -gt 40 ] && { echo "$film: gave up after $tries chunks"; exit 1; }
  done
  rendered=$(date +%s)
  python3 tools/warlord-films-3/post.py "$film" "$FRAMES_DIR" out/warlord-films-3
  cp "out/warlord-films-3/$film.mp4" "$OUT/"
  echo "$film: rendered in $((rendered - start)) s, finished in $(( $(date +%s) - rendered )) s"
done
python3 tools/eidolon-film/sheet.py out/warlord-films-3 "$OUT" $FILMS
