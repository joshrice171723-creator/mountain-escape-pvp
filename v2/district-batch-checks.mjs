import {shortcutLanding,linkTicks} from './grid-links.js'
import data from './district-data.json' with {type:'json'}
import {Game} from './game.js'
import {pilotGround,pilotTravel,pilotLanes,pilotTrees,pilotClear,pilotCover,pilotWet,pilotBlocked} from './pilot-ground.js'

// One isolated counter and failure map per batch. Keep survey-specific
// landmarks in each milestone fixture.
export function checkBatch(milestone,zones,seams,landmarks){
  const northLimit=seams.at(-1)
  const errors=new Map(), trees=new Map(pilotTrees.map(t=>[t.name,t]))
  let checks=0
  function check(ok,id,...at){
    checks++
    if(ok)return
    const entry=errors.get(id)??{count:0,at:at.map(n=>typeof n==='number'?+n.toFixed(4):n)}
    entry.count++
    errors.set(id,entry)
  }
  const close=(a,b,eps=.002)=>Number.isFinite(a)&&Math.abs(a-b)<=eps
  function passage(id,x,z,u,v,shotY){
    for(const [a,b,c,d] of [[x,z,u,v],[u,v,x,z]]){
      check(pilotClear(a,b,c,d),id+' blocked',a,b,c,d)
      if(shotY!=null)check(!pilotCover(a,shotY,b,c,shotY,d),id+' shot',a,b,c,d)
    }
  }
  function lane(id,l,r){
    const path=l.points_XZY, anchors=r.points_XZ??r.points_XZY??r.waypoints_XZ_trailY_groundY
    check(path.length>=2&&l.width>0,id+' dimensions')
    for(const [x,z,h] of anchors??[]){
      const pt=path.find(([u,v])=>Math.hypot(u-x,v-z)<.001)
      check(pt&&(!Number.isFinite(h)||close(pt[2],h)),id+' survey',x,z,h,pt?.[2])
    }
    for(const [x,z,y] of path)check(close(pilotTravel(x,z),y),id+' tread',x,z,y,pilotTravel(x,z))
    for(let i=1;i<path.length;i++){
      const [x,z]=path[i-1],[u,v]=path[i],len=Math.hypot(u-x,v-z)
      if(!len){check(false,id+' collapsed',x,z);continue}
      for(const k of [-.5,0,.5]){
        const dx=k*l.width*(v-z)/len,dz=k*l.width*(x-u)/len
        passage(id+' '+k,x+dx,z+dz,u+dx,v+dz)
      }
    }
    if(r.crossing_type){
      const [, [x,z,y],[u,v]]=path
      check(close(pilotTravel(r.x,r.z),y),id+' channel tread',r.x,r.z)
      passage(id+' bridge',x,z,u,v,y+1.5)
    }
  }

  function site(p){
    const {name,kind,pad_Y:y,bounds_XZ:[w,n,e,s],opening_XZ:[x,z]}=p
    if(kind==='solid'){
      passage(name+' apron',x-1.5,z+1,x+1.5,z+1,y+1.5)
      // Probe a full transect rather than assuming every prop has a filled center.
      check(!pilotClear(x,s+.1,x,n-.1),name+' hull',x,z)
      check(pilotCover(x,y+.6,s+.1,x,y+.6,n-.1),name+' cover',x,z)
      return
    }
    for(const [mouth,width] of [[p.opening_XZ,p.face_cut_width],[p.exit_XZ,p.clear_width]]){
      if(!mouth)continue
      const [u,v]=mouth,dx=u===w?1:u===e?-1:0,dz=dx?0:v===n?1:-1
      check(close(pilotTravel(u,v),y,.025),name+' pad',u,v,pilotTravel(u,v),y)
      for(const k of [-1,0,1]){
        const a=u+dz*k*(width/2-.025),b=v-dx*k*(width/2-.025)
        const t=p.thickness+.12
        passage(name+' mouth',a-dx*.2,b-dz*.2,a+dx*t,b+dz*t,y+1.5)
      }
    }
    if(p.exit_XZ)passage(name+' aisle',x,z,...p.exit_XZ,y+1.5)
    else if(kind==='deck'&&name!=='Portal dais')passage(name+' apron',x,z,x,n+.5,y+1.5)
  }

  function lock(r){
    for(const [start,end] of [r.shortcut_XZY,r.shortcut_XZY.slice().reverse()]){
      const {x,z}=shortcutLanding(...start),{x:u,z:v}=shortcutLanding(...end),g=new Game({server:true,shared:true})
      Object.assign(g.hero,{x,z,upper:false,player:true,route:null})
      g.actors=[g.hero];g.rivals=[]
      g.agilityLevel=r.level-1
      g.agilityXP=20*(g.agilityLevel-1)**2
      check(!pilotClear(x,z,u,v),r.id+' direct bypass',x,z)
      check(!g.useShortcut(r.id),r.id+' level bypass',x,z)
      g.iceMember=true
      g.agilityLevel=r.level+30
      g.agilityXP=20*(g.agilityLevel-1)**2
      g.combatTimer=8
      check(g.useShortcut(r.id),r.id+' combat entry',x,z,g.events.at(-1)?.text)
      for(let i=0;i<linkTicks(r.action_s)&&g.shortcut;i++)g.tick(.6,false)
      check(!g.shortcut&&close(g.hero.x,u)&&close(g.hero.z,v),r.id+' landing',x,z,g.hero.x,g.hero.z)
    }
  }

  for(const [id,name,plants,homes,ponds,crossings,trails] of zones){
    const d=data.districts.find(row=>row.district===name)
    if(!d){check(false,id+' missing district');continue}
    const s=d.survey,{structures,water}=s.construction
    const [west,north,east,south]=d.bounds_XZ
    for(let x=west;x<=east;x+=5)for(let z=north;z<=south;z+=4){
      check(Number.isFinite(pilotGround(x,z)),id+' terrain hole',x,z)
      if(!pilotBlocked(x,z))check(Number.isFinite(pilotTravel(x,z)),id+' floor hole',x,z)
    }
    const lanes=pilotLanes.filter(l=>l.districtId===id)
    const counts=[s.planting.length,s.spawns.length,water.ponds.length,water.crossings.length,
      lanes.filter(l=>l.climb).length,structures.length,s.ground_shortcuts.length]
    check(counts.join() === [plants,homes,ponds,crossings,trails,3,['11','14','15','16','19','20'].includes(id)?1:0].join(),id+' counts',...counts)
    for(const {x,z,name} of s.planting){
      const t=trees.get(name)
      check(t?.x===x&&t.z===z&&pilotBlocked(x,z),id+' trunk',name,x,z)
    }
    for(const p of water.ponds){
      check(close(pilotGround(p.x,p.z),p.bed_Y)&&pilotWet(p.x,p.z)&&pilotBlocked(p.x,p.z),p.name+' bed',p.x,p.z)
    }
    const expected=[...d.routes,...water.crossings,...s.climbs.flatMap(c=>c.trails),
      ...s.ground_shortcuts.map(t=>({name:t.id+' ordinary',width:t.ordinary_width_u,points_XZY:t.ordinary_XZY}))]
    for(const r of expected){
      const l=lanes.find(a=>a.name===r.name)
      check(l?.width===r.width,id+' lane '+r.name,l?.width,r.width)
      if(l)lane(id+' '+r.name,l,r)
    }
    structures.forEach(site)
    s.ground_shortcuts.forEach(lock)
  }

  landmarks({check,close,passage})
  // Sample both sides of shared seams and the inner side of the northern boundary.
  function seam(x,z,dx,dz){
    for(const read of [pilotGround,pilotTravel]){
      const y=read(x,z)
      for(const sign of [-1,1]){
        const a=x+sign*dx,b=z+sign*dz
        if(b<northLimit)continue
        check(close(read(a,b),y,.01),read.name+' seam',x,z,y,read(a,b))
      }
    }
  }
  for(const z of seams)for(let x=-425;x<=425;x+=5)seam(x,z,0,.0001)
  for(let z=northLimit;z<=seams[0];z+=2)seam(0,z,.0001,0)
  console.log(milestone,checks,'checks',errors.size,'failure groups')
  for(const [id,{count,at}] of errors)console.error(id,count,...at)
  if(errors.size)process.exitCode=1
}
