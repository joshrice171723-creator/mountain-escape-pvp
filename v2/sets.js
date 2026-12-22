import {baseItemId} from './gear-instances.js'
import {collectionBonuses,armorBoxes} from './apex-gear.js'
import {PACK_SIZE} from './pack-size.js'
export const signatureWeapons=['sword8','greataxe9','warhammer10','bow11','staff12']
export const setDescriptions=[
  'Dragonsteel · Sword · 1 tick faster',
  'Abyssal · Battle axe · +25% maximum hit',
  'Infernal · Hammer · 5% of each hit per second for 6s, up to 5 stacks',
  'Celestial · Bow · 10 tile maximum, +15% attack roll and damage, 1 tick faster',
  'Ancient · Staff · +45% spell attack roll, +5% damage, 10% life steal'
]
const suits=signatureWeapons.map((weapon,i)=>({
  weapon,armor:'plate'+(i+8),helm:'helm'+(i+8),legs:'legs'+(i+8),boots:'boots'+(i+8),gloves:'gloves'+(i+8),cape:'cape'+(i+8)
}))
export function fullSet(e,inactive){
  const i=signatureWeapons.indexOf(baseItemId(e?.weapon))
  if(i<0)return 0
  for(const key in suits[i]){
    if(inactive?.includes(key))return 0
    const id=baseItemId(e[key])
    if(key==='helm'&&id==='fullHelm'+(i+8))continue
    if(id!==suits[i][key])return 0
  }
  return i+8
}
export function combatSet(a,unarmored){
  if(!a.armed||!a.armored||unarmored)return 0
  const tier=fullSet(a.equipped,a.inactive)
  return a.style===(tier===12?'magic':tier===11?'ranged':'melee')?tier:0
}
const burns=new WeakMap(),fractions=new WeakMap()
export function setHit(game,a,b,set,amount,duel,launch,style=a.style){
  if(!amount)return
  if(!(duel&&game.duelRules()?.unarmored)){
    const {linked,counts,heavy}=launch??collectionBonuses(a)
    const state=progress(a)
    if(linked==='Bloodforged'&&b.hp<=0&&a.hp>0)game.heal(a,Math.ceil(a.maxHp*.05))
    if(counts.Titan>=4&&heavy){
      state.stacks=state.stacks===3?0:state.stacks+1
      state.stackTime=8
    }
    if(counts.Deadeye>=5&&style==='ranged')state.opening=8
  }
  if(set===12&&a.hp<a.maxHp){
    const value=amount+(fractions.get(a)||0)
    game.heal(a,Math.floor(value/10))
    fractions.set(a,a.hp===a.maxHp?0:value%10)
  }
  if(set!==10||b.hp<=0)return
  let sources=burns.get(b)
  if(!sources)burns.set(b,sources=new Map())
  let burn=sources.get(a)
  if(!burn||burn.duel!==duel){
    burn={duel,hits:[],carry:0}
    sources.set(a,burn)
  }
  if(burn.hits.length===5)burn.hits.shift()
  // Each swing contributes six pulses. Later swings do not renew old damage.
  burn.hits.push({amount,timer:1,remaining:6})
}
export function clearSetEffects(a){burns.delete(a);fractions.delete(a);collectionState.delete(a)}
export function tickBurn(game,b,dt,safe){
  const state=collectionState.get(b)
  if(state){
    for(const key of ['opening','stackTime','cleanse','mark','markCooldown'])state[key]=Math.max(0,(state[key]||0)-dt)
    if(!state.stackTime)state.stacks=0
    if(!state.cleanse&&b.slow>0&&collectionBonuses(b,game.duelRules?.()?.unarmored).counts.Templar>=5){
      b.slow=0
      state.cleanse=30
    }
  }
  const sources=burns.get(b)
  if(!sources)return
  if(!b.hp||b.dead||b.immortal){burns.delete(b);return}
  for(const [a,burn] of sources){
    const duel=burn.duel
    if(!a.hp||a.dead||combatSet(a,false)!==10||!!game.isDuel(a,b)!==!!duel||
      (!duel&&(safe(a)||safe(b)||game.sameParty(a.id,b.id)))||
      (a.player&&a!==game.hero&&!game.actors.includes(a))){sources.delete(a);continue}
    for(let i=burn.hits.length-1;i>=0;i--){
      const hit=burn.hits[i]
      hit.timer-=dt
      while(hit.timer<=1e-8&&hit.remaining){
        hit.timer++
        hit.remaining--
        burn.carry+=hit.amount
      }
      if(!hit.remaining)burn.hits.splice(i,1)
    }
    if(!burn.hits.length)sources.delete(a)
    const amount=Math.min(b.hp,Math.floor(burn.carry/20))
    burn.carry%=20
    if(!amount)continue
    b.hp-=amount
    game.emit('damage',b,{amount,sourceId:a.id})
    if(!b.hp){
      burns.delete(b)
      if(duel)game.finishDuel(a,b)
      else game.die(b,a)
      return
    }
  }
  if(!sources.size)burns.delete(b)
}

