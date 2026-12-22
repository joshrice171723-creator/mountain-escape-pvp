import assert from 'node:assert/strict'
import {MATERIALS,registerArmory} from './equipment.js'
import {extraSpells,drinkPotion,registerPotions} from './magic.js'
import {icon} from './icons.js'
const ids=new Set(),shapes=new Map()
registerArmory((id,name,price,slot,key,desc,tier,style,stats)=>{
  const mat=MATERIALS.find(m=>m.tier===tier)
  assert.equal(stats.Level,mat.level)
  assert(name.startsWith(mat.name)&&price>0&&!ids.has(id))
  if(id.startsWith('crossbow')){
    assert.equal(style,'ranged')
    assert.equal(stats.Range,7)
    assert.equal(stats['Seconds per hit'],3.6)
    assert.equal(id,'crossbow'+tier)
  }
  ids.add(id)
  const shape=key.split(':')[0]
  if(!shapes.has(shape))shapes.set(shape,new Set())
  const svg=icon(key)
  assert(svg.startsWith('<svg')&&!svg.includes('undefined'))
  shapes.get(shape).add(svg)
})
assert(ids.has('warhammer10'))
assert.equal(shapes.get('hammer').size,1)
assert.equal(ids.size,24*MATERIALS.length+1)
assert.equal(shapes.get('cape').size,MATERIALS.length)
assert.equal(shapes.get('crossbow').size,12)
assert.notEqual(icon('bolt'),icon('arrow'))
assert(!icon('bolt').includes('undefined'))
for(const [shape,images] of shapes)assert.equal(images.size,shape==='hammer'?1:12,shape)
let previous=0
for(const spell of Object.values(extraSpells)){
  const count=Object.values(spell.cost).reduce((n,x)=>n+x,0)
  assert(count>previous)
  previous=count
}
const game={hero:{hp:15},levels:{attack:50,strength:50,defence:50,magic:50,ranged:50},energy:100,bag:[],log(){}}
const bottles=new Set()
registerPotions((id,name,price,slot,key)=>{
  game.hero.potionCd=0
  bottles.add(icon(key))
  game.bag.push(id)
  if(id==='antidote'||id==='energyPotion'){
    assert(!drinkPotion(game,0))
    assert.equal(game.bag[0],id)
    game.energy=10
    if(id==='antidote')game.hero.poison=12
  }
  assert(drinkPotion(game,0))
  assert.equal(game.bag.length,0)
  if(id==='energyPotion')assert.equal(game.energy,70)
  else if(id==='antidote')assert.equal(game.hero.poison,0)
  else{
    const skill=id.split('Potion')[0],i=id.endsWith('Large')?2:id.endsWith('Medium')?1:0
    const points=skill==='magic'?[2,3,4]:skill==='ranged'?[5,7,9]:[8,10,12]
    assert.equal(game.hero.boosts[skill],points[i]*60)
  }
})
assert.equal(bottles.size,7)
console.log(ids.size+' equipment variants, '+Object.keys(extraSpells).length+' spells and 17 potions passed')

import {Game,ITEMS,SPELLS} from './game.js'
const g=new Game({server:true})
for(const id of ids)assert.ok(ITEMS[id]?.requirement,id)
for(const [id,spell] of Object.entries(extraSpells))assert.equal(SPELLS[id],spell)
g.levels.magic=99
for(const id of ['mend','restore','recall']){
  const h=g.hero
  h.hp=1
  h.cd=0
  h.z=-8
  h.bag=[]
  assert(!g.setSpell(id))
  for(const [rune,n] of Object.entries(SPELLS[id].cost))h.bag.push(...Array(n).fill(rune))
  if(id==='recall'){
    g.combatTimer=2
    assert(!g.setSpell(id))
    g.combatTimer=0
  }
  assert(g.setSpell(id))
  assert.equal(h.bag.length,0)
  if(id==='recall')assert(h.z>0)
  else assert.equal(h.hp,Math.min(h.maxHp,1+SPELLS[id].heal))
}
for(const [id,it] of Object.entries(ITEMS)){
  if(it.slot!=='potion')continue
  assert.equal(it.requirement,null)
  g.tickActor(g.hero,1.8)
  g.hero.poison=12
  g.energy=1
  g.bag.push(id)
  assert(g.use(0),id)
  assert.equal(g.bag.length,0)
}
console.log('Live catalogue, drinking, healing, combat recall lock and rune consumption passed')
const duel=new Game({server:true}),player=duel.hero,foe=duel.rivals[0]
Object.assign(player,{x:0,z:-1,bag:['staff1','rune','crossbow1','bow1','arrow','arrow','bolt','bolt'],equipped:{}})
Object.assign(foe,{x:0,z:-2,maxHp:500,hp:500,level:player.level})
const use=id=>assert(duel.use(player.bag.indexOf(id)),id)
use('staff1')
assert.equal(duel.combatStats().type,'crush')
assert(duel.setSpell('spark'))
assert.equal(player.style,'magic')
assert(duel.readCharacter(duel.character()).hero.autocast)
assert(duel.setStyle('melee'))
assert.equal(player.equipped.weapon,'staff1')
assert.equal(player.style,'melee')
duel.fight(player,foe,.05)
assert(player.bag.includes('rune'))
use('arrow')
use('bolt')
assert.deepEqual(duel.readCharacter(duel.character()).hero.quiver,{id:'bolt',n:2})
const fire=()=>{duel.worldTick=(duel.worldTick||0)+10;player.cd=0;duel.fight(player,foe,.6)}
use('bow1')
fire()
assert.equal(player.bag.filter(x=>x==='arrow').length,1)
assert.equal(player.quiver.n,2)
use('crossbow1')
fire()
assert.equal(player.quiver.n,1)
assert(duel.unequip('ammo'))
assert(player.bag.includes('bolt'))
fire()
assert(!player.bag.includes('bolt'))
fire()
assert.equal(player.cd,0)
use('arrow')
player.skull=10
duel.die(player,foe)
assert.equal(player.quiver,null)
assert(duel.loot.at(-1).items.includes('arrow'))
console.log('Staff melee, autocast, quiver, ammunition fallback and death drops passed')
