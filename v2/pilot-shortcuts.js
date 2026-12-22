import {fieldActions} from './skill-actions.js'
import {fieldTiers} from './field-courses.js'
import {needsApproach,platformY,circuits,activeCourse,onCourseFloor,fallChance,slipProfile} from './circuits.js'
import {cursorForAction} from './action-cursors.js'
import {addCircuits,pickCourse,courseEntry} from './circuit-art.js'
import {logSuccess} from './pond-log.js'
import {TICK_MS} from './gameplay-clock.js'
import {linkTicks} from './grid-links.js'
import {cloudCrossings} from './district-cloud.js'
import {shortcuts,ascents,mountainRoutes,pilotGround} from './pilot-ground.js'
import {elevation} from './passes.js'
import {clearLine} from './navigation.js'
import {Raycaster,Vector3,Mesh,MeshBasicMaterial,RingGeometry,DoubleSide} from 'three'
import districts from './district-data.json' with {type:'json'}
import pilot from './pilot-data.json' with {type:'json'}
import {agilityThreshold,playableTrail} from './district-agility.js'
import {pvpLevel} from './pvp-zones.js'

const routes=[...new Map([...shortcuts,...ascents,...cloudCrossings,...mountainRoutes].map(r=>[r.id,r])).values()]
const stops=routes.flatMap(route=>route.shortcut_XZY.slice(0,route.direction==='Both'?2:1)
  .map(([x,z,y],side)=>({x,z,y,side,to:route.shortcut_XZY[1-side],radius:route.landing_diameter_u/2,route})))
