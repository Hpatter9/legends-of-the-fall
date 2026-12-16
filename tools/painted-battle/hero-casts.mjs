// Recreate the deterministic showcase test arena, then let the game's actual plan drive
// the actors in the wide shot. The close-ups use an isolated recipient for easier inspection.
import { buildSync } from 'esbuild';

export function casts() {
  const code = buildSync({ stdin: { resolveDir:process.cwd(), contents:`
    import { bareBoard } from './test/bare';
    import { startBattle, addUnit, stepBattle } from './src/sim/battle';
    import { CHARGE_MAX, ULT_LEVEL, keyOf, ultimateOf } from './src/sim/abilities';
    import { planShow, readCast, SHOWCASES } from './src/ultShowRules';

    function fire(kind) {
      const b = bareBoard(startBattle(5));
      b.units = [];
      b.phase = 'fight';
      b.kits = {};
      b.autoUlt = true;
      const me = addUnit(b,kind,3,2,{level:ULT_LEVEL});
      const ally = addUnit(b,'knight',2,2,{level:ULT_LEVEL});
      if (kind==='ilyra'||kind==='nyxara') ally.hp = Math.round(ally.maxHp*0.4);
      if (kind==='nyxara') me.mythic = {memories:[{at:-4000,allies:[{id:ally.id,hp:ally.maxHp,u:2,v:2}]}]};
      for(const [u,v] of [[3,5],[4,5],[2,6],[5,6],[1,8]]) addUnit(b,'skeleton',u,v);
      const ult = keyOf(ultimateOf(me));
      for(let i=0;i<400 && b.phase==='fight';i++){
        me.charge2 = CHARGE_MAX;
        const before = new Map(b.units.map(u=>[u.id,{u:u.u,v:u.v}]));
        const born = b.units.length;
        const events = stepBattle(b);
        if(!events.some(e=>e.kind==='skill'&&e.by===me.id&&e.name===ult))continue;
        const ids = f=>b.units.filter(u=>u.alive&&f(u)).map(u=>u.id);
        const cast = readCast(me,events,b.units.slice(born),id=>b.units.find(u=>u.id===id),
          id=>before.get(id),ids(u=>u.side!==me.side&&u.taunt?.to===me.id),ids(u=>u.side===me.side&&u.id!==me.id));
        const plan = planShow(kind,cast);
        if(!plan)break;
        const units = b.units.map(({def,id,side,u,v,owner})=>({def,id,side,u,v,owner}));
        return {plan,units,frames:Math.ceil(plan.ms*18/1000)};
      }
      throw Error('Unable to stage '+kind);
    }
    export default Object.fromEntries(Object.keys(SHOWCASES).map(kind=>[kind,fire(kind)]));
  `},bundle:true,platform:'node',write:false }).outputFiles[0].text;
  const m={exports:{}};
  Function('module','exports',code)(m,m.exports);
  return JSON.parse(JSON.stringify(m.exports.default,(_,v)=>v instanceof Map?{entriesOfMap:[...v]}:v));
}

export async function setupAction({plan,units}) {
  const g=window.__game, { fx,b,ultm }=g, { figures,stage,sam,foe }=window.heroStage;
  plan=JSON.parse(JSON.stringify(plan),(_,v)=>v?.entriesOfMap?new Map(v.entriesOfMap):v);
  ultm.show.end();
  fx.hush(false);
  fx.clear();
  b.phase='fight';
  b.t=10000;
  b.units=units.map(u=>({...structuredClone(u.side==='hero'?sam:foe),...u,grade:1,step:undefined,
    swing:undefined,cast:undefined,facing:u.side==='hero'?3:1}));
  g.syncSprites(true);
  fx.clear();
  figures.sortableChildren=true;
  for(const s of g.sprites.values()){
    s.update(b.board,b.t,true);
    figures.addChild(s.root);
  }
  const view=g.app.renderer;
  view.resize(464,464,1);
  const points=[...g.sprites.values()].map(s=>[s.x,s.y]);
  for(const track of plan.tracks.values())for(const key of track){
    const [x,y]=fx.tilePos(b,key.tile.u,key.tile.v);
    points.push([x+(key.off?.dx??0),y+(key.off?.dy??0)-(key.arc??0)]);
  }
  for(const cue of plan.beats)for(const a of cue.all??[cue.where]){
    const [x,y]=fx.tilePos(b,a.u,a.v);
    points.push([x,y]);
    if(cue.kind==='sky')points.push([x+90,y-230]);
  }
  const xs=points.map(p=>p[0]), ys=points.map(p=>p[1]);
  const l=Math.min(...xs)-94,r=Math.max(...xs)+94,t=Math.min(...ys)-165,d=Math.max(...ys)+78;
  const zoom=464/Math.max(r-l,d-t);
  stage.scale.set(zoom);
  stage.position.set(232-(l+r)*0.5*zoom,232-(t+d)*0.5*zoom);
  fx.view={x0:-stage.x/zoom,x1:(464-stage.x)/zoom,y0:-stage.y/zoom,y1:(464-stage.y)/zoom};
  fx.hush(true);
  ultm.show.begin(plan);
  // Give the original build a chance to request its on-demand beat pages before the take.
  for(const e of plan.beats)fx.showBeat(e.kind,0,0,{hero:plan.kind,el:plan.el,to:{x:48,y:0,tall:44}});
  await new Promise(resolve=>setTimeout(resolve,330));
  fx.clear();
  return i=>{
    const dt=1000/18;
    if(i)fx.stepMoment(dt);
    ultm.show.frame(i*dt);
    for(const s of g.sprites.values())s.update(b.board,b.t+i*dt,true);
    view.render(stage);
    return g.app.canvas.toDataURL('image/jpeg',0.89).split(',')[1];
  };
}
