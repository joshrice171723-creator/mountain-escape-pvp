import {skyScopes as sites,skyOrb} from './gallery.js'
import {elevation} from './passes.js'
import {NORTH_Z} from './north-land.js'
const distance=(h,p)=>Math.hypot(h.x-p.x,h.z-p.z)
export function scopeLabels(view,active,hits){
  const orb=view.project(skyOrb,1.65)
  if(orb.visible){
    const el=view.tag('skyOrb')
    active.add('skyOrb')
    el.textContent='Magic orb'
    el.style.color='#95efff'
    el.style.transform='translate('+orb.x+'px,'+(orb.y-24)+'px) translate(-50%,-50%)'
    hits.push({kind:'skyOrb',id:'skyOrb',l:orb.x-37,r:orb.x+37,t:orb.y-38,b:orb.y+16,y:1006})
  }
  sites.forEach((site,i)=>{
    const p=view.project(site,1.7)
    if(!p.visible)return
    const id='scope'+i,el=view.tag(id)
    active.add(id)
    el.textContent='Looking glass'
    el.style.color='#ffdc92'
    el.style.transform='translate('+p.x+'px,'+p.y+'px) translate(-50%,-50%)'
    hits.push({kind:'scope',site,id,l:p.x-51,r:p.x+51,t:p.y-13,b:p.y+24,y:1005})
  })
}
export function useScope(view,site){
  if(view.game.hero.galleryY!==114)return
  view.pendingScope={site,until:performance.now()+12000}
  if(distance(view.game.hero,site)>2)view.game.walk(site.x,site.z+1)
}
export function endScope(view){
  view.pendingScope=null
  if(!view.scope)return
  document.removeEventListener('keydown',view.scope.key,true)
  view.scope.hud.remove()
  view.camera.far=view.scope.previousFar
  view.scope=null
  view.layer?.style.removeProperty?.("visibility")
  view.camera.zoom=1
  view.camera.updateProjectionMatrix()
}
export function scopeZoom(view,factor){
  const s=view.scope
  s.zoom=Math.max(1,Math.min(8,s.zoom*factor))
  s.slider.value=s.zoom
  s.readout.textContent=s.zoom.toFixed(1)+'×'
}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
export function scopeTravel(view,delta){
  const s=view.scope
  if(!s)return
  const d=clamp(delta*.55,-140,140)
  s.x=clamp(s.x-Math.sin(s.yaw)*d,-425,425)
  s.z=clamp(s.z-Math.cos(s.yaw)*d,NORTH_Z,177)
  s.y=clamp(s.y-d*Math.sin(s.pitch)*.35,elevation(s.x,s.z)+6,230)
}
function sight(s){
  const sin=Math.sin(s.yaw),cos=Math.cos(s.yaw),slope=Math.tan(s.pitch)
  const sample=d=>({x:s.x-d*sin,z:s.z-d*cos})
  let low=0
  for(let d=2;d<=2000;d+=Math.max(2,d*.025)){
    const p=sample(d)
    if(Math.abs(p.x)>425||p.z<NORTH_Z||p.z>177)return null
    if(s.y-d*slope<=elevation(p.x,p.z)){
      for(let i=0;i<9;i++){
        const m=(low+d)/2,q=sample(m)
        if(s.y-m*slope<=elevation(q.x,q.z))d=m
        else low=m
      }
      return sample(d)
    }
    low=d
  }
  return null
}
function openScope(view,site){
  const hud=document.createElement('div')
  hud.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:80;box-shadow:inset 0 0 11vmin 3vmin #080713c9;color:#ffe4ac;text-align:center'
  hud.innerHTML=`<div style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);font:24px Arial;text-shadow:0 1px 3px black">⊕<output style="position:absolute;top:34px;left:50%;transform:translateX(-50%);background:#101728df;padding:5px 10px;border-radius:6px;font:16px monospace;white-space:nowrap"></output></div>
  <div style="position:absolute;left:50%;transform:translateX(-50%);bottom:18%;padding:8px;background:#111626ee;border:1px solid #d3a85b;border-radius:8px;pointer-events:auto;width:min(96vw,610px)">
  <button>Terrace</button> <button>Arena</button> <button>Far dragon</button> <button>Exit</button>
  <button>− Move</button> <button>+ Move</button> <button>Mark</button>
  <div>Scroll to fly · Drag to aim · Zoom <input aria-label="Looking glass zoom" type="range" min="1" max="8" step=".05" style="width:16vw;vertical-align:middle"> <strong></strong></div></div>`
  const s=view.scope={site,hud,previousFar:view.camera.far,zoom:1,slider:hud.querySelector('input'),readout:hud.querySelector('strong'),coords:hud.querySelector('output')}
  const [sky,arena,north,exit,back,forward,mark]=hud.querySelectorAll('button')
  sky.onclick=()=>{Object.assign(s,{x:site.x,z:site.z-1,y:116.1,yaw:0,pitch:.43});scopeZoom(view,1/s.zoom)}
  arena.onclick=()=>{sky.onclick();s.yaw=Math.atan2(s.x,s.z-168);s.pitch=Math.atan2(116,Math.hypot(s.x,s.z-168))}
  north.onclick=()=>{
    const p=view.game.farDragon||{x:0,z:NORTH_Z+12}
    s.next=0;s.sync=0;s.x=p.x;s.z=p.z+26;s.y=Math.max(elevation(s.x,s.z)+10,elevation(p.x,p.z)+17)
    s.yaw=0;s.pitch=Math.atan2(s.y-elevation(p.x,p.z)-1.5,26)
    scopeZoom(view,1.45/s.zoom)
  }
  back.onclick=()=>scopeTravel(view,-100)
  forward.onclick=()=>scopeTravel(view,100)
  mark.onclick=()=>{if(s.point&&s.point.z<0){view.game.skyMark={...s.point};mark.textContent='Marked'}}
  exit.onclick=()=>endScope(view)
  s.slider.oninput=()=>scopeZoom(view,+s.slider.value/s.zoom)
  s.key=e=>{if(e.key==='Escape'){e.stopImmediatePropagation();endScope(view)}}
  document.addEventListener('keydown',s.key,true)
  document.body.append(hud)
  sky.onclick()
}
export function scopeCamera(view,h){
  if(h.hp<=0||h.galleryY!==114||view.game.skywatchAccess===false){endScope(view);return false}
  const p=view.pendingScope
  if(p&&performance.now()>p.until)view.pendingScope=null
  else if(p&&distance(h,p.site)<=2){view.pendingScope=null;openScope(view,p.site)}
  const s=view.scope
  if(!s)return false
  if(distance(h,s.site)>2.3){endScope(view);return false}
  const c=view.camera
  c.position.set(s.x,s.y,s.z)
  const now=performance.now()
  if(!s.next||now>=s.next){
    s.next=now+90
    s.point=sight(s)
    s.coords.textContent=s.point?'X '+s.point.x.toFixed(1)+'   Z '+s.point.z.toFixed(1):'Aim at ground'
    s.focus=s.point||{x:s.x,z:s.z}
    if(!s.sync||now>=s.sync){s.sync=now+300;view.game.scopePoint?.(s.focus.x,s.focus.z)}
  }
  c.rotation.set(-s.pitch,s.yaw,0,'YXZ')
  if(c.zoom!==s.zoom||c.far!==1900){c.far=1900;c.zoom=s.zoom;c.updateProjectionMatrix()}
  c.updateMatrixWorld()
  return true
}
export function scopeCutaway(view){
  for(const m of view.arena.children){
    if(/Skywatch/.test(m.name)||view.scope.pitch>.76&&/Sunstone vault|Roof promenades|Vaulted arches|Sun lifts/.test(m.name))m.visible=false
  }
}
