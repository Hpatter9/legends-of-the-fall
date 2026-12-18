#!/bin/sh
# ARMY-BROKEN-FILMS (docs/notes/army-broken-films.md): renders "an army broken", one short film per army, and finishes each into
# docs/samples/army-broken-films/ (the MP4 and a contact sheet).
#   sh tools/army-broken-films/make.sh [army ...]        (default: all nine; RESUME=1 carries on a render cut short)
# Needs what EIDOLON-FILM needs (tools/eidolon-film/make.sh): pip install bpy numpy pillow fonttools brotli; ffmpeg; on a machine with no
# graphics card the software Vulkan driver lavapipe. SAMPLES=4 by default.
set -e
cd "$(dirname "$0")/../.."
export VK_ICD_FILENAMES="${VK_ICD_FILENAMES:-/opt/lavapipe/lvp_icd.json}"
export SAMPLES="${SAMPLES:-4}"
WORK=out/army-broken-films
FRAMES_DIR=$WORK/frames
OUT=docs/samples/army-broken-films
mkdir -p "$FRAMES_DIR" "$OUT"
ARMIES="${*:-orcs undead beasts wildwood labyrinth ogres infernal yokai golems}"
for army in $ARMIES; do
  start=$(date +%s)
  [ -n "$RESUME" ] || rm -rf "$FRAMES_DIR/$army"
  # (in chunks of sixty frames a process, each carrying on from the last: the software driver gives way after a hundred or so)
  tries=0
  while :; do
    set +e
    CHUNK=60 RESUME=1 python3 tools/army-broken-films/film.py "$army" "$FRAMES_DIR"
    code=$?
    set -e
    [ $code -eq 0 ] && break
    tries=$((tries + 1))
    [ $tries -gt 20 ] && { echo "$army: gave up after $tries chunks"; exit 1; }
  done
  rendered=$(date +%s)
  python3 tools/army-broken-films/post.py "$army" "$FRAMES_DIR" "$WORK"
  cp "$WORK/army-broken-$army.mp4" "$OUT/"
  python3 tools/eidolon-film/sheet.py "$WORK" "$OUT" "army-broken-$army"
  echo "$army: rendered in $((rendered - start)) s, finished in $(( $(date +%s) - rendered )) s"
done
