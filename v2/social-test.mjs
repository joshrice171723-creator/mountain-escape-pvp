import {PACK_SIZE} from './pack-size.js'
import assert from 'node:assert/strict'
import {Social} from './social.js'
import {Realm} from './realm.js'

const realm=new Realm()
const s=new Social(realm)
const [a,b,c,d,e,f]=Array.from('abcdef',id=>realm.join(id,id))
let saves=0
for(const g of realm.players.values()){
  g.save=()=>{saves++;return true}
  g.gold=100
  Object.assign(g.hero,{x:0,z:0,bag:Array(PACK_SIZE-1).fill('food')})
}
const cmd=(g,...args)=>s.command(g,args)
const trade=()=>s.snapshot('a').trade
function start(){
  assert(cmd(a,'trade','b'))
  const id=trade().id
  assert(!cmd(a,'acceptTrade',id))
  assert(!cmd(c,'acceptTrade',id))
  assert(cmd(b,'acceptTrade',id))
  return id
}
let id=start()
for(const items of [{food:-1},{food:1.1},{food:PACK_SIZE+1},{constructor:1},{['__proto__']:1},{unknown:1},null]){
  assert(!cmd(a,'offer',id,{items,gold:0}))
}
for(const gold of [-1,101,0.1,NaN,'1'])assert(!cmd(a,'offer',id,{items:{},gold}))
assert(cmd(a,'offer',id,{items:{food:1},gold:30}))
assert(cmd(a,'confirmTrade',id,1))
b.hero.bag[0]='bow1'
assert(cmd(b,'offer',id,{items:{bow1:1},gold:10}))
assert(!trade().confirmed)
assert(!cmd(a,'confirmTrade',id,1))
assert(cmd(b,'confirmTrade',id,2))
assert(cmd(a,'confirmTrade',id,2))
assert.deepEqual([a.gold,b.gold,saves,trade()],[80,120,2,null])
assert(a.bag.includes('bow1')&&!b.bag.includes('bow1'))
assert(!cmd(a,'confirmTrade',id,2))
for(const missing of [false,true]){
  id=start()
  assert(cmd(a,'offer',id,{items:{bow1:1},gold:10}))
  assert(cmd(a,'confirmTrade',id,1))
  if(missing)a.hero.bag.pop()
  assert(!cmd(b,'confirmTrade',id,1))
  assert.deepEqual([a.gold,b.gold,b.bag.length,saves,trade()],[80,120,PACK_SIZE-1,2,null])
  assert.equal(a.bag.includes('bow1'),!missing)
}
for(const [target,field,value] of [[a,'combatTimer',1],[b.hero,'x',7],[a.hero,'hp',0],[b.hero,'dead',1]]){
  start()
  const old=target[field]
  target[field]=value
  s.tick()
  assert.equal(trade(),null)
  target[field]=old
}
start()
s.trades.get('a').until=0
s.tick()
assert.equal(trade(),null)
a.targetId='b'
b.hero.foe='a'
for(const p of [b,c,d,e]){
  assert(cmd(a,'invite',p.hero.id))
  assert(!cmd(p,'acceptParty','f'))
  assert(cmd(p,'acceptParty','a'))
}
assert(!cmd(a,'invite','f'))
assert.equal(a.targetId,null)
assert.equal(b.hero.foe,null)
assert(s.sameParty('a','b'))
assert(cmd(a,'chat','hello','party'))
assert(!cmd(a,'chat','spam','world'))
assert.equal(s.snapshot('b').chat[0].text,'hello')
assert.equal(s.snapshot('b').chat[0].speaker,'a')
assert(s.snapshot('b').chat[0].remaining>0)
assert.equal(s.snapshot('b',s.snapshot('b').chat[0].id).chat,undefined)
assert.equal(s.snapshot('f').chat.length,0)
assert(cmd(f,'chat','a'.repeat(300),'world'))
assert.equal(s.snapshot('a').chat.at(-1).text.length,93)
start()
s.leave('b')
assert(!s.sameParty('a','b'))
assert.equal(trade(),null)
console.log('Social tests passed')
