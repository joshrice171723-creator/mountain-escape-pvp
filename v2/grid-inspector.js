import {concealedFrom} from './mastery-visibility.js'
import {gridCenter,gridSweep,gridSize,gridStats,walkable} from './navigation.js'
import {shotClear,nearestCell,combatLayer} from './combat-grid.js'
import {elevation} from './passes.js'
import {gridLinks,linkAllowed} from './grid-links.js'

// #test only. Use only the visible roster. No network requests or persistence.
export function mountGridInspector(game){
  const canvas=document.createElement('canvas')
  canvas.width=354;canvas.height=530
  canvas.style.cssText='position:fixed;top:10%;left:2%;z-index:10000;max-width:80vw;max-height:78vh;border:1px solid #d6b174;pointer-events:none'
  const c=canvas.getContext('2d'),aliases=new Map(),trace=[]
  let timer,offset=0,movement=true,shots=true,selected
  function alias(id){
    if(id==null)return '-'
    if(aliases.size>=1024)aliases.clear()
    if(!aliases.has(id))aliases.set(id,'#'+(aliases.size+1))
    return aliases.get(id)
  }
  function record(events){
    for(const e of events){
      const actor=game.actors.find(a=>a.id===e.actorId)
      if(!actor||actor.hidden||concealedFrom(game.hero,actor))continue
      if(!['attack','hit','damage','fizzle','death','heal','miss','block'].includes(e.type))continue
      trace.push('T'+game.worldTick+' '+alias(e.actorId)+' '+e.type+' '+(e.reason??'')+' '+alias(game.actors.find(a=>a.id===e.targetId&&!a.hidden&&!concealedFrom(game.hero,a))?.id))
      if(trace.length>64)trace.shift()
      if(offset)offset=Math.min(trace.length-1,offset+1)
    }
  }
  function draw(){
    const h=game.hero,p=gridCenter(h,h.x,h.z),s=18
    const X=x=>177+(x-p.x)*s,Z=z=>177+(z-p.z)*s
    const line=(x,z,u,v,color)=>{
      c.strokeStyle=color;c.beginPath();c.moveTo(X(x),Z(z));c.lineTo(X(u),Z(v));c.stroke()
    }
    c.fillStyle='#101522';c.fillRect(0,0,354,530)
    const edges=[[1,0,'E'],[0,1,'S'],[-1,0,'W'],[0,-1,'N']]
    let mask=''
    for(let i=-9;i<=9;i++)for(let j=-9;j<=9;j++){
      const x=p.x+i,z=p.z+j
      if(!walkable(x,z,h.upper))continue
      c.fillStyle='#344158';c.fillRect(X(x)-8,Z(z)-8,16,16)
      if(movement)for(const [a,b,name] of edges)if(!gridSweep(h,x,z,x+a,z+b,h.upper)){
        if(!i&&!j)mask+=name
        line(x+(a-b)/2,z+(b+a)/2,x+(a+b)/2,z+(b-a)/2,'#fa8469')
      }
    }
    if(movement)for(const t of gridLinks)if(Math.hypot(t.from.x-p.x,t.from.z-p.z)<10){
      c.fillStyle=linkAllowed(t,game)?'#f7cf65':'#ff8484'
      c.fillRect(X(t.from.x)-4,Z(t.from.z)-4,8,8)
    }
    const visible=game.actors.filter(a=>a.hp&&!a.dormant&&!a.hidden&&!concealedFrom(h,a)&&Math.hypot(a.x-p.x,a.z-p.z)<=10&&!!a.upper===!!h.upper&&a.towerY===h.towerY&&a.galleryY===h.galleryY)
    const target=visible.find(a=>a.id===(selected??game.targetId))
    const focus=target??h,cell=nearestCell(focus,h)
    const stack=visible.filter(a=>a.x===focus.x&&a.z===focus.z)
    canvas.stack=stack.map(a=>a.id)
    for(const a of visible){
      const w=gridSize(a)*s-3
      c.strokeStyle=a===h?'#fff':a===target?'#ffcd91':'#9dc7f1'
      c.strokeRect(X(a.x)-w/2,Z(a.z)-w/2,w,w)
    }
    const diagnostic={}
    const ray=shots&&target?shotClear(h,target,Infinity,diagnostic):null
    if(ray!=null)line(h.x,h.z,cell.x,cell.z,ray?'#71dfff':'#ff684c')
    if(!ray&&diagnostic.x!=null)line(diagnostic.x,diagnostic.z,diagnostic.u,diagnostic.v,'#fff29a')
    let last=h
    const path=h.route?.steps??game.remainingPath??[]
    if(movement)for(const next of path.slice(0,14)){line(last.x,last.z,next.x,next.z,'#fac769');last=next}
    const d=game.deadlines??{}
    const due=game.pendingStrikes?.filter(q=>q.a===h||q.b===h).map(q=>q.dueTick).filter(Number.isFinite)??[]
    const floor=h.upper?'deck':h.towerY!=null?'tower':h.galleryY!=null?'gallery':'ground'
    const lines=[
      'T'+game.worldTick+' X '+p.x+' Z '+p.z+' Y '+(h.towerY??h.galleryY??elevation(p.x,p.z,h.upper)).toFixed(1)+' '+floor+' '+alias(h.instance??game.run?.id??combatLayer(h)),
      'Cell '+alias(focus.id)+'  Stack '+stack.map(a=>alias(a.id)).join(' '),
      'Intent '+(game.intentFeedback?.op??'-')+'  Path '+path.length+'  Contact '+cell.x+','+cell.z,
      'Edges '+(movement?mask||'open':'off')+'  Ray '+(!shots?'off':diagnostic.reason??'-'),
      'Blocked '+(path.reason??h.tileBlocked??gridStats.blocked)+'  Reserved '+(focus.tileReserved&&focus.tileReserved.tick===game.worldTick?focus.tileReserved.x+','+focus.tileReserved.z:'-'),
      'Ready '+(d.attack??game.worldTick+Math.ceil((h.cd||0)/.6))+'  Immunity '+Math.ceil((h.immunity||0)/.6)+' ticks',
      'Reply '+(focus.replyTick??'-')+'  Flinch '+(focus.flinchReadyTick??'-')+'  Due '+(due.join(',')||d.impacts?.join(',')||'-'),
      trace[trace.length-1-offset]??'No events yet',
      'G close   [ ] history   \\ stack   / reset',
      'Shift+[ movement   Shift+] shots'
    ]
    c.fillStyle='#101522';c.fillRect(0,351,354,179)
    c.font='12px monospace';c.fillStyle='white'
    lines.forEach((text,i)=>c.fillText(text,8,367+i*17,338))
  }
  addEventListener('keydown',e=>{
    if(e.repeat||/INPUT|TEXTAREA/.test(e.target.tagName))return
    if(e.code==='KeyG'){
      if(canvas.isConnected){
        canvas.remove();clearInterval(timer);delete game.traceGrid
        trace.length=0;aliases.clear();offset=0;selected=undefined
        return
      }
      game.traceGrid=record;document.body.append(canvas);draw();timer=setInterval(draw,300)
      return
    }
    if(!canvas.isConnected)return
    if(e.code==='BracketLeft'){if(e.shiftKey)movement=!movement;else offset=Math.max(0,Math.min(trace.length-1,offset+1))}
    else if(e.code==='BracketRight'){if(e.shiftKey)shots=!shots;else offset=Math.max(0,offset-1)}
    else if(e.code==='Backslash')selected=canvas.stack[(canvas.stack.indexOf(selected??game.targetId)+1)%canvas.stack.length]
    else if(e.code==='Slash')selected=undefined
    else return
    e.preventDefault();e.stopImmediatePropagation();draw()
  },true)
}