const signs=[]
const glen=pilot.districts.find(d=>d?.district==='Widow Glen')
for(const d of [...districts.districts,glen]){
  for(const peak of d.survey.climbs)for(const [index,trail] of peak.trails.entries()){
    const cloud=peak.name==='Cloudstep'
    const points=playableTrail(peak,index)
    const add=([x,z],turn)=>signs.push({x,z,turn,name:trail.name,level:peak.agility||1})
    add(points[0],false)
    if(cloud){
      add(points.at(-4),true)
      add(points.at(-3),true)
    }else if(trail.gate_index!=null){
      add(points[trail.gate_index-1],true)
      add(trail.gate_XZY,true)
    }
  }
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function nearest(list,h,radius){
  let best
  for(const p of list){
    const d=distance(p,h)
    if(d<=radius){best=p;radius=d}
  }
  return best
}
function progressLine(g){
  const level=g.agilityLevel||1,xp=g.agilityXP||0
  if(level>=99)return 'Agility 99 · Maximum level'
  return 'Agility '+level+' · '+Math.max(0,agilityThreshold(level+1)-xp)+' XP to level '+(level+1)
}
function guidance(g,h){
  const progress=g.agilityProgress
  const sign=nearest(signs,h,5)
  if(sign){
    const title=sign.name+' · Summit Agility '+sign.level
    const status=(g.agilityLevel||1)<sign.level?
      (sign.turn?'Turn back here':'Lower trail open'):'Summit open'
    const count=progress?.kind==='summit'?progress.completed+'/'+progress.total+' · ':''
    return [title,status+' · Descent always open',count+progressLine(g)]
  }
  if(progress?.kind==='summit'){
    const phase=progress.returning?'Return to the foot':'Climb to the summit'
    return [progress.name+' · '+phase,progress.completed+' / '+progress.total+' checkpoints · '+progressLine(g)]
  }
}

function reasonFor(g,r){
  return (g.agilityLevel||1)<r.level?'Requires Agility '+r.level:(g.shortcutId||g.shortcut)?'Crossing':g.hero.root>0?'Cannot move':
    g.hero.upper||g.hero.towerY!=null?'Return to ground level':''
}
function riskLabel(g,r){
  return r.purpose==='Pond crossing'&&g.agilityLevel>=r.level?
    logSuccess(g.agilityLevel,r.level)+'% success':''
}
function shortcutLines(g,{route:r,to}){
  const reason=reasonFor(g,r)
  const risk=pvpLevel(to[1]),chance=riskLabel(g,r)
  const bearing=Math.atan2(to[0]-g.hero.x,g.hero.z-to[1])
  const direction=['N','NE','E','SE','S','SW','W','NW'][(Math.round(bearing*4/Math.PI)+8)%8]
  return {
    disabled:!!reason,
    lines:[(reason||'Use')+' · '+r.name+(reason.startsWith('Requires')?'':' · Agility '+r.level),
      ...(chance?[chance+(chance==='100% success'?'':' · Fall costs 10% max HP, minimum 1 HP left')]:[]),
      direction+' to '+(r.destination||to.slice(0,2).map(n=>n.toFixed(1)).join(', '))+' · PvP +'+risk,
      (linkTicks(r.action_s)*.6).toFixed(1)+' s'+(r.destination?' · One way':r.direction==='Ascent'?' · Uphill only':'')]
  }
}

// All shortcut geometry is batched into larger scenery meshes. Use the same
// X,Z,Y stations for picking, preserving the bend of each suspended line.
function targets(route){
  const entries=stops.filter(p=>p.route===route)
  const [[x,z],[u,v]]=route.shortcut_XZY,len=Math.hypot(u-x,v-z)||1
  const dx=(u-x)/len,dz=(v-z)/len
  const parts=[]
  const pos=([a,b,y],side=0,lift=0)=>new Vector3(a-side*dz,y+lift,b+side*dx)
  const add=(a,b,r)=>parts.push({a,b,r})
  const path=route.travel_XZY
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i]
    if(route.kind==='zipline'){
      add(pos(a,0,2.2),pos(b,0,2.2),.18)
      continue
    }
    add(pos(a),pos(b),route.kind==='tightrope'?.2:.47)
    if(!route.barrier_XZ&&route.kind!=='tightrope'){
      for(const side of [-.5,.5])for(const lift of [.05,1])
        add(pos(a,side,lift),pos(b,side,lift),.16)
    }
  }
  for(const entry of entries){
    const p=route.shortcut_XZY[entry.side],next=entry.side?path.at(-2):path[1]
    const a=p[0]-next[0],b=p[1]-next[1],scale=1.76/(Math.hypot(a,b)||1)
    const ax=p[0]+a*scale,az=p[1]+b*scale
    add(pos(p,0,.08),new Vector3(ax,(pilotGround(ax,az)??p[2])+.08,az),.55)
    if(route.kind==='zipline')add(pos(p,0,1.55),pos(p,0,2.25),.42)
  }
  if(route.barrier_XZ?.length){
    const [a,b,y]=path[1],width=(route.clear_width_u||2)/2
    const height=route.obstacle_height_u||1
    for(let i=0;i<=Math.ceil(height/.65);i++){
      const h=Math.min(i*.65,height)
      add(pos([a,b,y],-width,h),pos([a,b,y],width,h),.36)
    }
  }
  return {route,entries,parts}
}

function approach({entries,route},hero){
  if(entries.length===1)return entries[0]
  const [a,b]=entries
  if(route.barrier_XZ?.length){
    const [[x,z],[u,v]]=route.barrier_XZ
    const side=p=>(p.x-x)*(v-z)-(p.z-z)*(u-x)
    if(side(a)*side(b)<0)return side(hero)*side(a)>0?a:b
  }
  return distance(a,hero)<=distance(b,hero)?a:b
}

