import {founderWorld,onFounderCourt} from './founder-court.js'
import {gridVersion} from './grid-version.js'
import {restoreGrid} from './grid-save.js'
import {PACK_SIZE} from './pack-size.js'
import founders from './npc-founders.js'
import {nearestGrid,clearLine} from './navigation.js'
import {restoreFighterHealth} from './fighter-build.js'
import {START_HP,maxHealth,xpForLevel,earnedPoints,skillProgress} from './progression.js'

import {miningNodes} from './mining.js'
import {levelForXP} from './resource-xp.js'
import {requiredLevel} from './district-high-gates.js'
import {concealedFrom} from './mastery-visibility.js'
import {shotClear} from './combat-grid.js'

const fieldRocks=miningNodes.filter(n=>Math.abs(n.x)<=425&&n.z<0&&Math.hypot(n.x,n.z)>16)
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const atGate=a=>Math.abs(a.x)<16&&a.z>-16&&Math.hypot(a.x,a.z)<16
const legal=(a,p,line)=>requiredLevel(p.x,p.z)<=a.agilityLevel&&line(a.x,a.z,p.x,p.z,!!a.upper)
function headFor(a,p,task){
  a.task=task
  a.home=a.dest={x:p.x,z:p.z}
  a.route=null
  a.returning=true
  a.townPause=0
  a.journey=18
}
function deposit(sim,a){
  const customer=Object.create(Object.getPrototypeOf(sim))
  Object.assign(customer,{hero:a,townVault:sim.townVault,stash:a.bank,bankGold:a.bankGold??0,gold:a.gold,log(){},save(){}})
  if(customer.depositGold(a.gold-40)){
    a.gold=customer.gold
    a.bankGold=customer.bankGold
  }
}
function arrive(sim,a){
  a.journey=0
  a.dest=a.route=null
  a.returning=false
  a.home={x:a.x,z:a.z}
  if(a.task==='depart'&&atGate(a))a.review=.25
  if(a.task==='bank'){
    if(a.gold>40)deposit(sim,a)
    a.review=0
  }else if(a.task==='mine'){
    a.roam=17
    a.review=16
  }else if(a.task==='trade'){
    a.shopTarget=sim.travelers.find(t=>t.id===a.vendor&&distance(a,t)<8)?.id
    a.review=10
  }
}
function work(sim,a,line){
  if(a.z>=0)return false
  if(a.claimed&&a.gold>80&&(atGate(a)||distance(a,sim.townVault)<40&&legal(a,sim.townVault,line))&&
     !sim.roster.some(b=>b!==a&&b.task==='bank'&&b.journey)){
    headFor(a,sim.townVault,'bank')
    return true
  }
  if(a.claimed&&a.shopDelay<=0&&sim.marketService&&(!a.bag.includes('food')||a.interest==='trading'||a.gold>=30)){
    const t=sim.travelers.find(t=>!atGate(t)&&distance(a,t)<36&&legal(a,t,line)&&
      !sim.roster.some(b=>b!==a&&b.task==='trade'&&b.vendor===t.id))
    if(t){
      a.vendor=t.id
      headFor(a,t,'trade')
      return true
    }
  }
  if(a.interest==='prospecting'&&sim.usedSlots(a.bag)+Number(a.gold>0)<PACK_SIZE){
    const level=levelForXP(a.craftXP.mining)
    const rock=fieldRocks.find(n=>n.level<=level&&distance(a,n)<42&&distance(a,n)>3&&legal(a,n,line)&&
      !sim.roster.some(b=>b.task==='mine'&&distance(b.home,n)<3))
    if(rock){
      headFor(a,rock,'mine')
      return true
    }
  }
  return false
}
function explore(a,line,task){
  // Bias the next leg toward deeper country as the fighter gains levels.
  const depth=Math.min(850,50+10*a.level)
  for(let i=0;i<7;i++){
    const angle=random(a)*Math.PI*2
    const radius=(i<4?19:8)+random(a)*(a.interest==='exploration'?26:15)
    const target={x:a.x+Math.cos(angle)*radius,z:a.z+Math.sin(angle)*radius}
    if(a.z>=0){
      if(Math.abs(a.x)>15){
        const leg={x:a.x-Math.sign(a.x)*Math.min(Math.abs(a.x),18+random(a)*13),z:2+random(a)*5}
        if(legal(a,leg,line)){headFor(a,leg,'depart');return}
      }
      target.x=(random(a)-.5)*6
      target.z=-17-random(a)*15
    }
    if(target.z> -3||target.z<Math.min(-depth,a.z-1)||atGate(target)||!legal(a,target,line))continue
    headFor(a,target,task)
    return
  }
  if(a.z>=0){
    // Approach the arch from the town square before trying another field leg.
    headFor(a,{x:random(a)*5-2.5,z:-6},'depart')
  }else a.review=2+random(a)*4
}

