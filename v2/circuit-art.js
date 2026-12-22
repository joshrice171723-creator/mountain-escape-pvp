import {fieldLayouts} from './field-courses.js'
import {addFields} from './field-art.js'
import {buildBalanceLog} from './pond-log.js'
import {Box3,Ray,Vector3,CylinderGeometry,Mesh,MeshStandardMaterial} from 'three'
import {platformY,courseHeight,arenaTiers,circuits,activeCourse,deckAt,onCourseFloor,trainingHeight,near} from './circuits.js'
import {createKit} from './district-kit.js'
import {elevation} from './passes.js'

// Record the same primitives we draw so a camera change cannot move a hit
// away from its obstacle. Rank direct hits before the forgiving approach volumes.
export function addCircuits(scene){
 const stages=new Map()
 const trapezes=[]
 stages.set('trapezes',trapezes)
 addFields(scene,stages,movingGrip)
 for(const c of circuits){
  if(c.field)continue
  const kit=createKit(scene,elevation)
  const wood=0x825437,iron=0x414452,gold=0xffbd51
  c.points.forEach((a,i)=>{
   const next=c.points[(i+1)%c.points.length],b=c.landings?.[i]??next,d=near(a,b)||1,dx=(b.x-a.x)/d,dz=(b.z-a.z)/d
   const type=c.types[i],yaw=-Math.atan2(dz,dx)
   const parts=[]
   let safe=false
   stages.set(c.id+':'+i,parts)
   function box(x,y,z,w,h,l,color,angle){
    kit.box(x,y,z,w,h,l,color,angle)
    const half=new Vector3(w,h,l).multiplyScalar(.5)
    parts.push({center:new Vector3(x,y,z),bounds:new Box3(half.clone().negate(),half),angle,safe})
   }
   function beam(a,b,r,color){
    kit.beam(a,b,r,color)
    parts.push({a:new Vector3(...a),b:new Vector3(...b),r,safe})
   }
   function rock(x,y,z,w,h,l,color){
    kit.rock(x,y,z,w,h,l,color)
    const center=new Vector3(x,y,z)
    parts.push({a:center,b:center,r:Math.max(w,h,l),safe})
   }
   function p(t,s,h){
    const x=a.x+(b.x-a.x)*t-s*dz,z=a.z+(b.z-a.z)*t+s*dx
    return [x,(deckAt(c,i)??elevation(x,z))+courseHeight(c,i,t)+h,z]
   }
   const block=(t,s,h,w,y,l,col)=>box(...p(t,s,h),w,y,l,col,yaw)
   const rod=(t,s,h,v,u,k,r,col)=>beam(p(t,s,h),p(v,u,k),r,col)
   const base=deckAt(c,i)
   const deck=base==null?elevation(a.x,a.z):platformY(base)
   // A landing is a freestanding stone pier with a timber head and iron shoes.
   // The approach between piers stays open. No hidden boards span the gap.
   function pier(t,h,span=1.52){
    if(h<.05)return
    block(t,0,-h+.09,span*.87,.18,span*.87,0x454149)
    block(t,0,-h*.5,span*.63,h-.17,span*.63,0x887562)
    block(t,0,-.24,span*.92,.15,span*.92,0x534236)
    for(let k=-2;k<=2;k++)block(t,k*span/5,-.082,span,.164,span/5-.01,k%2?0x975f39:0xa77349)
    for(const side of [-1,1]){
     block(t,span*.437*side,-.13,span+.02,.29,.07,0x3b3533)
     for(const q of [-.35,.35])block(t+q*span/d,span*.437*side,.023,.08,.055,.09,0xe1a04f)
    }
   }
   if(c.deck!=null){
    if(type!=='steps')pier(0,platformY(base)-base)
    if(type!=='drop'&&type!=='ropeDown'&&type!=='ropeUp')pier(1,courseHeight(c,i,1))
   }
   if(type==='ropeUp'||type==='ropeDown'){
    const high=Math.max(deck,platformY(deckAt(c,i+1))),low=Math.min(deck,platformY(deckAt(c,i+1))),x=a.x
    const dest=deckAt(c,i+1),cap=platformY(dest)
    box(b.x,(cap+dest)/2,b.z,1.05,cap-dest,1.05,0x846f5b,0)
    box(b.x,cap-.105,b.z,1.6,.21,1.6,0x754428,0)
    const line=(y,z=112.5)=>[x,y,z]
    beam(line(low+.05),line(high+1.15),.085,0xa76d35)
    for(let y=low+.3;y<high;y+=.55)beam(line(y),line(y+.095),.115,0xe2b879)
    for(const y of [high,low])if(y>2){
     beam(line(y+1.13,114.7),line(y+1.13,112.2),.105,wood)
     beam(line(y,114.5),line(y+1.13,114.5),.12,iron)
     beam(line(y,114.5),line(y+1.13,112.8),.075,wood)
     box(x,y+1.13,112.5,.29,.31,.31,gold,0)
     for(const side of [-1,1]){
      beam([x+side*.69,y+.04,115.7],[x+side*.69,y+.04,114.35],.055,0x695039)
      beam([x+side*.69,y+.04,114.35],[x,y+.04,114.35],.055,0x695039)
     }
     parts.push({assist:true,center:new Vector3(x,y+.32,116.5),bounds:new Box3(new Vector3(-.9,-.32,-1.7),new Vector3(.9,.48,1.35)),angle:0,safe})
    }
    parts.push({assist:true,rope:true,center:new Vector3(x,(high+low)/2,112.5),bounds:new Box3(new Vector3(-.91,-(high-low)/2,-.84),new Vector3(.91,(high-low)/2,.84)),angle:0,safe})
    return
   }
   // Extend the clickable volume to include the space between the supports.
   parts.push({assist:true,center:new Vector3((a.x+b.x)/2,deck+.66,(a.z+b.z)/2),bounds:new Box3(new Vector3(-d*.5,-.66,-1.02),new Vector3(d*.5,.92,1.02)),angle:yaw,safe})
   if(type==='swing')parts.push({assist:true,center:new Vector3((a.x+b.x)/2,deck+1.96,(a.z+b.z)/2),
    bounds:new Box3(new Vector3(-1.24,-1.96,-1.2),new Vector3(1.24,1.92,1.2)),angle:yaw,safe})
   if(c.deck!=null){
    if(type==='drop'){
     // The last 3.5 tiles are open air and flat ground. No staircase or rear supports.
     for(let j=0;j<10;j++)block((j+.5)*.05,0,-.09,d*.05-.012,.18,1.38,j%2?0x815339:0x986941)
     for(const side of [-.55,.55]){
      rod(0,side,-.24,.5,side,-.24,.102,wood)
      for(const t of [.08,.45]){
       rod(t,side,-deck,t,side,-.13,.125,wood)
       rod(t,side,-deck,t,side,-deck+.22,.16,iron)
       rod(t,side,-.94,.18,side,-.17,.077,wood)
      }
     }
     block(.49,0,-.06,.13,.15,1.46,iron)
     for(const side of [-.55,.55])block(.49,side,.022,.13,.035,.19,gold)
     return
    }
    if(type==='deck'){
     // Five open intervals. Boots touch each post at the low point of the hop.
     for(let j=1;j<5;j++){
      const t=j/5
      rod(t,0,-deck,t,0,-.04,.32,wood)
      rod(t,0,-.29,t,0,-.14,.37,iron)
      rod(t,0,-.13,t,0,0,.43,0xc69560)
      rod(t,0,0,t,0,.01,.29,0xa46a3e)
     }
     return
    }
    if(type==='steps'){
     // A knotted climbing net tensioned between two sloped oak spars.
     const height=platformY(base)-base
     for(const side of [-1,1]){
      rod(.15,side*.72,0,.75,side*.72,0,.114,wood)
      rod(.75,side*.72,-height,.75,side*.72,.53,.106,wood)
      rod(.75,side*.72,.28,.75,side*.72,.42,.137,gold)
      rod(.75,side*.72,-.13,1,side*.54,-.13,.094,iron)
      rod(.75,side*.72,-.1,.57,side*.72,-height*.7,.071,wood)
     }
     for(let j=-2;j<=2;j++)rod(.15,j*.24,.015,.75,j*.24,.015,.025,0xc7a26f)
     for(let j=0;j<=10;j++){
      const t=.15+.06*j
      rod(t,-.72,.025,t,.72,.025,.035,0xd9b679)
      for(const side of [-.48,0,.48])rock(...p(t,side,.044),.053,.05,.05,0x926538)
     }
     for(let j=0;j<5;j++)block(.75+.05*(j+.5),0,-.08,d*.05-.02,.16,1.14,wood)
     return
    }
    if(['vault','hurdle','jump','swing'].includes(type)){
     // Short takeoff lips only. The horse and rails stand clear of the floor.
     const lip=type==='swing'?.17:type==='jump'?.24:.2
     for(const end of [0,1]){
      const h=courseHeight(c,i,end)
      if(!h)continue
      const edge=end?1-lip:lip
      for(const side of [-.42,.42]){
       rod(edge,side,-h,edge,side,-.1,.073,iron)
       rod(end,side,-.15,edge,side,-.15,.078,wood)
      }
      for(let j=0;j<5;j++){
       const q=lip*(j+.5)/5
       block(end?1-q:q,0,-.071,d*lip/5-.012,.14,1.02,j%2?0x7d4d31:0x9b6d49)
      }
     }
    }
    const oak=0x62402b,hide=0x823e27,hemp=0xc4a071,band=0x423737
    const post=(t,s,h,r=.085)=>rod(t,s,0,t,s,h,r,oak)
    const wrap=(t,s,h)=>{for(let j=0;j<3;j++)rod(t,s,h+j*.045,t,s,h+j*.045+.031,.105,hemp)}
    if(type==='beam'){
     buildBalanceLog([[a.x+dx*d/8,a.z+dz*d/8,deck+.94],[b.x-dx*d/8,b.z-dz*d/8,deck+.94]],beam)
     for(const t of [.18,.82]){
      rod(t,-.74,.12,t,.74,.12,.13,oak)
      for(const side of [-1,1])rod(t,-side*.56,.06,t,side*.46,.52,.09,oak)
     }
     for(const end of [0,1])for(let j=0;j<3;j++){
      const q=(j+.5)/24,h=q*7.52
      block(end?1-q:q,0,h/2,d/24-.015,h,.82,oak)
     }
    }else if(type==='swing'){
     for(const s of [-1,1]){
      for(const t of [.31,.69]){
       rod(t,s*1.11,-courseHeight(c,i,t),.5,s*.9,3.86,.115,oak)
       rod(t,s*1.11,-courseHeight(c,i,t),t,s*1.11,.16-courseHeight(c,i,t),.16,band)
      }

      for(let j=0;j<4;j++)rod(.5,s*(.84+j*.055),3.8,.5,s*(.88+j*.055),3.8,.153,hemp)
     }
     rod(.5,-1.25,3.8,.5,1.25,3.8,.137,oak)
     trapezes.push({course:c.id,update:movingGrip(scene,deck,p)})
     // The idle grip and moving ropes retain a broad click target.
     parts.push({a:new Vector3(...p(.5,-.49,2.12)),b:new Vector3(...p(.5,.49,2.12)),r:.11,safe})
    }else if(type==='hurdle'||type==='vault'){
     const h=type==='vault'?.78:.67
     for(const s of [-.69,.69]){
      rod(.5,s,-courseHeight(c,i,.5),.5,s,h+.18,.093,oak);wrap(.5,s,h-.09)
      block(.5,s,-courseHeight(c,i,.5)+.08,.71,.16,.35,band)
      rod(.5-.38/d,s,.07,.5,s,h-.19,.046,oak)
     }
     rod(.5,-.89,h,.5,.89,h,type==='vault'?.245:.077,type==='vault'?hide:oak)
     for(const s of [-1,1])rod(.5,s*.48,h,.5,s*.56,h,type==='vault'?.253:.083,hemp)
    }else if(type==='jump'){
     for(const t of [.22,.78])for(const q of [-.13,.13])rod(t+q/d,-.73,.145,t+q/d,.73,.145,.15,oak)
    }else{
     const n=Math.ceil(d/.36)
     for(let j=0;j<n;j++){
      const t=(j+.5)/n,h=trainingHeight(type,t)
      block(t,0,h-.065,d/n-.018,.115,1.13,[0x986541,0x805235,0x91613e][j%3])
      for(const s of [-.43,.43]){
       if(j%4===2&&h>.19)post(t,s,h-.08,.076)
       if(j<n-1)rod(t,s,h-.14,t+1/n,s,trainingHeight(type,t+1/n)-.14,.072,oak)
       if(j%2===0)rod(t,s,h-.012,t,s,h+.004,.025,band)
      }
     }
    }
    return
   }
  })
  if(c.deck!=null){

   for(const lap of c.id==='yard'?arenaTiers:[c]){
    const supports=createKit(scene,elevation)
    for(let i=0;i<lap.points.length-1;i++){
     const a=lap.landings[i],b=lap.points[i+1],base=deckAt(lap,i+1)
     const length=near(a,b)
     if(length<=5||length>10)continue
     const x=(a.x+b.x)/2,z=(a.z+b.z)/2,y=platformY(base)
     supports.beam([x,base,z],[x,y-.13,z],.34,0x543627)
     supports.beam([x,y-.32,z],[x,y-.11,z],.39,0x363139)
     supports.beam([x,y-.13,z],[x,y,z],.48,0xbf8848)
    }
    stages.set(c.id+':bridges:'+lap.level,supports.finish())
   }
  }
  const meshes=kit.finish()
  if(c.deck!=null)stages.set(c.id+':meshes',meshes)
 }
 return stages
}

