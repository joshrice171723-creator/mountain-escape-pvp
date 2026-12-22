import {PACK_SIZE} from './pack-size.js'
import assert from 'node:assert/strict'
import {Game,ITEMS} from './game.js'
import {Market,tradePrice} from './market.js'

function player(){
  const g=new Game({server:true})
  Object.assign(g.hero,{x:g.merchant.x,z:g.merchant.z,bag:[],equipped:{}})
  g.gold=100
  g.save=()=>{g.saved=true}
  return g
}
function visit(g,label){
  const {x,z}=g.townMerchants.find(a=>a.shopLabel===label)
  Object.assign(g.hero,{x,z})
}
const a=player(),b=player(),m=new Market()
a.bag.push(...Array(12).fill('arrow'))
a.equipped.weapon='sword1'
a.stats()
for(const n of [0,-1,NaN,1.2,'4',3,13])assert.equal(m.sell(a,'arrow',n),false)
assert.equal(m.sell(a,'__proto__',1),false)
assert.equal(m.sell(a,'arrow',4),true)
assert.equal(a.gold,101)
const first=m.snapshot()
assert.equal(m.sell(a,'arrow',8),true)
assert.equal(first.arrow.qty,4)
assert.equal(m.snapshot().arrow.nextAt,first.arrow.nextAt)
assert.equal(m.sell(a,'sword1'),false)
assert.equal(a.equipped.weapon,'sword1')
assert.equal(m.snapshot().sword1,undefined)
assert(a.unequip('weapon'))
assert.equal(m.sell(a,'sword1'),true)
assert.equal(m.sell(a,'sword1'),false)
assert.ok(!a.hero.armed&&!a.equipped.weapon&&a.saved)
assert.equal(m.buy(b,'arrow',3),false)
visit(b,'Ranged')
assert.equal(m.buy(b,'arrow',3),true)
assert.equal(b.gold,97)
assert.equal(m.buy(b,'arrow',10),false)
assert.equal(m.buy(b,'sword1'),false)
visit(b,'Weapons')
assert.equal(m.buy(b,'sword1'),true)
assert.ok(b.saved)
assert.equal(m.buy(a,'sword1'),false)
{
  const seller=player(),market=new Market()
  seller.bag.push('sword1','sword1')
  assert(seller.use(0))
  assert(market.sell(seller,'sword1'))
  assert.equal(seller.equipped.weapon,'sword1')
  assert(seller.hero.armed&&!seller.bag.length)
  assert(!market.sell(seller,'sword1'))
}
visit(b,'Ranged')
b.hero.bag=Array(PACK_SIZE-1).fill('food')
assert.equal(m.buy(b,'arrow'),false)
b.hero.bag[0]='arrow'
assert.equal(m.buy(b,'arrow'),true)
b.hero.z=-40 // Outside the reach of all merchants.
assert.equal(m.buy(b,'arrow'),false)
assert.equal(m.sell(b,'food'),false)
{
  const buyer=player(),market=new Market({arrow:{qty:2,nextAt:Date.now()+60000}})
  visit(buyer,'Ranged')
  Object.defineProperty(buyer,'gold',{value:2**54,writable:true})
  const before=market.snapshot()
  assert.equal(tradePrice('buyResale','arrow',1),1)
  assert.equal(market.buy(buyer,'arrow'),false)
  assert.equal(buyer.gold,2**54)
  assert.deepEqual(buyer.bag,[])
  assert.deepEqual(market.snapshot(),before)
  assert.equal(market.stock.get('arrow').qty,2)
  assert.ok(!buyer.saved)
}
const restored=new Market(JSON.parse(JSON.stringify(m.snapshot())))
const due=first.arrow.nextAt
assert.equal(restored.expire(due-1),false)
assert.equal(restored.expire(due),true)
assert.equal(restored.snapshot().arrow.qty,7)
restored.expire(due+180001)
assert.deepEqual(restored.snapshot().arrow,{qty:4,nextAt:due+240000})
restored.expire(due+420000)
assert.deepEqual(restored.snapshot(),{})
for(const [id,item] of Object.entries(ITEMS)){
  for(const n of [1,2,3,4,10,10000]){
    assert.equal(tradePrice('sell',id,n),Math.floor((item.shopPrice??item.price)*n*.25))
    assert.equal(tradePrice('buyResale',id,n),Math.ceil((item.shopPrice??item.price)*n*.75))
  }
}
console.log('Market pricing, shared inventory, capacity, distance, gear and expiry passed.')
