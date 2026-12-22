import {DUNGEONS} from './dungeons.js'
import {alarmSpawns} from './dungeon-encounters.js'
import {Game,SPELLS} from './game.js'
import {powerByBoss,dragons} from './bosses.js'
import {spiderType} from './habitats.js'
import {eliteDamage} from './district-elites.js'
import {Realm} from './realm.js'
import {fishingSpots} from './fishing-spots.js'
import {hookMonster} from './fishing-encounter.js'
export function reviewMobs(){
  const realm=new Realm(null,()=>false,{encounters:true})
  const rows=new Map()
  function add(a){
    if(!a.species)return
    const {name,species,form,biome,dragonType,boss,eliteTier,style,level}=a
    const key=JSON.stringify([name,species,form,biome,dragonType,boss,eliteTier])
    if(!rows.has(key))rows.set(key,{name,species,form,biome,dragonType,boss,eliteTier,style,level,court:a.court,mineSlot:a.mineSlot,mineZone:a.mineZone,kind:a.kind,variant:a.variant,color:a.color,gridFootprint:a.gridFootprint,stats:{}})
    const row=rows.get(key),stats=row.stats
    row.level=Math.min(row.level,level)
    const skill=a.beastSkill??a.rank??1
    const values={level,maxHp:a.maxHp,defence:a.defence??0,Attack:a.training?.levels?.attack??skill,Strength:a.training?.levels?.strength??skill,Ranged:a.training?.levels?.ranged??skill,Magic:a.training?.levels?.magic??skill}
    for(const k of ['stab','slash','crush','ranged','magic'])values[k+' resist']=a.resistances?.[k]??a.defence??0
    if(boss||dragonType){
      const power=name==='Skyhold Warden'?9:dragonType?dragons.find(d=>d.key===dragonType).damage:powerByBoss[boss]
      values.Hit=power;values.Enraged=Math.ceil(power*1.25)
      row.abilities=({titan:'Fault line · Earthshatter',dragon:'Dragonfire · Tail sweep · Falling stars',nyra:'Moonclaw leap · Crescent fan',selene:'Lunar frost · Winter crown',kaia:'Sun cleave · Solar cross'})[boss]||'Dragonfire · Tail sweep'
    }else{
      const c=realm.sim.combatStats({style,rank:50,stance:'balanced',hp:500,maxHp:500},a)
      const damage=n=>a.wardIndex!=null?Math.min(n,form==='binder'?12:15):eliteDamage(a,n)
      Object.assign(values,{'Accuracy %':Math.round(c.accuracy*1000)/10,'Min hit':damage(c.minHit),'Max hit':damage(c.maxHit),'Interval (s)':+c.speed.toFixed(2),'Reach (u)':a.wardIndex!=null?52:({melee:1.8,ranged:9,magic:6})[style]})
      const abilities=[style==='magic'?SPELLS[a.spell]?.name:null,eliteTier?'Line strike (1.4 s)':null,eliteTier==='Gold'?'Slam below half HP (1.6 s)':null,form==='spider'&&!a.catchOwner?({poison:'Poison bite',shadow:'Slow on hit',lava:'+3 every third hit'})[spiderType(biome)]:null]
      if(a.card&&(a.mineSlot||a.encounterId)){
        delete values['Reach (u)']
        values['Reach (tiles)']=a.card.attack
        // The same appearance can serve several groups, including alarm reinforcements.
        const actions=new Set(row.abilities?.split(' · ')||[style+' attack'])
        if(a.card.action)actions.add(a.card.action)
        row.abilities=[...actions].join(' · ')
      }else row.abilities=abilities.filter(Boolean).join(' · ')||'Basic '+style+' attack'
    }
    for(const [k,v] of Object.entries(values)){
      if(!Number.isFinite(v))throw Error(name+' '+k)
      const [lo,hi]=stats[k]??[v,v]
      stats[k]=[Math.min(lo,v),Math.max(hi,v)]
    }
  }
  realm.sim.rivals.forEach(add)
  for(const d of DUNGEONS){
    const spawns=d.index===7?[...d.spawns,...alarmSpawns]:d.spawns
    spawns.forEach((s,i)=>add({...realm.dungeons.createMonster(d,s,'review',i),court:d.index}))
  }
  for(const a of realm.prison.mages){
    add({...a,name:'Chain Mage'})
    add({...a,name:'Ice Mage',form:'iceMage',biome:'frost',level:a.level+5,beastSkill:a.level+5,spell:'frost',maxHp:148})
  }
  for(const spot of fishingSpots){
    const g={hero:{...spot,hp:1},inDuel:()=>false,log(){},syncCatchActors(){}}
    if(hookMonster(g,spot,1+Math.floor((spot.level-1)/20)))add(g.catchMob)
  }
  for(const a of new Game({server:true}).rivals){
    if(a.species&&!rows.has(JSON.stringify([a.name,a.species,a.form,a.biome,a.dragonType,a.boss,a.eliteTier])))add(a)
  }
  for(const {stats} of rows.values())for(const [key,[lo,hi]] of Object.entries(stats))stats[key]=lo===hi?lo:lo+'–'+hi
  return [...rows.values()]
}
