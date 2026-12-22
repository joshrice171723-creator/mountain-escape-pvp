import assert from 'node:assert/strict'
import {Game,ITEMS} from './game.js'
import {Market,tradePrice} from './market.js'

const g=new Game({server:true}),a=g.rivals[0],m=g.marketService=new Market()
a.hostile=false
const take=(id,n=1)=>{
  const pile={ttl:20,items:id?Array(n).fill(id):[],gold:id?0:n}
  g.loot.push(pile)
  assert(g.collect(a,pile,id,n))
}
take('plate1',2)
assert.equal(a.equipped.armor,'plate1')
// Defence includes the rival's other equipped items. Iron plate averages 21, 20 and 12.
assert.equal(ITEMS.plate1.stats.Defence,18)
assert(!a.inactive?.includes('armor'))
const otherDefence=Object.entries(a.equipped)
  .filter(([slot])=>slot!=='armor'&&!a.inactive?.includes(slot))
  .reduce((sum,[,id])=>sum+(ITEMS[id]?.stats.Defence||0),0)
assert.equal(a.defence,otherDefence+18)
take('greatSword1')
take('sword2')
assert.equal(a.equipped.weapon,'sword1')
const gold=g.gold
Object.assign(g.travelers[0],{x:a.x-4,z:a.z})
const x=a.x
g.bot(a,0,.1)
assert(a.x<x)
assert.equal(m.stock.size,0)
Object.assign(g.travelers[0],{x:a.x,z:a.z})
g.bot(a,0,.1)
assert.equal(m.stock.get('plate1').qty,1)
assert.equal(m.stock.get('sword2').qty,1)
assert.equal(a.bag.filter(id=>id==='plate1').length,1)
assert.equal(g.gold,gold)
const paid=['plate1','sword2','greatSword1'].reduce((n,id)=>n+Math.floor(ITEMS[id].price/4),0)
assert.equal(a.bag.filter(x=>x==='food').length,5)
assert.equal(a.gold,paid-ITEMS.legs1.price-4*ITEMS.food.price)
assert.equal(a.equipped.legs,'legs1')
assert(a.bag.includes('legs1'))
const bag=[...a.bag],coins=a.gold
a.skull=10
const pile=g.die(a,g.rivals[1])
assert.deepEqual(pile.items.sort(),bag.sort())
assert.equal(pile.gold,coins)
console.log('Rival loot, requirements, hands, pursuit, surplus sales, purchases and drops passed.')
g.loot.splice(g.loot.indexOf(pile),1)
// An archer prefers chain. Use a melee buyer without torso armour for the resale.
const b=g.rivals[4]
assert.equal(b.style,'melee')
b.bag=b.bag.filter(id=>id!==b.equipped.armor)
delete b.equipped.armor
b.hostile=false
Object.assign(g.travelers[0],{x:b.x,z:b.z})
const resale=Math.ceil(ITEMS.plate1.price*.75)
const allowance=resale+(5-b.bag.filter(id=>id==='food').length)*ITEMS.food.price-b.gold
const coinsPile={ttl:20,items:[],gold:allowance}
g.loot.push(coinsPile)
assert(g.collect(b,coinsPile,null,allowance))
b.think=0
g.bot(b,4,.1)
assert.equal(b.equipped.armor,'plate1')
assert.equal(b.gold,0)
assert(!m.stock.has('plate1'))
console.log('Rival used collected gold to buy another rival’s resale stock.')

const fresh=new Game({server:true})
const [rival,loser]=fresh.rivals
assert.equal(rival.gold,0)
fresh.die(loser,rival)
assert.equal(rival.gold,3+3*loser.rank)
rival.foe='hero'
const start=rival.x
fresh.step(rival,{x:rival.x-4,z:rival.z},2.3,.1)
assert(rival.running&&rival.energy<100&&start-rival.x>.6)
fresh.tickActor(rival,.1)
const spent=rival.energy
fresh.tickActor(rival,.1)
assert(rival.energy>spent)
const purse=rival.gold
fresh.die(rival,fresh.hero)
assert.equal(fresh.gold,purse+3+3*rival.rank)
assert(fresh.events.some(e=>e.type==='kill'&&e.looted===purse))
const poor=new Game({server:true}),buyer=poor.rivals[0]
poor.marketService=new Market()
buyer.bag=buyer.bag.filter(id=>id!=='food')
buyer.gold=18;buyer.claimed=1;buyer.think=0
Object.assign(poor.traveler,{x:buyer.x,z:buyer.z})
poor.bot(buyer,0,.05)
assert.equal(buyer.bag.filter(id=>id==='food').length,3)
assert.equal(buyer.gold,0)
console.log('Zero starting coins, earned bounty, sprint and recovery, cash transfer and emergency food passed')

