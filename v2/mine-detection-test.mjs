import assert from 'node:assert/strict'
import {Game} from './game.js'
import {Realm} from './realm.js'
import {beginRound,endRound} from './gameplay-clock.js'
import {mineAggressive,advanceMine} from './mine-life.js'
import {mineBanks,MINE_GATES,mineWalkable,mineLine} from './mines.js'
import {shotClear} from './combat-grid.js'
import {stands} from './mine-stands.mjs'

const actors=new Game().rivals.filter(a=>a.mineSlot)
const point=([x,z])=>({x,z,level:1,hp:100,id:'probe',gridFootprint:1})
const dist=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.z-b.z))
const baseline=(a,h)=>mineAggressive({...a,mineDetect:a.card.detect},h)
const arrivals=MINE_GATES.filter(p=>p.id.startsWith('mine-in')).map(p=>point([p.toX,p.toZ]))
const stats={reduced:0,blocked:0,guardEdges:0,patrolTiles:0,passes:0,diagonal:0,walk:0,run:0,soloBefore:0,soloAfter:0,probes:0}
for(const a of actors){
  if(a.mineDetect<a.card.detect){
    assert(!a.lead&&a.card.kind==='Farm'&&!a.card.wanderer)
    stats.reduced++
  }
  const route=a.lead?a.card.route:[ [a.x,a.z],[a.x,a.z] ]
  const [start,end]=route.map(point), span=dist(start,end)
  for(let i=0;i<=span;i++){
    const p={...a,x:start.x+Math.sign(end.x-start.x)*i,z:start.z+Math.sign(end.z-start.z)*i}
    stats.patrolTiles++
    for(const h of [...arrivals,...mineBanks])assert(!mineAggressive(p,{...h,level:1}),a.id+' unsafe '+h.x+','+h.z)
    if(i&&i!==span)continue
    for(let dx=-3;dx<=3;dx++)for(let dz=-3;dz<=3;dz++){
      const h=point([p.x+dx,p.z+dz])
      if(!mineWalkable(h.x,h.z))continue
      if(!shotClear(p,h,3)){
        assert(!mineAggressive(p,h))
        stats.blocked++
      }
      if((a.card.kind==='Vein guard'||a.lead||a.crossingGuard)&&dist(p,h)===3&&shotClear(p,h,3)){
        assert(mineAggressive(p,{...h,level:150}))
        stats.guardEdges++
      }
    }
  }
  if(a.card.bypass&&a.lead){
    const [from,to]=a.card.bypass.map(point)
    for(const speed of [1,2])for(let i=0;i<=dist(from,to);i+=speed){
      const h=point([from.x+i*Math.sign(to.x-from.x),from.z+i*Math.sign(to.z-from.z)])
      assert(!mineAggressive(a,h))
      stats.passes++
    }
  }
}
for(const [id,,stand] of stands){
  const h=point(stand)
  for(const a of actors)if(baseline(a,h))assert(mineAggressive(a,h),id)
}
// Replay straight approaches along the outer lane and center, at both patrol endpoints.
// Use the real acquisition branch on a fresh actor for every first contact.
for(const far of [false,true]){
  const snapshot=actors.map(a=>far&&a.lead?{...a,x:a.card.route[1][0],z:a.card.route[1][1]}:a)
  for(const a of snapshot.filter(a=>a.lead||a.card.kind==='Vein guard')){
    const nearby=snapshot.filter(b=>dist(a,b)<=9)
    for(const [dx,dz] of [[0,1],[1,0],[-1,0],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]])for(const offset of dx&&dz?[0]:[-3,0,3])for(const [speed,startAt] of [[1,5],[2,5],[2,4]]){
      const at=n=>point([a.x+n*dx-offset*dz,a.z+n*dz+offset*dx])
      const from=at(startAt),to=at(1)
      if(!mineLine(from.x,from.z,to.x,to.z))continue
      for(let n=startAt;n>=1;n-=speed){
        const h=at(n)
        if(!mineAggressive(a,h))continue
        const before=nearby.filter(b=>baseline(b,h))
        const after=nearby.filter(b=>mineAggressive(b,h))
        assert(after.includes(a))
        if(before.length===1)stats.soloBefore++
        if(after.length===1)stats.soloAfter++
        if(dx&&dz)stats.diagonal++
        stats[speed===1?'walk':'run']++
        for(const b of before){
          const actor={...b,foe:null}
          const probe={hero:h,worldTick:1,step(){},fight(){}}
          advanceMine(probe,actor,.6)
          if(b===a)assert.equal(actor.foe,h.id,b.id)
          assert.equal(actor.foe===h.id,after.includes(b),b.id+' acquisition')
          stats.probes++
        }
        break
      }
    }
  }
}
console.log(stats)
assert(stats.soloAfter>stats.soloBefore)


