// Run against the finished browser build. Exercise the moment clock without relying on
// any Blender page being resident. Check interrupted shows as well as normal retirement.
export async function checkHeroes(list) {
  const g=window.__game,{fx}=g;
  const check=(ok,why)=>{ if(!ok) throw Error(why); };
  const previous=fx.reduced;
  let stages=0, most=0;
  const signature=view=>view.children.filter(s=>s.visible)
    .map(s=>[s.x,s.y,s.rotation,s.scale.x,s.scale.y,s.texture.uid]);
  try {
    g.ultm.show.end();
    fx.hush(false);
    for(const {k} of list) for(const stage of ['windup','strike','aftermath']) {
      const label=k+' '+stage;
      for(const still of [false,true]) {
        fx.reduced=still;
        fx.clear();
        check(fx.bfxUlt(k,stage,0,0,1000,1,100),label+' missing');
        check(fx.momentPaint.length===1,label+' used fallback');
        const {view}=fx.momentPaint[0];
        check(!view.visible,label+' began early');
        fx.stepMoment(98);
        check(!view.visible,label+' lost delay');
        fx.stepMoment(285);
        const pose=JSON.stringify(signature(view));
        check(view.visible&&pose!=='[]',label+' invisible');
        most=Math.max(most,view.children.length);
        fx.stepMoment(200);
        check((pose===JSON.stringify(signature(view)))===still,label+' motion');
        fx.stepMoment(516);
        check(view.alpha<0.04,label+' cut off');
        fx.stepMoment(1);
        check(view.destroyed&&fx.momentPaint.length===0,label+' leaked');
        stages++;
      }
    }
    fx.bfxUlt('knight','windup',0,0,900);
    const pending=fx.momentPaint[0].view;
    fx.clear();
    check(pending.destroyed && !fx.momentPaint.length && !fx.momentLights().length,'interruption');
    return {stages,most};
  } finally {
    fx.reduced=previous;
    fx.clear();
  }
}