const axis=new Vector3(0,1,0),local=new Ray(),bounds=new Box3(),point=new Vector3()
export function courseEntry(c,index,safe=false){
 const [source,slot]=c.slots?.[index]??[c,index]
 const level=c.field?c.items[index].level:source.id==='yard'?(slot>=3&&slot<=8?15:10):source.level
 const id='lap:'+c.id+':'+index+(safe?':safe':'')
 return {...c.points[index],radius:1.45,route:{id,deck:deckAt(c,index),level,circuit:c.id,index,name:safe?c.safe:c.steps[index]}}
}

export function pickCourse(stages,g,ray,pixel,exposed,inspect=false){
 const h=g.hero
 let best,rank=Infinity,distance=Infinity
 for(const physical of circuits){
  if(g.area!==(physical.deck!=null?'arena':physical.id==='wheel'?'mine':'wild'))continue
  const active=activeCourse(g,physical.id)
  const current=g.circuit?.key===active.id?g.circuit.index:0
  if(!inspect&&(!onCourseFloor(g,active)||g.agilityLevel<active.level||
    physical.id==='balcony'&&g.circuit?.key==='yard'))continue
  const c=physical.field?active:inspect?physical:active
  const edges=physical.field&&inspect?fieldLayouts.find(f=>f.id===c.id).edges:null
  for(let n=inspect?0:current;n<(edges?.length??(inspect?c.steps.length:current+1));n++){
   const edge=edges?.[n]
   const i=edge?c.items.indexOf(edge):n
   if(c.deck!=null&&(h.galleryY??0)!==deckAt(c,i))continue
   const start=edge?.a??c.points[i]
   if(!start||near(h,start)>48)continue
   const [source,slot]=c.slots?.[i]??[c,i]
   const lap=g.circuit?activeCourse(g,g.circuit.key):active
   const goal=lap?.slots?.[g.circuit?.index??0]
   const expected=goal?goal[0]===source&&goal[1]===slot:lap===c&&current===i
   const parts=stages.get(source.id+':'+(edge?.slot??c.items?.[i]?.slot??slot))
   for(const part of parts){
    // The actual rail or rope wins over a nearby station's invisible padding.
    for(let pass=0;pass<=1;pass++){
     const priority=c.field&&expected&&!pass?-1:!pass&&(!part.assist||expected&&part.rope)?0:(expected?1:5)+pass*2+Number(!!part.assist)
     if(priority>rank)break
     const pad=pass?Math.min(.85,pixel*ray.origin.distanceTo(part.center||part.a)):0
     if(part.bounds){
      local.origin.copy(ray.origin).sub(part.center).applyAxisAngle(axis,-part.angle)
      local.direction.copy(ray.direction).applyAxisAngle(axis,-part.angle)
      if(!local.intersectBox(bounds.copy(part.bounds).expandByScalar(pad),point))continue
      point.applyAxisAngle(axis,part.angle).add(part.center)
     }else if(ray.distanceSqToSegment(part.a,part.b,point)>(part.r+pad)**2)continue
     const depth=ray.origin.distanceTo(point)
     if(depth<.15||priority===rank&&depth>=distance||!exposed(point))continue
     rank=priority;distance=depth
     best={c,i,safe:part.safe,edge}
     break
    }
   }
  }
 }
 if(!best)return
 const {c,i,safe,edge}=best
 if(edge&&i<0)return {...edge.a,radius:1.45,route:{id:'inspect',level:edge.level,circuit:c.id,index:-1,name:edge.name}}
 if(inspect&&(c.id==='yard'||c.id==='balcony'&&g.circuit?.key==='yard')){
  const yard=activeCourse(g,'yard')
  const slot=yard.slots.findIndex(([src,n])=>src===c&&n===i)
  if(slot>=0)return courseEntry(yard,slot,safe)
  const locked=courseEntry(c,i,safe)
  locked.route.index=-1
  return locked
 }
 return courseEntry(c,i,safe)
}

