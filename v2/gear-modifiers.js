import {combatDistance} from './combat-grid.js'
import {baseItemId,uniqueInstances,legalSockets} from './gear-instances.js'

const names={
  reinforcement:['Heavy plating','Light frame','Sharp edge','Balanced grip','Reinforced shield','Serration','Counterweight','Tempered plate'],
  coating:['Poison','Frost oil','Dragonbane','Undead oil','Stone','Wizard oil','Sacred oil','Wounding','Sapping'],
  core:['Vespar','Molten dragon','King','Widow','Titan','Phoenix','Restoration','Shadow']
}
const minutes=[20,15,30,30,20,20,20,10,10]
export function parseModifiers(suffix){
  if(!suffix)return {reinforcement:-1,coating:-1,core:-1,expires:0}
  const m=/^~m([0-8])([0-9])([0-8])([0-9a-z]{1,8})$/.exec(suffix)
  if(!m)return null
  const expires=parseInt(m[4],36)
  if(!!expires!==(m[2]!=='0')||m[4]!==expires.toString(36)||m.slice(1,4).join('')==='000')return null
  return {reinforcement:+m[1]-1,coating:+m[2]-1,core:+m[3]-1,expires}
}
export function modifierDescription(suffix){
  const mods=parseModifiers(suffix)
  if(!mods||!suffix)return ''
  return ' '+Object.keys(names).filter(k=>mods[k]>=0).map(k=>names[k][mods[k]]+
    (k==='coating'?' until '+new Date(mods.expires*1000).toISOString():'')).join(' · ')+'.'
}
import {miningForges} from './mining.js'
import {clearLine} from './navigation.js'
import {vanish} from './mastery-visibility.js'
import {combatOpen,multiAt} from './combat-areas.js'

const now=()=>Math.floor(Date.now()/1000)
const nearForge=a=>miningForges.some(f=>Math.hypot(a.x-f.x,a.z-f.z)<=3.2&&clearLine(a.x,a.z,f.x,f.z))
function option(item,id){
  const match=/^(reinforcement|coating|core)([0-9])$/.exec(id)
  if(!match||!item||item.book)return
  const layer=match[1],index=Number(match[2])
  if(item.offhand&&layer!=='coating')return
  const name=names[layer][index]
  if(!name)return
  const slot=item.slot
  if(!['weapon','armor','shield'].includes(slot))return
  if(layer==='coating'&&slot!=='weapon')return
  if(layer==='reinforcement'&&slot!==['armor','armor','weapon','weapon','shield','weapon','weapon','armor'][index])return
  const current=parseModifiers(item.modifierSuffix)
  if(!current||current[layer]===index&&layer!=='coating')return
  const previous=names[layer][current[layer]]
  const remaining=layer==='coating'?Math.max(0,current.expires-now()):0
  const condition=layer==='coating'?minutes[index]+' min':'At a forge'
  const replace=previous?' · replaces '+previous+(remaining?' ('+remaining+'s left)':''):''
  return {id,name,layer,index,description:condition+replace}
}
export function modifierOptions(game,items,slot){
  const item=items[game.hero.equipped?.[slot]]
  if(slot==='shield'&&item?.offhand)return []
  const options=[...new Set(game.bag)].filter(id=>items[id]).map(id=>option(item,id)).filter(Boolean)
  if(parseModifiers(item?.modifierSuffix)?.core>=0)options.push({id:'removeCore',name:'Remove core',description:'At a forge · destroys the installed core'})
  return options
}
export function modifyGear(g,items,slot,expected,revision,id){
  const a=g.hero,worn=a.equipped,item=items[expected]
  if(!item||item.slot!==slot||worn[slot]!==expected||revision!==(item.revision??0)||revision>=999999999||
    !a.hp||a.dead||g.combatTimer>0||g.inDuel()||g.shortcut||g.social?.trade?.status==='open'||!g.meetsRequirement(expected))return false
  const choice=modifierOptions(g,items,slot).find(o=>o.id===id)
  if(!choice||!uniqueInstances(Object.values(worn),g.bag,g.stash,...(g.loot||[]).map(t=>t.items)))return false
  const fail=message=>{g.log(message);return false}
  if(!g.bag.includes('toolBox'))return fail('Bring a Tool Box.')
  if(choice.layer!=='coating'&&!nearForge(a))return fail('Move within 3.2 units of a forge.')
  const mods=parseModifiers(item.modifierSuffix)
  const remove=id==='removeCore'
  if(remove)mods.core=-1
  else mods[choice.layer]=choice.index
  if(choice.layer==='coating')mods.expires=now()+minutes[choice.index]*60
  const suffix=Object.keys(names).some(k=>mods[k]>=0)?'~m'+(mods.reinforcement+1)+(mods.coating+1)+(mods.core+1)+mods.expires.toString(36):''
  const instance=item.instanceId??crypto.randomUUID().replaceAll('-','')
  const sockets=expected.split('~m')[0].split('~').slice(4)
  const updated=[baseItemId(expected),item.grade??0,revision+1,instance,...sockets].join('~')+suffix
  if(!items[updated]||!legalSockets({...worn,[slot]:updated}))return fail('Check the two-core limit and socket limits.')
  const i=g.bag.indexOf(id)
  if(!remove&&i<0)return false
  worn[slot]=updated
  if(!remove)g.bag.splice(i,1)
  try{g.stats()}catch(error){
    worn[slot]=expected
    if(!remove)g.bag.splice(i,0,id)
    throw error
  }
  g.log(choice.name+' · '+items[updated].name)
  return true
}

