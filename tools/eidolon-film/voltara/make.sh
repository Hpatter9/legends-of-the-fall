#!/bin/sh
# EIDOLON-FILM, Voltara (docs/notes/eidolon-film-voltara.md): renders Voltara's three films and finishes them into docs/samples/eidolon-film/.
#   sh tools/eidolon-film/voltara/make.sh [film ...]     (default: all three; RESUME=1 carries on a render cut short)
# Needs what the shared kit needs (tools/eidolon-film/make.sh): pip install bpy numpy pillow fonttools brotli; ffmpeg; lavapipe and libEGL
# on a machine with no graphics card. SAMPLES=4 and VTILE=2 by default (the fog's froxels at 2 px: at EEVEE's 8 they show as blocks
# behind the lightning). Films given together render side by side (a process each); the contact sheet is this folder's sheet.py (a still a shot).
set -e
cd "$(dirname "$0")/../../.."
export VK_ICD_FILENAMES="${VK_ICD_FILENAMES:-/opt/lavapipe/lvp_icd.json}"
export SAMPLES="${SAMPLES:-4}"
export VTILE="${VTILE:-2}"
FRAMES_DIR=out/eidolon-film/voltara-frames
WORK=out/eidolon-film/voltara
OUT=docs/samples/eidolon-film
mkdir -p "$FRAMES_DIR" "$WORK" "$OUT"
FILMS="${*:-voltara-prologue voltara-trial voltara-binding}"
render() {
  film=$1
  [ -n "$RESUME" ] || rm -rf "$FRAMES_DIR/$film"
  # (in chunks of forty frames a process, each carrying on from the last; a chunk that falls over is simply run again, up to a point)
  tries=0
  while :; do
    set +e
    CHUNK=40 RESUME=1 python3 tools/eidolon-film/voltara/film.py "$film" "$FRAMES_DIR" > "$WORK/$film.log" 2>&1
    code=$?
    set -e
    [ $code -eq 0 ] && break
    tries=$((tries + 1))
    [ $tries -gt 60 ] && { echo "$film: gave up after $tries chunks"; return 1; }
  done
  python3 tools/eidolon-film/voltara/post.py "$film" "$FRAMES_DIR" "$WORK"
  cp "$WORK/$film.mp4" "$OUT/"
  echo "$film: done"
}
for film in $FILMS; do render "$film" & done
wait
python3 tools/eidolon-film/voltara/sheet.py "$WORK" "$OUT" $FILMS
