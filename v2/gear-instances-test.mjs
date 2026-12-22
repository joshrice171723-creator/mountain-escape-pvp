import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {Social} from './social.js'
import {Market} from './market.js'
import {ITEMS} from './game.js'
import {craftCommand} from './craft.js'
import {uniqueInstances} from './enchanting.js'

const realm=new Realm(),social=new Social(realm)
const a=realm.join('a','A'),b=realm.join('b','B')
for(const g of [a,b]){
  Object.assign(g.hero,{x:-12,z:37,moving:false,equipped:{weapon:'sword1'},bag:['enchantScroll1','enchantScroll2']})
  g.stats()
}
const power=a.hero.gearPower
const run=(op,n,id,rev)=>craftCommand(a,['enchant',op,'enchantScroll'+n,'weapon',id,rev])
assert(run('apply',1,'sword1',0))
const first=a.equipped.weapon
assert.equal(a.hero.gearPower,power+1)
assert(!run('apply',2,first,1))
assert(!run('replace',2,first,0))
assert.equal(a.bag.length,1)
assert(run('replace',2,first,1))
const item=a.equipped.weapon
assert.equal(a.hero.gearPower,power+2)
assert.equal(ITEMS[item].instanceId,ITEMS[first].instanceId)
assert(!uniqueInstances([first],[item]))
assert(!ITEMS['food~2~1~'+'a'.repeat(32)])
const saved=JSON.parse(JSON.stringify(realm.profile('a')))
const loaded=new Realm().join('a','A',saved)
assert.equal(loaded.equipped.weapon,item)
assert.equal(loaded.hero.gearPower,power+2)
assert(a.unequip('weapon'))
assert(a.use(a.bag.indexOf(item)))
assert.equal(a.hero.gearPower,power+2)
assert(a.unequip('weapon'))
assert(social.command(a,['trade','b']))
const id=social.snapshot('a').trade.id
assert(social.command(b,['acceptTrade',id]))
assert(social.command(a,['offer',id,{items:{[item]:1},gold:0}]))
for(const g of [a,b])assert(social.command(g,['confirmTrade',id,1]))
assert(!a.bag.includes(item)&&b.bag.includes(item))
Object.assign(b.hero,{x:b.merchant.x,z:b.merchant.z})
const market=new Market()
assert(market.sell(b,item))
assert(!market.sell(b,item))
assert(!market.stock.has(item))
console.log('Enchantment application, replacement, reload, transfer and sale passed')

const c=realm.join('c','C')
Object.assign(c.hero,{x:-12,z:37,moving:false,equipped:{weapon:'sword3'},bag:['toolBox','ironBar','jewelGem2','jewelGem1','enchantScroll3']})
c.testUnlock=true
c.smithXP=13034431
c.gold=5000
c.stats()
const initial=c.hero.gearPower
const change=(op,key,revision)=>craftCommand(c,['enchant',op,key,'weapon',c.equipped.weapon,revision])
assert(change('socket','jewelGem2',0))
assert.equal(c.hero.gearPower,initial+3)
assert(!change('socket','jewelGem1',1))
assert(change('fit','ironBar',1))
assert(change('socket','jewelGem1',2))
assert(change('apply','enchantScroll3',3))
assert.equal(c.hero.gearPower,initial+8)
const beforeGold=c.gold
assert(!change('extract','0',3))
assert(change('extract','0',4))
assert.equal(c.gold,beforeGold-Math.ceil(ITEMS.sword3.price/10))
assert(c.bag.includes('jewelGem2'))
assert.equal(c.hero.gearPower,initial+5)
assert.deepEqual(ITEMS[c.equipped.weapon].gems,[1])
console.log('Socket limits, fitting, mixed bonuses and extraction passed')