const wornMods=new WeakMap(),statuses=new WeakMap()
function status(a){
  if(!statuses.has(a))statuses.set(a,{})
  return statuses.get(a)
}
export function applyGearModifiers(a,active,items){
  const j=a.jewels??={},m={cores:new Set()}
  wornMods.set(a,m)
  const add=(key,n)=>j[key]=(j[key]||0)+n
  for(const slot of ['weapon','armor','shield']){
    const item=items[active[slot]]
    if(!item||item.book||slot==='shield'&&item.offhand)continue
    const mods=parseModifiers(item.modifierSuffix)
    if(!mods)continue
    if(mods.core>=0&&m.cores.size<2)m.cores.add(mods.core)
    if(slot==='weapon'){
      m.heavy=item.twoHanded&&item.style==='melee'
      if(mods.expires>now()){
        m.coating=mods.coating
        m.expires=mods.expires
        if(m.coating===4||m.coating===5&&a.style==='magic')add('power',4)
        if(m.coating===6)add('healing',.05)
      }
    }
    switch(mods.reinforcement){
      case 0:add('armor',.08);a.weight+=3;break
      case 1:add('armor',-.06);a.weight=Math.max(0,a.weight-2);break
      case 2:add('damage',.05);add('armor',-.04);break
      case 3:add('accuracy',4);add('damage',-.03);break
      case 4:add('armor',.08);a.weight+=2;break
      case 5:m.serration=true;add('armorIgnore',-.04);break
      case 6:if(m.heavy)j.modifierSpeed=.94;add('damage',-.05);break
      case 7:m.tempered=true;a.weight+=2;break
    }
  }
}
export function modifierHealing(a,value){
  const s=status(a)
  const heal=Math.round(value*(s.wound>0?.8:1))
  const excess=heal-Math.max(0,a.maxHp-a.hp)
  if(excess>0&&wornMods.get(a)?.cores.has(6)){
    s.barrier=Math.max(s.barrier||0,Math.round(excess*.1))
    s.barrierTime=5
  }
  return heal
}
export function modifierParry(a,b,amount){
  if(wornMods.get(b)?.cores.has(2)&&!a.immortal&&a.hp>1)
    a.hp-=Math.min(a.hp-1,Math.round(amount*.1))
}
export function modifierImpact(game,a,b,amount,critical){
  if(game.inDuel()||a===b)return amount
  const s=status(b),m=wornMods.get(b)

  if(!(amount>0))return amount
  if(critical&&m?.tempered)amount=Math.round(amount*.92)
  if(s.barrierTime>0){
    const blocked=Math.min(amount,s.barrier)
    s.barrier-=blocked
    amount-=blocked
  }
  return amount
}

