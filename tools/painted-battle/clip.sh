#!/bin/bash
# Input folders from capture.mjs, followed by the destination movie.
set -eu
old=${1:?original capture folder}
painted=${2:?new capture folder}
dest=${3:?destination MP4}
work=$(mktemp -d)
fps=30
fonts=/usr/share/fonts/truetype/dejavu
title=$fonts/DejaVuSerif-Bold.ttf
label=$fonts/DejaVuSans-Bold.ttf
segment() {
  scene=$1
  name=$2
  start=$3
  end=$4
  slow=$5
  speed=$6
  part=$7
  # Feed overlay past the trim point so it keeps the last fade-out frame.
  ffmpeg -nostdin -v error -framerate "$fps" -i "$old/$scene-%03d.webp" -framerate "$fps" -i "$painted/$scene-%03d.webp" \
    -filter_complex "
    [0:v]pad=616:600:0:0:color=0x10141c[left];
    [left][1:v]hstack=inputs=2:shortest=1,tpad=stop_mode=clone:stop=2[pair];
    color=0x10141c:s=1216x600:r=$fps[bg];
    [bg][pair]overlay=shortest=1,trim=start_frame=$start:end_frame=$end,setpts=(PTS-STARTPTS)*$slow,fps=$fps,
    pad=1280:812:32:144:color=0x10141c,
    drawtext=fontfile=$title:text='$name':x=(w-tw)/2:y=23:fontsize=48:fontcolor=0xffedcb,
    drawbox=x=32:y=91:w=600:h=2:color=0x5c6e80:t=fill,
    drawbox=x=648:y=91:w=600:h=2:color=0xe5b060:t=fill,
    drawtext=fontfile=$label:text='${BEFORE:-ORIGINAL}':x=332-tw/2:y=108:fontsize=23:fontcolor=0xc8d3df,
    drawtext=fontfile=$label:text='${AFTER:-HAND-PAINTED}':x=948-tw/2:y=108:fontsize=23:fontcolor=0xffcb7c,
    drawtext=fontfile=$label:text='$speed':x=(w-tw)/2:y=766:fontsize=23:fontcolor=0xe9e1d4" \
    -an -c:v libx264 -threads 3 -preset fast -pix_fmt yuv420p -crf 16 "$work/$part.mp4"
  echo "file '$part.mp4'" >> "$work/parts"
}
if [ -n "${RISING:-}${ILLUSIONS:-}${ELEMENTS:-}${FINALE:-}" ]; then
  fps=24
  cast_clip() {
    for dir in "$old" "$painted"; do
      test -s "$dir/$1-047.webp" || { echo "Incomplete cast $1 in $dir" >&2; exit 1; }
    done
    segment "$1" "$2" 0 48 1 'Real time' "$1"
    segment "$1" "$2" 4 46 2 'Replay   /   Half speed' "$1-replay"
  }
  if [ -n "${VARIANTS:-}" ]; then
    for dir in "$old" "$painted"; do
      test -s "$dir/meteor-077.webp" && test -s "$dir/starfall-095.webp" || { echo "Missing sky cast in $dir" >&2; exit 1; }
    done
    segment meteor 'Meteor' 0 78 1 'Real time' meteor
    segment starfall 'Meteor Shower' 0 96 1 'Real time' starfall
    cast_clip renewal 'Renewal'
    cast_clip deepfreeze 'Deep Freeze'
    cast_clip shatter 'Shatter'
    cast_clip thunderclap 'Thunderclap'
  elif [ -n "${FINALE:-}" ]; then
    cast_clip drain 'Drain Life'
    cast_clip charm 'Charm'
    cast_clip snare 'Thorn Snare'
    cast_clip foresight 'Foresight'
    cast_clip haste 'Haste'
    cast_clip rally 'Rally'
    cast_clip warcry 'Battle Cry'
    cast_clip cleanse 'Cleanse'
    cast_clip wolves 'Call the Wolves'
    for dir in "$old" "$painted"; do
      test -s "$dir/storm-167.webp" && test -s "$dir/guardians-263.webp" || { echo "Missing aura in $dir" >&2; exit 1; }
    done
    segment storm 'Call Lightning' 0 168 1 'Real time   /   Six strikes' storm
    segment guardians 'Spirit Guardians' 0 264 1 'Real time   /   Full orbit sequence' guardians
  elif [ -n "${ELEMENTS:-}" ]; then
    cast_clip quake 'Earthquake'
    cast_clip gale 'Gale'
  elif [ -n "${ILLUSIONS:-}" ]; then
    cast_clip blink 'Blink'
    cast_clip mirage 'Mirage   ·   2 decoys'
    cast_clip mirage-three 'Mirage   ·   3 decoys'
  else
    cast_clip resurrect 'Resurrect'
    cast_clip raisedead 'Raise Dead   ·   2 wraiths'
    cast_clip raisedead-three 'Raise Dead   ·   3 wraiths'
  fi
