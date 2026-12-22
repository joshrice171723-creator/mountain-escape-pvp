import {levelForXP,MAX_XP} from './resource-xp.js'
import {miningForges} from './mining.js'
import {clearLine} from './navigation.js'
import {PACK_SIZE} from './pack-size.js'

const stations={herb:'mortar',alchemy:'still',inscription:'desk',leather:'rack',tailor:'loom',smith:'forge'}
const levels=[1,15,30,50,70,85,99],awards=[12,32,66,110,175,230,310]
const grades=['Valley','Thicket','Highland','Ridge','Glacial','Crystal','Caldera']
const bars=['ironBar','steelBar','mithrilBar','adamantBar','runiteBar','obsidianBar','dragonsteelBar']
const logs=['logs','logs5','logs15','logs30','logs50','logs75','logs75']
const products=[]
const entries=new Map()
const jobs=new WeakMap()
let catalog
export function professionData(s){
  const data={}
  for(const key of ['herb','alchemy','inscription','leather','tailor']){
    const xp=s?.[key+'XP']
    data[key+'XP']=Number.isSafeInteger(xp)?Math.min(MAX_XP,Math.max(0,xp)):0
  }
  return data
}
function add(key,i,id,title,inputs,xp=0,extra={}){
  const row={id,name:grades[i]+' '+title,key,level:levels[i],xp,inputs,station:stations[key],desc:'Crafting material.',...extra}
  entries.set(id,row)
  products.push(row)
}
const modifiers={
 "coating": [
  [
   "Poison",
   "20 min · On damage, 25% melee or 12.5% ranged chance to poison for 12s. Hits every 3s. Cannot kill."
  ],
  [
   "Frost oil",
   "20% slow 2s 15min"
  ],
  [
   "Dragonbane",
   "+10% vs dragons 30min"
  ],
  [
   "Undead oil",
   "+10% vs undead 30min"
  ],
  [
   "Stone",
   "power +4 20min"
  ],
  [
   "Wizard oil",
   "magic power +4 20min"
  ],
  [
   "Sacred oil",
   "healing +5% 20min"
  ],
  [
   "Wounding",
   "healing received -20% 4s 10min"
  ],
  [
   "Sapping",
   "lose 5 stamina 10min"
  ]
 ],
 "glyph": [
  [
   "Glacier",
   "radius 2u root -1s"
  ],
  [
   "Chain light",
   "+1 ally healing -15%"
  ],
  [
   "Fireball",
   "10% damage spread over 4s"
  ],
  [
   "Bash",
   "+1u push no damage"
  ],
  [
   "Sanctuary",
   "+2u radius heal -20%"
  ],
  [
   "Meteor",
   "three 30% impacts"
  ],
  [
   "Rear cut",
   "bleed 10% hit over 3s"
  ],
  [
   "Eagle Eye",
   "one extra target 40% damage"
  ],
  [
   "Ward",
   "give ally +5% shield at cost 3% caster HP"
  ],
  [
   "Bolt",
   "+15% damage +25% rune consumption"
  ]
 ],
 "reinforcement": [
  [
   "Heavy plating",
   "armor +8% weight +3"
  ],
  [
   "Light frame",
   "weight -2 armor -6%"
  ],
  [
   "Sharp edge",
   "power +5% defense -4%"
  ],
  [
   "Balanced grip",
   "accuracy +4 max hit -3%"
  ],
  [
   "Reinforced shield",
   "armor +8% weight +2"
  ],
  [
   "Serration",
   "bleed 5% hit over 3s penetration -4 points"
  ],
  [
   "Counterweight",
   "heavy recovery -6% power -5%"
  ],
  [
   "Tempered plate",
   "crit damage received -8% weight +2"
  ]
 ],
 "core": [
  [
   "Vespar",
   "8% HP barrier for 5s when hit"
  ],
  [
   "Molten dragon",
   "third hit adds 10% fire"
  ],
  [
   "King",
   "parry sends 10% hit back"
  ],
  [
   "Widow",
   "heal 10% poison dealt"
  ],
  [
   "Titan",
   "heavy attacks splash 10% within 2u"
  ],
  [
   "Phoenix",
   "restore 10% HP below 20%"
  ],
  [
   "Restoration",
   "10% overheal barrier 5s"
  ],
  [
   "Shadow",
   "conceal for 2s after kill until attacking"
  ]
 ]
}
for(let i=0;i<7;i++){
  const n=i+1,xp=awards[i],bar=bars[i],prep=Math.round(.7*xp)
  const thread=i?'thread'+i:'thread',strap=i?'strap'+i:'strap'
  add('herb',i,'concentrate'+i,'concentrate',{['herb'+i]:2},xp)
  if(i){
    add('herb',i,'refineConcentrate'+i,'concentrate',{['concentrate'+(i-1)]:5},0,
      {output:'concentrate'+i,name:'Refine '+grades[i]+' concentrate',desc:'Combine five concentrates from the previous grade.'})
    add('leather',i,'trimStrap'+i,'strap',{[strap]:1},0,
      {output:'strap',name:'Trim '+grades[i]+' strap',desc:'Cut to the standard field trap length.'})
  }
  add('alchemy',i,'vial'+i,'vial',{},0,{cost:5})
  add('alchemy',i,'oil'+i,'fish oil',{['rawFish'+Math.min(n,5)]:1},prep)
  add('tailor',i,'dye'+i,'dye',{},0,{cost:5})
  add('tailor',i,thread,'thread',{['fiber'+i]:2},prep)
  add('smith',i,'clasp'+i,'clasp',{[bar]:1},prep)
  if(i<5)add('inscription',i,'pulp'+i,'pulp',{[logs[i]]:1},prep)
  add('inscription',i,'page'+i,'page',{[(i<5?'pulp':'fragment')+i]:3},xp)
  add('inscription',i,'ink'+i,'ink',{['herb'+i]:1,coal:1},prep)
  add('leather',i,strap,'strap',{['hide'+i]:1,[thread]:1},xp,{desc:i?'Leather binding.':'Use to bind a field trap.'})
  add('leather',i,'craftedHide'+i,'leather body',{['hide'+i]:3,[thread]:1,['clasp'+i]:1},xp*3,
    {slot:'armor',icon:'armor:v',stats:{Defence:2*n,'Ranged power':n},desc:'Light armour for ranged accuracy.'})
  add('tailor',i,'craftedRobe'+i,'robe',{['fiber'+i]:4,[thread]:2,['dye'+i]:1},xp*2,
    {slot:'armor',icon:'armor:p',stats:{Defence:n,'Magic power':n},desc:'Boosts magic power.'})
  for(const [part,slot,title,cost] of [
    ['Helm','helm','hood',1],['Legs','legs','leggings',2],['Gloves','gloves','gloves',1],
    ['Boots','boots','boots',1],['Cape','cape','mantle',2]
  ]){
    add('leather',i,'craftedHide'+part+i,'leather '+title,{['hide'+i]:cost,[thread]:1},xp*cost,
      {slot,icon:slot+':v',stats:{Defence:n},desc:'Light protection for archers.'})
    add('tailor',i,'craftedRobe'+part+i,'silk '+title,{['fiber'+i]:cost+1,[thread]:1,['dye'+i]:1},xp*cost,
      {slot,icon:slot+':p',stats:{Defence:n},desc:'Light protection for spellcasters.'})
  }
  add('tailor',i,'craftedCape'+i,'cape',{['fiber'+i]:2,[thread]:1},xp,
    {slot:'cape',icon:'cape',stats:{Defence:n},desc:'Adds protection to the cape slot.'})
  if(i>=4)add('inscription',i,'craftedBook'+i,'grimoire',{['ink'+i]:4,['page'+i]:8,['clasp'+i]:1},xp*6,
    {slot:'shield',icon:'scroll',stats:{'Magic power':n,Accuracy:n},book:true,desc:'Off-hand magic power and accuracy.'})
  for(const [type,key,inputs] of [
    ['coating','alchemy',{['concentrate'+i]:1,['vial'+i]:1,['oil'+i]:1}],
    ['glyph','inscription',{['ink'+i]:1,['page'+i]:1}],
    ['reinforcement','smith',{[bar]:2,['clasp'+i]:1}]
  ]){
    modifiers[type].forEach(([name,desc],index)=>{
      if(Math.min(index,6)===i)add(key,i,type+index,type,inputs,Math.round(1.7*xp),{name:name+' '+type,desc,icon:type==='glyph'?'scroll':type==='coating'?'rune':'bar'})
    })
  }
}
export function registerProfessions(item,items){
  catalog=items
  for(const r of products){
    if(r.output||items[r.id])continue
    const flags={monsterOnly:true,requirement:r.slot?{skill:r.book?'magic':'defence',level:r.level}:null}
    if(r.book)Object.assign(flags,{book:true,page:r.name})
    item(r.id,r.name,r.slot?10+r.level:1,r.slot||'raw',r.icon||'ore',r.desc,levels.indexOf(r.level)+1,null,r.stats||{},flags)
  }
  modifiers.core.forEach(([name,desc],i)=>{
    if(!items['core'+i])item('core'+i,name+' core',1,'raw','rune',desc,1,null,{},{monsterOnly:true,requirement:null})
  })
}
// Raw fish of the same grade make the same oil. Prefer the standard fish
// first, so placing a named catch in the pack never wastes an ingredient.
const ingredient=id=>id==='rawFish6'?'rawFish3':id==='rawFish7'?'rawFish4':id
function counts(g){
  const pack=new Map()
  for(const item of g.bag||[]){
    const id=ingredient(item)
    pack.set(id,(pack.get(id)||0)+1)
  }
  return pack
}
function ready(g,r,pack){
  return levelForXP(g[r.key+'XP']||0)>=r.level&&(g.gold||0)>=(r.cost||0)&&
    Object.entries(r.inputs).every(([id,n])=>pack.get(id)>=n)
}
export function professionRecipes(g){
  const pack=counts(g)
  return products.map(({inputs,...r})=>{
    const materials=Object.entries(inputs).map(([id,n])=>(catalog?.[id]?.name||id)+' '+(pack.get(id)||0)+'/'+n)
    return {...r,name:catalog?.[r.id]?.name||r.name,available:ready(g,{...r,inputs},pack),needs:(r.cost?r.cost+' gold':materials.join(' + '))+' · 2 s'}
  })
}
function problem(g,r){
  const h=g.hero
  if(h.hp<=0||h.moving||h.foe||g.combatTimer>0||g.inDuel()||g.shortcutBusy?.())return 'Stop and leave combat first.'
  if(!miningForges.some(f=>Math.hypot(h.x-f.x,h.z-f.z)<=3.2&&clearLine(h.x,h.z,f.x,f.z)))return 'Move to the '+r.station+' at a forge.'
  if(!g.bag.includes('toolBox'))return 'Bring a Tool Box.'
  if(!ready(g,r,counts(g)))return 'Check the recipe level and ingredients.'
  if(r.cost&&g.usedSlots(g.bag)>=PACK_SIZE&&g.gold!==r.cost)return 'Free a pack slot.'
}
export function cancelProfession(g){jobs.delete(g)}
export function makeProfession(g,id){
  const r=entries.get(id)
  if(!r||jobs.has(g))return false
  const reason=problem(g,r)
  if(reason){g.log(reason);return false}
  jobs.set(g,{r,x:g.hero.x,z:g.hero.z,remaining:2})
  return true
}
export function tickProfessions(g,dt){
  const job=jobs.get(g)
  if(!job)return
  const {r,x,z}=job
  if(x!==g.hero.x||z!==g.hero.z||g.hero.moving||g.combatTimer>0||g.hero.foe||g.hero.hp<=0||g.shortcutBusy?.()){
    jobs.delete(g)
    return
  }
  job.remaining-=dt
  if(job.remaining>1e-9)return
  jobs.delete(g)
  const reason=problem(g,r)
  if(reason){g.log(reason);return}
  for(const [id,count] of Object.entries(r.inputs))for(let n=0;n<count;n++){
    const index=g.bag.indexOf(id)
    g.bag.splice(index<0?g.bag.findIndex(item=>ingredient(item)===id):index,1)
  }
  if(r.cost)g.gold-=r.cost
  const output=r.output||r.id
  g.bag.push(output)
  const key=r.key+'XP'
  g[key]=Math.min(MAX_XP,(g[key]||0)+r.xp)
  g.log('Made '+catalog[output].name+'.'+(r.xp?' +'+r.xp+' XP.':''))
  g.save()
}
