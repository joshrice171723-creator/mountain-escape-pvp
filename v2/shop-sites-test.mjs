import assert from 'node:assert/strict'
import {Game} from './game.js'
import {SHOP_SITES,isInsideShop,isInsideInn} from './shop-sites.js'
import {arenaStop,exchangeStops} from './town-sites.js'
import {walkable} from './navigation.js'

const g=new Game({server:true})
g.gold=5000
const expected=new Set(g.shopItems)
const samples={Weapons:'sword1',Armor:'plate4',Ranged:'arrow',Magic:'rune',Supplies:'food'}
assert.equal(g.atShop,false)
assert.equal(g.buy('food'),false)
g.target('fakeTrader')
assert(!g.goal)
for(const a of g.townMerchants){
  const {x,z}=g.hero
  g.target(a.id)
  assert.equal(g.goal,a)
  assert.deepEqual([g.hero.x,g.hero.z],[x,z])
  for(let i=0;g.goal&&i<900;i++){
    g.tick(.05,false)
    assert(g.inTown)
  }
  assert(isInsideShop(a.id,g.hero.x,g.hero.z))
  assert.equal(g.townShop,a)
  assert.equal(g.events.at(-1).actorId,a.id)
  assert.equal(g.events.at(-1).type,'shop')
  assert.equal(g.claimKit(),a===g.townMerchants[0])
  for(const id of g.shopItems)assert(expected.delete(id),'Duplicate town stock '+id)
  for(const [label,id] of Object.entries(samples)){
    const gold=g.gold
    assert.equal(g.buy(id),label===a.shopLabel)
    if(label!==a.shopLabel)assert.equal(g.gold,gold)
  }
}
assert.equal(expected.size,0)
g.home()
g.shop()
assert.equal(g.goal,g.townMerchant)
for(const site of SHOP_SITES){
  assert(walkable(site.x,site.z))
  assert(walkable(site.cx,site.cz))
  assert(!walkable(site.lampX,site.lampZ))
  for(const {x,z} of [arenaStop,exchangeStops[0],{x:0,z:3},{x:38,z:19}]){
    Object.assign(g.hero,{x,z,route:null})
    g.events.length=0
    g.target(site.id)
    for(let i=0;g.goal&&i<800;i++)g.tick(.05,false)
    assert.equal(g.townShop?.id,site.id,`Shop route from ${x},${z}`)
    assert(g.events.some(e=>e.type==='shop'&&e.actorId===site.id))
  }
}
console.log('Five shops passed walking, starter kit, complete stock and purchase checks.')

for(const [x,z] of [[0,3],[-17,22],[-17,10],[-8,16]]){
  Object.assign(g.hero,{x,z,route:null})
  g.events.length=0
  g.target('innkeeper')
  for(let i=0;g.goal&&i<800;i++)g.tick(.05,false)
  assert(isInsideInn(g.hero.x,g.hero.z))
  assert(g.events.some(e=>e.type==='innOpen'))
}
console.log('Innkeeper reached through the doorway from four approaches.')

