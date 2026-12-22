import {PACK_SIZE} from './pack-size.js'
import assert from 'node:assert/strict'
import {Exchange} from './exchange.js'
import {Game,ITEMS} from './game.js'

const key=Object.keys(ITEMS).find(k=>ITEMS[k].stackable)
const solid=Object.keys(ITEMS).find(k=>!ITEMS[k].stackable)
function player(id){
  const g=new Game({server:true})
  Object.assign(g.hero,{id,name:id,x:-50.5,z:13.5,hp:10,bag:[]})
  g.gold=100
  return g
}
const seller=player('s'),buyer=player('b'),other=player('o')
seller.bag.push(...Array(8).fill(key))
let market=new Exchange()
const act=(g,...args)=>market.command(g,['exchange',...args])
const reload=()=>market=new Exchange(JSON.parse(JSON.stringify(market.serialize())))
const rows=g=>market.snapshot(g).rows
seller.hero.z=18
assert.equal(market.snapshot(seller),null)
assert.equal(act(seller,'list',key,1,7,false),false)
assert.equal(act(seller,'rent'),false)
seller.hero.z=13.5
for(const args of [[key,9,1],[key,1,-1],[key,1,1.5],['__proto__',1,1],[key,0,1]])
  assert.equal(act(seller,'list',...args,false),false)
assert.equal(act(seller,'list',key,4,7,true),false)
assert.ok(act(seller,'rent'))
assert.equal(act(seller,'rent'),false)
assert.ok(act(seller,'list',key,4,7,true))
assert.ok(act(seller,'list',key,4,9,false))
assert.equal(seller.bag.length,0)
reload()
const [stall,board]=rows(buyer)
const before=market.serialize()
buyer.hero.x=seller.hero.x=-47
assert.equal(act(buyer,'buy',board.id,1),false)
assert.equal(act(seller,'cancel',stall.id,1),false)
assert.deepEqual(market.serialize(),before)
buyer.hero.x=seller.hero.x=-50.5
assert.equal(act(seller,'buy',stall.id,1),false)
assert.equal(act(buyer,'cancel',stall.id,1),false)
buyer.hero.bag=Array(PACK_SIZE).fill(solid)
assert.equal(act(buyer,'buy',stall.id,1),false)
buyer.hero.bag=[]
assert.ok(act(buyer,'buy',stall.id,2))
assert.ok(act(buyer,'buy',board.id,4))
assert.equal(act(other,'buy',board.id,4),false)
assert.equal(buyer.gold,50)
assert.equal(buyer.bag.length,6)
reload()
assert.equal(market.snapshot(other).credit,0)
assert.equal(market.snapshot(seller).credit,50)
seller.hero.x=0
assert.equal(act(seller,'claim'),false)
seller.hero.x=-50.5
assert.ok(act(seller,'claim'))
assert.equal(act(seller,'claim'),false)
assert.equal(seller.gold,125)
const saved=market.serialize()
saved.stalls[0][1].until=1
market=new Exchange(saved)
assert.deepEqual(rows(buyer),[])
assert.equal(act(buyer,'buy',stall.id,1),false)
assert.ok(rows(seller)[0].expired)
assert.ok(act(seller,'cancel',stall.id,2))
assert.equal(seller.bag.length,2)
assert.deepEqual(rows(seller),[])
// Seller asks and actual settlement are independent of vendor prices.
buyer.gold=9000
const trophy=Object.keys(ITEMS).find(k=>ITEMS[k].name==='Eclipse stone')
for(const [id,ask] of [['wyrmBones',237],['wyrmOre',901],[trophy,3701]]){
  assert(ITEMS[id])
  const purse=buyer.gold
  seller.bag.push(id)
  assert(act(seller,'list',id,1,ask,false))
  reload()
  const [row]=rows(buyer)
  assert.equal(row.price,ask)
  assert(act(buyer,'buy',row.id,1))
  assert.equal(buyer.gold,purse-ask)
  assert.equal(buyer.bag.at(-1),id)
  assert.equal(market.snapshot(seller).credit,ask)
  assert(act(seller,'claim'))
}
console.log('Exchange tests passed')
