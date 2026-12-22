import {shotClear} from './combat-grid.js'
import {tickMana} from './mana.js'
import {useMastery,tickMastery} from './mastery.js'
import {concealedFrom} from './mastery-visibility.js'

const profiles=[['balanced',45],['gatherer',40],['pure',30],['ranged',25],['control',20],['tank',20],
  ['hybrid',20],['trapper',15],['counter-hunter',15],['bounty',10],['support',10],['risk',10],['dueler',40]]
  .flatMap(([role,count])=>Array(count).fill(role))
export function assignPreferences(roster){
  roster.forEach((a,i)=>{
    a.combatPreference??=profiles[i*137%profiles.length]
    a.mana=Number.isFinite(a.mana)?Math.min(100,Math.max(0,a.mana)):100
    a.masteryCooldowns??={}
  })
}
const contexts=new WeakMap()
function context(view,a){
  const t=a.training
  let g=contexts.get(a)
  if(!g){
    g={hero:a,inDuel:()=>false,log:()=>{},canFight:b=>g.view.canEngageRival?.(a,b)??g.view.resourceRealm?.sim?.canEngageRival?.(a,b)??false,
      emit:(...args)=>g.view.emit(...args),fight:(...args)=>g.view.fight(...args),heal:(...args)=>g.view.heal(...args),sameParty:(...args)=>g.view.sameParty(...args),
      isContestant:id=>g.view.isContestant?.(id)??false}
    contexts.set(a,g)
  }
  return Object.assign(g,{view,worldTick:view.worldTick,queueHit:view.queueHit?.bind(view),step:view.step?.bind(view),
    rivals:view.actors,actors:view.actors,pendingStrikes:view.pendingStrikes,levels:t.levels,skillXP:t.skills,
    xp:t.xp,points:t.points,allocations:t.allocations,pvpResetVersion:t.pvpResetVersion,targetId:a.foe,
    mana:a.mana,masteryCooldowns:a.masteryCooldowns,combatTimer:a.foe?8:0})
}
export function rivalMastery(view,a,dt){
  if(!a.rosterId||!a.training)return false
  const g=context(view,a)
  g.rivalIndex=view.resourceRealm?.sim?.rivalIndex
  if(!a.hp){a.recoverMana=true;tickMastery(g,dt);return false}
  if(a.recoverMana){g.mana=100;delete a.recoverMana}
  tickMana(g,dt)
  tickMastery(g,dt)
  a.mana=g.mana
  if(!a.foe||!a.training.allocations.length||g.masteryCooldowns.shared>0||a.mana<8)return false
  if((a.masteryThink=(a.masteryThink??0)-dt)>0)return false
  a.masteryThink=.6
  const b=view.resourceRealm&&view.rivalIndex&&view!==view.resourceRealm.sim
    ?(view.hero.id===a.foe?view.hero:view.rivalIndex.get(a.foe))
    :view.actors.find(peer=>peer.id===a.foe)
  if(!b||!b.hp||a.retreat>0||concealedFrom(a,b)||!shotClear(a,b)||g.isContestant(b.id)||!g.canFight(b))return false
  const low=a.hp<a.maxHp*.6
  const skills=a.style==='magic'?['M01']:a.style==='ranged'?['R01']:['S01','A01']
  if(a.combatPreference==='support'&&g.mana>=10){
    const local=view.resourceRealm?.sim?.nearbyPrey?.(a)??view.actors
    let ally
    for(const p of local)if(p!==a&&p.hp>0&&p.hp<p.maxHp*.7&&view.sameParty(a.id,p.id)&&
      (!ally||p.hp/p.maxHp<ally.hp/ally.maxHp))ally=p
    if(ally&&useMastery(g,'P03',ally.id)){
      a.mana=g.mana
      view.emit('mastery',a,{masteryId:'P03',targetId:ally.id})
      return true
    }
  }
  const actions=low?['H01','D01',...skills]:a.combatPreference==='tank'?['D01',...skills]:skills
  for(const id of actions){
    if(g.masteryCooldowns[id]>0||!useMastery(g,id,b.id))continue
    a.mana=g.mana
    a.masteryBranch={id,time:6}
    view.emit('mastery',a,{masteryId:id,targetId:skills.includes(id)?b.id:a.id})
    return true
  }
  return false
}

