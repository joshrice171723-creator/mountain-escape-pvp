import assert from 'node:assert/strict'
import {registerEquipment} from './equipment.js'
import {icon} from './icons.js'
import {Game,ITEMS} from './game.js'
const ids=new Set(),images=new Set(),counts={}
registerEquipment((id,name,price,slot,key,desc,tier,style,stats)=>{
  assert(!ids.has(id))
  ids.add(id)
  assert(name && desc && price>0 && price%4===0)
  assert(stats.Level>=1 && stats.Level<=99 && tier>=2 && tier<=6)
  const svg=icon(key)
  assert(svg.startsWith('<svg') && svg.endsWith('</svg>') && !svg.includes('undefined'))
  assert(!images.has(svg),key)
  images.add(svg)
  const group=style||slot
  counts[group]=(counts[group]||0)+1
  if(slot==='weapon'){
    const base={melee:1.8,ranged:7,magic:10}[style]
    assert.equal(stats.Range,base)
    assert.equal(ITEMS[id].stats.Range,['cragBow','daybreakBow'].includes(id)?10:base,id)
    assert(stats.Power>0 && stats.Accuracy>0 && stats['Seconds per hit']>0)
  }else{
    assert(stats.Defence>0)
    if(tier===5)assert(['Magic','Melee','Ranged'].some(s=>stats[s+' power']>0))
  }
})
assert.deepEqual(counts,{melee:5,ranged:5,magic:5,armor:5,helm:5,shield:5})
console.log(ids.size,'items and unique icons passed')
const g=new Game({server:true,shared:true})
for(const [id,item] of Object.entries(ITEMS)){
  const req=item.requirement
  if(req?.pvp){assert.equal(g.meetsRequirement(id),false);continue}
  if(['tool','ammo','food','potion','bones','raw'].includes(item.slot)||item.family&&['ring','necklace'].includes(item.slot)){assert.equal(req,null);continue}
  assert.equal(req.skill,item.slot==='weapon'?({melee:'attack',magic:'magic',ranged:'ranged'})[item.style]:item.book?'magic':'defence')
  assert.ok(req.level>=1&&req.level<=99)
  if(req.level===1)continue
  g.init()
  g.hero.level=99
  g.levels.strength=99
  g.hero.bag=[id]
  g.levels[req.skill]=req.level-1
  assert.equal(g.use(0),false,id)
  if(item.offhand)assert.equal(g.equipOffhand(0),false)
  if(item.style)assert.equal(g.setStyle(item.style),false)
  g.hero.level=1
  g.levels[req.skill]++
  assert.equal(g.use(0),true,id)
}
g.init()
Object.assign(g.equipped,{weapon:'sword3',armor:'plate3'})
g.stats()
assert.equal(g.hero.armed,false)
assert.equal(g.hero.defence,0)
g.levels.attack=g.levels.defence=40
g.stats()
assert.equal(g.hero.armed,true)
assert.equal(g.hero.defence,ITEMS.plate3.stats.Defence)
console.log('Skill gates, quick switch and saved gear passed')

for(const [id,{requirement:r}] of Object.entries(ITEMS)){
  if(!r?.strength)continue
  g.init()
  g.levels.attack=r.level
  g.levels.strength=r.strength-1
  g.hero.bag=[id]
  assert.equal(g.use(0),false,id)
  g.hero.boosts={strength:19*60}
  assert.equal(g.use(0),false,id+' must not unlock with a tonic')
  assert.deepEqual(g.bag,[id])
  g.levels.strength++
  assert.equal(g.use(0),true,id)
  g.levels.strength--
  g.stats()
  assert(g.hero.inactive.includes('weapon'))
  g.levels.strength++
  g.stats()
  assert(!g.hero.inactive?.includes('weapon'))
}
console.log('Dual wield requirements and inactive equipment passed')
