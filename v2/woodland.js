import {projectileRecipes} from './ammunition.js'
import {combatDistance} from './combat-grid.js'
import {MATERIALS} from './equipment.js'
import {PACK_SIZE} from './pack-size.js'
import {timberLevel} from './timber-groves.js'
import {stock} from './resource-stock.js'
const timber=stock(3,8)
import {pilotTrees,pilotWet} from './pilot-ground.js'
import {walkable,clearLine} from './navigation.js'
import {iceAccess} from './ice-access.js'
import {inRift} from './rift-clearance.js'
import {inPrison} from './prison-site.js'

import {MAX_XP as cap,levelForXP} from './resource-xp.js'
const clean=x=>Number.isSafeInteger(x)&&x>0?Math.min(x,cap):0
const level=x=>levelForXP(clean(x))
export function woodlandData(s={}){
  return {woodXP:clean(s.woodXP),fireXP:clean(s.fireXP),fletchXP:clean(s.fletchXP)}
}
const hatchets=new Map()
function axeFor(g){
  const id=g.hero.equipped?.weapon,axe=hatchets.get(id)
  return axe&&g.meetsRequirement(id)?axe:null
}
function chance(wood,required,grade){
  return Math.round(Math.min(95,55+.65*(wood-required)-.3*(required-1)+3*grade))
}
export function woodRates(g){
  const wood=level(g.woodXP),axe=axeFor(g)
  return tiers.map(required=>{
    const name=gradeFor(required).name+' · Woodcutting '+required
    if(!axe)return {name,detail:'Equip a hatchet to cut trees.'}
    const percent=chance(Math.max(wood,required),required,axe.grade)
    const when=wood<required?'Locked · at unlock':'Current'
    return {name,detail:axe.name+' · '+when+' · '+percent+'% per swing · '+(100/percent).toFixed(2)+' swings per log on average'}
  })
}
export function registerWoodland(item,items){
  // The legacy item numbers are not in grade order.
  if(items)Object.entries(items)
    .filter(([id,it])=>/^hatchet[0-9]+$/.test(id)&&it.slot==='weapon')
    .sort((a,b)=>a[1].requirement.level-b[1].requirement.level)
    .forEach(([id,it],i)=>hatchets.set(id,{name:it.name,grade:i+1}))
  for(const [i,log] of logGrades.entries()){
    item(log.id,log.name,3+i*4,'raw','wood','Firemaking '+log.level+' · Fuel a fire or fletch gear. Tinderbox and knife included.',i+1,null,{}, {monsterOnly:true,requirement:null})
  }
}
export const logGrades=[
  [1,'Logs'],[5,'Knotty logs'],[15,'Seasoned logs'],[30,'Dense logs'],[50,'Heartwood logs'],[75,'Ancient logs']
].map(([level,name])=>({id:level===1?'logs':'logs'+level,name,level,seconds:59+level,xp:30+Math.round(2.25*level)}))
const gradeFor=level=>logGrades.find(log=>log.level===level)
const bowRecipes=[
  ['bow1','Iron longbow',5,1,1],['bow2','Steel longbow',15,1,5],
  ['bow4','Blacksteel longbow',30,1,15,'steelBar'],['bow5','Mithril longbow',45,1,30,'mithrilBar'],
  ['bow6','Adamant longbow',65,1,50,'adamantBar'],['bow3','Runic longbow',85,1,75,'runiteBar']
]
// Higher grades have no matching bar. Reuse a same-grade frame to preserve access costs.
const recipes=[
  ['arrow','12 arrows',1,12],['bolt','10 bolts',3,10],
  ...projectileRecipes,
  ...bowRecipes,
  ...bowRecipes.flatMap(([id,name,level,count,grade,bar])=>[
    ['shortBow'+id.slice(3),name.replace('longbow','shortbow'),level,count,grade,bar],
    ['heavyCrossbow'+id.slice(3),name.replace('longbow','heavy crossbow'),level,count,grade,bar||'ironBar']
  ]),
  ...MATERIALS.slice(6).flatMap(({tier,name},i)=>[
    ['shortBow'+tier,name+' shortbow',89+2*i,1,75,'bow'+tier,name+' longbow'],
    ['heavyCrossbow'+tier,name+' heavy crossbow',89+2*i,1,75,'crossbow'+tier,name+' crossbow']
  ])
].map(([id,name,level,count,grade,bar,componentName])=>{
  const log=gradeFor(grade)
  const needs=(log?'1 '+log.name.toLowerCase().slice(0,-1):'1 log of any grade')+(bar?' + 1 '+(componentName||bar.replace('Bar',' bar')):'')
  return {id,name,level,count,log:log?.id,bar,needs}
})
export const publicRecipes=recipes.map(({id,name,level,needs})=>({id,name,level,needs}))
function ingredients(bag,recipe){
  // Spend the cheapest available log first on ammunition.
  const log=recipe.log||logGrades.find(l=>bag.includes(l.id))?.id
  return log&&bag.includes(log)&&(!recipe.bar||bag.includes(recipe.bar))?log:null
}
const names={scrub:'Scrub oak',willow:'Willow',pine:'Pine',clay:'Red oak',moor:'Moor pine',frost:'Frost pine'}
const trees=new Map(),bins=new Map()
const cell=n=>Math.floor(n/40)
for(const {x,z,name:id,biome,walkRadius:trunkRadius} of pilotTrees){
  if(inRift(x,z,17)||inPrison(x,z))continue
  const level=timberLevel(id,z)
  const t={id,x,z,name:({5:"Knotty ",15:"Seasoned ",30:"Dense ",50:"Heartwood ",75:"Ancient "}[level]||"")+names[biome],level,trunkRadius}
  trees.set(id,t)
  const k=cell(x)+','+cell(z)
  if(!bins.has(k))bins.set(k,[])
  bins.get(k).push(t)
}
export const treeCounts=Object.fromEntries(logGrades.map(({level})=>[level,[...trees.values()].filter(t=>t.level===level).length]))
const tiers=[...new Set(Array.from(trees.values(),t=>t.level))].sort((a,b)=>a-b)
const nextCraft=new WeakMap()
export const regrowMinutes=level=>3+logGrades.findIndex(l=>l.level===level)
export const cuttingTarget=g=>jobs.get(g)?.tree
const realms=new WeakMap(),jobs=new WeakMap(),messages=new WeakMap()
function world(g){
  const key=g.resourceRealm||g
  if(!realms.has(key))realms.set(key,{fires:[]})
  const w=realms.get(key),now=Date.now()
  while(w.fires.length&&w.fires[0].until<=now)w.fires.shift()
  return w
}
const distance=(h,t)=>Math.hypot(t.x-h.x,t.z-h.z)
function reachable(g,t){
  const h=g.hero,d=distance(h,t)
  if(!(combatDistance(h,t)<=3.5)||h.upper||h.towerY!=null||g.shortcut||!iceAccess(g,t.x,t.z))return false
  // Stop the path test at the bark. The trunk itself blocks walking.
  const f=d&&t.trunkRadius?Math.min(1,(t.trunkRadius+.08)/d):0
  return clearLine(h.x,h.z,t.x+(h.x-t.x)*f,t.z+(h.z-t.z)*f)
}
export function atFire(g,x,z){
  return Number.isFinite(x)&&Number.isFinite(z)&&world(g).fires.some(f=>f.x===x&&f.z===z&&reachable(g,f))
}
export const nearFire=g=>world(g).fires.some(f=>reachable(g,f))
export const woodlandBusy=g=>jobs.has(g)
export function woodlandState(g){
  const h=g.hero,w=world(g),near=[],stumps=[]
  for(const [id,entry] of timber.pool(g)){
    const t=trees.get(id)
    if(entry.until&&timber.seconds(g,t)&&distance(h,t)<=190)
      stumps.push({id,x:t.x,z:t.z,tier:t.level,remaining:Math.ceil((entry.until-Date.now())/1000)})
  }
  for(let i=cell(h.x)-1;i<=cell(h.x)+1;i++)for(let j=cell(h.z)-1;j<=cell(h.z)+1;j++){
    for(const t of bins.get(i+','+j)||[])if(distance(h,t)<=40&&!timber.seconds(g,t))near.push(t)
  }
  const job=jobs.get(g),axe=axeFor(g),wood=level(g.woodXP)
  const fuels=logGrades.map(log=>({...log,count:g.bag.filter(id=>id===log.id).length})).filter(log=>log.count)
  return {wood,axe:axe?.name||null,fire:level(g.fireXP),fletch:level(g.fletchXP),
    stumps,trees:near.sort((a,b)=>distance(h,a)-distance(h,b)).slice(0,40).map(({id,x,z,name,level})=>({id,x,z,name,level,chance:axe&&wood>=level?chance(wood,level,axe.grade):0})),
    fires:w.fires.filter(f=>distance(h,f)<=60).map(({x,z})=>({x,z})),recipes:publicRecipes.map((r,i)=>({...r,log:recipes[i].log,available:!!ingredients(g.bag,recipes[i])})),
    fuels,nearFire:w.fires.some(f=>reachable(g,f)),logs:fuels.reduce((sum,l)=>sum+l.count,0),status:messages.get(g)||'Tinderbox and knife ready.',
    active:job?'Cutting '+job.tree.name+(job.miss?' · No log this swing':''):false}
}
function report(g,text,ok=false){
  messages.set(g,text)
  g.log(text)
  return ok
}
function award(g,key,xp){
  g[key]=Math.min(cap,clean(g[key])+xp)
}
function ready(g){
  const h=g.hero
  return h.hp>0&&!h.dead&&!h.moving&&!g.shortcut&&!g.combatTimer&&!g.targetId
}
function checkTree(g,t){
  if(!axeFor(g))return 'Equip a hatchet you can use.'
  if(!t||!reachable(g,t))return 'Stand within 3.5 units of the trunk on clear ground.'
  if(t.level>level(g.woodXP))return 'Woodcutting level '+t.level+' needed.'
  if(timber.seconds(g,t))return 'This tree is growing back.'
  if(g.usedSlots(g.bag)>=PACK_SIZE)return 'Inventory full.'
}
export function woodlandCommand(g,action,id,selected){
  if(!['cut','light','fletch','stop'].includes(action))return false
  if((action==='light'||action==='fletch')&&!g.bag.includes('toolBox'))return report(g,'Carry a Tool Box to use the tinderbox or knife.')
  jobs.delete(g)
  if(action==='stop'){messages.set(g,'Stopped.');return true}
  if(!ready(g))return report(g,'Stand still and leave combat first.')
  const h=g.hero,w=world(g)
  if(action==='cut'){
    const t=trees.get(id),error=checkTree(g,t)
    if(error)return report(g,error)
    jobs.set(g,{tree:t,x:h.x,z:h.z,time:0})
    messages.set(g,'Cutting '+t.name+'.')
    return true
  }
  if((nextCraft.get(g)||0)>Date.now())return report(g,'Wait one second between crafts.')
  if(action==='light'){
    const fuel=id?logGrades.find(l=>l.id===id):logGrades.find(l=>g.bag.includes(l.id))
    if(!fuel||!g.bag.includes(fuel.id))return report(g,'Choose a log in your pack.')
    const skill=level(g.fireXP)
    if(skill<fuel.level)return report(g,'Firemaking level '+fuel.level+' needed.')
    const {x,z}=h
    if(h.upper||h.towerY!=null||!iceAccess(g,x,z)||!walkable(x,z)||pilotWet(x,z))return report(g,'Find dry, open ground.')
    const nearby=w.fires.find(f=>reachable(g,f))
    if(!nearby&&w.fires.some(f=>distance(h,f)<3.5))return report(g,'Move to the open side of the fire.')
    nextCraft.set(g,Date.now()+1000)
    g.bag.splice(g.bag.indexOf(fuel.id),1)
    const seconds=fuel.seconds+skill-1
    if(nearby)nearby.until+=seconds*1000
    else w.fires.push({x,z,until:Date.now()+seconds*1000})
    w.fires.sort((a,b)=>a.until-b.until)
    award(g,'fireXP',fuel.xp)
    return report(g,(nearby?'Fire extended by ':'Campfire lit for ')+seconds+' seconds. Cook here.',true)
  }
  const recipe=recipes.find(r=>r.id===id)
  if(!recipe)return false
  if(level(g.fletchXP)<recipe.level)return report(g,'Fletching level '+recipe.level+' needed.')
  if(selected!==undefined&&(!logGrades.some(l=>l.id===selected)||!g.bag.includes(selected)||recipe.log&&recipe.log!==selected))return report(g,'Choose a suitable log.')
  const log=ingredients(g.bag,selected?{...recipe,log:selected}:recipe)
  if(!log)return report(g,'You need '+recipe.needs+'.')
  nextCraft.set(g,Date.now()+1000)
  if(recipe.bar)g.bag.splice(g.bag.indexOf(recipe.bar),1)
  g.bag.splice(g.bag.indexOf(log),1,...Array(recipe.count).fill(id))
  award(g,'fletchXP',25+Math.round(1.1*recipe.level))
  return report(g,'Made '+recipe.name+'.',true)
}
export function tickWoodland(g,dt,roll=Math.random){
  const job=jobs.get(g)
  if(!job||!(dt>0)||!Number.isFinite(dt))return
  const {tree:t,x,z}=job
  if(!ready(g)||distance(g.hero,{x,z})>.05)return woodlandCommand(g,'stop')
  job.time+=dt
  if(job.time<2.4)return
  job.time-=2.4
  const error=checkTree(g,t)
  if(error){jobs.delete(g);return report(g,error)}
  job.miss=roll()>=chance(level(g.woodXP),t.level,axeFor(g).grade)/100
  if(job.miss)return
  const minutes=regrowMinutes(t.level)
  const log=gradeFor(t.level)
  g.bag.push(log.id)
  award(g,'woodXP',25+Math.round(1.4*t.level))
  if(!timber.take(g,t,minutes*60000,...(t.level<=5?[1,2]:[3,8]))){
    jobs.delete(g)
    report(g,t.name+' felled. It regrows in '+minutes+' minutes.',true)
  }else messages.set(g,'Collected '+log.name.toLowerCase()+' from '+t.name+'.')
  if(g.usedSlots(g.bag)>=PACK_SIZE)jobs.delete(g)
}