elif [ -n "${WALLS:-}" ]; then
  fps=24
  walls() {
    local scene=$1 titleText=$2 skipped=$3
    for dir in "$old" "$painted"; do
      for suffix in '' '-wide'; do
        test -s "$dir/$scene$suffix-071.webp" || { echo "Missing $scene$suffix in $dir" >&2; exit 1; }
      done
    done
    segment "$scene" "$titleText   ·   3 tiles" 0 72 1 "Real time   /   $skipped seconds skipped" "$scene"
    segment "$scene-wide" "$titleText   ·   5 tiles" 0 72 2 "Half speed   /   $skipped seconds skipped" "$scene-wide"
  }
  walls icewall 'Ice Wall' 4
  walls bonewall 'Bone Wall' 6
elif [ -n "${FIELDS:-}" ]; then
  fps=24
  field() {
    local length=48
    local caption='Real time'
    if [[ $1 != sunbeam && $1 != lance ]]; then
      length=60
      caption='Opening and expiry   /   4 seconds skipped'
    fi
    for dir in "$old" "$painted"; do
      test -s "$dir/$1-0$((length - 1)).webp" || { echo "Missing $1 in $dir" >&2; exit 1; }
    done
    segment "$1" "$2" 0 "$length" 1 "$caption" "$1"
    if [[ $length == 48 ]]; then segment "$1" "$2" 3 45 2 'Replay   /   Half speed' "$1-replay"; fi
  }
  field sunbeam 'Sunbeam'
  field lance 'Light Lance'
  field poison 'Poison Cloud'
  field firewall 'Wall of Fire'
  field shield 'Shield'
  field bulwark 'Bulwark'
elif [ -n "${MAGIC:-}" ]; then
  fps=24
  compare() {
    if [[ -n "${SCENE:-}" && ",$SCENE," != *",$1,"* ]]; then return; fi
    if [ ! -s "$painted/$1-025.webp" ] || [ ! -s "$old/$1-025.webp" ]; then
      echo "Missing capture for $1" >&2
      exit 1
    fi
    segment "$1" "$2" 0 26 1 'Real time' "$1"
    segment "$1" "$2" 2 26 2 'Replay   /   Half speed' "$1-replay"
  }
  compare chain 'Chain Lightning'
  compare frost 'Frost Nova'
  compare heal 'Heal'
  compare hex 'Hex'
  compare smite 'Smite'
  compare venom 'Venom Fang'
  compare fire 'Fire Wizard   ·   Impact'
else
  segment swarm 'Meteor Swarm' 0 83 1 'Real time' 1
  segment swarm 'Meteor Swarm' 14 81 2 'Replay   /   Half speed' 2
  segment cut 'Critical Strike' 0 36 1 'Real time' 3
  segment cut 'Critical Strike' 7 34 4 'Replay   /   Quarter speed' 4
fi
ffmpeg -nostdin -v error -y -f concat -safe 0 -i "$work/parts" -c copy -movflags +faststart "$dest"
