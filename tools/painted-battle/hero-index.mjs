// Make a seek guide from real contact frames. Also check shot counts and the final pose.
import sharp from 'sharp';
import { existsSync, readFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { casts } from './hero-casts.mjs';

const root=process.argv[2]??'out',dest=process.argv[3]??'docs/samples/painted-heroes';
const list=JSON.parse(readFileSync(join(root,'heroes-before/roster.json'),'utf8'));
const plans=casts();
const columns=7, width=240, height=256, w=width*columns, h=height*Math.ceil(list.length/columns)+98;
const parts=[],labels=[];
const timestamp=frames=>String(Math.floor(frames/1080))+':'+String(Math.floor(frames/18)%60).padStart(2,'0');
let frame=0;
for (const [i,{k,name,title}] of list.entries()){
  const x=i%columns*width, y=98+Math.floor(i/columns)*height;
  const at=timestamp(frame);
  const count=plans[k].frames;
  for(const side of ['before','new'])for(const [type,len] of [['heroes',72],['action',count]]){
    for(let j=0;j<len;j++){
      const file=join(root,type+'-'+side,k+'-'+String(j).padStart(3,'0')+'.jpg');
      if(!existsSync(file)) throw Error('Missing '+file);
    }
  }
  for(const size of ['360','393','412','393-still']){
    if(!existsSync(join(root,'heroes-new',k+'-phone-'+size+'.jpg'))) throw Error('Missing '+k+' portrait '+size);
  }
  const pick = k==='wizard'?22:k==='arcBlade'||k==='samurai'?24:26;
  const scene=sharp(join(root,'heroes-new',k+'-0'+pick+'.jpg'));
  if(k==='wizard')scene.extract({left:119,top:175,width:226,height:226});
  parts.push({input:await scene.resize(226,185,{fit:'cover',position:'centre'}).png().toBuffer(),left:x+7,top:y});
  labels.push(`<text x="${x+9}" y="${y+211}" fill="#ffcd8b" font-size="16" font-weight="bold">${at}</text>
    <text x="${x+57}" y="${y+211}" font-size="${name.length>16?14:16}" font-weight="bold">${name}</text>
    <text x="${x+9}" y="${y+233}" font-size="14" fill="#bccad7">${title}</text>`);
  frame+=72+count;
}
const text=Buffer.from(`<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">
  <g fill="#fff3df" font-family="DejaVu Sans">
    <text x="12" y="44" font-family="DejaVu Serif" font-weight="bold" font-size="36">Hero ultimates</text>
    <text x="12" y="75" font-size="18" fill="#bccad7">Choose a hero and jump to the time in gold for the side-by-side comparison.</text>
    <text x="${w-13}" y="48" text-anchor="end" font-size="22" font-weight="bold" fill="#ffcd8b">${list.length} HEROES    /    ${timestamp(frame+9)}</text>
    ${labels.join('')}
  </g></svg>`);
mkdirSync(dest,{recursive:true});
await sharp({create:{width:w,height:h,channels:3,background:'#10141c'}})
  .composite([...parts,{input:text}]).webp({quality:93}).toFile(join(dest,'index.webp'));
console.log(list.length,'chapters',frame,'frames',timestamp(frame+9));
