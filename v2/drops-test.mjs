import assert from 'node:assert/strict'
import {registerArmory,registerEquipment} from './equipment.js'
import {monsterDrops,registerRelics} from './drops.js'
const items={}
function add(id,name,price,slot,icon,desc,tier,style,stats,flags){
  items[id]={...stats,...flags}
}
registerEquipment(add)
registerArmory(add)
registerRelics(add)
const levels=new Set()
for(const species of ['wolf','wyrm','golem'])for(const x of [0,500,700])for(let rank=1;rank<=9;rank++){
  let count=0
  for(let i=0;i<1000;i++){
    const drops=monsterDrops({species,x,rank},()=> (i+.5)/1000)
    const size=species==='wyrm'&&rank>=6?'wyrmBones':rank>=8?'colossalBones':
      rank>=5?'giantBones':rank>=3||species==='wyrm'?'largeBones':'bones'
    assert.equal(drops.shift(),size)
    const gear=items[drops.at(-1)]
    if(gear){
      count++
      drops.pop()
      if(!gear.monsterOnly)levels.add(gear.Level)
      if(rank<7)assert.ok(gear.Level<70)
    }
    assert.ok(drops.length&&drops.every(id=>['arrow','bolt','rune','voidRune','fireRune','food'].includes(id)))
  }
  assert.equal(count,250)
}
for(const level of [70,80,90,99])assert.ok(levels.has(level))
for(const [species,x,rank,id] of [['wolf',700,7,'thornHowl'],['golem',500,8,'faultMaul'],['wyrm',700,9,'nightSpire']]){
  const roll=r=>monsterDrops({species,x,rank},()=>r).at(-1)
  assert.equal(roll(.00249),id)
  assert.ok(items[id].monsterOnly)
  assert.equal(items[id].rarity,'Very rare')
  const levels=[.005,.03,.1].map(r=>items[roll(r)].Level)
  assert.ok(levels[0]>levels[1]&&levels[1]>levels[2])
  assert.equal(items[roll(.25)],undefined)
}
console.log('Drop tables passed')