const pending=new WeakMap()
function legal(g,a,b){
  return a===g.hero&&a.hp>0&&b.hp>0&&a!==b&&!b.immortal&&!g.inDuel()&&g.actors.includes(b)&&
    g.canFight(b)&&combatOpen(a,b)&&(!g.prison||g.prison.allowed(a,b))
}
// Poison is rolled at contact on each damaging cut or arrow. It shares
// the normal poison clock and cleanse. A second proc cannot stack clocks.
const poisonSources=new WeakMap()
export function weaponPoison(g,a,b,m,style){
  if(a!==g.hero||m?.coating!==0||!(m.expires>now())||b.immortal||!b.hp||a===b)return false
  const chance=style==='melee'?.25:style==='ranged'?.125:0
  if(!chance||Math.random()>=chance)return false
  poisonSources.set(b,{g,a})
  return true
}
export function poisonCredit(b,amount){
  const source=poisonSources.get(b)
  if(!source)return
  const {a,g}=source
  if(wornMods.get(a)?.cores.has(3)&&legal(g,a,b)){
    const state=status(a)
    state.venom=(state.venom||0)+amount
    if(state.venom>=10){g.heal(a,Math.floor(state.venom/10));state.venom%=10}
  }
}
export const clearPoisonSource=b=>poisonSources.delete(b)
function secondary(g,a,b,n,primary=false){
  if(!legal(g,a,b)||n<=0)return
  const amount=Math.min(n,b.hp)
  b.hp-=amount
  g.emit('damage',b,{amount,sourceId:a.id,style:'melee',outcome:'hit'})
  if(!b.hp&&!primary)g.die(b,a)
}
function damageOverTime(g,a,b,total,seconds){
  if(!pending.has(g))pending.set(g,[])
  pending.get(g).push({a,b,total,seconds,elapsed:0,paid:0})
}
export const getLaunchMods=a=>wornMods.get(a)
export function modifierHit(g,a,b,amount,launchMods=getLaunchMods(a)){
  if(!amount||g.inDuel()||a===b)return
  const defender=wornMods.get(b),s=status(b)
  if(b.hp>0&&defender?.cores.has(0)&&!(s.vespar>0)){
    s.barrier=Math.max(s.barrier||0,Math.ceil(b.maxHp*.08))
    s.barrierTime=5
    s.vespar=8
  }
  if(b.hp>0&&b.hp<b.maxHp*.2&&defender?.cores.has(5)&&!(s.phoenix>0)){
    g.heal(b,Math.ceil(b.maxHp*.1))
    s.phoenix=8
  }
  if(a!==g.hero)return
  const m=launchMods,state=status(a)
  if(!m)return
  if(!b.hp){
    if(m.cores.has(7))vanish(g,2)
    return
  }
  if(m.serration)damageOverTime(g,a,b,Math.round(amount*.05),3)
  if(m.cores.has(1)){
    state.sequence=((state.sequence||0)+1)%3
    if(!state.sequence)secondary(g,a,b,Math.round(amount*.1),true)
  }
  if(m.cores.has(4)&&m.heavy&&multiAt(a)&&multiAt(b)){
    for(const t of g.actors){
      if(t===a||t===b||!t.species||!multiAt(t)||combatDistance(t,b)>2||!g.canPageTarget(a,t))continue
      secondary(g,a,t,Math.round(amount*.1))
    }
  }
  if(!b.hp||m.coating===0||!m.expires||m.expires<=now()||state.oil>0||Math.random()>=.15)return
  state.oil=6
  switch(m.coating){
    case 1:if(!b.immunity){b.slowFactor=b.slow>0?Math.min(.8,b.slowFactor??.5):.8;b.slow=Math.max(b.slow||0,2)}break
    case 2:if(/dragon/i.test(b.species+' '+b.form))secondary(g,a,b,Math.round(amount*.1),true);break
    case 3:if(/undead|skeleton|zombie|wraith|ghoul/i.test(b.species+' '+b.form))secondary(g,a,b,Math.round(amount*.1),true);break
    case 7:s.wound=4;break
    case 8:if(Number.isFinite(b.energy))b.energy=Math.max(0,b.energy-5);break
  }
}
export function tickModifierActor(g,a,dt){
  const state=statuses.get(a)
  if(!state)return
  if(!a.hp||a===g.hero&&g.inDuel()){statuses.delete(a);return}
  for(const key of ['barrierTime','vespar','phoenix','oil','wound']){
    if(state[key]>0&&(state[key]-=dt)<=1e-8){
      if(key==='barrierTime')state.barrier=0
      delete state[key]
    }
  }
}
export function tickGearModifiers(g,dt){
  if(!(dt>0&&Number.isFinite(dt)))return
  const mods=wornMods.get(g.hero)
  if(mods?.expires&&mods.expires<=now()){delete mods.expires;g.stats()}
  const list=pending.get(g)
  if(!list)return
  for(const hit of list){
    if(!legal(g,hit.a,hit.b)){hit.elapsed=hit.seconds;continue}
    hit.elapsed+=dt
    const due=Math.round(hit.total*Math.min(hit.seconds,Math.floor(hit.elapsed))/hit.seconds)
    secondary(g,hit.a,hit.b,due-hit.paid)
    hit.paid=due
  }
  const left=list.filter(hit=>hit.elapsed<hit.seconds)
  if(left.length)pending.set(g,left)
  else pending.delete(g)
}