export function mountShortcuts(game,view){
  const stages=addCircuits(view.scene)
  view.updateTrapezes=(hero,models)=>{
    for(const update of stages.get('machines'))update(hero,models,view.fieldFrame,view.time)
    for(const {course,update} of stages.get('trapezes'))update(hero,models,game.area==='arena'&&stages.get(course+':meshes')[0].visible)
  }
  const cue=new Mesh(new RingGeometry(.76,.86,40),new MeshBasicMaterial({color:0xffce60,side:DoubleSide}))
  cue.rotation.x=-Math.PI/2
  cue.visible=false
  view.scene.add(cue)
  const agility=cursorForAction('agility')

  const nameplate=document.createElement('button')
  nameplate.type='button'
  nameplate.hidden=true
  nameplate.style.cssText='position:fixed;z-index:6;transform:translate(-50%,-100%);color:#ffe5a2;background:none;border:0;padding:6px;white-space:nowrap;font:700 14px system-ui;text-shadow:0 2px 3px black,0 0 4px black;text-transform:none'
  nameplate.style.cursor=agility
  document.body.append(nameplate)
  const bypass=nameplate.cloneNode()
  document.body.append(bypass)
  let marked,alternate
  function markApproach(entry){
    const r=entry.route,c=activeCourse(game,r.circuit)
    if(needsApproach(game,c,r.index)){
      r.id+=':approach'
      r.name=distance(game.hero,entry)>10?'Run to the platform':'Jump to the platform'
    }
    return entry
  }
  function riskText(r){
    if(r.id.endsWith(':approach'))return ''
    const c=activeCourse(game,r.circuit)
    if(r.id.endsWith(':safe'))return 'Safe · +3.6 s'
    const chance=fallChance(c,r.index,game.agilityLevel)
    return chance?chance+'% slip · Lap resets':slipProfile(c,r.index)?'No slip risk':''
  }
  function courseActions(p,entry,right){
    const r=entry.route,c=activeCourse(game,r.circuit)
    const requirement='This requires level '+r.level+' Agility.'
    const next=game.circuit?.key===c.id?game.circuit.index:0
    const blocked=game.agilityLevel<r.level?requirement:r.index<0?'Choose this route at the start of a new lap.':next!==r.index?'Next obstacle: '+c.steps[next]+'.':''
    const perform=e=>blocked?game.log(blocked):begin(e)
    const start=c.field&&r.index===0&&!game.circuit
    const rows=[[start?r.name+' · '+c.subtitle:r.name,()=>perform(entry)]]
    if(start)for(const t of fieldTiers){
      if(t.id!==c.id||t.level>=c.level||t.level>game.agilityLevel)continue
      const lower=courseEntry(t,0)
      lower.route.id+=':t'+t.level
      rows.push([t.subtitle+' · '+(t.bonus+t.steps.length*t.xp)+' XP',()=>perform(lower)])
    }
    if(r.index===c.branch){
      const other=courseEntry(c,r.index,!r.id.endsWith(':safe'))
      rows.push([other.route.name+' · '+riskText(other.route),()=>perform(other)])
    }
    const profile=!r.id.endsWith(':approach')&&!r.id.endsWith(':safe')&&slipProfile(c,r.index)
    const mastery=profile&&game.agilityLevel<profile[1]?'No slips at Agility '+profile[1]+'.':''
    rows.push(['Examine',()=>game.log([r.name,requirement,riskText(r),mastery].filter(Boolean).join(' · '))])
    return fieldActions(view,p,rows,right,()=>view.walkAt(p))
  }
  for(const el of [nameplate,bypass]){
    const current=()=>el===nameplate?marked:alternate
    el.onclick=()=>{const e=current();if(e)begin(e)}
    el.oncontextmenu=e=>{
      e.preventDefault()
      const box=canvas.getBoundingClientRect(),entry=current()
      if(entry)courseActions({x:e.clientX-box.left,y:e.clientY-box.top},entry,true)
    }
  }
  const hint=document.createElement('div')
  hint.style.cssText='position:absolute;top:52px;left:50%;transform:translateX(-50%);text-align:center;pointer-events:none;color:#ffdb81;text-shadow:0 1px 3px #000,1px 0 2px #000;font:700 15px system-ui;z-index:7'
  view.container.append(hint)
  const button=document.createElement('button'),note=document.createElement('div')
  button.id='pilot-traverse'
  button.type='button'
  note.id='pilot-trail-sign'
  for(const el of [button,note]){
    el.hidden=true
    el.style.cssText='position:fixed;bottom:22%;left:50%;transform:translateX(-50%);z-index:19;width:max-content;max-width:min(88vw,420px);box-sizing:border-box;padding:7px 13px;border:1px solid #d9a65d;border-radius:8px;color:#ffe6b6;background:#191c2af5;font:600 clamp(13px,1.7vw,16px)/1.23 "Barlow Condensed",sans-serif;white-space:pre-line;text-align:center;text-transform:none;box-shadow:0 3px 12px #08091655'
    document.body.append(el)
  }
  note.style.pointerEvents='none'
  const picks=routes.map(targets),markers=new Map(),ray=new Raycaster()
  const canvas=view.renderer.domElement,point=new Vector3(),hit=new Vector3()
  let at,pending,hover,until=0,feedback,lastCheck=0
  const available=(area='wild')=>(!game.online||game.connected)&&!game.staleTab&&!game.ownerReview?.active&&game.hero?.hp>0&&game.area===area&&!game.inDuel()
  const canUse=()=>available(game.area)&&!game.hero.dead&&!game.hero.root&&!game.hero.upper&&game.hero.towerY==null&&
    !game.shortcutBusy?.()&&!view.scope&&!view.skyTracking&&!game.shortcutId&&!game.shortcut
  const allowed=entry=>entry.route.circuit?
    canUse()&&onCourseFloor(game,activeCourse(game,entry.route.circuit),entry.route.index)&&
      (game.circuit?.key===entry.route.circuit?game.circuit.index:0)===entry.route.index:available()
  const range=48
  function show(el,lines){
    el.hidden=!lines
    if(!lines)return
    const text=lines.join('\n')
    if(el.textContent!==text)el.textContent=text
  }
  function report(text){
    feedback=[text];until=performance.now()+2600
    game.log(text)
  }
  function cancel(){
    if(!pending)return
    pending=null;view.goal=null
    if(available(game.area)&&!game.targetId&&!(game.shortcutId||game.shortcut))game.target(null)
  }
  function ready(entry){
    const h=game.hero
    return distance(h,entry)<=entry.radius&&(entry.route.deck>0||clearLine(h.x,h.z,entry.x,entry.z))
  }
  function use(entry){
    pending=null;view.goal=null
    if(!game.useShortcut(entry.route.id)&&game.online)report('Connection busy. Try again.')
  }
  function begin(entry){
    cancel()
    if(!allowed(entry))return
    until=0
    const reason=reasonFor(game,entry.route)
    if(reason)return report(reason+' · '+entry.route.name)
    if(entry.route.deck!=null){
      if(game.tryObstacle(entry.route.id)===false)return report('Cannot approach this obstacle.')
      view.goal={x:entry.x,z:entry.z,galleryY:entry.route.deck,upper:false,time:view.time}
      return
    }
    if(ready(entry))return use(entry)
    const h=game.hero,now=performance.now()
    if(distance(h,entry)>range)return report('Move within '+range+' u of the entry.')
    if(game.walk(entry.x,entry.z)===false)return report('Connection busy. Try again.')
    // Solo can owe several frames of simulation. A walk cannot time out
    // before its queued input has even reached the simulation.
    const queued=game.pendingInput?.at(-1)
    const start=game.online?now:(queued?.op==='walk'?queued.at:game.worldTick??0)*TICK_MS
    pending={entry,x:h.x,z:h.z,last:start,start}
    view.goal={x:entry.x,z:entry.z,upper:false,time:view.time}
  }
  function advance(now){
    if(!pending)return
    if(!allowed(pending.entry)||(game.shortcutId||game.shortcut))return cancel()
    const {entry,last,start,x,z}=pending,h=game.hero
    const reason=reasonFor(game,entry.route)
    if(reason){cancel();report(reason);return}
    if(!game.online){
      now=(game.worldTick??0)*TICK_MS
      if(now<start)return
    }
    const moved=Math.hypot(h.x-x,h.z-z)
    if(moved>Math.max(8,(now-last)*.01)||now-last>4500||now-start>45000){
      cancel();report('Approach stopped. Move closer to the entry.');return
    }
    if(ready(entry))return use(entry)
    if(moved>.16)Object.assign(pending,{x:h.x,z:h.z,last:now})
  }
  // Reject lines hidden behind a ridge. Only sample after a ray has hit a
  // candidate, so orbiting over open terrain never scans the height field.
  function exposed(v){
    const eye=view.camera.position,n=Math.ceil(eye.distanceTo(v))
    for(let i=1;i<n-1;i++){
      const t=i/n,x=v.x+(eye.x-v.x)*t,z=v.z+(eye.z-v.z)*t
      if((pilotGround(x,z)??-Infinity)>v.y+(eye.y-v.y)*t+.32)return false
    }
    return true
  }
  function pick(p,inspect=false){
    if(!p||!canUse()||view.pick(p)||p.x<0||p.y<0||p.x>view.w||p.y>view.h)return
    ray.setFromCamera({x:2*p.x/view.w-1,y:1-2*p.y/view.h},view.camera)
    const tolerance=(view.w<700?21:16)*2*Math.tan(view.camera.fov*Math.PI/360)/view.h
    const course=pickCourse(stages,game,ray.ray,tolerance,exposed,true)
    if(course){
      const r=course.route
      const next=game.circuit?.key===r.circuit?game.circuit.index:0
      if(r.index<0||game.agilityLevel<r.level)return inspect?course:undefined
      if(r.index!==next)return inspect?course:undefined
      return markApproach(course)
    }
    if(!available())return
    let best=Infinity,choice
    for(const target of picks){
      if(!target.route.shortcut_XZY.some(([x,z])=>Math.hypot(game.hero.x-x,game.hero.z-z)<range+20))continue
      for(const {a,b,r} of target.parts){
        const d2=ray.ray.distanceSqToSegment(a,b,point,hit),depth=ray.ray.origin.distanceTo(point)
        if(depth>=best||depth<.1||d2>(r+tolerance*depth)**2||!exposed(hit))continue
        best=depth;choice=target
      }
    }
    return choice&&approach(choice,game.hero)
  }
  view.pickAgility=p=>pick(p)
  const click=view.click.bind(view)
  view.click=(p,right=false)=>{
    cancel()
    const busy=game.shortcutId||game.shortcut?.id
    if(busy?.startsWith('lap:')&&!view.pick(p)){
      ray.setFromCamera({x:2*p.x/view.w-1,y:1-2*p.y/view.h},view.camera)
      const repeated=pickCourse(stages,game,ray.ray,0,exposed,true)
      if(repeated&&repeated.route.id.replace(/:safe$/,'')===busy.replace(/:(safe|approach|t[0-9]+)$/,'')){
        if(right)return fieldActions(view,p,[['Examine',()=>game.log(repeated.route.name+' · Agility '+repeated.route.level)]],true,()=>view.walkAt(p))
        return
      }
    }
    const entry=pick(p)||pick(p,true)
    if(entry?.route.circuit)return courseActions(p,entry,right)
    if(entry){
      const r=entry.route
      return fieldActions(view,p,[[r.name,()=>begin(entry)],['Examine',()=>game.log(r.name+' · Requires level '+r.level+' Agility.')]],right,()=>view.walkAt(p))
    }
    click(p,right)
  }
  button.onclick=()=>{if(at)begin(at)}
  addEventListener('keydown',e=>{
    if(!e.repeat&&!['Shift','Control','Alt','Meta'].includes(e.key))cancel()
  },true)
  addEventListener('pointerdown',e=>{if(e.target!==canvas)cancel()},true)
  addEventListener('blur',cancel)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel()})

  function marker(entry){
    const el=document.createElement('button'),r=entry.route
    el.className='shortcut-entry'
    el.type='button';el.dataset.shortcut=r.id;el.dataset.side=entry.side
    el.style.cssText='position:fixed;z-index:8;transform:translate(-50%,-100%);padding:3px 8px;min-height:26px;border-radius:6px;border:1px solid #77f6a7;background:#10201fff;color:#baffcd;box-shadow:0 2px 6px #0009;font:700 14px/1.12 "Barlow Condensed",sans-serif;white-space:nowrap;cursor:pointer;touch-action:manipulation;text-transform:none'
    el.textContent='↗ '+(r.destination||r.name)+' · Lv '+r.level
    el.title='Use '+r.name+' · Agility '+r.level
    el.setAttribute('aria-label',el.title+(r.destination?' to '+r.destination:''))
    el.onclick=()=>begin(entry)
    document.body.append(el)
    markers.set(entry,el)
    return el
  }
  function placeMarkers(h){
    const shown=new Set()
    let rect
    if(h&&!(game.shortcutId||game.shortcut))for(const entry of stops){
      if(distance(h,entry)>24)continue
      point.set(entry.x,entry.y+1.85,entry.z)
      if(!exposed(point))continue
      point.project(view.camera)
      if(point.z<=-1||point.z>=1||Math.abs(point.x)>.96||Math.abs(point.y)>.94)continue
      rect??=canvas.getBoundingClientRect()
      const el=markers.get(entry)||marker(entry)
      el.style.cursor=canUse()&&!reasonFor(game,entry.route)?agility:'default'
      const chance=riskLabel(game,entry.route)
      if(chance){
        const label='↗ '+entry.route.name+' · Lv '+entry.route.level+' · '+chance
        if(el.textContent!==label){el.textContent=label;el.setAttribute('aria-label',label)}
      }
      el.style.left=Math.round(rect.left+(1+point.x)*rect.width/2)+'px'
      el.style.top=Math.round(rect.top+(1-point.y)*rect.height/2)+'px'
      shown.add(entry)
    }
    for(const [entry,el] of markers)if(!shown.has(entry)){el.remove();markers.delete(entry)}
  }
  function update(now){
    for(const c of circuits)if(c.deck!=null){
      const show=game.area==='arena'&&(c.floors?(game.hero.galleryY??0)<=10:(game.hero.galleryY??0)===c.deck)
      for(const mesh of stages.get(c.id+':meshes'))mesh.visible=show
      const current=activeCourse(game,c.id).level
      for(const level of [10,15,20])for(const mesh of stages.get(c.id+':bridges:'+level)??[])
        mesh.visible=show&&level===current
    }

    cue.visible=false
    marked=alternate=null
    if(canUse()){
      const arena=game.area==='arena'
      const key=game.circuit?.key??(arena?(game.hero.galleryY===5?'balcony':'yard'):
        circuits.find(c=>c.deck==null&&onCourseFloor(game,c)&&distance(c.points[0],game.hero)<15)?.id)
      const c=key&&activeCourse(game,key),i=game.circuit?.index??0,a=c?.points[i]
      if(a&&onCourseFloor(game,c)&&distance(a,game.hero)<48){
        const y=arena?platformY(game.hero.galleryY??0):elevation(a.x,a.z)+(c.items?.[i].a.height||0)
        const approach=needsApproach(game,c,i)
        const b=approach?a:c.landings[i],rope=!approach&&c.types[i].startsWith('rope')
        const aim=c.types[i]==='dismount'?0:c.types[i]==='drop'?.46:.5
        const start=c.items?.[i].takeoff??a
        const x=rope?a.x:start.x+(b.x-start.x)*aim,z=rope?112.5:start.z+(b.z-start.z)*aim
        cue.position.set(start.x,(arena&&!i?c.deck:y)+.12,start.z);cue.visible=true
        point.set(x,(c.field?(y+elevation(b.x,b.z)+c.items[i].b.height)/2:y)+(rope?2.1:i?2.25:2.6),z).project(view.camera)
        if(point.z>-1&&point.z<1&&Math.abs(point.x)<.96&&Math.abs(point.y)<.95||distance(a,game.hero)<35){
          const off=point.z<=-1||point.z>=1||Math.abs(point.x)>.8||Math.abs(point.y)>.82
          const rect=canvas.getBoundingClientRect()
          const fork=i===c.branch
          const px=off?rect.width*.45:(1+point.x)*rect.width/2
          const py=off?rect.height*.26:(1-point.y)*rect.height/2
          // Stay clear of the inventory on the right and the chat at the bottom.
          const edge=arena?rect.width*.8:Math.min(rect.width*.73,rect.width-294)
          const left=rect.left+Math.max(Math.min(144,rect.width/2),Math.min(px,edge-144))
          let top=rect.top+Math.max(104,Math.min(py-(fork?50:0),rect.height*(fork?.29:.68)))
          for(const id of ['realm-notice']){
            const el=document.getElementById(id)
            if(!el||el.hidden||!el.textContent)continue
            const box=el.getBoundingClientRect()
            if(box.width&&left+144>box.left&&left-144<box.right&&top-34<box.bottom&&top+(fork?32:0)>box.top)
              top=box.bottom+35
          }
          function place(el,entry,text,offset){
            el.hidden=false
            if(el.textContent!==text)el.textContent=text
            el.style.left=left+'px'
            el.style.top=(top+offset)+'px'
            el.style.cursor=game.agilityLevel>=entry.route.level?agility:'default'
          }
          marked=markApproach(courseEntry(c,i))
          const level=marked.route.level
          const prefix=i?'Next · ':game.agilityLevel<level?'Agility '+level+' · ':'Start · '
          const chance=approach?0:fallChance(c,i,game.agilityLevel)
          const extra=chance?' · '+chance+'% slip':fork?' · No slips':off?' · '+Math.ceil(distance(a,game.hero))+' tiles':''
          place(nameplate,marked,prefix+(!i&&c.field&&game.agilityLevel>=level?c.subtitle+' · '+(c.bonus+c.steps.length*c.xp)+' XP':marked.route.name)+extra,0)
          if(fork){
            alternate=courseEntry(c,i,true)
            place(bypass,alternate,'Safe · '+(c.id==='wheel'?'Chain bridge':'Sheltered ledge')+' · +3.6 s',32)
          }
        }
      }
    }
    if(!marked)nameplate.hidden=true
    if(!alternate)bypass.hidden=true
    advance(now)
    const h=available()&&game.hero
    placeMarkers(h)
    const over=marked&&nameplate.matches(':hover')?marked:alternate&&bypass.matches(':hover')?alternate:pick(view.hover,true)
    const r=over?.route
    const next=r?.circuit&&(game.circuit?.key===r.circuit?game.circuit.index:0)
    const blocked=r&&(reasonFor(game,r)||(r.index<0?'Next lap':r.circuit&&r.index!==next?'Complete the previous obstacle first':''))
    const legal=over&&!blocked
    const label=r?['Agility '+r.level,r.name,blocked||(r.circuit&&riskText(r))].filter(Boolean).join(' · '):''
    if(hint.textContent!==label)hint.textContent=label
    if(legal)canvas.style.cursor=agility
    if((legal?over.route.id:null)!==hover){
      hover=legal?over.route.id:null
      if(hover){
        view.container.dataset.shortcutHover=hover
      }else{
        delete view.container.dataset.shortcutHover
        canvas.style.cursor=view.lastCursor||'default'
      }
    }
    if(now-lastCheck<120)return
    lastCheck=now
    at=h&&nearest(stops.filter(s=>distance(s,h)<=s.radius),h,Infinity)
    const choice=at&&shortcutLines(game,at)
    const notice=now<until?feedback:pending?['Approaching '+pending.entry.route.name+' · '+Math.ceil(distance(h,pending.entry))+' u · Esc to stop']:
      over&&over!==at?[over.route.name+' · '+(reasonFor(game,over.route)||'Agility '+over.route.level+' · Click to use')]:null
    button.disabled=!choice||choice.disabled
    button.style.cursor=!button.disabled&&canUse()?agility:'default'
    show(button,!notice&&choice?.lines)
    show(note,!over?.route.circuit&&!pending?.entry.route.circuit&&h&&!(game.shortcutId||game.shortcut)&&(notice||(!at&&guidance(game,h))))
  }
  return {update,cancel}
}

