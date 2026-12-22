import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {Market,tradePrice} from './market.js'
import {addPracticePlayers} from './practice.js'
import {ITEMS} from './game.js'

const r=new Realm(),tick=addPracticePlayers(r),g=r.players.get('bot0')
const market=g.marketService=new Market()
const {x,z}=g.travelers[0]
Object.assign(g.hero,{x,z})
g.recruitDelay=60
const pile={x,z,id:'owned',ownerId:g.hero.id,ttl:60,gold:0,items:['sword2','armor3']}
g.loot.push({...pile,id:'foreign',ownerId:'other',ttl:20,items:['sword3']},pile)
g.points=4
tick(.5)
assert.equal(g.goal,pile)
g.tick(.05,false)
tick(.5)
assert.equal(g.equipped.weapon,'sword2')
assert.equal(g.levels.attack,5)
assert.equal(g.points,0)
assert.equal(g.equipped.armor,'armor1')
assert.equal(market.stock.get('armor3').qty,1)
assert.equal(market.stock.get('sword1').qty,1)
assert.equal(g.loot[0].id,'foreign')
for(const id of ['bow1','staff1','food','arrow','rune'])assert.ok(g.bag.includes(id))
const earned=tradePrice('sell','armor3',1)+tradePrice('sell','sword1',1)
const bought=Object.values(g.equipped).filter(id=>!['sword2','armor1','shield1'].includes(id))
assert.equal(bought.length,1)
assert.equal(g.food,5)
assert.equal(g.gold,earned-ITEMS[bought[0]].price-2*ITEMS.food.price)
console.log('Practice shopping passed')