// Tie both suspension lines to the rendered grip. Sample the animated hands
// after the skeleton update, in the same frame as the runner and camera.
function movingGrip(scene,deck,p,field=false){
 const geo=new CylinderGeometry(1,1,1,8)
 const up=new Vector3(0,1,0),delta=new Vector3(),mid=new Vector3()
 const a=new Vector3(),b=new Vector3()
 function link(color,r){
  const mesh=new Mesh(geo,new MeshStandardMaterial({color,roughness:.9}))
  mesh.visible=false
  scene.add(mesh)
  return (start,end,visible)=>{
   mesh.visible=visible
   if(!visible)return
   delta.subVectors(end,start)
   mesh.position.lerpVectors(start,end,.5)
   mesh.scale.set(r,delta.length(),r)
   mesh.quaternion.setFromUnitVectors(up,delta.normalize())
  }
 }
 const left=link(0xe6ba78,.036),right=link(0xe6ba78,.036),bar=link(0x905730,.061)
 const anchor=s=>new Vector3(...p(.5,s,3.8))
 const u=anchor(-.4),v=anchor(.4),axis=new Vector3().subVectors(v,u).normalize()
 const idle=new Vector3(...p(.5,0,2.08))
 let swing=0
 const palm=(hand,out)=>hand.localToWorld(out.set(0,-29,4))
 return (hero,models,visible)=>{
   const root=hero.logPose==='hang'&&models.get(hero.id)?.root
   const on=root&&(field||Math.hypot(root.position.x-idle.x,root.position.z-idle.z)<4.6&&Math.abs(root.position.y-deck)<1.3)
   if(on){
     const l=root.getObjectByName('Left hand'),r=root.getObjectByName('Right hand')
     if(l&&r)mid.lerpVectors(palm(l,a),palm(r,b),.5)
     else mid.copy(root.position).addScaledVector(up,1.83)
     swing=performance.now()
   }else if(swing&&performance.now()-swing<600)mid.lerp(idle,.2)
   else mid.copy(idle)
   a.copy(mid).addScaledVector(axis,-.4);b.copy(mid).addScaledVector(axis,.4)
   left(u,a,visible);right(v,b,visible)
   bar(a.addScaledVector(axis,-.095),b.addScaledVector(axis,.095),visible)
 }
}