export function testBox(tier){
  const box=armorBoxes.find(row=>row.tier===tier)
  if(box)return box.pieces.slice()
  if(!Number.isInteger(tier)||tier<1||tier>12)return []
  return ['helm','plate','gloves','legs','boots','cape'].map(key=>key+tier)
    .concat(signatureWeapons[tier-8]||'sword'+tier)
}

// The shop and the server must agree on stack space before unpacking.
export function testBoxPlan(g,tier,items,spells){
  const pieces=testBox(tier)
  if(!pieces.length||pieces.some(id=>!items[id]))return null
  const weapon=pieces.at(-1),style=items[weapon].style
  const supplies={},reserve={}
  let bonus=''
  if(style==='ranged'){
    // Combat accepts exactly one projectile type for each weapon family.
    const ammo=items[weapon].ammo
    supplies[ammo]=1000
    bonus='1,000 '+items[ammo].name.toLowerCase()+'s'
  }else if(style==='magic'){
    const best=Object.values(spells).filter(s=>!s.instant).sort((a,b)=>b.damage-a.damage)[0]
    for(const [id,n] of Object.entries(best.cost))reserve[id]=1000*n
    bonus='1,000 '+best.name+' casts'
  }
  const slots=pieces.length+Object.keys(supplies).filter(id=>!g.bag.includes(id)).length
  const size=pieces.length+Object.values(supplies).reduce((sum,n)=>sum+n,0)
  let error=''
  if(g.usedSlots(g.bag)+slots>PACK_SIZE)error='Need '+slots+' slots'
  else if(g.bag.length+size>10000)error='Bank supplies'
  else if(Object.entries(reserve).some(([id,n])=>(g.testRunes?.[id]??0)+n>1000000))error='Reserve full'
  return {pieces,supplies,reserve,bonus,error}
}

export function grantTestBox(g,tier,items,spells){
  // The server checks shopAccess before dispatching a test item request.
  if(g.social?.trade?.status==='open')return
  const plan=testBoxPlan(g,tier,items,spells)
  if(!plan)return
  const {pieces,supplies,reserve,bonus,error}=plan
  if(error)return g.log('Test shop · '+error+'.')
  g.bag.push(...pieces)
  for(const [id,n] of Object.entries(supplies))g.bag.push(...Array(n).fill(id))
  for(const [id,n] of Object.entries(reserve)){
    g.testRunes??={}
    g.testRunes[id]=(g.testRunes[id]??0)+n
  }
  g.log('Test shop · Full set unpacked.'+(bonus?' '+bonus+(Object.keys(reserve).length?' added to the rune reserve.':' added to your bag.'):''))
  g.save()
}

const collectionState=new WeakMap()
function progress(a){
  if(!collectionState.has(a))collectionState.set(a,{stacks:0})
  return collectionState.get(a)
}
export function collectionImpact(a,b,style,rolled,launch){
  const {counts,linked,heavy}=launch??collectionBonuses(a)
  const state=progress(a)
  let bonus=0
  if(style==='melee'&&counts.Assassin>=3){
    const behind=(a.x-b.x)*Math.sin(b.yaw)+(a.z-b.z)*Math.cos(b.yaw)<0
    if(behind){
      bonus=.05
      if(linked==='Assassin'&&!state.markCooldown){
        state.mark=5
        state.marked=b.id
        state.markCooldown=40
      }
      if(linked==='Assassin'&&state.mark&&state.marked===b.id)bonus=.10
    }
    if(counts.Assassin>=6&&b.hp<b.maxHp*.2)bonus+=.10
  }
  if(style==='melee'&&heavy&&counts.Titan>=4){
    bonus+=state.stacks*.03
    if(counts.Titan>=6&&state.stacks===3)bonus+=.10
  }
  if(style==='ranged'&&counts.Deadeye>=5&&!state.opening)bonus+=.08
  return Math.round(rolled*(1+bonus))
}
