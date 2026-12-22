import assert from 'node:assert/strict'
import {Game} from './game.js'
import stops from './review-stops.json' with {type:'json'}
import data from './pilot-data.json' with {type:'json'}
import {pilotBounds,pilotCover,pilotDeck,pilotGround,pilotLanes,pilotMesh,pilotPonds,
  pilotShortcut,pilotTravel,pilotTrees,pilotUpper,surveyHeight} from './pilot-ground.js'
import {clearLine,pathTo,walkable} from './navigation.js'
import {elevation,legacyElevation} from './passes.js'
const s=data.districts[5].survey
const close=(value,want,msg,tol=.001)=>assert.ok(Math.abs(value-want)<tol,msg+' '+value+' vs '+want)
const {positions,indices}=pilotMesh()
assert.equal(pilotTrees.filter(t=>s.planting.some(p=>p.name===t.name)).length,100)
for(const t of pilotTrees)assert(!walkable(t.x,t.z),t.name)
for(const a of s.spawns)assert(walkable(a.x,a.z),a.id)
assert.equal(s.spawns.length,29)
for(const move of s.construction.moves){
  const t=[...s.spawns,...pilotTrees].find(a=>(a.id??a.name)===move.id)
  assert.deepEqual([t.x,t.z],move.to_XZ)
}
for(let j=0;j<indices.length;j+=3*211){
  const [a,b,c]=[indices[j]*3,indices[j+1]*3,indices[j+2]*3]
  const mean=i=>(positions[a+i]+positions[b+i]+positions[c+i])/3
  close(pilotGround(mean(0),mean(2)),mean(1),'triangle '+j)
}
const [w,n,e,b]=pilotBounds
for(let x=0;x<=e;x+=5)for(const z of [n,b])close(pilotGround(x,z),legacyElevation(x,z),'seam '+x+','+z)
for(let z=n;z<=b;z++)close(pilotGround(w,z),legacyElevation(w,z),'west '+z)
for(const p of s.construction.water.ponds){
  close(pilotGround(p.x,p.z),p.bed_Y,p.name)
  close(surveyHeight(p.x,p.z),p.ground_Y,p.name+' survey')
  assert(!walkable(p.x,p.z),p.name)
}
const yard=s.construction.structures.find(p=>p.name==='Web field')
for(const x of [180-yard.clear_width/2,180,180+yard.clear_width/2]){
  for(const [from,to] of [[-271,-291],[-291,-271]]){
    assert(clearLine(x,from,x,to),'Web field passage '+[x,from,to])
  }
  for(let z=-271;z>=-291;z-=.25){
    close(pilotTravel(x,z),pilotGround(x,z),'Web field mesh '+[x,z])
    if(z< -271)assert(Math.abs(pilotGround(x,z)-pilotGround(x,z+.25))<=.1251,'Web field grade '+[x,z])
  }
  for(const z of [-274,-286])close(pilotGround(x,z),yard.approach_ground_Y,'Web field approach '+[x,z])
}
const grotto=s.construction.structures.find(p=>p.name==='Spider grotto')
const review=stops.find(p=>p.id==='06-grotto')
const [mouth,entry]=grotto.opening_XZ
const [,exit]=grotto.exit_XZ
assert.equal(grotto.clear_width,6)
for(const [z,width,inside] of [[entry,grotto.face_cut_width,-.5],[exit,grotto.clear_width,.5]]){
  for(const side of [-1,1]){
    const x=mouth+side*width/2
    assert(walkable(x,z+inside),'Grotto opening '+[x,z])
    assert(!walkable(x+side*.02,z+inside),'Grotto jamb '+[x,z])
  }
}
for(const scale of [1,2])for(const manual of [false,true]){
  const game=new Game({server:true,shared:true})
  const h=game.hero
  Object.assign(h,{x:review.x,z:review.z,upper:false,route:null})
  game.running=true
  game.ownerMobility=scale===2
  function reach(x,z){
    const mode=(manual?'manual':'click')+' '+scale+'x to '+[x,z]
    if(!manual){
      game.walk(x,z)
      assert.deepEqual([game.goal?.x,game.goal?.z],[x,z],mode)
    }
    for(let tick=0;tick<200&&Math.hypot(x-h.x,z-h.z)>.0001;tick++){
      const oldX=h.x,oldZ=h.z
      game.energy=100
      game.step(h,manual?{x,z}:game.goal,0,.05,manual)
      const distance=Math.hypot(h.x-oldX,h.z-oldZ)
      assert(distance>0,mode+' stopped at '+[oldX,oldZ,elevation(oldX,oldZ)])
      assert(distance<=6.5*.05*scale+.0001,mode+' exceeded speed')
      if(h.z<=entry&&h.z>=exit){
        assert(Math.abs(h.x-mouth)<=3.0001,mode+' left the aisle')
        close(elevation(h.x,h.z),grotto.pad_Y,mode+' sill')
      }
    }
    assert(Math.hypot(x-h.x,z-h.z)<.0001,mode+' missed at '+[h.x,h.z])
  }
  for(const x of [mouth,mouth-3,mouth+3]){
    reach(x,-257)
    reach(x,-265)
    reach(x,-279)
    reach(x,-265)
    reach(x,-257)
    reach(review.x,review.z)
  }
}
assert(walkable(315,-335.25))
assert(clearLine(140,-257,140,-273)&&clearLine(180,-274,180,-286))
assert(!walkable(97,-253)&&!walkable(130,-265)&&!walkable(172.1,-280))
for(const p of s.construction.structures){
  close(pilotGround(...p.opening_XZ),p.pad_Y,p.name)
  assert(walkable(...p.opening_XZ))
  if(p.exit_XZ)assert(clearLine(...p.opening_XZ,...p.exit_XZ))
}
for(const a of s.ground_shortcuts){
  assert(!pilotShortcut(a.id,a.level-1,false).ok)
  assert(!pilotShortcut(a.id,a.level-1,true).ok)
  assert.deepEqual(pilotShortcut(a.id,a.level,true),pilotShortcut(a.id,a.level))
  assert(pilotShortcut(a.id,a.level,false).ok)
  const [[x,z],[u,v]]=a.shortcut_XZY
  assert(!clearLine(x,z,u,v))
  for(const [x0,z0,x1,z1] of [[x,z,u,v],[u,v,x,z]]){
    const steps=pathTo(x0,z0,x1,z1)
    assert.deepEqual(steps.at(-1),{x:x1,z:z1},a.id)
    let from={x:x0,z:z0}
    for(const to of steps){
      assert(clearLine(from.x,from.z,to.x,to.z),a.id+' ordinary')
      from=to
    }
  }
}
let legs=0
for(const l of pilotLanes.filter(l=>!l.districtId||l.name==="Crownspan")){
  const points=l.points_XZY,high=l.name==='Crownspan'
  for(const [x,z,y] of points)close(elevation(x,z,high),l.climb?pilotGround(x,z):y,l.name+' '+[x,z],.002)
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[u,v]=points[i],len=Math.hypot(u-x,v-z)
    for(const offset of [0,-l.width/2,l.width/2]){
      const a=offset*(v-z)/len,b=offset*(x-u)/len
      assert(clearLine(x+a,z+b,u+a,v+b,high)&&clearLine(u+a,v+b,x+a,z+b,high),l.name+' '+[i,offset,x+a,z+b])
      legs+=2
    }
  }
}
const x=254.5,z=-301.609
close(pilotDeck(x,z),26,'sag')
close(pilotTravel(x,z),7,'valley')
assert(pilotUpper(243.23,-254.19,243,-253.218,false))
assert(!pilotUpper(x,z,x-.1,z,false))
for(const [u,v] of [[243,-253.218],[266,-350]]){
  const down=pathTo(u,v,x,z),up=pathTo(x,z,u,v)
  assert(down.length>=5&&up.length>=5,'Use side stairs from '+[u,v])
  assert.deepEqual([...down.slice(0,-1)].reverse(),up.slice(0,-1))
  assert(!clearLine(x,z,u,v),'No vertical jump at '+[u,v])
}
assert(!clearLine(x,z,x+4,z,true))
assert(clearLine(x,z,x+1,z,true))
assert(!pilotCover(x-1,8,z,x+1,8,z))
assert(pilotCover(x,8,z,x,27,z))
assert(pilotCover(90,7,-253,103,7,-253))
assert(!pilotCover(90,15,-253,103,15,-253))
assert(pilotCover(52,9,-258,82,9,-258))
assert(!pilotCover(52,14,-258,82,14,-258))
for(const upper of [false,true]){
  const p=pathTo(x,z,x,z,upper,!upper)
  assert(p.length>1&&p.some(a=>a.x===243||a.x===266),'layer change via fork')
}
console.log('M02 geometry checked', {triangles:indices.length/3,lanes:pilotLanes.length,legs,trees:pilotTrees.length,homes:s.spawns.length})
