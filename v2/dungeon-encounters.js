import cards from './dungeon-cards.js'
import {captainAt,dungeonLevel} from './dungeon-tiers.js'

const vaultSkills={
  'Ash jackals':['Cinder pounce','dash',3,12,9,16],
  'Coin mimics':['Snap shut','fan',3,14,10,10],
  'Vault guards':['Shield drive','strip',4,16,12,19],
  'Oath mages':['Debt lance','strip',3,13,10,17],
  'Seal thieves':['Crossfire','strip',3,12,9,21],
  'Alarm':['Seize the proceeds','strip',3,14,8,12]
}
const patrols=[
  [6,0,'ashJackal','melee',1],[7,12,'vaultGuard','melee',1],
  [5,26,'vaultGuard','melee',1],[6,32,'oathMage','magic',6],
  [6,8,'sealThief','ranged',4],[7,22,'sealThief','ranged',4]
]
function spawn(group,[x,z],i){
  const {index,floor,encounterId,pts}=group
  const leader=captainAt(encounterId,i+1)
  const kind=leader?'Boss':group.kind,label=leader?.name??group.name
  const level=leader?.level??dungeonLevel(encounterId,group.level)
  const slot=i+1,id=+encounterId.split('G')[1],vault=index===7
  const patrol=kind==='Patrol',alarm=kind==='Alarm',vaultGuardian=kind==='Guardian'
  const boss=vaultGuardian||kind==='Boss'||kind==='Mini-boss'
  const moving=slot===group.slot
  const stationary=i-Number(group.slot<slot)
  const pair=vault?(label==='Coin mimics'?i:0):moving?'lead':Math.floor(stationary/2)
  let {style,range:attack,detect,action,type,clock}=group
  if(leader){
    if(moving)throw Error('Captain needs a stationary home in '+encounterId)
    ;({action,type,clock}=leader)
    detect=Math.max(detect,8)
  }
  // One warning and impact profile per Keep boss, shared by every entrant.
  if(index===4&&boss)clock=clock.map((v,k)=>k===3?v*1.4:v)
  let motion,form,leash=boss?21:16
  if(moving)motion={route:group.route,wait:4,offset:group.offset}
  if(patrol){
    const [wait,offset,rig,mode,reach]=patrols[id-28]
    motion={route:group.route,wait,offset,delay:true}
    form=rig
    style=mode
    attack=reach
    leash=24
  }else if(vault&&!vaultGuardian){
    const [title,pattern,warning,cycle,damage,limit]=vaultSkills[alarm?'Alarm':label]
    action=title
    type=pattern
    clock=[warning,cycle,3,damage]
    leash=limit
    if(pts.length===3){
      // Walk across the formation instead of stepping into the next member.
      const vertical=[5,16,17,25].includes(id)
      const sign=id===5||id===16||id===17?-1:1
      motion={route:[[x,z],[x+(vertical?0:3),z+(vertical?3*sign:0)]],wait:3,offset:id*3,delay:true}
    }
  }
  const species=/guard|troll|giant|sentr|judge|marshal|knight|herald/i.test(label)?'golem':
    /wyrm|Crown of Cinders/i.test(label)?'wyrm':'wolf'
  return {x,z,floor,kind,label,level,legacyLevel:group.level,boss,species,pack:encounterId,encounterId,slot,form,vaultGuardian,
    link:encounterId+':'+pair,card:{style,attack,detect,type,action,clock,leash,motion,hard:alarm||patrol,
      runner:patrol&&i===1&&[30,31,33].includes(id),healer:vault&&id===19&&slot===2}}
}
function select(index,alarm){
  return cards.filter(p=>p.index===index&&(p.kind==='Alarm')===alarm).flatMap(p=>p.pts.map((pt,i)=>spawn(p,pt,i)))
}
export const encounterSpawns=index=>select(index,false)
export const alarmSpawns=select(7,true)