function random(a){
  a.randomState=(Math.imul(1664525,a.randomState)+1013904223)>>>0
  return a.randomState/4294967296
}
const skills=['attack','strength','defence','hitpoints','prayer','ranged','magic']
const crafts=['mining','smithing','woodcutting','fishing','firemaking','agility','fletching','cooking']
const record=(keys,fn)=>Object.fromEntries(keys.map(k=>[k,fn(k)]))
export function installRivals(sim,actor,items,gear,legacy=false){
  const fighters=sim.rivals.filter(a=>!a.species)
  const names=new Set()
  sim.roster=founders.map((r,i)=>{
    const existing=fighters[i],hp=maxHealth(Math.max(START_HP,r.hitpoints))
    const a=existing??actor('r'+sim.rivals.length,'',r.x,r.z,hp,i+1)
    if(!existing)sim.rivals.push(a)
    const name=a.name&&!names.has(a.name)?a.name:'Scout '+r.id.slice(1)
    names.add(name)
    const kit=r.gear.split('|'),style=items[kit[0]].style
    if(!legacy||!existing){
      Object.assign(a,{x:r.x,z:r.z,hp,maxHp:hp,level:r.level,gold:r.gold,style,
        bag:[...kit,...Array(r.food).fill('food'),...Array(r.arrow).fill('arrow'),...Array(r.rune).fill('rune')],
        equipped:Object.fromEntries(kit.map(id=>[items[id].slot,id])),
        training:{style,levels:record(skills,k=>r[k]),xp:0,points:1,allocations:[],skills:record(skills,k=>12*xpForLevel(r[k]))},
        playerDefence:r.defence*1.5,skull:0,foe:null,route:null,dest:null,energy:100,spell:'spark',
        claimed:0,shopDelay:0,retreat:0,think:i%11*.1,roam:2+i%5,rank:Math.ceil(r.level/4)})
      gear(a)
    }
    restoreFighterHealth(a)
    Object.assign(a,{name,rosterId:r.id,member:r.member,interest:r.interest,risk:r.risk,social:r.social,
      district:r.district,origin:{x:r.x,z:r.z},home:{x:a.x,z:a.z},dormant:false,hostile:r.risk>=70,
      bank:a.bank??[],relationships:{},memories:[],randomState:Math.imul(i+1,2654435761)>>>0,
      craftXP:record(crafts,k=>xpForLevel(r[k])),agilityLevel:r.agility,gateVisitor:r.start!=='home',
      ambition:{skill:a.training.style==='melee'?'attack':a.training.style},task:'scout',review:.1+i*.065})
    if(!legacy||!existing)restoreGrid(a)
    delete a.pilotId
    delete a.pilotCamp
    a.ambition.target=a.training.levels[a.ambition.skill]+1
    a.ambition.remaining=12*xpForLevel(a.ambition.target)-a.training.skills[a.ambition.skill]
    return a
  })
}
export function saveRivals(sim){
  return structuredClone((sim.roster??[]).map(founderWorld))
}
export function restoreRivals(sim,rows){
  if(!rows?.length)return
  const saved=new Map(rows.map(a=>[a.rosterId,a]))
  if(rows.length!==300||sim.roster.some(a=>!saved.has(a.rosterId)))throw Error('Incomplete NPC roster')
  for(const a of sim.roster){
    const id=a.id
    const row=saved.get(a.rosterId)
    if(row.gridVersion!=null&&row.gridVersion!==gridVersion)throw Error('Unsupported adventurer position version')
    Object.assign(a,row,{id,dormant:false})
    restoreFighterHealth(a)
    restoreGrid(a)
    // Older founder saves omitted the opening rank point. Preserve every recorded allocation.
    const t=a.training
    if(t&&t.points+t.allocations.length===earnedPoints(t.xp,t.pvpResetVersion)-1)t.points++
    // Paths and retry deadlines reference the previous terrain and simulation clock.
    a.route=null
    if(a.returning&&!a.journey&&a.z>=0&&a.hp>0&&!a.foe){
      a.returning=false
      a.home={x:a.x,z:a.z}
      a.dest=null
      a.review=random(a)*3
    }
  }
}
export function planRivals(sim,dt,clearLine){
  let budget=2
  for(const a of sim.roster??[]){
    if(onFounderCourt(a))continue
    if(!a.hp||a.dormant||a.foe||a.retreat>0){a.journey=0;continue}
    if(a.journey){
      if(distance(a,a.home)<=(a.task==="bank"?2.3:1))arrive(sim,a)
      else if((a.journey-=dt)>0&&a.returning&&a.route?.steps.length!==0)continue
      else{
        a.journey=0
        a.returning=false
        a.home={x:a.x,z:a.z}
        a.dest=a.route=null
        a.review=0
      }
    }
    if(a.returning&&!a.journey&&a.townPause<=0){
      const progress=a.returnProgress
      if(!progress||distance(progress,a)>1)a.returnProgress={x:a.x,z:a.z,left:6}
      else if((progress.left-=dt)<=0){
        a.home={x:a.x,z:a.z}
        a.dest=a.route=a.returnProgress=null
        a.returning=false
        a.review=random(a)*2
      }
    }else a.returnProgress=null
    if(a.returning||a.shopTarget||a.pickup||a.upper)continue
    if((a.review-=dt)>0||!budget)continue
    budget--
    const goal=a.ambition,t=a.training
    // Temporary PvP allocations do not advance a permanent training goal.
    goal.target=Math.min(99,skillProgress(t.skills[goal.skill]).level+1)
    goal.remaining=Math.max(0,12*xpForLevel(goal.target)-t.skills[goal.skill])
    a.review=45+45*random(a)
    if(work(sim,a,clearLine))continue
    if(a.z>=0||atGate(a)){
      explore(a,clearLine,'depart')
      continue
    }
    const choices=[]
    const nearby=sim.nearbyPrey?.(a)??sim.actors
    for(const b of nearby){
      if(a===b||b.dormant||!b.hp||b.player||b.boss||b.foe||Math.abs(a.x-b.x)>8||Math.abs(a.z-b.z)>8)continue
      const d=Math.hypot(a.x-b.x,a.z-b.z)
      if(d>8||concealedFrom(a,b)||!clearLine(a.x,a.z,b.x,b.z)||!sim.canEngageRival(a,b))continue
      const chance=encounterChance(a,b,nearby)
      const danger=1-chance
      if(!willingToFight(a,b,nearby,chance))continue
      choices.push({task:'hunt',b,score:4+2*(a.interest==='hunting')-4*(1-a.risk/100)*danger-d/8})
    }
    choices.push({task:'scout',score:1},{task:'patrol',score:2*a.social/100})
    const options=choices.sort((a,b)=>b.score-a.score).slice(0,3)
    let draw=random(a)*options.reduce((n,c)=>n+Math.exp(c.score),0)
    const next=options.find(c=>(draw-=Math.exp(c.score))<=0)??options[0]
    a.task=next.task
    if(next.b){a.foe=next.b.id;continue}
    explore(a,clearLine,next.task)
  }
}

