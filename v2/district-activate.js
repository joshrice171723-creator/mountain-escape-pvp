import {summitRoster} from './district-elites.js'
import {stageAssignments} from './district-assign.js'
import {buildHomeCatalog} from './district-homes.js'
import {HABITATS,localModel,spiderName} from './habitats.js'
import {region} from './navigation.js'
import {ordinaryLevel} from './depth-levels.js'

// Do not construct the catalog while game and terrain modules are loading.
let byId
function catalog(){
  // Finish local fighting shelves before caching authoritative home elevations.
  summitRoster()
  return byId??=new Map(buildHomeCatalog().map(h=>[h.id,h]))
}

const titles={thornarcher:'Thorn Archer',cryptmage:'Crypt Mage',boneguard:'Bone Guard',
  frostgiant:'Frost Giant',sungiant:'Sun Giant'}
const forms=new Set(['wolf','boar','skeleton','spider','giant','golem','knight','iceDragon','fireDragon'])
const heavy=form=>['boar','giant','golem','knight'].includes(form)
import {creatureArmor,fieldHealth} from './creature-armor.js'

// Use the same Wilderness combat bands as Game's camp constructor. A form
// change never revives the dead, and gear flags do not create inventory items.
export function configureCreature(a,form,level,biome,name){
  if(!forms.has(form)||!HABITATS[biome]||!Number.isInteger(level)||level<1||a.boss||a.dragonType)
    throw Error('Invalid creature configuration '+a.id)
  const dragon=form==='iceDragon'||form==='fireDragon',knight=form==='knight',stone=heavy(form)||dragon
  const icy=biome!=='fire'&&a.density?.z<=-896&&['giant','skeleton','iceDragon'].includes(form)
  if(icy||a.density?.iceSpider)biome='frost'
  const style=dragon?'magic':form!=='skeleton'?'melee':biome==='pine'?'ranged':
    biome==='moor'||biome==='frost'||biome==='fire'?'magic':'melee'
  const {prefix,tint}=HABITATS[biome]
  const northern=biome==='fire'?{wolf:'Cinder Hound',giant:'Magma Giant',skeleton:'Ember Mage',fireDragon:'Fire Dragon',golem:'Basalt Golem',spider:'Lava Spider'}:
    a.density?.z< -1120?{wolf:'Frost Hound',golem:'Glacier Golem',spider:'Ice Spider'}:null
  const title=northern?.[form]??(a.density?.iceSpider?'Ice Spider':dragon?'Ice Dragon':icy&&form==='skeleton'?'Ice Mage':icy&&form==='giant'?'Ice Giant':knight?'Sunspire Knight':form==='spider'?spiderName(biome):
    titles[localModel(form,biome)]??prefix+' '+form)
  const training=a.density?.kind==='training'&&!a.density.iceSpider&&!dragon
  const skill=training?Math.max(1,Math.round(level*.55)):level
  const defence=Math.floor(skill/(stone&&!training?4:8))
  const maxHp=fieldHealth(level,{training,heavy:stone,dragon})
  const hp=a.hp<=0?0:Math.max(1,Math.min(maxHp,Math.round(a.hp/a.maxHp*maxHp)))
  Object.assign(a,{healthRules:1,form,biome,name:name??title,style,level,beastSkill:skill,hp,maxHp,defence,
    species:dragon?'wyrm':stone?'golem':'wolf',gearPower:training?0:stone?4:1,hostile:true,
    resistances:creatureArmor(name??title,form,defence),
    spell:style==='magic'&&biome==='frost'?'frost':style==='magic'&&biome==='fire'?'flame':'spark',
    tint:knight?0xd8ac57:tint,armed:knight,armored:knight,tier:knight?3:0})
  if(knight)a.color='#28538a'
  if(form==='spider')a.lavaHits??=0
  else delete a.lavaHits
  return a
}

