// node tools/painted-battle/hero-film.mjs out ../Hero-Ultimates.mp4
// Each chapter includes the wind-up close-up, the cast on its native clock and the contact close-up.
// Keep the A/B pair on the same camera. Frame numbers are exact, including the last fade.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import sharp from 'sharp';
import { casts } from './hero-casts.mjs';

const root=resolve(process.argv[2]??'out'),dest=resolve(process.argv[3]??'Hero-Ultimates.mp4');
const dir=mkdtempSync(join(tmpdir(),'ultimates-'));
const list=JSON.parse(readFileSync(join(root,'heroes-before/roster.json'),'utf8'));
const plans=casts();
const fps=18;
const clock=n=>{
  const c=Math.round(n*100/fps);
  return [Math.floor(c/360000),String(Math.floor(c/6000)%60).padStart(2,'0'),String(Math.floor(c/100)%60).padStart(2,'0')].join(':')+'.'+String(c%100).padStart(2,'0');
};
let n=0;
const chapters=[';FFMETADATA1','title=Hero ultimates | Before and after'];
const script=[`[Script Info]
ScriptType: v4.00+
PlayResX: 1000
PlayResY: 644
WrapStyle: 2
[V4+ Styles]
Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding
Style: Title,DejaVu Serif,39,&H00DEF2FF,&H00000000,&H00000000,&H00000000,-1,0,0,0,100,100,0,0,1,0,0,5,0,0,0,1
Style: Label,DejaVu Sans,21,&H00CCD2D9,&H00000000,&H00000000,&H00000000,-1,0,0,0,100,100,1,0,1,0,0,5,0,0,0,1
[Events]
Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text`];
const cue=(from,to,x,y,title,style='Label',gold=false)=>{
  script.push(`Dialogue: 0,${clock(from)},${clock(to)},${style},,0,0,0,,{\\pos(${x},${y})${gold?'\\c&H88CEFF&':''}}${title}`);
};
for(const [i,h] of list.entries()){
  const { k,name,title }=h;
  if(process.env.SCENE&&!process.env.SCENE.split(',').includes(k))continue;
  const start=n;
  const parts=[['heroes',0,20,'Wind-up'],['action',0,plans[k].frames,'Showcase'],['heroes',20,72,'Impact and fade']];
  for(const [part,first,end,label] of parts){
    cue(n,n+end-first,500,614,label.toUpperCase());
    for(let j=first;j<end;j++,n++){
      for(const side of ['before','new']){
        const src=join(root,part+'-'+side,k+'-'+String(j).padStart(3,'0')+'.jpg');
        if(!existsSync(src))throw Error('Missing '+src);
        const file=join(dir,side+'-'+String(n).padStart(5,'0')+'.jpg');
        // Both versions already use the painted fireball. The old Blender page allowed
        // for an unused sky of 500 px. Enlarge both close-ups equally around the two actors.
        if(k==='wizard'&&part==='heroes'){
          await sharp(src).extract({left:119,top:175,width:226,height:226}).resize(464).jpeg({quality:96}).toFile(file);
        } else symlinkSync(src,file);
      }
    }
  }
  cue(start,n,500,26,name.toUpperCase(),'Label',true);
  cue(start,n,500,65,title,'Title');
  cue(start,n,69,26,String(i+1).padStart(2,'0')+' / '+list.length);
  chapters.push('[CHAPTER]','TIMEBASE=1/'+fps,'START='+start,'END='+n,'title='+name+' — '+title);
  console.log(clock(start),name,title);
}
cue(0,n,260,103,'BEFORE');
cue(0,n,740,103,'HAND-PAINTED','Label',true);
writeFileSync(join(dir,'titles.ass'),script.join('\n')+'\n');
writeFileSync(join(dir,'chapters'),chapters.join('\n')+'\n');
const input=side=>['-threads','1','-framerate',String(fps),'-i',side+'-%05d.jpg'];
const filter='[0:v]pad=480:464:0:0:color=0x10141c[left];[left][1:v]hstack=inputs=2,pad=1000:644:28:122:color=0x10141c,'+
  'drawbox=x=28:y=118:w=464:h=2:color=0x687989:t=fill,drawbox=x=508:y=118:w=464:h=2:color=0xf9c56b:t=fill,ass=titles.ass';
execFileSync('ffmpeg',['-nostdin','-v','error','-xerror','-y',...input('before'),...input('new'),
  '-i','chapters','-map_metadata','2','-map_chapters','2','-filter_complex_threads','1','-filter_complex',filter,
  '-c:v','libx264','-threads','3','-preset','veryfast','-crf','17','-pix_fmt','yuv420p','-an','-movflags','+faststart',dest],{cwd:dir});
console.log(n,'frames');
