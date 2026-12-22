import assert from 'node:assert/strict'
import {Game,ITEMS} from './game.js'
import {MATERIALS} from './equipment.js'
import {MAX_XP} from './progression.js'

const g=new Game({server:true}), h=g.hero
for(const key of Object.keys(g.levels)){
  g.levels[key]=99
  g.skillXP[key]=MAX_XP*12
  assert.equal(g.trainedLevel(key),99)
}
g.spell='spark'
function wear(tier,weapon,style){
  h.autocast=style==='magic'
  // Measure base tiers in ordinary mail. Set bonuses are checked separately.
  const two=ITEMS[weapon+tier].twoHanded
  h.equipped=Object.fromEntries([weapon,'fullHelm','armor','legs','boots','gloves','cape',...two?[]:['shield']].map(base=>{
    const id=base+tier
    return [ITEMS[id].slot,id]
  }))
  g.stats()
  h.hp=h.maxHp
  assert.equal(h.style,style)
  assert(!h.inactive?.length && h.armed && !!h.equipped.shield!==!!two)
  assert.equal(g.combatStats().set,0)
}
const issues=[]
assert.equal(MATERIALS.length,12)
for(const [style,weapon] of Object.entries({melee:'sword',ranged:'bow',magic:'staff'})){
  wear(MATERIALS.find(m=>m.name==='Runic').tier,weapon,style)
  const enemy={...h,id:'control',training:{levels:{...g.levels}},playerDefence:g.levels.defence*1.5,spell:g.spell}
  const rows=MATERIALS.map(({name,tier})=>{
    wear(tier,weapon,style)
    const out=g.combatStats(enemy), incoming=g.combatStats(h,enemy)
    if(name==='Runic')assert.equal(out.dps,incoming.dps)
    return {name,attack:out.accuracyBonus,hitPct:100*out.accuracy,damage:out.minHit+'–'+out.maxHit,dps:out.dps,taken:incoming.minHit+'–'+incoming.maxHit,takenDps:incoming.dps}
  })
  console.log(style,'vs same-style Runic, balanced, mail and compatible offhand, Spark for magic')
  console.table(rows.map(row=>Object.fromEntries(Object.entries(row).map(([k,v])=>[k,typeof v==='number'?+v.toFixed(4):v]))))
  for(const [i,r] of rows.entries()){
    if(!i)continue
    const prev=rows[i-1]
    for(const key of ['attack','dps','takenDps']){
      const gain=key==='takenDps'?prev[key]/r[key]:r[key]/prev[key]
      if(!(key==='attack'?gain>1:gain>1.001 && gain<1.5))issues.push(style+' '+prev.name+' → '+r.name+' '+key+' ratio '+gain.toFixed(5))
    }
  }
  const first=rows.at(0),last=rows.at(-1)
  if(last.dps<first.dps*1.5 || first.takenDps<last.takenDps*1.5)issues.push(style+' insufficient Iron to Ancient spread')
}
assert(!issues.length,issues.join('\n'))
wear(12,'bow','ranged')
h.equipped.armor='plate12';g.stats()
const ancient=g.combatStats({beastSkill:99})
wear(11,'bow','ranged')
h.equipped.armor='plate11';g.stats()
const celestial=g.combatStats({beastSkill:99})
assert.equal(celestial.set,11)
assert(celestial.dps>ancient.dps)
h.bag=['shield11']
assert(!g.use(0))
assert(!h.equipped.shield)
delete h.equipped.cape;g.stats()
const broken=g.combatStats({beastSkill:99})
assert.equal(broken.set,0)
assert(broken.dps<ancient.dps)

