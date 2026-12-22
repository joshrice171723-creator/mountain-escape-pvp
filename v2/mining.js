import {combatDistance} from './combat-grid.js'
import {PACK_SIZE} from './pack-size.js'

import {stock} from './resource-stock.js'
import {clearLine} from './navigation.js'
import {MAX_XP,levelForXP} from './resource-xp.js'
import {oreSites} from './ore-fields.js'
import {miningForges} from './forge-sites.js'

const raw={
  obsidianShard:'Obsidian shard',wyrmOre:'Wyrm ore',blacksteelBar:'Blacksteel bar',obsidianBar:'Obsidian bar',dragonsteelBar:'Dragonsteel bar',
  ironOre:'Iron ore',coal:'Coal',mithrilOre:'Mithril ore',adamantOre:'Adamant ore',runiteOre:'Runite ore',
  ironBar:'Iron bar',steelBar:'Steel bar',mithrilBar:'Mithril bar',adamantBar:'Adamant bar',runiteBar:'Runite bar'
}
// Traders pay one quarter of list price. Each rock is worth selling alone,
// and smelting retains the value of coal and other secondary ingredients.
const materialPrices={
  ironOre:4,coal:8,mithrilOre:16,adamantOre:28,runiteOre:44,obsidianShard:72,wyrmOre:136,
  ironBar:8,steelBar:24,blacksteelBar:32,mithrilBar:56,adamantBar:88,runiteBar:120,obsidianBar:144,dragonsteelBar:256
}
export function registerMining(item){
  for(const [id,name] of Object.entries(raw)){
    const bar=id.endsWith('Bar')
    item(id,name,bar?4:1,'raw',bar?'bar':'ore',bar?'Smith at a forge.':'Smelt at a forge.',
      1,null,{},{monsterOnly:true,requirement:null,shopPrice:materialPrices[id]})
  }
}
// The deepest seams pay for the longer trip. Existing normal seams and
// pick IDs remain available at the original levels.
export const miningNodes=oreSites.map(([id,x,z,ore,level])=>({
  id,x,z,ore,level,name:(level>60?'Rich ':'')+raw[ore],yield:level>60?2:1,
  xp:level===92?2080:level===80?580:level===70?410:8+2*level
}))
export const veinTypes=[...new Map(miningNodes.map(n=>[n.ore+':'+n.level,n])).values()].sort((a,b)=>a.level-b.level)
export const swingTime=(tool,level)=>tool.id==='dragonsteel'&&level>=85?.6:tool.seconds
export {miningForges} from './forge-sites.js'
export const picks=[
  ['basic','Basic pickaxe',1,0,3.2],['iron','Iron pickaxe',2,35,2.4],
  ['steel','Steel pickaxe',5,120,1.7],['mithril','Mithril pickaxe',20,350,1],
  ['adamant','Adamant pickaxe',30,700,.95],['runite','Runic pickaxe',40,1400,.9],
  ['obsidian','Obsidian pickaxe',50,2800,.85],['dragonsteel','Dragonsteel pickaxe',60,5600,.8]
].map(([id,name,level,price,seconds])=>({id,name,level,price,seconds}))
const recipes=[]
export {recipes as forgeRecipes}
export function smithingAward(r){
  return r.action==='smelt'?14+3*r.level:(20+2*r.level)*Object.values(r.inputs).reduce((sum,n)=>sum+n,0)
}
function recipe(action,id,name,level,inputs,upgrade){
  const needs=Object.entries(inputs).map(([key,n])=>n+' × '+raw[key]).join(' + ')
  recipes.push({action,id,name,level,needs,inputs,upgrade})
}
for(const [metal,tier,level,inputs] of [
  ['iron',1,1,{ironOre:1}],['steel',2,5,{ironOre:1,coal:2}],
  ['blacksteel',4,10,{ironOre:1,coal:3}],['mithril',5,20,{mithrilOre:1,coal:4}],
  ['adamant',6,30,{adamantOre:1,coal:6}],['runite',3,40,{runiteOre:1,coal:8}],
  ['obsidian',7,50,{obsidianShard:1,ironOre:1,coal:6}],['dragonsteel',8,60,{wyrmOre:1,runiteOre:1,coal:8}]
]){
  const bar=metal+'Bar',label=metal==='runite'?'Runic':raw[bar].split(' ')[0]
  recipe('smelt',bar,raw[bar],level,inputs)
  for(const [key,name,count] of [
    ['medHelm','medium helm',1],['helm','helm',2],['fullHelm','full helm',2],
    ['armor','mail',3],['chain','chain mail',3],['plate','chest plate',5],['legs','leg armor',3],
    ['boots','boots',1],['gloves','gloves',1],['roundShield','round shield',2],
    ['squareShield','square shield',2],['shield','kite shield',3],['dagger','dagger',1],
    ['sword','long sword',2],['hatchet','hatchet',2]
  ])recipe('smith',key+tier,label+' '+name,level,{[bar]:count})
  const tool=picks.find(p=>p.id===metal)
  if(tool)recipe('smith',metal+'Pick',tool.name,tool.level,{[bar]:2},metal)
}
const clean=x=>Number.isFinite(x)?Math.max(0,Math.min(MAX_XP,Math.floor(x))):0
export function miningData(s){
  const mineXP=clean(s?.mineXP),smithXP=clean(s?.smithXP)
  const pick=picks.find(p=>p.id===s?.pick&&p.level<=levelForXP(mineXP))?.id??'basic'
  return {mineXP,smithXP,pick,jewelXP:clean(s?.jewelXP)}
}
const rockStock=stock(1,1)
export const respawnSeconds={ironOre:8,coal:12,mithrilOre:24,adamantOre:40,runiteOre:65,obsidianShard:90,wyrmOre:120}
export function oreTimers(realm){
  const now=Date.now()
  return Object.fromEntries([...rockStock.pool({resourceRealm:realm})].filter(([,e])=>e.until>now).map(([id,e])=>[id,e.until]))
}
export function restoreOreTimers(realm,timers){
  const pool=rockStock.pool({resourceRealm:realm}),now=Date.now()
  for(const {id} of miningNodes){
    const until=timers?.[id]
    if(Number.isFinite(until)&&until>now)pool.set(id,{left:0,until})
  }
}
const remaining=rockStock.seconds
const distance=(g,p)=>Math.hypot(g.hero.x-p.x,g.hero.z-p.z)
const near=(g,p)=>combatDistance(g.hero,p)<=3.2&&clearLine(g.hero.x,g.hero.z,p.x,p.z)
const toolFor=g=>picks.find(p=>p.id===g.pick)??picks[0]
// The server rolls once per completed swing. Clients use the same odds from the snapshot.
export function mineRate(level,tool,node){
  const percent=level<node.level?0:Math.min(98,48+6*picks.indexOf(tool)+Math.floor((level-node.level)*.4))
  const average=percent?(100/percent).toFixed(2)+' swings on average':'locked · no swings'
  const detail=tool.name+' · Mining '+node.level+' required · '+percent+'% per swing · '+average+' · '+node.yield+' ore · '+node.xp+' XP'
  return {percent,detail}
}
export function mineRates(g){
  const level=g.mineXP==null?g.mining?.mining??1:levelForXP(g.mineXP)
  const tool=toolFor(g.pick==null?g.mining??{}:g)
  return veinTypes.map(n=>({name:n.name,detail:mineRate(level,tool,n).detail}))
}
export function miningState(g){
  const data=miningData(g)
  return {mining:levelForXP(data.mineXP),smithing:levelForXP(data.smithXP),pick:data.pick,picks,
    nodes:miningNodes.filter(n=>distance(g,n)<=45).map(n=>({...n,seconds:remaining(g,n),odds:mineRate(levelForXP(data.mineXP),toolFor(data),n).detail})),
    forges:miningForges,recipes:recipes.map(({action,id,name,level,needs})=>({action,id,name,level,needs})),
    status:g.miningStatus||'Use a pickaxe within 3.2 units of a rock.',active:g.miningJob?.node.id||false,
    ...(g.miningJob?.node.id.startsWith('shaftD-')?{strike:1-Math.max(0,g.miningJob.seconds)/swingTime(toolFor(g),levelForXP(g.mineXP))}:{})}
}
function report(g,message,success=false){
  g.miningStatus=message
  if(success)g.save?.()
  return success
}
function available(g){
  return g.hero.hp>0&&!g.inDuel?.()&&!g.shortcut&&!g.hero.upper&&!g.hero.glider&&
    g.hero.towerY==null&&g.hero.galleryY==null&&!g.flightOfStairs&&g.social?.trade?.status!=='open'
}
export function canWorkForge(g,site){
  return available(g)&&near(g,site)
}
function upgradeError(g,p){
  if(p.level<=toolFor(g).level)return 'You already own this pickaxe or a better one.'
  if(levelForXP(g.mineXP)<p.level)return 'Requires Mining '+p.level+'.'
}
export function miningCommand(g,action,id){
  if(action==='stop'){
    g.miningJob=null
    g.miningStatus='Mining stopped.'
    return true
  }
  if(!available(g))return report(g,'You cannot work here.')
  if(g.miningJob)return report(g,'Finish or stop mining first.')
  if(action==='mine'){
    const node=miningNodes.find(n=>n.id===id)
    if(!node||!near(g,node))return report(g,'Move within 3.2 units of the rock.')
    if(levelForXP(g.mineXP)<node.level)return report(g,'Requires Mining '+node.level+'.')
    if(remaining(g,node))return report(g,'The rock is depleted.')
    if(g.usedSlots(g.bag)+node.yield>PACK_SIZE)return report(g,node.yield>1?'Free two bag slots for a rich vein.':'Inventory full.')
    g.miningJob={node,x:g.hero.x,z:g.hero.z,seconds:swingTime(toolFor(g),levelForXP(g.mineXP))}
    g.miningStatus='Mining '+node.name.toLowerCase()+'…'
    return true
  }
  if(!miningForges.some(f=>near(g,f)))return report(g,'Move within 3.2 units of a forge.')
  if(action==='pick'){
    const p=picks.find(p=>p.id===id)
    if(!p)return false
    const error=upgradeError(g,p)
    if(error)return report(g,error)
    if(!(g.gold>=p.price))return report(g,'Not enough gold.')
    g.gold-=p.price
    g.pick=p.id
    return report(g,p.name+' equipped.',true)
  }
  const r=recipes.find(r=>r.action===action&&r.id===id)
  if(!r)return false
  if(g.forgeReadyAt>Date.now())return report(g,'Wait one second between forge actions.')
  if(levelForXP(g.smithXP)<r.level)return report(g,'Requires Smithing '+r.level+'.')
  if(r.upgrade){
    const error=upgradeError(g,picks.find(p=>p.id===r.upgrade))
    if(error)return report(g,error)
  }
  const bag=g.bag.slice()
  for(const [material,n] of Object.entries(r.inputs)){
    for(let i=0;i<n;i++){
      const index=bag.indexOf(material)
      if(index<0)return report(g,'Requires '+r.needs+'.')
      bag.splice(index,1)
    }
  }
  if(r.upgrade)g.pick=r.upgrade
  else bag.push(r.id)
  g.hero.bag=bag
  g.forgeReadyAt=Date.now()+1000
  const xp=smithingAward(r)
  g.smithXP=clean(g.smithXP+xp)
  return report(g,r.name+' made. +'+xp+' Smithing XP.',true)
}
export function tickMining(g,dt,random=Math.random){
  const job=g.miningJob
  if(!job)return
  const {node}=job
  if(!available(g)||distance(g,job)>.15||!near(g,node)){
    g.miningJob=null
    return report(g,'Mining interrupted.')
  }
  if(remaining(g,node)){g.miningJob=null;return report(g,'Rock depleted.')}
  if(!Number.isFinite(dt)||dt<=0)return
  job.seconds-=dt
  if(job.seconds>0)return
  g.miningJob=null
  if(remaining(g,node))return report(g,'Another miner took the ore.')
  if(g.usedSlots(g.bag)+node.yield>PACK_SIZE)return report(g,node.yield>1?'Free two bag slots for a rich vein.':'Inventory full.')
  const tool=toolFor(g)
  const {percent}=mineRate(levelForXP(g.mineXP),tool,node)
  if(!percent)return report(g,'Mining level too low.')
  if(random()*100>=percent){
    job.seconds+=swingTime(tool,levelForXP(g.mineXP))
    g.miningJob=job
    return report(g,'No ore this swing. Mining '+node.name.toLowerCase()+'…')
  }
  rockStock.take(g,node,1000*respawnSeconds[node.ore])
  for(let i=0;i<node.yield;i++)g.bag.push(node.ore)
  const xp=node.xp
  g.mineXP=clean(g.mineXP+xp)
  return report(g,node.name+' mined'+(node.yield>1?' ×'+node.yield:'')+'. +'+xp+' Mining XP.',true)
}

const prospectors=new WeakMap()
// A stationary prospector can select one deposit per stop. Movement resets the choice.
export function tickProspectors(realm,dt,slots,random=Math.random){
  for(const a of realm.sim.roster??[]){
    if(a.interest!=='prospecting')continue
    let g=prospectors.get(a)
    if(a.foe||a.dormant||a.hp<=0||a.moving||a.dest){
      prospectors.delete(a)
      continue
    }
    if(!g||distance(g,g)>.15){
      g={hero:a,x:a.x,z:a.z,resourceRealm:realm,get bag(){return a.bag},
        usedSlots:bag=>slots(bag)+Number(a.gold>0),...miningData({mineXP:a.craftXP.mining,pick:a.pick})}
      prospectors.set(a,g)
      const node=miningNodes.find(n=>Math.abs(a.x-n.x)<=3.2&&near(g,n)&&n.level<=levelForXP(g.mineXP)&&!remaining(g,n))
      if(node)miningCommand(g,'mine',node.id)
    }else if(g.miningJob){
      tickMining(g,dt,random)
      a.craftXP.mining=g.mineXP
    }
  }
}
