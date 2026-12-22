// In-process Realm trial. Only initial gear, skill XP, party and the surface start are staged.
// Compare a direct approach, deliberate safe spots, and coordinated dodges on the same route.
import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {SKILLS,ITEMS} from './game.js'
import {PACK_SIZE} from './pack-size.js'
import {combatLevel,xpForLevel,validBuild} from './progression.js'
import {DUNGEONS,dungeonFloor} from './dungeons.js'
import {nearestGrid,serviceRoutes} from './navigation.js'
import {beginRound,endRound,STEP,TICK_MS} from './gameplay-clock.js'

const keep=DUNGEONS.find(d=>d.name==='Blackpine Keep')
const gate=name=>keep.gates.find(g=>g.name===name)
const stair=n=>keep.gates.find(g=>g.kind==='stair'&&g.nextFloor===n&&g.floor<n)
const entry=keep.gates[0]
const roles=['sword','sword','bow','bow','staff']
const trace=process.argv.includes('--trace')
const tactics=process.env.TACTICS||'direct'
const west=process.env.ROUTE==='west'
assert(['direct','cover','team'].includes(tactics))
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
// Play through the same inputs as a player. Never change encounter geometry,
// monster positions, enemy targets, attack times or the linked-pull rules.
import {shotClear,meleeContact,combatDistance} from './combat-grid.js'
import {greedyStep} from './monster-pursuit.js'
import {gridSweep} from './navigation.js'
const rows=[['Pine sentries',1],['Cell rats',1],['Iron wardens',-1]]
const lanes=keep.cover.filter(c=>c.kind==='Rail').map((t,i)=>({...t,prey:rows[i][0],side:rows[i][1]}))
const across=(p,t)=>((t.w>t.d?p.z-t.z:p.x-t.x)*t.side)
const along=(p,t)=>t.w>t.d?p.x-t.x:p.z-t.z
const atLane=(t,i)=>{
  const depth=(1+Math.floor(i/3))*t.side,side=[-1,1,0,-1,1][i]
  return t.w>t.d?{x:t.x+side,z:t.z+depth}:{x:t.x+depth,z:t.z+side}
}
function railShot(h,a){
  if(!a||a.style!=='melee'||h.style==='melee'||meleeContact(a,h)||!shotClear(h,a,10)||greedyStep(a,h))return
  return lanes.find(c=>across(a,c)<0&&across(h,c)>0&&Math.abs(along(a,c))<=2.5&&Math.abs(along(h,c))<=2.5&&combatDistance(c,a)<=3)
}
function avoidWarning(g,view,focus){
  const h=g.hero
  const danger=p=>view.some(c=>Math.hypot(c.x-p.x,c.z-p.z)<=c.r)
  if(!view.length||!danger(h))return false
  let best,low=Infinity
  for(let dx=-3;dx<=3;dx++)for(let dz=-3;dz<=3;dz++){
    const q={x:h.x+dx,z:h.z+dz}
    if(danger(q)||!gridSweep(h,h.x,h.z,q.x,q.z))continue
    const score=Math.hypot(dx,dz)+(focus?.hp?(h.style==='melee'?combatDistance(q,focus)*.5:shotClear(q,focus,9)?0:2):0)
    if(score<low){best=q;low=score}
  }
  if(!best)return false
  if(!g.running&&g.energy>4)g.toggleRun()
  if(g.goal?.x!==best.x||g.goal?.z!==best.z)g.walk(best.x,best.z)
  return true
}
function useRail(g,i,t,prey,progress){
  const h=g.hero
  if(roles[i]==='sword'&&h.style==='melee'&&!g.setStyle('ranged'))return false
  const dest=atLane(t,i)
  if(progress<25&&combatDistance(dest,h)>0){
    if(g.goal?.x!==dest.x||g.goal?.z!==dest.z)g.walk(dest.x,dest.z)
    return true
  }
  const sight=prey.filter(a=>shotClear(h,a,h.style==='magic'?8:10))
  const victim=sight.sort((a,b)=>Number(b.foe===h.id)-Number(a.foe===h.id)||a.hp-b.hp||distance(h,a)-distance(h,b))[0]
  if(!victim)return false
  if(g.targetId!==victim.id)g.target(victim.id)
  return true
}

