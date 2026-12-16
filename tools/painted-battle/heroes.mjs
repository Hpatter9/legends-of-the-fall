// Record the three game layers at fixed stage cues. Use the same living targets on both builds.
// The board is baked once. Only the real UnitSprites, moment and through layer change each frame.
import { writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { buildSync } from 'esbuild';

export function roster() {
  const code = buildSync({
    stdin: { contents: `
      import {KITS, keyOf} from './src/sim/abilities';
      import {SHOWCASES} from './src/ultShowRules';
      import {UNITS} from './src/sim/units';
      import {ultPlace, bfxClip, BFX_SCALE} from './src/render/blenderFxRules';
      export default Object.entries(SHOWCASES).map(([k,sc])=>{
        const u=KITS[k].ultimate;
        const clips=['windup','strike','aftermath'].map(s=>bfxClip('ult-'+k+'-'+s));
        const top=Math.max(...clips.map(c=>c.ay))*BFX_SCALE;
        const side=Math.max(...clips.map(c=>Math.max(c.w-c.ax,c.ax)))*BFX_SCALE;
        return {k,name:UNITS[k].name,title:u.name,key:keyOf(u),el:sc.el,place:ultPlace(k),top,side};
      });`,resolveDir:process.cwd() },
    bundle:true, platform:'node', write:false,
  }).outputFiles[0].text;
  const m={exports:{}};
  Function('module','exports',code)(m,m.exports);
  return m.exports.default;
}

export async function heroes(page,out) {
  const list=roster();
  if(process.env.CHECK_HEROES) {
    const {checkHeroes}=await import('./hero-checks.mjs');
    console.log('Paint checks',await page.evaluate(checkHeroes,list));
  }
  writeFileSync(out+'/roster.json',JSON.stringify(list));
  const frames=72;
  await page.evaluate(() => {
    const g=window.__game,{b,fx}=g;
    g.app.ticker.stop();
    g.app.stage.renderable = g.world.visible = true;
    g.weather.root.visible = false;
    g.boardView.clearMarks();
    const base=structuredClone(b.units), sam=base.find(u=>u.def==='samurai'), foe=base.find(u=>u.side==='foe');
    const board=g.boardView.root;
    const stage=new g.world.constructor(), figures=new g.world.constructor();
    stage.addChild(board, figures, fx.root);
    b.units=[];
    g.syncSprites(true);
    fx.clear();
    board.cacheAsTexture({resolution:1.4});
    window.heroStage={figures,stage,sam,foe};
    window.setupHero=async ({k,place,el,side,top},width=464,height=464) => {
      g.app.renderer.resize(width,height,1);
      const self=place==='self', friends=place==='friends'||place==='tiles';
      const caster={...structuredClone(sam),grade:1,def:k,u:self?3:2,v:self?5:6,facing:3};
      const target={...structuredClone(friends?sam:foe),def:friends?(k==='knight'?'cleric':'knight'):foe.def,
        id:foe.id,grade:1,u:4,v:4,facing:friends?3:1};
      b.units=[caster,target];
      b.t=10000;
      b.phase='fight';
      fx.clear();
      g.syncSprites(true);
      fx.clear();
      for(const s of g.sprites.values()){
        s.update(b.board,b.t,true);
        figures.addChild(s.root);
      }
      // Request old on-demand pages explicitly before filming. The first call can queue a load.
      for(const part of ['windup','strike','aftermath']){
        for(let i=0;!fx.bfxUlt(k,part,0,0,500);i++){
          if(i>200)throw Error('No art for '+k+' '+part);
          await new Promise(ok=>setTimeout(ok,45));
        }
      }
      fx.clear();
      const by=g.sprites.get(caster.id), foeSprite=g.sprites.get(target.id);
      const spot=self?by:foeSprite;
      const high=Math.max(194,top+10);
      const span=Math.max(350,side*2+144,high+119);
      const zoom=width/span;
      const cx=(by.x+foeSprite.x)*0.5,cy=by.y-(high-80)*0.5;
      stage.scale.set(zoom);
      stage.position.set(width*0.5-cx*zoom,height*0.5-cy*zoom);
      fx.view={x0:-stage.x/zoom,x1:(width-stage.x)/zoom,y0:-stage.y/zoom,y1:(height-stage.y)/zoom};
      const spots=[{unit:spot.unit.id}];
      const touched={struck:friends?[]:[target.id],helped:friends?[target.id]:[],tiles:[]};
      const dt=1000/18;
      return (i,draw)=>{
        if(i)fx.stepMoment(dt);
        if(i===2)fx.ultGather(caster.id,el,1000);
        if(i===20)fx.ultImpact(b,el,spots,1,k,touched);
        if(i===47)fx.ultAfter(b,el,spots,1100,k);
        b.t=10000+i*dt;
        for(const s of g.sprites.values())s.update(b.board,b.t,true);
        if(!draw)return;
        g.app.renderer.render(stage);
        return g.app.canvas.toDataURL('image/jpeg',0.96).split(',')[1];
      };
    };
  });
  const picks=list.filter(a=>!process.env.SCENE||process.env.SCENE.split(',').includes(a.k));
  if(process.env.ACTION || process.env.RETAKE){
    const action=process.env.RETAKE??out;
    mkdirSync(action,{recursive:true});
    const {casts,setupAction}=await import('./hero-casts.mjs');
    const plans=casts();
    for(const h of picks){
      const shot=plans[h.k], len=shot.frames;
      if(existsSync(action+'/'+h.k+'-'+String(len-1).padStart(3,'0')+'.jpg'))continue;
      const draw=await page.evaluateHandle(setupAction,shot);
      for(let i=0;i<len;i+=6){
        const images=await draw.evaluate((draw,[start,n])=>Array.from({length:n},(_,j)=>draw(start+j)),[i,Math.min(6,len-i)]);
        images.forEach((buf,j)=>writeFileSync(action+'/'+h.k+'-'+String(i+j).padStart(3,'0')+'.jpg',Buffer.from(buf,'base64')));
      }
      await draw.dispose();
      console.log(h.k,len);
    }
    if(!process.env.RETAKE)return;
    await page.evaluate(()=>{ const g=window.__game; g.ultm.show.end(); g.fx.hush(false); g.fx.clear(); });
  }
  if(process.env.PHONES!=='only')for(const h of picks){
    if(existsSync(out+'/'+h.k+'-071.jpg'))continue;
    await page.evaluate(async h=>{window.drawHero=await window.setupHero(h)},h);
    for(let i=0;i<frames;i+=6){
      const images=await page.evaluate(start=>Array.from({length:6},(_,j)=>window.drawHero(start+j,true)),i);
      images.forEach((buf,j)=>writeFileSync(out+'/'+h.k+'-'+String(i+j).padStart(3,'0')+'.jpg',Buffer.from(buf,'base64')));
    }
    console.log(h.k);
  }
  if(process.env.PHONES)for(const [width,height,still] of [[360,780,false],[393,852,false],[412,915,false],[393,852,true]]){
    await page.setViewportSize({width,height});
    await page.emulateMedia({reducedMotion:still?'reduce':'no-preference'});
    await page.waitForFunction(still=>window.__game.fx.reduced===still,still);
    for(const h of picks){
      const buf=await page.evaluate(async ([h,w,t])=>{
        const draw=await window.setupHero(h,w,t);
        for(let i=0;i<26;i++) draw(i,false);
        return draw(26,true);
      },[h,width,height]);
      writeFileSync(out+'/'+h.k+'-phone-'+width+(still?'-still':'')+'.jpg',Buffer.from(buf,'base64'));
    }
    console.log('Portrait',width,still);
  }
}
