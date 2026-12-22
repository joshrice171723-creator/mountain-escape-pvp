import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {ITEMS} from './game.js'
import {Market} from './market.js'
import {Exchange} from './exchange.js'
import {offerName,transferReady} from './gear-transfer.js'
const r=new Realm(),s=r.social,[a,b]=['a','b'].map(id=>r.join(id,id))
const id='sword1~1~1~'+'a'.repeat(32),edited=id.replace('~1~1~','~2~2~')
assert.ok(ITEMS[id].instanceId&&offerName(id).includes('Revision 1'))
for(const g of [a,b]){Object.assign(g.hero,{x:0,z:81,bag:[]});g.gold=1000}
a.hero.bag=[id]
const command=(g,...args)=>s.command(g,args)
assert.ok(command(a,'trade','b'))
const t=s.trades.get('a')
assert.ok(command(b,'acceptTrade',t.id))
assert.ok(command(a,'offer',t.id,{items:{[id]:1},gold:0}))
assert.ok(command(b,'confirmTrade',t.id,t.revision))
a.hero.bag=[edited]
assert.equal(command(a,'confirmTrade',t.id,t.revision),false)
assert.deepEqual(a.bag,[edited])
a.hero.bag=[id]
assert.ok(command(a,'trade','b'))
const t2=s.trades.get('a')
assert.ok(command(b,'acceptTrade',t2.id))
assert.ok(command(a,'offer',t2.id,{items:{[id]:1},gold:0}))
for(const g of [a,b])assert.ok(command(g,'confirmTrade',t2.id,t2.revision))
assert.deepEqual(b.bag,[id]);assert.deepEqual(a.bag,[])
a.stash=[edited]
assert.equal(transferReady(b,{[id]:1}),false)
a.stash=[]
assert.ok(command(b,'duel','a',{items:{[id]:1}}))
assert.ok(command(a,'acceptDuel','b',s.duels.pending.get('a').id))
assert.equal(b.bag.length,0);assert.deepEqual(r.profile('b').hero.bag,[id])
s.duels.leave('b','forfeit')
assert.deepEqual(a.bag,[id])
const exchange=r.exchange=new Exchange()
for(const g of [a,b])Object.defineProperty(g,'atExchange',{value:true})
assert.ok(exchange.command(a,['exchange','list',id,1,10,false]))
assert.ok(!a.bag.length)
b.stash=[edited]
assert.equal(exchange.command(b,['exchange','buy',1,1]),false)
b.stash=[]
assert.ok(exchange.command(b,['exchange','buy',1,1]))
assert.deepEqual(b.bag,[id])
Object.defineProperty(b,'atShop',{value:true})
const market=new Market()
assert.ok(market.sell(b,id))
assert.equal(market.stock.has(id),false)
assert.ok(!b.bag.length)
console.log('Stale revision, exact trade, duplicate ownership, escrow profile, payout, listing, purchase and no-resale vendor checks passed')
