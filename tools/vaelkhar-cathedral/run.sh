#!/bin/sh
# a still, small and quick or whole:  sh run.sh 1 [360] [24] [exposure]
cd "$(dirname "$0")"; P=/opt/bvenv/bin/python
for s in $(echo $1 | tr , ' '); do $P board.py $s --w ${2:-360} --spp ${3:-24} 2>&1 | grep -iE "error|line |built|drawn" | grep -v CUEW; $P post.py work/board-$s.exr work/board-$s.png ${4:-1}; done
