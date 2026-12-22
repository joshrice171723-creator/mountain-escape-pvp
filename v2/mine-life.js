// Open mine actors belong to the shared world. Never clone a camp per visitor.
import {creatureArmor,fieldHealth} from './creature-armor.js'
import {shaftOres} from './shaft-ores.js'
import {mineZones} from './mine-cards.js'
import {MINE_GATES,mineLine,mineWalkable,mineComponent,isMineX} from './mines.js'
import {impact,footprint} from './dungeon-techniques.js'
import {claimTile,settleTile} from './tile-motion.js'
import {meleeContact,shotClear,combatDistance} from './combat-grid.js'

const distance=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.z-b.z))
const position=([x,z])=>({x,z})
const zoneFor=id=>mineZones.find(z=>z.id===id)
// Placement and rewards stay in the surveyed mine book. Combat geometry
// belongs to the four named patrols. Their ordinary neighbours never warn.
const patrols={
  M12W:{type:'fan',length:4,action:'Antler sweep',clock:[5,14,4,23],counter:'Step behind the antlers.'},
  M12X:{type:'pulse',length:2,action:'Boiler vent',clock:[4,13,4,23],counter:'Back away from the boiler.'},
  M12Y:{type:'strip',length:8,action:'Ruling line',clock:[3,12,4,23],counter:'Sidestep the marked lane.'},
  M12Z:{type:'pool',length:2,action:'Falling dusk',clock:[4,12,4,23],counter:'Move three tiles from the dark patch.'}
}
const activeCard=(id,c)=>c.kind==='Silver'?{...c,...patrols[id]}:c
const silverFor=id=>activeCard(id,zoneFor(id).groups.find(c=>c.kind==='Silver'))
const freshActors=new WeakMap()
function formFor(name){
  if(/beetle|spider|cricket|widow|grub|mite|crawler|leech|larva/i.test(name))return 'spider'
  if(/hound|stalker|stag|rat|rootback/i.test(name))return 'wolf'
  if(/brute|construct|engineer|sentinel/i.test(name))return 'golem'
  return 'skeleton'
}
export function createMineActors(actor,gear){
  const actors=[]
  for(const [zoneIndex,zone] of mineZones.entries())for(const source of zone.groups){
    const card=activeCard(zone.id,source)
    card.pts.forEach(([x,z],slot)=>{
      const id='mine-'+card.card+'-'+(slot+1),variant=actors.length+1
      const {name,level,style,kind}=card,form=formFor(name)
      const silver=kind==='Silver',heavy=silver||form==='golem'||typeGuard(card)
      // Passive pockets trade ordinary loot for long, low-defence fights.
      // The same species on a patrol retains its full attack and rewards.
      const training=kind==='Training',skill=training?Math.max(1,Math.round(level*.48)):level
      const hp=fieldHealth(level,{training,heavy})*(silver?2:1)
      // A stationary follower gives the patrol leader room to be pulled alone.
      // Keep full coverage at ore and every camp anchor, including non-patrol camps.
      const crossingGuard=card.crossingSlots?.includes(slot+1)??false
      const follower=slot>0&&kind==='Farm'&&!card.wanderer&&!crossingGuard
      const nearOre=follower&&shaftOres.some(([,u,v])=>Math.max(Math.abs(x-u),Math.abs(z-v))<=card.detect+2)
      const mineDetect=follower&&!nearOre?Math.min(2,card.detect):card.detect
      const make=()=>{
        const a=actor(id,name,x,z,hp,variant)
        gear(a)
        const defence=Math.floor(skill/(heavy&&!training?4:8))
        a.resistances=creatureArmor(name,form,defence)
        return Object.assign(a,{mineSlot:id,mineDetect,crossingGuard,mineZone:zone.id,kind,card,home:{x,z},gridFootprint:1,
          lead:slot===0&&!!card.route,style,level,beastSkill:skill,beastMagic:style==='magic'?skill:Math.max(1,Math.round(skill*.75)),rank:Math.ceil(level/10),form,
          species:form==='golem'?'golem':'wolf',biome:['pine','moor','frost','fire'][zoneIndex],
          defence,gearPower:training?0:heavy?4:1,hostile:!training,root:0,poison:0,weaken:0,
          boosts:{},fragile:0,immunity:0,wait:0,upper:false,claimed:0,retreat:0,roam:0})
      }
      const a=make()
      freshActors.set(a,make)
      actors.push(a)
    })
  }
  return actors
}
const typeGuard=c=>c.type==='guard'
export function mineTimers(rivals){
  return Object.fromEntries(rivals.filter(a=>a.mineSlot&&!a.hp&&a.mineUntil).map(a=>[a.mineSlot,a.mineUntil]))
}
export function restoreMineTimers(rivals,timers){
  for(const a of rivals){
    if(!a.mineSlot)continue
    const until=timers?.[a.mineSlot]
    if(Number.isSafeInteger(until)&&until>0)Object.assign(a,{hp:0,mineUntil:until,wait:Math.max(0,(until-Date.now())/1000)})
  }
}
function record(g,id,flag){
  const notes=g.hero.mineNotes??={}
  if(notes[id]&flag)return false
  notes[id]=(notes[id]||0)|flag
  return true
}
export function inspectMine(g,p){
  if(!MINE_GATES.includes(p)||!p.mineNote||distance(g.hero,p)>1.55||!mineLine(g.hero.x,g.hero.z,p.x,p.z))return false
  const silver=silverFor(p.mineNote),[x,z]=silver.pts[0]
  const first=record(g,p.mineNote,1)
  g.log((first?'Map updated · ':'')+silver.name+' patrols near '+x+', '+z+'. '+silver.counter)
  if(first)g.save()
  return true
}
export function crossMine(g,p){
  const h=g.hero
  if(!MINE_GATES.includes(p)||!p.mineCrossing||g.shortcut||!h.hp||h.root>0||g.agilityLevel<p.requiredAgility||
    distance(h,p)>1.55||!mineLine(h.x,h.z,p.x,p.z)||!mineWalkable(p.toX,p.toZ)||
    mineComponent(h.x,h.z)!==mineComponent(p.toX,p.toZ))return false
  g.shortcut={route:{vaultRappel:true,mineCrossing:true,gantry:p.gantry,action_s:p.seconds??6},start:{x:h.x,z:h.z},
    end:{x:p.toX,z:p.toZ},elapsed:0}
  return true
}
export function mineDeath(a,killer){
  if(a.mineUntil)return
  a.wait=a.card.reward[4]
  a.mineUntil=Date.now()+a.wait*1000
  a.foe=a.warning=a.mineWarning=a.route=null
  if(killer?.hero&&a.card.kind==='Silver'&&record(killer,a.mineZone,2))killer.log(a.name+' · Silver stamp earned.')
}
function respawn(g,a){
  if(!a.mineUntil)mineDeath(a)
  a.wait=Math.max(0,(a.mineUntil-Date.now())/1000)
  if(a.wait>0||!mineWalkable(a.home.x,a.home.z))return
  if(g.actors.some(b=>b!==a&&b.hp&&b.foe&&distance(a.home,b)<=3)||!claimTile(g,a,a.home,false,true))return
  const fresh=freshActors.get(a)()
  for(const key of Object.keys(a))if(!(key in fresh))delete a[key]
  Object.assign(a,fresh)
  settleTile(a)
}
export function mineAggressive(a,h,tick){
  const c=a.card,detect=a.mineDetect??c.detect
  if(c.kind==='Training'||!(c.route||a.crossingGuard||c.kind==='Vein guard'||h.level<c.level*2))return false
  if(combatDistance(a,h)<=detect&&shotClear(a,h,detect))return true
  // Only the current two-step run can expose a corner. A teleport or stale
  // movement trail must never acquire a target at the previous location.
  const trail=h.tileTrail
  if(tick==null||h.tileTick!==tick||trail?.length!==2||trail[1].x!==h.x||trail[1].z!==h.z||
    distance(trail[0],h)!==1||distance(a,trail[0])>detect)return false
  return shotClear(a,trail[0],detect)
}
function reset(a){
  a.mineTarget=a.foe=a.warning=a.mineWarning=a.route=null
  a.aggro={}
  a.mineLost=a.nextMineAttack=a.guardUntil=0
  delete a.rangedPressure
  a.returning=true
}
// A tunnel scout can detect at either end of its route. The leash is
// measured from the nearest point on the segment, including during pursuit.
function away(a,p){
  if(!a.lead||!a.card.wanderer)return distance(p,a.home)
  const [[x,z],[u,v]]=a.card.route
  return Math.max(0,Math.min(x,u)-p.x,p.x-Math.max(x,u),Math.min(z,v)-p.z,p.z-Math.max(z,v))
}
const worksBeats={
  'mine-M12X-1-G37-5':{x:1391.5,z:-265.5},
  'mine-M12X-1-G24-2':{x:1396.5,z:-271.5},
  'mine-M12X-1-G30-5':{x:1366.5,z:-265.5}
}
function patrol(g,a,dt){
  const {card,home}=a
  // The thieves raid the tool chest. The two sentries watch the branch points.
  // Keep the existing training and detection rules, home cells and respawns.
  const beat=worksBeats[a.mineSlot]
  if(beat){
    const cycle=(g.worldTick??0)%24,goal=cycle<9?beat:home
    if(distance(a,goal)>0)g.step(a,goal,1,dt,false,null,1)
    else if(cycle<9)a.yaw=Math.PI*.75
    return
  }
  if(!a.lead)return
  const end=position(card.route[1]),span=distance(home,end)
  if(card.wanderer){
    if(a.waitAtEnd>0){a.waitAtEnd--;return}
    const goal=a.toHome?home:end
    if(distance(a,goal)>0)g.step(a,goal,1,dt,true,null,1)
    if(distance(a,goal)===0){a.toHome=!a.toHome;a.waitAtEnd=4}
    return
  }
  const phase=((g.worldTick??0)+card.offset)%card.period
  const goal=phase<span+4?end:home
  if(distance(a,goal)>0){
    const straight=(a.x===home.x&&a.x===end.x)||(a.z===home.z&&a.z===end.z)
    g.step(a,goal,1,dt,straight)
  }
}
function startTell(a,h,tick){
  const [tell,cycle]=a.card.clock
  const type=a.card.type
  a.yaw=Math.atan2(h.x-a.x,h.z-a.z)
  const duration=tell*.6
  if(['fan','strip','pulse','pool'].includes(type)){
    a.warning={kind:type,circles:footprint(a,h,type,a.card.length),due:tick+tell,duration,remaining:duration}
  }else{
    a.mineWarning={kind:type==='bolt'?'line':'slam',fromX:a.x,fromZ:a.z,x:h.x,z:h.z,
      radius:.65,due:tick+tell,duration,remaining:duration}
  }
  a.nextMineAttack=tick+cycle
}
export function advanceMine(g,a,dt){
  if(a.hp<=0)return respawn(g,a)
  const h=g.hero,c=a.card,tick=g.worldTick??0
  const silver=c.kind==='Silver',limit=silver?16:8
  const valid=h&&h.hp>0&&h.shortcutY==null&&!g.shortcut&&isMineX(h.x)&&away(a,h)<=limit+c.attack&&
    mineComponent(a.x,a.z)===mineComponent(h.x,h.z)
  // Death and disconnect clear foe before the mine gets its turn. Never
  // resolve an old player's telegraph against a new visitor.
  if(a.mineTarget&&a.mineTarget!==a.foe){
    a.warning=a.mineWarning=null
    a.mineLost=0
    if(!a.foe&&(!valid||!mineAggressive(a,h,tick)))reset(a)
  }
  if(a.foe&&(!valid||a.foe!==h.id||away(a,a)>limit))reset(a)
  if(a.returning){
    if(distance(a,a.home)>0){
      // A miner on the exact home tile can block the last step. Resume
      // normal targeting beside that tile without moving onto the player.
      if(!valid||distance(h,a.home)!==0||distance(a,h)!==1||!mineAggressive(a,h,tick))
        return g.step(a,a.home,1,dt)
      a.mineTarget=a.foe=h.id
      a.route=null
    }
    a.hp=a.maxHp
    a.returning=false
    a.toHome=false
    a.waitAtEnd=0
    return
  }
  if(!a.foe){
    if(!valid||!mineAggressive(a,h,g.worldTick))return patrol(g,a,dt)
    a.foe=h.id
    a.route=null
  }
  a.mineTarget=a.foe
  const reach=c.style==='melee'?meleeContact(a,h):shotClear(a,h,c.attack)
  if(!silver){
    if(reach){
      a.mineLost=0
      return g.fight(a,h,dt,true)
    }
    const direct=c.style==='melee',pressure=a.rangedPressure
    const pinned=direct&&pressure?.id===h.id&&tick>=pressure.tick&&tick-pressure.tick<=12&&shotClear(a,h)
    a.mineLost=pinned?0:(a.mineLost||0)+1
    if(a.mineLost>=10||away(a,a)>=limit){reset(a);return}
    return g.step(a,h,1,dt,direct,direct?'direct':null)
  }
  const w=a.warning??a.mineWarning
  if(w){
    w.remaining=Math.max(0,(w.due-tick)*.6)
    if(tick<w.due)return
    a.warning=a.mineWarning=null
    a.recoverUntil=tick+c.clock[2]
    if(c.type==='guard'){
      a.guardUntil=tick+3
      return
    }
    if(a.root>0||a.stun>0||a.silence>0)return
    if(w.circles){
      if(w.circles.some(p=>Math.hypot(p.x-h.x,p.z-h.z)<=p.r)&&shotClear(a,h))impact(g,a,c.clock[3])
    }else if(reach){
      if(c.type==='bolt')g.fight(a,h,dt,true)
      else if(Math.hypot(h.x-w.x,h.z-w.z)<=w.radius)impact(g,a,c.clock[3])
    }
    return
  }
  if(a.recoverUntil>tick)return
  // A guarded creature fights normally after the counter window.
  if(reach&&c.type==='guard'&&a.nextMineAttack>tick)return g.fight(a,h,dt,true)
  if(!reach){
    if((a.mineLost=(a.mineLost||0)+1)>=10||away(a,a)>=limit){reset(a);return}
    g.step(a,h,1,dt)
    return
  }
  a.mineLost=0
  if(!(a.nextMineAttack>tick)&&!(a.cd>0)&&!(a.root>0))startTell(a,h,tick)
}

export function mineBlocks(b,a,tick){
  if(!b.mineSlot||b.card.type!=='guard'||!b.mineWarning&&!(b.guardUntil>tick))return false
  return Math.cos(Math.atan2(a.x-b.x,a.z-b.z)-b.yaw)>=.5
}
