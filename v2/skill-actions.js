export function fieldActions(view,p,rows,right,walk){
  const options=[...rows,['Walk here',walk]].map(([label,run])=>[label,run&&(()=>{
    view.pendingSkill=view.pendingCut=null
    run()
  })])
  if(right)return actions(view,p,options)
  options.find(([,run])=>run)[1]()
}
export function actions(view,p,rows){
  const el=document.createElement('div'),rect=view.renderer.domElement.getBoundingClientRect()
  el.popover='auto'
  el.style.cssText='position:fixed;inset:auto;margin:0;padding:4px;max-height:65vh;max-width:92vw;overflow:auto;background:#11192afc;border:1px solid #c99b53;border-radius:6px;box-shadow:0 4px 14px #0009'
  for(const [text,run] of rows){
    const b=document.createElement('button')
    b.textContent=text
    b.disabled=!run
    b.style.cssText='display:block;text-align:left;width:100%;padding:7px 10px;background:transparent;border:0;font:600 14px system-ui;color:'+(run?'#ffe6aa;cursor:pointer':'#ff948c')
    b.onmouseenter=()=>b.style.background='#354263'
    b.onmouseleave=()=>b.style.background='transparent'
    b.onclick=()=>{el.hidePopover();run()}
    el.append(b)
  }
  el.addEventListener('toggle',e=>{if(e.newState==='closed')el.remove()})
  document.body.append(el)
  el.showPopover()
  el.style.left=Math.max(0,Math.min(rect.left+p.x,innerWidth-el.offsetWidth-4))+'px'
  el.style.top=Math.max(0,Math.min(rect.top+p.y,innerHeight-el.offsetHeight-4))+'px'
  el.querySelector('button:enabled')?.focus()
}
export function approach(view,site,reach,run,allowTicks=30){
  const g=view.game
  // Solo input waits behind pending simulation ticks. Count the approach
  // from the queued command, not from an expensive render frame.
  if(Math.hypot(g.hero.x-site.x,g.hero.z-site.z)>reach||g.hero.moving){
    if(g.walk(site.x,site.z)===false)return
  }
  const queued=g.pendingInput?.at(-1)
  const tick=!g.online&&Number.isFinite(g.worldTick)
    ?(queued?.op==='walk'?queued.at:g.worldTick)+allowTicks:null
  view.pendingSkill={site,reach,run,tick,travelIntent:g.travelIntent,until:performance.now()+allowTicks*600}
  stepSkill(view)
}
export function stepSkill(view){
  const q=view.pendingSkill,h=view.game.hero
  if(!q)return
  if(q.travelIntent!==view.game.travelIntent||h.hp<=0||view.scope||h.galleryY||view.game.inDuel()||(q.tick==null?performance.now()>q.until:view.game.worldTick>q.tick))view.pendingSkill=null
  else if(!h.moving&&Math.hypot(h.x-q.site.x,h.z-q.site.z)<=q.reach){
    view.pendingSkill=null
    q.run()
  }
}
export function resourceHit(view,hits,site,kind,height,width){
  const top=view.project(site,height),base=view.project(site,.05)
  if(!top.visible&&!base.visible)return
  const size=Math.max(10,Math.min(56,Math.hypot(base.x-top.x,base.y-top.y)*width))
  hits.push({kind,site,l:Math.min(top.x,base.x)-size,r:Math.max(top.x,base.x)+size,
    t:Math.min(top.y,base.y)-7,b:Math.max(top.y,base.y)+size*.55,y:base.y})
}
