import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {Game} from './game.js'
import {Realm} from './realm.js'
import {mineZones} from './mine-cards.js'
import {mineClearance,mineComponent,MINE_GATES} from './mines.js'
import {stands} from './mine-stands.mjs'
import {gridSweep} from './navigation.js'
import {advanceMine,mineDeath} from './mine-life.js'

const solo=new Game(),realm=new Realm(null,()=>false,{encounters:true}),peer=realm.join('miner','Miner')
const coord=a=>[a.x,a.z]
const dist=([x,z],[u,v])=>Math.max(Math.abs(x-u),Math.abs(z-v))
const report=[]
for(const [i,zone] of mineZones.entries()){
  const homes=zone.groups.flatMap(c=>c.pts.map((p,j)=>({id:c.card+'-'+(j+1),p})))
  const rows=[]
  for(const c of zone.groups){
    for(const p of c.pts){
      assert.equal(mineComponent(...p),i)
      assert(mineClearance(...p,2.5),c.card+' clearance')
      assert(!stands.some(([,at,stand])=>dist(stand,p)<2||dist(at,p)<1.5),c.card+' ore stand')
      assert(!MINE_GATES.some(g=>g.id.startsWith('mine-out')&&dist(coord(g),p)<8))
      for(const q of c.pts)if(q!==p)assert(!c.pts.some(r=>q[0]*2===p[0]+r[0]&&q[1]*2===p[1]+r[1]),c.card+' row')
    }
    if(c.rail){
      const [[x,z],[u,v]]=c.pull
      for(let n=0;n<=4;n++)assert(!homes.some(({p})=>dist(p,[x+(u-x)*n/4,z+(v-z)*n/4])<=2),c.card+' blocked retreat')
    }
    rows.push([c.card,c.pts])
  }
  const guarded=stands.filter(([id,at])=>id[0]===zone.id.at(-1)&&homes.some(({p})=>dist(at,p)<=3)).map(([id])=>id)
  assert.equal(guarded.length,[11,13,15,17][i])
  const card=zone.groups.find(c=>c.wanderer)
  const [start,end]=card.route, [pass,far]=card.bypass
  assert(gridSweep(null,...pass,...far),card.card+' passing lane')
  const modes={}
  for(const [g,mode] of [[solo,'solo'],[peer,'realm']]){
    const h=g.hero
    const actors=g.rivals.filter(a=>a.mineZone===zone.id)
    const mover=actors.find(a=>a.card===card&&a.lead)
    Object.assign(h,{x:pass[0],z:pass[1],hp:5000,maxHp:5000})
    for(const a of actors){a.hp=0;mineDeath(a);a.mineUntil=Date.now()-1}
    g.worldTick=(g.worldTick??0)+1
    for(const a of actors){advanceMine(g,a,.6);assert(a.hp>0,a.id+' respawn');assert.deepEqual(coord(a),coord(a.home))}
    const positions=[coord(mover)]
    const tick=()=>{g.worldTick++;g.botBudget={left:100};g.tickActor(mover,.6);g.bot(mover,0,.6)}
    for(let n=0;n<card.period;n++){
      const t=Math.min(14,n)/14
      h.x=pass[0]+(far[0]-pass[0])*t
      h.z=pass[1]+(far[1]-pass[1])*t
      tick()
      assert(!mover.foe,'Open lane '+mover.id)
      assert(gridSweep(mover,...positions.at(-1),mover.x,mover.z))
      positions.push(coord(mover))
    }
    assert.deepEqual(positions[14],end)
    assert.deepEqual(positions.at(-1),start)
    for(let n=0;n<14;n++)tick()
    assert.deepEqual(coord(mover),end)
    h.x=end[0]+Math.sign(pass[0]-start[0])
    h.z=end[1]+Math.sign(pass[1]-start[1])
    tick()
    assert.equal(mover.foe,h.id)
    assert(!actors.some(a=>a!==mover&&a.foe===h.id))
    const out=MINE_GATES.find(p=>p.id.startsWith('mine-out')&&mineComponent(p.x,p.z)===i)
    Object.assign(h,{x:out.x,z:out.z})
    mover.hp--
    let n=0
    do{tick();n++}while((mover.foe||mover.returning)&&n<=30)
    assert(!mover.foe&&!mover.returning&&mover.hp===mover.maxHp,mover.id+' leash')
    assert.deepEqual(coord(mover),start)
    modes[mode]={positions,resetTicks:n,respawns:actors.length}
  }
  const chambers=[
    [[1036,-134],[1028,-244],[1131,-285],[1131,-89],[1073,-250],[1176,-297],[1143,-165]],
    [[1491,-222],[1257,-157],[1256,-260],[1423,-115],[1367,-259]],
    [[1443,-734],[1366,-471],[1446,-593],[1279,-583],[1508,-431],[1250,-704],[1494,-744],[1555,-438],[1326,-558],[1411,-445]],
    [[983,-559],[1153,-588],[999,-797],[1074,-700],[1119,-448],[1156,-809],[1148,-466]]
  ][i].map(([x,z])=>{
    const center=[x+.5,z-.5]
    const nearest=homes.slice().sort((a,b)=>dist(a.p,center)-dist(b.p,center))[0]
    assert(dist(nearest.p,center)<=12,zone.id+' empty chamber '+center)
    return {center,nearest}
  })
  report.push({chambers,id:zone.id,name:zone.name,groups:rows,guarded,wanderer:card.card,route:card.route,bypass:card.bypass,modes})
  console.log(zone.id,homes.length,guarded.length,card.card,modes.solo.resetTicks,modes.realm.resetTicks)
}
if(process.argv.includes('--write'))writeFileSync('mine-placement.json',JSON.stringify(report))
