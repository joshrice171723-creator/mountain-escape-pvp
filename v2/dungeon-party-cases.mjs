// Route definitions and observations only. All movement, interactions and combat
// go through the public game actions used by the party runner.
import assert from 'node:assert/strict'
import {dungeonFloor} from './dungeons.js'
import {vaultRails} from './ashen-hall/layout.js'
import {combatDistance} from './combat-grid.js'

export const partyRoles=size=>[
  null,['sword'],['sword','bow'],['sword','bow','staff'],
  ['sword','sword','bow','staff'],['sword','sword','bow','bow','staff']
][size]
export const entryTier=[8,6,6,7,5,9,3,8,10]
export function entryKit(weapon,level,tier){
  if(weapon==='sword')return ['plate','helm','legs','gloves','boots','cape','shield',weapon].map(k=>k+tier)
  const archer=weapon==='bow',grade=level>=85?5:level>=70?4:level>=50?3:level>=30?2:1
  const kit=[(archer?'craftedHide':'craftedRobe')+grade,'gloves'+tier,'cape'+tier,weapon+tier]
  if(level>=35)kit.push(archer?'pinehelm':'duskhelm')
  if(!archer&&level>=35)kit.push('duskshield')
  return kit
}
export function mealAt(level){
  return level<30?'food':level<45?'grilledFish3':level<70?'grilledFish4':'grilledFish5'
}
export function entrySpell(level){
  return level<35?'earth1':level<59?'fire1':level<75?'fire2':'fire3'
}
export function coverLanes(d){
  const rails=d.index===7?vaultRails.map(c=>({...c,floor:1})):d.cover.filter(c=>c.kind==='Rail')
  return rails.flatMap((c,i)=>{
    if(d.index===4){
      const [prey,side]=[['Pine sentries',1],['Cell rats',1],['Iron wardens',-1]][i]
      return [{...c,prey,side}]
    }
    const reach=a=>Math.hypot(a.x-c.x,a.z-c.z)
    const normal=a=>c.w>c.d?c.z-a.z:c.x-a.x
    const m=d.spawns.filter(a=>a.floor===c.floor&&a.kind==='Pack'&&a.card?.style==='melee'&&
      reach(a)<14&&normal(a)!==0).sort((a,b)=>reach(a)-reach(b))[0]
    return m?[{...c,prey:m.label,side:Math.sign(normal(m))}]:[]
  })
}
function findBosses(r){
  return r.monsters.filter(m=>['Boss','Mini-boss','Guardian'].includes(m.kind))
    .sort((a,b)=>a.floor-b.floor||a.level-b.level)
}
export function routePlan(r){
  const d=r.d
  const gate=(name,floor)=>d.gates.find(g=>g.name===name&&(floor==null||g.floor===floor))
  const stair=(letter,to)=>d.gates.find(g=>g.kind==='stair'&&g.letter===letter&&g.nextFloor===to)
  const bosses=findBosses(r)
  assert.equal(bosses.length,[1,1,1,1,3,4,3,1,5][d.index],d.name+' boss roster')
  const [first,second,third,fourth,fifth]=bosses
  const clear=(group,name)=>({kind:'clear',name,group})
  let steps
  switch(d.index){
    case 4:steps=[first,gate('Release captive'),stair('A',2),gate('Shield cart'),second,
      stair('B',3),gate('Cart brake'),third];break
    case 1:steps=[gate('Near wheel'),gate('Far wheel'),first];break
    case 2:steps=[clear('M12O-1-G1','West pen'),gate('West latch'),first];break
    case 6:steps=[stair('A',2),first,gate('Bell loft'),second,stair('B',1),stair('C',3),third];break
    case 3:steps=[first,clear('M12P-1-G3','Lock keepers'),gate('Drain wheel')];break
    case 7:steps=[gate('Guard seal'),gate('Ledger cache'),first];break
    case 0:steps=[clear('M12Q-1-G1','First shardlings'),gate('Resonator'),
      clear('M12Q-1-G1','Echo shardlings'),first,gate('Prism')];break
    case 5:steps=[stair('A',2),first,gate('West anchor'),second,gate('East anchor'),
      stair('C',3),third,gate('Choir seal'),stair('D',4),fourth];break
    case 8:steps=[gate('Cooling well'),first,stair('A',2),second,gate('West valve',2),
      third,gate('East valve',2),stair('B',3),gate('Quench lever'),fourth,stair('C',4),fifth];break
    default:throw Error('Missing route for '+d.name)
  }
  assert(steps.length&&steps.every(Boolean),'Incomplete route for '+d.name)
  assert.deepEqual(steps.filter(s=>bosses.includes(s)).map(a=>a.id),bosses.map(a=>a.id))
  for(const s of steps)if(s.kind==='clear')assert(r.monsters.some(a=>a.encounterId===s.group),s.name)
  return {steps,bosses}
}
export function completeStep(r,p,live){
  if(p.kind==='stair')return live.every(g=>dungeonFloor(g.hero.x,g.hero.z)===p.nextFloor)
  if(p.kind==='clear')return !r.monsters.some(m=>m.encounterId===p.group&&m.hp>0)
  if(p.kind!=='objective')return p.hp===0
  if(p.name==='Guard seal')return live.some(g=>g.bag.includes('guardSeal'))
  if(p.name==='Ledger cache')return !!r.cache&&live.some(g=>!r.cache.pending.has(g.hero.id)&&g.bag.includes('sealFragment'))
  return r.used.has(p.floor+' '+p.name)||r.used.has(p.name)
}
// Respond to a called bell or valve through a real gate. A late response
// still incurs the normal penalty. No special power is granted to a solo player.
export function mechanic(r,live,final){
  const p=final.phase,d=r.d
  if(!p?.due||!final.hp||![6,8].includes(d.index))return
  const east=p.turn%2,what=(east?'East':'West')+(d.index===6?' bell':' valve')
  const last=r.activations.get(what)??-Infinity
  if(last>p.due-(d.index===6?24:20))return
  const soloRope=d.index===6&&r.members.size===1
  const gates=d.gates.filter(c=>c.floor===final.floor&&(soloRope?c.rope!=null:c.name===what))
  const jobs=live.filter(g=>dungeonFloor(g.hero.x,g.hero.z)===final.floor)
    .flatMap(g=>gates.map(gate=>({g,gate,distance:Math.hypot(g.hero.x-gate.x,g.hero.z-gate.z)})))
  return jobs.sort((a,b)=>a.distance-b.distance)[0]
}
export function approach(g,p,r){
  if(p.kind==='clear'){
    const target=r.monsters.filter(m=>m.hp>0&&m.encounterId===p.group)
      .sort((a,b)=>combatDistance(g.hero,a)-combatDistance(g.hero,b))[0]
    if(target)g.walk(target.home.x,target.home.z)
  }else if(p.kind==='stair'&&dungeonFloor(g.hero.x,g.hero.z)===p.nextFloor)return
  else if(p.hp)g.walk(p.home.x,p.home.z)
  else if(p.name==='Ledger cache'&&!g.bag.includes('guardSeal'))g.walk(p.x,p.z)
  else g.enterGate(p.id)
}

