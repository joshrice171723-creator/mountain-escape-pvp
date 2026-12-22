import {PACK_SIZE} from './pack-size.js'
import {assertApproach} from './mining-approach.mjs'
import assert from 'node:assert/strict'
import {walkable,pathTo,clearLine,nearestGrid,gridSweep} from './navigation.js'
import {registerArmory} from './equipment.js'
import {MAX_XP,xpForLevel} from './resource-xp.js'
import {updateMiningArt} from './mining-art.js'
import {Scene} from 'three'
import {tickProspectors,restoreOreTimers,oreTimers,respawnSeconds,miningNodes,miningForges,miningData,miningState,miningCommand as run,mineRates,tickMining as swing,registerMining} from './mining.js'

const items={}
function add(id,name,price,slot,icon,desc,tier,style,stats,flags){items[id]={name,slot,icon,...flags}}
registerArmory(add)
registerMining(add)
assert.deepEqual(miningData({mineXP:NaN,smithXP:-1,pick:'mithril'}),{jewelXP:0,mineXP:0,smithXP:0,pick:'basic'})
assert.deepEqual(miningData({mineXP:1e9,smithXP:4.99,pick:'steel'}),{jewelXP:0,mineXP:MAX_XP,smithXP:4,pick:'steel'})
for(const {id,x,z,name,ore} of [...miningNodes,...miningForges]){
  assert(walkable(x,z),name)
  if(ore)assert(!gridSweep(null,x,z,x,z),name)
  if(x>800)continue
  if(process.env.MINING_FOCUSED)continue
  assertApproach({id,x,z,name},process.env.CASTLE_ROUTES==='1')
}
const tickMining=(g,dt)=>swing(g,dt,()=>0)
const realm={}
function miner(resourceRealm=realm){
  return {...miningData(),resourceRoll:()=>0,resourceRealm,hero:{x:-8.5,z:-1.5,hp:15,bag:[]},gold:0,
    get bag(){return this.hero.bag},usedSlots(bag){return bag.length+Number(this.gold>0)}}
}
const retry=miner({})
const rates=mineRates(retry)
assert.equal(rates.length,10)
assert.deepEqual(rates.slice(-3).map(r=>r.name),['Rich Runite ore','Rich Obsidian shard','Rich Wyrm ore'])
assert.match(rates[0].detail,/Basic pickaxe .*48% per swing .*2.08 swings/)
assert.match(rates[1].detail,/Mining 5 required .*0% per swing/)
assert.equal(miningState(retry).nodes[0].odds,rates[0].detail)
assert.deepEqual(mineRates({mining:miningState(retry)}),rates)
assert.match(mineRates({...retry,mineXP:MAX_XP})[0].detail,/87% per swing/)
assert.match(mineRates({...retry,mineXP:MAX_XP,pick:'mithril'})[0].detail,/98% per swing/)
assert(run(retry,'mine','west'))
swing(retry,3.2,()=>.48)
assert.equal(miningState(retry).active,'west')
assert.equal(retry.mineXP,0)
assert.equal(retry.bag.length,0)
assert.equal(miningState(retry).nodes[0].seconds,0)
swing(retry,3.2,()=>.99)
assert(run(retry,'stop'))
assert(!retry.miningJob)
assert(run(retry,'mine','west'))
swing(retry,3.2,()=>.9)
swing(retry,3.2,()=>.4799)
assert.deepEqual(retry.bag,['ironOre'])
assert.equal(retry.mineXP,10)
assert(!retry.miningJob)
const a=miner(),b=miner(),other=miner({})
assert(!run(a,'mine','grottoWest'))
assert(!run(a,'mine','__proto__'))
assert(!run(a,'smith','sword1'))
assert(!miningState(a).nodes.some(n=>n.id==='grottoEast'))
const now=Date.now
let clock=now()
try{
  Date.now=()=>clock
  for(const player of [a,b,other])assert(run(player,'mine','west'))
  tickMining(a,3)
  assert(!a.bag.length)
  for(const player of [a,b,other])tickMining(player,4)
  assert.deepEqual(a.bag,['ironOre'])
  assert.deepEqual(other.bag,['ironOre'])
  assert.deepEqual(b.bag,[])
  const restarted={}
  restoreOreTimers(restarted,JSON.parse(JSON.stringify(oreTimers(realm))))
  assert(!run(miner(restarted),'mine','west'))
  tickMining(a,4)
  assert(!a.miningJob&&!b.miningJob)
  b.hero.bag=[]
  assert(!run(b,'mine','west'))
  clock+=8000
  assert(run(b,'mine','west'))
  b.hero.x++
  tickMining(b,4)
  assert(!b.miningJob&&!b.bag.length)
  assert(run(b,'mine','west'))
  b.hero.hp=0
  tickMining(b,4)
  assert(!b.bag.length)
  assert(run(a,'mine','west'))
  assert(run(a,'stop'))
  tickMining(a,5)
  assert.equal(a.bag.length,1)
  assert(run(a,'mine','west'))
  tickMining(a,4)
  assert.equal(a.bag.length,2)
  assert(run(a,"stop"))
}finally{Date.now=now}
Object.assign(a.hero,miningForges[0])
assert(!run(a,'smith','ironBar'))
try{
  Date.now=()=>clock
  assert(run(a,'smelt','ironBar'))
  clock+=999
  assert(!run(a,'smelt','ironBar'))
  assert.match(a.miningStatus,/one second/)
  clock++
  assert(!run(a,'smith','sword1'))
  assert.deepEqual(a.bag,['ironOre','ironBar'])
  assert(run(a,'smelt','ironBar'))
  clock+=1000
  assert(run(a,'smith','sword1'))
}finally{Date.now=now}
assert.deepEqual(a.bag,['sword1'])
assert(!run(a,'pick','iron'))
a.gold=35
a.mineXP=xpForLevel(2)-1
assert(!run(a,'pick','iron'))
a.mineXP=xpForLevel(2)
assert(run(a,'pick','iron'))
assert.equal(a.gold,0)
assert.equal(a.pick,'iron')
assert(!run(a,'pick','basic'))
assert(!run(a,'pick','steel'))
const c=miner({})
c.hero.bag=Array(PACK_SIZE).fill('ironOre')
assert(!run(c,'mine','west'))
c.hero.bag=[]
Object.assign(c.hero,miningNodes[4])
assert(!run(c,'mine','coalWest'))
c.mineXP=c.smithXP=MAX_XP
for(const r of miningState(c).recipes){
  c.forgeReadyAt=0
  Object.assign(c.hero,miningForges[1])
  c.hero.bag=[]
  for(const input of r.needs.split(' + ')){
    const [n,label]=input.split(' × ')
    const id=Object.keys(items).find(key=>items[key].name===label)
    assert(items[id]?.slot==='raw'&&items[id].monsterOnly&&items[id].requirement===null)
    c.bag.push(...Array(Number(n)).fill(id))
  }
  assert(run(c,r.action,r.id),r.name)
  if(r.id.endsWith('Pick'))assert.equal(c.pick,r.id.slice(0,-4))
  else{
    assert.deepEqual(c.bag,[r.id])
    assert.equal(items[r.id].name,r.name)
  }
}
c.hero.bag=[]
Object.assign(c.hero,miningNodes[6])
assert(run(c,'mine','grottoWest'))
tickMining(c,1)
assert.deepEqual(c.bag,['mithrilOre'])
assert.equal(new Set(miningNodes.map(n=>n.id)).size,miningNodes.length)
const view={scene:new Scene(),game:{hero:{x:0,z:0}}}
updateMiningArt(view)
assert.equal(view.miningModels.length,miningNodes.length+miningForges.length)
for(const model of view.miningModels)assert(model.geometry.attributes.color.array.every(Number.isFinite))
const forge=miner({})
Object.assign(forge.hero,miningForges[0])
const {recipes,picks}=miningState(forge)
assert.deepEqual(picks.map(p=>p.id),['basic','iron','steel','mithril','adamant','runite','obsidian','dragonsteel'])
assert.deepEqual(recipes.filter(r=>r.id.startsWith('hatchet')).map(r=>r.id),['hatchet1','hatchet2','hatchet4','hatchet5','hatchet6','hatchet3','hatchet7','hatchet8'])
for(const [metal,tier,level,coal] of [['adamant',6,30,6],['runite',3,40,8]]){
  const ore=metal+'Ore',bar=metal+'Bar'
  const deep=miner({}),site=miningNodes.find(n=>n.ore===ore)
  assert.equal(site.level,level)
  Object.assign(deep.hero,site)
  deep.mineXP=xpForLevel(level)-1
  assert(!run(deep,'mine',site.id))
  deep.mineXP++
  assert(run(deep,'mine',site.id))
  tickMining(deep,4);tickMining(deep,4)
  assert.deepEqual(deep.bag,[ore])
  assert.equal(deep.mineXP,xpForLevel(level)+(8+2*level))
  assert.equal(miningState(deep).nodes.find(n=>n.id===site.id).seconds,respawnSeconds[ore])
  forge.forgeReadyAt=0
  forge.smithXP=xpForLevel(level)-1
  forge.hero.bag=[ore,...Array(coal).fill('coal')]
  const original=forge.bag.slice()
  assert(!run(forge,'smelt',bar))
  assert.deepEqual(forge.bag,original)
  forge.smithXP++
  forge.bag.pop()
  assert(!run(forge,'smelt',bar))
  assert.deepEqual(forge.bag,original.slice(0,-1))
  forge.bag.push('coal')
  assert(run(forge,'smelt',bar))
  assert.deepEqual(forge.bag,[bar])
  assert.equal(forge.smithXP,xpForLevel(level)+14+3*level)
  for(const piece of ['sword','armor','hatchet']){
    forge.forgeReadyAt=0
    const id=piece+tier
    assert.equal(recipes.find(r=>r.id===id).level,level)
    forge.hero.bag=Array(piece==='armor'?3:2).fill(bar)
    forge.smithXP=xpForLevel(level)-1
    assert(!run(forge,'smith',id))
    forge.smithXP++
    assert(run(forge,'smith',id))
    assert.deepEqual(forge.bag,[id])
    assert.equal(forge.smithXP,xpForLevel(level)+(20+2*level)*(piece==='armor'?3:2))
  }
}
const rival={x:-7,z:-1.5,hp:10,interest:'prospecting',craftXP:{mining:0},bag:[]}
const world={sim:{roster:[rival]}},human=miner(world)
assert(run(human,'mine','west'))
for(let i=0;i<3;i++)tickProspectors(world,4,bag=>bag.length,()=>0)
tickMining(human,4)
assert.deepEqual(rival.bag,['ironOre'])
assert.equal(rival.craftXP.mining,10)
assert.deepEqual(human.bag,[])
console.log('Mining passed.',miningNodes.length,'rock positions,',miningForges.length,'forges,',recipes.length,'recipes, shared respawn, cancellation and pick upgrades.')

