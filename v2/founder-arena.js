import {projectileFor} from './ammunition.js'
import {Game,ITEMS,SPELLS} from './game.js'
import {spellCost} from './spell-schools.js'
import {inVenue,courtAt} from './duel-venue.js'
import {challengeDecision} from './npc-social.js'
import {enterFounderCourt,leaveFounderCourt} from './founder-court.js'

function ready(realm,a,now){
  const s=realm.social
  if(!a.rosterId||a.dormant||a.dead||a.hp!==a.maxHp||a.foe||a.moving||a.returning||a.journey||a.dest||
    a.shopTarget||a.pickup||a.route||a.root>0||a.cd>0||a.retreat>0||a.poison>0||a.skull>0||a.upper||
    a.towerY!=null||a.shortcutY!=null||a.founderRestUntil>now||s.duels.busy(a.id)||
    s.parties.has(a.id)||s.leaders.has(a.id)||s.trades.has(a.id)||s.invites.has(a.id))return false
  if(!(a.z>=0&&a.z<=26&&Math.abs(a.x)<=32||inVenue(a)&&!courtAt(a)&&a.z<=100))return false
  if([...realm.players.values()].some(g=>g.targetId===a.id||g.goal===a))return false
  if(!a.armed||ITEMS[a.equipped.weapon]?.style!==a.style||!a.training)return false
  if(a.style==='ranged'){
    const ammo=projectileFor(a,ITEMS[a.equipped.weapon].ammo)
    return a.bag.includes(ammo)||a.quiver?.id===ammo&&a.quiver.n>0
  }
  if(a.style!=='magic')return true
  const spell=SPELLS[a.spell]
  return spell&&!spell.instant&&a.training.levels.magic>=spell.level&&(!spell.members||a.member)&&
    Object.entries(spellCost(spell,a,ITEMS)).every(([id,n])=>a.bag.filter(item=>item===id).length>=n)
}

function participant(realm,hero,peer){
  const g=new Game({server:true,shared:true})
  const t=hero.training
  Object.assign(g,{hero,levels:t.levels,skillXP:t.skills,xp:t.xp,points:t.points,allocations:t.allocations,
    spell:hero.spell??'spark',iceMember:hero.member,gold:hero.gold,mana:hero.mana,masteryCooldowns:hero.masteryCooldowns,
    rivals:[peer],actors:[hero,peer],save:()=>true,log:()=>{}})
  realm.bind(g)
  return g
}

export function matchFounders(realm,now=Date.now()){
  const d=realm.social.duels
  if(!realm.sim.roster||d.founders.size||d.pending.size||d.active.size>=8)return false
  const idle=realm.sim.roster.filter(a=>ready(realm,a,now))
  const prefers=a=>a.combatPreference==='dueler'||a.interest==='duels'
  idle.sort((a,b)=>Number(prefers(b))-Number(prefers(a))||(a.founderRestUntil??0)-(b.founderRestUntil??0))
  const rules=Object.freeze({version:1,practice:true,bestOf:1,stake:0,food:false,style:'any',fixed:true,unarmored:false})
  for(const a of idle){
    const b=idle.find(b=>b!==a&&Math.hypot(a.x-b.x,a.z-b.z)<=16&&Math.abs(a.level-b.level)<=5&&
      (a.style==='melee')===(b.style==='melee')&&(!a.lastArenaPeer||a.lastArenaPeer!==b.rosterId||now-a.founderRestUntil>=120000))
    if(!b)continue
    const pair=[participant(realm,a,b),participant(realm,b,a)]
    if(!pair.every((g,i)=>challengeDecision(g,pair[1-i],rules,g.hero.style)==='accept'))continue
    for(const g of pair){
      enterFounderCourt(g.hero)
      d.founders.set(g.hero.id,g)
    }
    const match={id:++d.serial,ids:[a.id,b.id],offers:new Map([[a.id,{}],[b.id,{}]]),rules,practice:true,founder:true}
    if(d.start(match))return true
    for(const g of pair){leaveFounderCourt(g.hero);d.founders.delete(g.hero.id)}
    return false
  }
  return false
}

export function stepFounders(realm,dt){
  const d=realm.social.duels
  for(const g of d.founders.values()){
    const h=g.hero,b=g.rivals[0]
    g.tickStrikes(dt)
    if(h.hp>0&&b.hp>0&&d.allows(h,b))g.fight(h,b,dt)
  }
}