function place(a,h,dormant){
  Object.assign(a,{homeId:h.id,districtId:h.zone,districtRole:h.type,
    districtCamp:h.camp,districtSlot:h.slot,districtBehavior:h.behavior,
    districtAssignment:h.assignment,eliteSlot:h.elite,dormant,
    x:h.x,z:h.z,home:{x:h.x,z:h.z},upper:h.upper,route:null,dest:null,
    moving:false,running:false,foe:null,pickup:null,retreat:0,returning:false})
  delete a.towerY
  delete a.shortcutY
  if(h.type==='regular'){
    const form=h.name==='Sunspire Knight'?'knight':h.slot
    const index=Number(a.id.slice(1))
    const level=ordinaryLevel(h.z,index+(heavy(form)?2:0))
    configureCreature(a,form,level,region(h.x,h.z))
  }else if(h.type==='rival'){
    // Keep the original character name, equipment and style. The role is
    // a separate scheduling label, not a replacement for the fighter ID.
    a.rivalRole=h.name
  }else{
    // Keep the old assignment ID stable across saves. Vesper guards the outer gate.
    if(a.boss==='dragon')Object.assign(a,{x:-13,z:-865,home:{x:-13,z:-865}})
    // A pending cast was aimed at the old camp, not the new one.
    a.warning=null
  }
  return a
}

// For a replacement, pass the previous actor before checking spawn occupancy.
// With one argument, restore an assigned actor from its temporary summit home.
export function reapplyHome(a,previous=a){
  if(previous.id!==a.id)throw Error('Respawn ID mismatch '+a.id)
  if(!previous.homeId)return a
  const h=catalog().get(previous.homeId)
  if(!h||h.type!==previous.districtRole||h.type==='boss'&&a.name!==h.name)
    throw Error('Invalid respawn home '+previous.homeId)
  return place(a,h,!!previous.dormant)
}

function checkActivated(actors,homes){
  const seen=new Set(),reinforcements=new Set()
  const counts={assigned:0,reserved:0,preserved:0,regular:0,rivals:0,bosses:0}
  for(const a of actors){
    if(a.form==='giant'&&a.biome==='moor'&&a.name==='Frost Giant')a.name='Sun Giant'
    if(!a.homeId){
      if(a.districtRole==='reserve'&&a.dormant)counts.reserved++
      else if(a.districtRole==='reinforcement'&&!a.dormant&&a.reinforcementId&&a.summitName&&
        a.species&&!a.boss&&!a.dragonType&&!a.pilotId&&!a.player&&!reinforcements.has(a.reinforcementId)){
        reinforcements.add(a.reinforcementId)
        counts.reinforcements=reinforcements.size
      }
      else if(!a.districtRole&&Math.abs(a.home.x)>425)counts.preserved++
      else throw Error('Incomplete activation '+a.id)
      continue
    }
    const h=homes.get(a.homeId)
    if(!h||seen.has(h.id)||a.districtId!==h.zone||a.districtRole!==h.type||
       h.type==='boss'&&(!(a.boss||a.dragonType)||a.name!==h.name)||
       h.type==='rival'&&a.species||h.type==='regular'&&(!a.species||a.boss||a.dragonType))
      throw Error('Invalid or duplicate activation '+a.id+' '+a.homeId)
    seen.add(h.id)
    counts.assigned++
    counts[h.type==='regular'?'regular':h.type==='boss'?'bosses':'rivals']++
  }
  if(seen.size!==homes.size||counts.preserved!==27)throw Error('Incomplete district roster')
  return counts
}

export function activateRoster(actors){
  if(actors.length!==720||actors.some((a,i)=>a.id!=='r'+i))throw Error('Expected all 720 indexed camps')
  const homes=catalog()
  // Never re-match an active roster by its relocated positions. Combat,
  // patrols, rival windows and active summit replacements belong to the save.
  if(actors.some(a=>a.homeId||a.districtRole))return checkActivated(actors,homes)
  const plan=stageAssignments(actors,[...homes.values()])
  if(plan.pending.length||plan.preserved.length!==27)throw Error('Roster does not cover the surveyed homes')
  const updates=new Map()
  for(const {actorId,homeId} of plan.assignments){
    const a=actors[Number(actorId.slice(1))],h=homes.get(homeId)
    updates.set(a,place({...a},h,h.type==='rival'))
  }
  for(const id of plan.reserved){
    const a=actors[Number(id.slice(1))]
    updates.set(a,{...a,districtRole:'reserve',dormant:true,foe:null,route:null,dest:null,moving:false})
  }
  // Validate the complete candidate before touching any shared actor references.
  const counts=checkActivated(actors.map(a=>updates.get(a)??a),homes)
  for(const [a,next] of updates){
    for(const key of ['towerY','shortcutY','lavaHits'])if(!(key in next))delete a[key]
    Object.assign(a,next)
  }
  return counts
}
