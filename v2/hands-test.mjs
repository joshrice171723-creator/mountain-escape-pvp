import assert from 'node:assert/strict'
import {Game,ITEMS} from './game.js'
import {Market} from './market.js'
const g=new Game({server:true})
const owned=()=>g.bag.concat(Object.values(g.equipped)).sort()
const wear=id=>assert.ok(g.use(g.bag.indexOf(id)),id)
for(const id of ['dagger','shortSword','greatSword','medHelm','fullHelm','plate','chain','legs','boots','gloves']){
  for(let i=1;i<=3;i++){
    const it=ITEMS[id+i]
    assert.equal(it.tier,i)
    assert.equal(it.offhand,id==='dagger')
    assert.equal(it.twoHanded,id==='greatSword')
    assert.equal(it.icon.split(':')[0],id)
    assert.ok(it.price>0)
  }
}
g.bag.push('dagger1','shortSword1','greatSword1','bow1','staff1','shield1')
assert.equal(g.equipOffhand(0),false)
wear('shortSword1')
assert.ok(g.equipOffhand(0))
const h=g.hero,r=g.rivals[0]
Object.assign(h,{x:0,z:-1})
Object.assign(r,{x:0,z:-1.5,hp:100,level:1,rank:0,defence:0,style:'melee'})
const random=Math.random
try{
  Math.random=()=>.5
  g.fight(h,r,.05)
  assert.equal(r.hp,100);g.tickStrikes(.3)
  const {minHit,maxHit}=g.combatStats(r)
  assert.equal(100-r.hp,minHit+Math.floor((maxHit-minHit+1)*.5))
  assert.equal(h.cd,2.4)
  delete h.equipped.shield
  assert.ok(maxHit>g.combatStats(r).maxHit)
  h.equipped.shield='dagger1'
}finally{Math.random=random}
g.bag.push(...Array(16).fill('food'))
const before=owned()
for(const id of ['greatSword1','bow1','staff1'])assert.equal(g.use(g.bag.indexOf(id)),false)
assert.equal(g.unequip('weapon'),false)
assert.deepEqual(owned(),before)
assert.equal(g.equipped.shield,'dagger1')
g.bag.pop()
wear('greatSword1')
assert.equal(g.equipped.shield,undefined)
assert.equal(g.use(g.bag.indexOf('shield1')),false)
assert.equal(g.equipOffhand(g.bag.indexOf('dagger1')),false)
assert.deepEqual(owned(),before.filter((id,i)=>i!==before.indexOf('food')))
wear('staff1')
wear('shield1')
wear('bow1')
assert.equal(g.equipped.shield,'shield1')
assert.equal(g.equipOffhand(g.bag.indexOf('dagger1')),false)
wear('dagger1')
g.hero.bag=g.bag.filter(id=>id!=='food')
g.bag.push('dagger1','fullHelm3','plate3','legs3','boots3','gloves3')
assert.ok(g.equipOffhand(g.bag.indexOf('dagger1')))
g.levels.defence=40
for(const id of ['fullHelm3','plate3','legs3','boots3','gloves3'])wear(id)
assert.equal(g.hero.defence,9+17+10+7+7)
const snapshot=structuredClone(g.character())
assert.ok(g.restoreCharacter(snapshot))
assert.deepEqual(g.equipped,snapshot.hero.equipped)
assert.equal(g.hero.defence,50)
const invalid=structuredClone(snapshot)
invalid.hero.equipped.weapon='greatSword1'
assert.equal(g.readCharacter(invalid),null)
Object.assign(g.hero,{x:g.merchant.x,z:g.merchant.z})
assert.equal(new Market().sell(g,'dagger1'),false)
assert.ok(g.unequip('weapon'))
assert.equal(g.bag.filter(id=>id==='dagger1').length,2)
assert.equal(g.equipped.shield,undefined)
assert.ok(g.restoreCharacter(snapshot))
const all=owned()
g.hero.skull=0
const drops=g.die(g.hero,g.rivals[0]).items
g.respawn()
assert.deepEqual(owned().concat(drops).sort(),all)
assert.ok(g.readCharacter(g.character()))
console.log('Armory, hand swaps, damage, storage, sale and death passed')