// Example: PACK_POWER=7 BOSS_HP=1.4 LEVEL=25 SEED=1 SAMPLES=2 node blackpine-party-play.mjs --trace
const option=(name,fallback,min=0,integer=false)=>{
  const n=Number(process.env[name]??fallback)
  assert(Number.isFinite(n)&&n>=min&&(!integer||Number.isSafeInteger(n)),name)
  return n
}
const level=option('LEVEL',20,1,true),tier=option('TIER',5,1,true),meals=option('FOOD',20,0,true)
const runes=option('RUNES',600,1,true),arrows=option('ARROWS',400,1,true)
const modifiers=group=>({
  hp:option(group+'_HP',1,.01),
  power:option(group+'_POWER',0,0,true),
  skill:option(group+'_SKILL',0,0,true),
  special:option(group+'_SPECIAL',1,.01)
})
const pack=modifiers('PACK'),bosses=modifiers('BOSS')
// All modifiers belong to this trial's fresh monsters. Never write to shared encounter cards.
function tune(a){
  const m=a.kind==='Pack'?pack:bosses
  if(m.hp!==1)a.maxHp=a.hp=Math.ceil(a.maxHp*m.hp)
  a.gearPower+=m.power
  a.beastSkill+=m.skill
  if(a.card.clock&&m.special!==1){
    const clock=a.card.clock.slice()
    clock[3]*=m.special
    a.card={...a.card,clock}
  }
}
function prepare(realm,party,id,i){
  const g=realm.join(id,id),h=g.hero,weapon=roles[i]
  realm.social.parties.set(id,party)
  for(const key of Object.keys(SKILLS)){
    g.levels[key]=level
    g.skillXP[key]=xpForLevel(level)*12
  }
  // Odd levels can fall one point short under the scaled strongest-style formula.
  if(combatLevel(g.levels)<level){
    g.levels.hitpoints++
    g.skillXP.hitpoints=xpForLevel(g.levels.hitpoints)*12
  }
  g.stats()
  assert(validBuild(g))
  for(const key of ['plate','helm','legs','gloves','boots','cape',...(weapon==='bow'?[]:['shield']),weapon]){
    const item=key+tier
    assert(g.use(g.bag.push(item)-1),item)
    assert.equal(g.equipped[ITEMS[item].slot],item)
  }
  if(weapon==='staff'){
    const spell=level>=40?'earth2':level>=20?'earth1':'spark'
    assert(g.setSpell(spell));assert.equal(g.spell,spell)
    if(spell!=='spark')for(const id of ['fireRune','voidRune'])g.bag.push(...Array(Math.ceil(runes/2)).fill(id))
  }
  if(weapon!=='sword')g.bag.push(...Array(weapon==='bow'?arrows:runes).fill(weapon==='bow'?'arrow':'rune'))
  if(weapon==='sword')g.bag.push('bow'+tier,...Array(arrows).fill('arrow'))
  g.bag.push(...Array(meals).fill('food'))
  assert(g.usedSlots(g.bag)<=PACK_SIZE)
  assert(!h.inactive&&!h.immortal&&!g.testUnlock)
  assert.equal(h.level,level)
  assert.equal(h.style,ITEMS[weapon+tier].style)
  h.hp=h.maxHp
  Object.assign(h,nearestGrid(h,entry.x,entry.z))
  assert(g.enterGate(entry.id))
  return g
}
function trial(seed){
  const started=performance.now()
  let state=seed*477+177,t=0
  const start=Date.now()
  Date.now=()=>start+t*TICK_MS
  Math.random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
  const realm=new Realm(),party=new Set(roles.map((_,i)=>'ally'+i))
  const team=[...party].map((id,i)=>prepare(realm,party,id,i))
  const combatXP=g=>['attack','strength','ranged','magic','defence','hitpoints','prayer'].reduce((sum,k)=>sum+g.skillXP[k],0)
  const initial=team.map(combatXP)
  const food=team.map(()=>0),damage=team.map(()=>0)
  const deaths=[],safeShots=lanes.map(()=>0),safeTargets=new Set(),safeTicks=lanes.map(()=>0)
  let dodges=0,railTime=0,previousRail,coveredAttacks=0
  const laneStart=new Map()
  function step(){
    beginRound(team,++t)
    serviceRoutes(3)
    for(const g of team)g.tick(STEP,false)
    realm.dungeons.tick(STEP)
    endRound(team)
    for(const [i,g] of team.entries()){
      for(const e of g.events)if(e.actorId===g.hero.id){
        if(e.type==='damage')damage[i]+=e.amount
        if(e.type==='attack'&&e.style!=='melee'){
          const target=g.run?.monsters.find(a=>a.id===e.targetId)
          const c=railShot(g.hero,target)
          if(c){safeShots[lanes.indexOf(c)]++;safeTargets.add(target.id);if(target.foe===g.hero.id)coveredAttacks++}
        }
        if(e.type==='death'){
          deaths.push([t,i,e.text.split(' defeated')[0],food[i]])
          if(trace)console.log('down',t,i,g.hero.x,g.hero.z,food[i])
        }
      }
      g.events.length=0
    }
  }
  step()
  const r=team[0].run
  assert(r&&team.every(g=>g.run===r))
  assert.equal(r.monsters.length,keep.spawns.length)
  for(const a of r.monsters)tune(a)
  const boss=name=>r.monsters.find(m=>m.name===name)
  const venn=boss('Marshal Venn')
  const route=[...(west?lanes.slice(0,2).map((c,i)=>({kind:'rally',name:c.prey+' rail',c,i,...atLane(c,2)})):[]),boss('M1 Gaoler Tarn'),gate('Release captive'),stair(2),gate('Shield cart'),
    boss('M2 Captain Vey'),stair(3),gate('Cart brake'),venn]
  assert(route.every(Boolean))
  const alive=()=>team.filter(g=>g.hero.hp>0&&g.run===r)
  const kills=()=>r.monsters.filter(m=>!m.hp).length
  const report=()=>team.map(g=>[g.hero.x,g.hero.z,g.hero.hp,g.food,g.targetId,g.goal?.id??g.goal?.x])
  const milestone=[],levels=()=>team.map(g=>g.hero.level)
  let atVenn,lowestVennHp=venn.hp
  let next=0,focus,lastMove=t,prior=''
  while(t<7000&&alive().length&&venn.hp>0){
    const live=alive(),objective=route[next]
    const done=objective.kind==='rally'?live.some(g=>distance(g.hero,objective)<4)&&!r.monsters.some(a=>a.hp&&a.foe&&distance(a,objective)<17)||t-(laneStart.get(objective.c)??t)>195:objective.kind==='stair'?live.every(g=>dungeonFloor(g.hero.x,g.hero.z)===objective.nextFloor):
      objective.kind==='objective'?r.used.has(objective.name):!objective.hp
    if(done){
      if(trace)console.log('done',t,objective.name,kills(),food)
      milestone.push([t,objective.name,kills()])
      next++
      continue
    }
    if(!focus?.hp||(!focus.foe&&!focus.engaged&&focus!==objective)){
      const attackers=r.monsters.filter(a=>a.hp>0&&a.foe&&live.some(g=>distance(g.hero,a)<=14))
      const nearest=a=>Math.min(...live.map(g=>distance(g.hero,a)))
      focus=attackers.sort((a,b)=>nearest(a)-nearest(b))[0]
      if(!focus&&objective.hp&&nearest(objective)<=12)focus=objective
      if(!atVenn&&focus===venn)atVenn={t,levels:levels(),food:live.map(g=>g.food)}
      if(trace&&focus)console.log('fight',t,focus.name,focus.id,focus.x,focus.z,attackers.length)
    }
    const warned=tactics==='team'?r.monsters.flatMap(a=>a.warning?.circles||[]):[]
    const lane=tactics==='direct'?null:lanes.find(c=>{
      if(c.floor!==dungeonFloor(live[0].hero.x,live[0].hero.z)||!live.some(g=>distance(g.hero,c)<23))return false
      if((laneStart.get(c)||0)>0&&t-laneStart.get(c)>195)return false
      return r.monsters.some(a=>a.hp&&a.name===c.prey&&distance(a,c)<14&&across(a,c)<0)
    })
    if(lane&&!laneStart.has(lane))laneStart.set(lane,t)
    const behind=lane?r.monsters.filter(a=>a.hp&&a.name===lane.prey&&distance(a,lane)<14&&across(a,lane)<0):[]
    if(lane!==previousRail){previousRail=lane;railTime=0}
    if(lane){railTime++;safeTicks[lanes.indexOf(lane)]++}
    for(const [i,g] of team.entries()){
      const h=g.hero
      if(!live.includes(g))continue
      if(h.hp<h.maxHp*.58&&g.food&&g.eat())food[i]++
      if(tactics==='team'&&avoidWarning(g,warned,focus)){dodges++;continue}
      if(lane&&distance(h,lane)<32&&lastMove>t-26&&useRail(g,i,lane,behind,railTime))continue
      if(roles[i]==='sword'&&h.style==='ranged'&&g.setStyle('melee')){
        const shield=g.bag.indexOf('shield'+tier)
        if(shield!==-1)g.use(shield)
      }
      if(t-lastMove===28){g.target(null);g.walk(objective.home?.x??objective.x,objective.home?.z??objective.z);continue}
      if(focus&&focus.floor===dungeonFloor(h.x,h.z)){
        if(g.targetId!==focus.id)g.target(focus.id)
      }else if(!g.goal&&!r.channels?.has(h.id)){
        if(objective.kind==='stair'&&dungeonFloor(h.x,h.z)===objective.nextFloor)continue
        if(objective.kind==='rally')g.walk(objective.x,objective.z)
        else if(objective.hp)g.walk(objective.home.x,objective.home.z)
        else g.enterGate(objective.id)
      }
    }
    step()
    lowestVennHp=Math.min(lowestVennHp,venn.hp)
    const current=team.map(g=>[g.hero.x,g.hero.z,g.hero.hp]).join()+':'+kills()+':'+focus?.hp
    if(current!==prior){lastMove=t;prior=current}
    if(t-lastMove>80)break
    if(trace&&t%100===0)console.log(t,JSON.stringify(report()),kills())
  }
  const living=alive().length
  if(trace)console.log('end',JSON.stringify(report()),[...r.used])
  const win=!venn.hp&&living>0
  const stall=!win&&living>0
  assert.equal(deaths.length,team.length-living,'Missing or duplicate fatal event')
  assert.equal(r.awards.graves.length,deaths.length,'Fatal events and graves disagree')
  if(win){
    assert.equal(next,route.length-1)
    assert(['Release captive','Shield cart','Cart brake'].every(name=>r.used.has(name)))
    assert(r.monsters.filter(a=>a.kind!=='Pack').every(a=>!a.hp&&r.awards.paid.includes(a.id)))
    assert(alive().every(g=>dungeonFloor(g.hero.x,g.hero.z)===3))
    milestone.push([t,venn.name,kills()])
  }
  const gainedXP=team.map((g,i)=>Math.round((combatXP(g)-initial[i])/12))
  // Include supplies left at death even after a tombstone has expired.
  function leftover(g,test){
    const grave=r.awards.graves.find(b=>b.owner===g.hero.id)
    if(grave)return grave.rows.reduce((n,row)=>n+(test(row.id)?row.n:0),0)
    return g.bag.filter(test).length
  }
  const earnedFood=team.map((g,i)=>food[i]+leftover(g,id=>ITEMS[id]?.slot==='food')-meals)
  const ammoLeft=team.map((g,i)=>roles[i]==='sword'?null:leftover(g,id=>id===(roles[i]==='bow'?'arrow':'rune')))
  assert(earnedFood.every(n=>n>=0))
  const seconds=+((performance.now()-started)/1000).toFixed(3)
  return {seed,level,tier,meals,runes,arrows,pack,bosses,tactics,west,safeShots,safeTicks,protectedTargets:safeTargets.size,coveredAttacks,dodges,t,seconds,win,living,stage:route[next].name,vennMax:venn.maxHp,lowestVennHp,kills:kills(),food,damage,deaths,
    levels:levels(),gainedXP,earnedFood,ammoLeft,atVenn,milestone,stall}
}
const random=Math.random,now=Date.now
const first=option('SEED',1,1,true),samples=option('SAMPLES',1,1,true)
console.error(JSON.stringify({level,tier,meals,runes,arrows,roles,pack,bosses,first,samples}))
for(let seed=first;seed<first+samples;seed++){
  try{console.log(JSON.stringify(trial(seed)))}finally{Math.random=random;Date.now=now}
}