// Limit the final visit to the crossbow upgrade. A cheaper shortbow now ties
// its rating and would exercise the arrow path a second time.
let shortBowInStock=true
class SupplyRun extends Game{
  get shopItems(){
    const stock=super.shopItems
    return shortBowInStock?stock:stock.filter(id=>id!=='shortBow1')
  }
}
const supplies=new SupplyRun({server:true})
supplies.marketService=new Market()
for(const npc of supplies.rivals.filter(a=>a.training)){
  for(const id of Object.values(npc.equipped)){
    const {skill,level}=ITEMS[id].requirement
    assert(npc.training.levels[skill]>=level,npc.name+' cannot use '+id)
    assert(npc.bag.includes(id))
  }
}
const archer=supplies.rivals.find(a=>a.style==='ranged')
const mage=supplies.rivals.find(a=>a.style==='magic')
// Mine and rift shops have no provisions. Use a wilderness encounter with a field trader.
const monster=supplies.rivals.find(a=>a.species&&Math.abs(a.x)<425&&a.z<0)
for(const npc of [archer,mage]){
  Object.assign(npc,{x:monster.x,z:monster.z,home:{x:monster.x,z:monster.z},hostile:false})
}
mage.spell='flame'
mage.bag=mage.bag.filter(id=>id!=='fireRune')
supplies.fight(mage,monster,.1)
assert.equal(mage.spell,'spark')
assert(mage.equipped.weapon)
const original=archer.equipped.weapon
archer.bag=archer.bag.filter(id=>id!=='arrow'&&id!=='food')
archer.bag.push(...Array(5).fill('food'))
supplies.fight(archer,monster,.1)
assert(!archer.equipped.weapon)
Object.assign(archer,{gold:24,claimed:1,think:0,foe:null})
Object.assign(supplies.traveler,{x:archer.x,z:archer.z})
supplies.bot(archer,supplies.rivals.indexOf(archer),.1)
assert.equal(archer.equipped.weapon,original)
assert(archer.bag.includes('arrow'))
assert.equal(archer.bag.filter(id=>id==='arrow').length,12)
assert(archer.gold<=24-12*ITEMS.arrow.price)
assert(!supplies.marketService.stock.has(original))
console.log('Rivals qualify for spawn gear, conserve staves and recover bows after running dry.')
// A shield occupies the bow's second hand. Keep the bow in the pack.
assert(ITEMS[original].twoHanded)
delete archer.equipped.weapon
shortBowInStock=false
archer.training.levels.defence=1
for(const id of ['fullHelm1','plate1','legs1','boots1','gloves1','shield1']){
  archer.equipped[ITEMS[id].slot]=id
  if(!archer.bag.includes(id))archer.bag.push(id)
}
Object.assign(archer,{gold:ITEMS.crossbow1.price+10,claimed:1,think:0,shopDelay:0})
supplies.bot(archer,supplies.rivals.indexOf(archer),.1)
assert.equal(archer.equipped.weapon,'crossbow1')
const bolts=archer.bag.filter(id=>id==='bolt').length
assert(bolts>=5)
assert.equal(archer.equipped.shield,'shield1')
// The archer also sells the light helm replaced above.
assert.equal(supplies.marketService.stock.get('fieldHidehelm1').qty,1)
assert.equal(archer.gold,10+tradePrice('sell',original,1)+tradePrice('sell','fieldHidehelm1',1)-bolts*ITEMS.bolt.price)
console.log('Crossbow upgrades include bolts on the same visit.')

