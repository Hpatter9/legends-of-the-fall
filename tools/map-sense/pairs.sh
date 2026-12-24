#!/bin/sh
# each land's three shapes, before over after:  sh tools/map-sense/pairs.sh <before dir> <after dir> <out dir> land...
B=$1; A=$2; O=$3; shift 3
for l in "$@"; do python3 "$(dirname "$0")/sheet.py" $O/$l.jpg 3 --crop 0,0.115,1,0.62 $B/before-$l-*.png $A/after-$l-*.png; done