// Boss count includes the mandatory mini-bosses. The Vault guardian is
// optional. Opening its Ledger cache is the primary completion condition.
export function tracker(r,team,ordered){
  const log=ordered.map((a,i)=>({
    id:a.encounterId,actorId:a.id,number:i+1,total:ordered.length,name:a.name.replace(/^M\d+ /,''),level:a.level,floor:a.floor,
    optional:r.d.index===7,entered:null,killed:null,lowest:a.maxHp,maximum:a.maxHp
  }))
  const mobs=new Map()
  const party=()=>team.map(g=>({level:g.hero.level,hp:g.hero.hp,food:g.food,alive:g.run===r&&g.hero.hp>0}))
  const snapshot=t=>({tick:t,party:party()})
  const dead=new Set()
  function observe(t){
    const paid=new Set(r.awards.paid)
    for(const [i,a] of ordered.entries()){
      const record=log[i]
      if(record.killed)continue
      record.lowest=Math.min(record.lowest,a.hp)
      if(a.hp<a.maxHp||a.foe||a.engaged||paid.has(a.id))record.entered??=snapshot(t)
      if(!a.hp&&paid.has(a.id))record.killed=snapshot(t)
    }
    for(const a of r.monsters){
      if(ordered.includes(a)||dead.has(a.id)||!(a.foe||a.engaged||a.hp<a.maxHp||paid.has(a.id)))continue
      const key=a.name+' '+a.level
      if(!mobs.has(key))mobs.set(key,{name:a.name,level:a.level,seen:new Set(),kills:0})
      const m=mobs.get(key)
      m.seen.add(a.id)
      if(!a.hp){m.kills++;dead.add(a.id)}
    }
  }
  function evidence(){
    const fought=[...mobs.values()].map(({seen,...row})=>({...row,engaged:seen.size}))
    return {encounters:log,mobs:fought,opened:r.cache?.count||0,objectives:[...r.used]}
  }
  return {observe,evidence}
}