// Keep a reserve for escaping with loot. A retreat can spend the last full running step.
export function rivalSprint(a,drain){
  if(a.retreat>0)return true
  const reserve=(a.foe?8:20)+(a.claimed?10:0)+(100-a.risk)*.1
  return a.energy>=reserve+2*drain+(a.running?0:8)
}
export function willingToFight(a,b,nearby,chance,assist=false){
  if(!a.rosterId)return true
  if(a.hp<a.maxHp*.7||!a.bag.includes('food')||b.boss||a.retreat>0)return false
  if(a.style==='ranged'&&!a.bag.includes('arrow')||a.style==='magic'&&!a.bag.includes('rune'))return false
  if(!b.species&&(!a.hostile||a.relationships?.[b.id]?.score>=8))return false
  if(concealedFrom(a,b)||!shotClear(a,b))return false
  const caution=(50-a.risk)/500+(a.energy<20?.08:0)
  const threshold=b.species?(assist?.39:.45):a.interest==='duels'?.58:.66
  return (chance??encounterChance(a,b,nearby))>=threshold+caution
}
// If an attacker has reached camp, find a short escape on the same accessible ground.
export function retreatPoint(a,b){
  if(a.upper||a.towerY!=null||onFounderCourt(a)||Math.abs(a.x)>425)return null
  const angle=Math.atan2(a.z-b.z,a.x-b.x)
  for(const turn of [0,.8,-.8,1.4,-1.4]){
    const p=nearestGrid(a,a.x+5*Math.cos(angle+turn),a.z+5*Math.sin(angle+turn))
    if(p&&p.z<0&&distance(p,b)>distance(a,b)+1&&legal(a,p,clearLine))return p
  }
  return null
}

// Use visible posture, recovery and nearby allies. Only the acting rival knows its own supplies.
export function encounterChance(a,b,actors){
  function strength(f){
    const reach=f.style==='melee'?1:1.12
    const own=f===a
    const recovery=own?f.cd||0:f.attack>0?1:0
    const weapon=own?f.gearPower||0:f.armed?Math.max(1,f.level*.15):0
    const attack=(f.level+1+weapon)*reach/(1+Math.min(4,recovery)*.12)
    const defence=own?1+Math.min(.6,(f.defence||0)/200):f.armored?1.2:1
    const stamina=f.running?1.05:1
    let allies=0
    for(const peer of actors)if(peer!==f&&peer.hp>0&&peer.foe===(own?b:a).id&&
      Math.hypot(peer.x-f.x,peer.z-f.z)<8&&!concealedFrom(a,peer)&&shotClear(a,peer)&&++allies===3)break
    const supplies=own?(f.bag.includes('food')?1.12:.85):1
    const escape=own&&f.home?Math.min(1,distance(f,f.home)/13):0
    const exposure=own?(f.skull>0?.15:0)+Math.min(.15,(f.claimed||0)/500):0
    return attack*defence*stamina*supplies*(1+Math.min(3,allies)*.35)*Math.max(0,f.hp)/
      (Math.max(1,f.maxHp)*(1+escape*.2+exposure))
  }
  const own=strength(a),other=strength(b)
  return own/Math.max(1,own+other)
}