// Observe actual Game movement for two cycles. Replay every timing against each
// straight lane. The fourth tile is a control outside the patrol's sight.
const sim=new Game()
Object.assign(sim.hero,{x:1050,z:-126})
sim.save=()=>{throw Error('unexpected save')}
const patrols=sim.rivals.filter(a=>a.mineSlot&&a.lead)
const paths=new Map(patrols.map(a=>[a,[]]))
for(let n=0;n<72;n++){
  sim.worldTick=n+1
  sim.botBudget={left:1000}
  for(const a of patrols){
    sim.tickActor(a,.6)
    sim.bot(a,0,.6)
    paths.get(a).push({x:a.x,z:a.z})
  }
}
const sweep={leaders:patrols.length,missed:[],inner:0,slips:0,outer:0,outerClear:0,invalid:0}
for(const [a,path] of paths){
  const [from,to]=a.card.route.map(point)
  const len=dist(from,to),dx=Math.sign(to.x-from.x),dz=Math.sign(to.z-from.z)
  const period=a.card.period
  if(!path.some(p=>!dist(p,to))||!path.some(p=>!dist(p,from)))sweep.missed.push(a.id)
  for(const p of path){
    assert.equal(dist(p,from)+dist(p,to),len)
    assert(dx?p.z===from.z:p.x===from.x)
  }
  for(const offset of [-4,-3,3,4]){
    const at=n=>point([from.x+dx*n-dz*offset,from.z+dz*n+dx*offset])
    const start=at(-1),end=at(len+1)
    if(!mineLine(start.x,start.z,end.x,end.z)){sweep.invalid++;continue}
    for(const speed of [1,2])for(const dir of [-1,1])for(let phase=0;phase<period;phase++){
      let caught=false
      for(let t=0;t*speed<=len+2;t++){
        const h=at(dir===1?t*speed-1:len+1-t*speed)
        const p=path[period+(phase+t)%period]
        if(mineAggressive({...a,...p},h)){caught=true;break}
      }
      if(Math.abs(offset)===3){sweep.inner++;if(!caught)sweep.slips++}
      else {sweep.outer++;if(!caught)sweep.outerClear++}
    }
  }
}
console.log(sweep)
assert.equal(sweep.leaders,70)
assert(stats.blocked>0&&stats.guardEdges>0&&sweep.inner>0)

assert.deepEqual(sweep.missed,[])
assert.equal(sweep.slips,0)
assert.equal(sweep.outerClear,sweep.outer)

const realm=new Realm(null,()=>false,{encounters:true})
const peer=realm.join('runner','Runner')
const solo=new Game()
for(const game of [solo,peer]){
  game.save=()=>{throw Error('unexpected save')}
  const a=game.rivals.find(b=>b.mineSlot&&b.card.kind==='Vein guard'&&
    mineLine(b.x+2,b.z+4,b.x+4,b.z+2)&&shotClear(b,point([b.x+3,b.z+3]),3))
  const h=game.hero
  const games=game===peer?[realm.sim,peer]:[solo]
  beginRound(games,31)
  Object.assign(h,{x:a.x+2,z:a.z+4,level:150,hp:100})
  game.running=true
  game.energy=100
  assert(!mineAggressive(a,h,31))
  game.step(h,{x:a.x+4,z:a.z+2},1,.6,true)
  assert.equal(h.tileTick,31)
  assert.equal(h.tileTrail.length,2)
  assert(!mineAggressive(a,h))
  assert(mineAggressive(a,h,31))
  assert(!mineAggressive(a,{...h,x:h.x+1},31))
  advanceMine(game,a,.6)
  assert.equal(a.foe,h.id)
  endRound(games)
  beginRound(games,32)
  assert(!mineAggressive({...a,...a.home},h,game.worldTick))
  endRound(games)
}
for(const a of actors.filter(b=>b.crossingGuard)){
  assert.equal(a.mineDetect,3)
  assert(mineAggressive(a,{...point([a.x,a.z]),level:150}))
}
console.log('Solo and Realm run corners passed. Crossing sentries:',actors.filter(a=>a.crossingGuard).length)
