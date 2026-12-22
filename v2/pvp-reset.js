import {Game,ITEMS,SPELLS} from './game.js'
import {levelForXP,skillProgress,validBuild} from './progression.js'
import {spellAccess} from './spell-schools.js'
import {defaultMasteryLoadout} from './mastery-passives.js'
import {isCastingHeal} from './mastery-healing.js'

// Keep both confirmations in this session only. Never serialize a reset capability.
const pending=new WeakMap()
const skills=['attack','strength','defence','hitpoints','prayer','ranged','magic']
const reject=reason=>({ok:false,reason})
export function cancelReset(game){pending.delete(game)}

function blocked(game){
  const h=game.hero
  if(!(h.hp>0)||h.dead||!game.atBank||game.vault!==game.townVault)return 'Visit the castle registrar at the town bank.'
  if(game.combatTimer>0||game.inDuel()||game.run||game.shortcut||game.flightOfStairs||h.moving||
    game.shortcutBusy?.()||game.resetBusy?.()||isCastingHeal(game)||
    game.pendingStrikes?.some(s=>s.a===h||s.b===h))return 'Finish combat, travel and open transactions first.'
  if(!validBuild(game))return 'Invalid PvP record.'
  if(!game.xp&&!game.points&&!game.allocations.length)return 'PvP is already at zero.'
}

function proposal(game){
  const h=game.hero
  const levels=skills.map(skill=>({skill,before:game.levels[skill],after:skillProgress(game.skillXP[skill]).level}))
  const changes={xp:0,points:0,allocations:[],pvpResetVersion:1,masteryLoadout:[],
    levels:{...game.levels,...Object.fromEntries(levels.map(r=>[r.skill,r.after]))}}
  // Compute eligibility and HP on a detached hero. Preserve the live actor identity on commit.
  const after=Object.assign(Object.create(game),changes,{hero:{...h,equipped:{...h.equipped}}})
  // Realm binds stats to its live player. Bypass that wrapper during preview.
  Game.prototype.stats.call(after)
  const owned=[...Object.values(h.equipped),...h.bag,...game.stash]
  const counts=new Map()
  for(const id of owned)if(id)counts.set(id,(counts.get(id)??0)+1)
  const items=[]
  for(const [id,count] of counts)if(game.meetsRequirement(id)&&!after.meetsRequirement(id))
    items.push({id,name:ITEMS[id].name,count})
  const pages=Object.entries(SPELLS).filter(([,spell])=>spellAccess(game,spell)&&!spellAccess(after,spell))
    .map(([id,spell])=>({id,name:spell.name??id}))
  const view={xp:game.xp,rank:levelForXP(game.xp),points:game.points,allocated:game.allocations.length,
    levels,items,pages,loadout:[...(game.masteryLoadout??defaultMasteryLoadout(game))],hp:after.hero.hp,maxHp:after.hero.maxHp}
  const snapshot=JSON.stringify([view,h.id,h.hp,h.maxHp,h.equipped,h.bag,game.stash,h.spellSlots,game.spell,
    game.allocations,game.skillXP,game.pvpResetVersion,game.iceMember,game.testUnlock])
  return {view,changes,snapshot,after}
}
function issue(game,plan,confirm){
  const token=globalThis.crypto.randomUUID(),expiresAt=Date.now()+120000
  pending.set(game,{hero:game.hero,token,expiresAt,confirm,snapshot:plan.snapshot})
  return {ok:true,...plan.view,token,expiresAt,confirm}
}
export function resetPreview(game){
  cancelReset(game)
  const reason=blocked(game)
  return reason?reject(reason):issue(game,proposal(game),false)
}
export function performReset(game,token){
  const entry=pending.get(game)
  if(!entry||entry.token!==token)return reject('Request a new PvP reset preview.')
  cancelReset(game)
  const reason=blocked(game)
  if(reason)return reject(reason)
  const plan=proposal(game)
  if(entry.hero!==game.hero||Date.now()>=entry.expiresAt||plan.snapshot!==entry.snapshot)
    return reject('PvP preview changed or expired. Review it again.')
  if(!entry.confirm)return issue(game,plan,true)
  if(!validBuild(plan.after))return reject('Zero-point PvP records are unavailable.')
  Object.assign(game,plan.changes)
  game.stats()
  return {ok:true,reset:true}
}
