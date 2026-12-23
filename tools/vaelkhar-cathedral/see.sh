#!/bin/sh
# sh see.sh 1,2,3 out.png [w]: stills side by side
cd "$(dirname "$0")"; python3 -c "
from PIL import Image
import sys
n='$1'.split(','); w=int('${3:-500}'); h=w*16//9; o=Image.new('RGB',(w*min(3,len(n)),h*((len(n)+2)//3)))
for i,k in enumerate(n): o.paste(Image.open(f'work/board-{k}.png').resize((w,h)),(i%3*w,i//3*h))
o.save('$2')"
