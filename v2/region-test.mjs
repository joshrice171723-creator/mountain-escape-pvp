import assert from 'node:assert/strict'
import {Game,ITEMS} from './game.js'
import {Market} from './market.js'
import {Realm} from './realm.js'
const g=new Game({server:true}),m=new Market()
const place=(x,z)=>Object.assign(g.hero,{x,z})
const armorer=g.townMerchants.find(a=>a.shopLabel==='Armor')
place(armorer.x,armorer.z)
g.gold=50000
assert(g.atShop&&g.shopCap===10)
assert(!g.buy('plate3'))
assert(g.buy('plate4'))
const gold=g.gold
g.hero.bag.push('nightSpire')
assert(m.sell(g,'nightSpire'))
assert(!m.stock.has('nightSpire')&&g.gold>gold)
assert(!m.buy(g,'nightSpire'))
place(497,-22)
assert(g.inTown&&g.atShop&&g.shopCap===50&&g.wildLevel===0)
assert(g.buy('plate3'))
assert(!g.buy('plate8'))
assert(!g.claimKit())
place(503,-22)
assert(g.atBank&&g.deposit('plate3'))
place(500,-27)
assert(!g.inTown&&!g.atBank&&g.wildLevel===20+Math.floor((-26-g.hero.z)*.75))
const realm=new Realm(),a=realm.join('p1','a'),b=realm.join('p2','b')
Object.assign(a.hero,{x:500,z:-26})
Object.assign(b.hero,{x:500,z:-27})
assert(!b.canFight(a.hero))
b.target(a.hero.id)
b.tick(.05,false)
assert.equal(b.targetId,null)
a.hero.z=-26.5
assert(b.canFight(a.hero))
place(700,-21)
assert(!g.inTown&&!g.atBank&&!g.atShop&&!g.shopItems.length&&g.wildLevel===50)
g.shop();g.bank()
assert(!g.goal)
const monsters=g.rivals.filter(a=>a.species&&a.x>670)
assert.equal(monsters.length,17)
const wyrm=monsters.find(a=>a.species==='wyrm')
assert(wyrm.maxHp>700&&g.canFight(wyrm))
const rand=Math.random
try{
  Math.random=()=>.001
  const pile=g.die(wyrm,g.hero)
  assert.equal(pile.rarity,'Very rare')
  assert.equal(pile.gear,'nightSpire')
  assert(pile.items.includes('bones'))
}finally{Math.random=rand}
Object.assign(g.traveler,{x:8,z:-61})
place(8,-61)
assert.equal(g.shopCap,60)
assert(g.buy('plate8'))
for(const id in ITEMS)if(ITEMS[id].monsterOnly)assert(!g.buy(id))
console.log('Stock tiers, rare drops, 17 Rift enemies, bank and safe boundaries passed')
