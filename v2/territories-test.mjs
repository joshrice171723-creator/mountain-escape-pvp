import assert from 'node:assert/strict'
import {Social} from './social.js'
import {Territories,TERRITORIES} from './territories.js'

const players=new Map(Array.from('abcdefg',id=>[id,{
  hero:{id,name:id,hp:10,x:0,z:0,player:true},stash:[],usedSlots:list=>list.length,log(){}
}]))
const social=new Social({players}),clock=()=>1_800_000_000_000
const make=saved=>new Territories(social,saved,clock)
const land=make(),command=(id,...args)=>social.command(players.get(id),args)
function join(a,b){
  assert(command(a,'invite',b))
  assert.equal(land.snapshot(players.get(b)).invite.id,a)
  assert(command(b,'acceptParty',a))
}
const move=(id,site)=>{
  const {x,z}=TERRITORIES.find(t=>t.id===site)
  Object.assign(players.get(id).hero,{x,z})
}
const tick=dt=>land.tick(players,dt)
const a=players.get('a'),b=players.get('b'),c=players.get('c')
const zone=(g=a,id='sunspire',world=land)=>world.snapshot(g).territories.find(t=>t.id===id)
move('a','sunspire')
tick(12)
assert.equal(zone().owner,null)
assert.equal(zone().progress,20)
join('a','b')
join('c','d')
tick(18)
move('c','sunspire')
tick(20)
assert(zone().contested)
assert.equal(zone().progress,50)
c.hero.hp=0
tick(29.9)
assert.equal(zone().owner,null)
tick(.1)
assert.equal(zone().owner,'a')
assert(zone(b).ours)
assert.equal(land.bonus(b),0)
assert.deepEqual(a.stash,['food','food'])
assert.equal(b.stash.length,0)
move('b','ember')
tick(30)
assert.equal(zone(a,'ember').owner,'a')
assert.equal(land.bonus(a),0)
assert.equal(a.stash.length,4)
assert.equal(zone(a,'ember',make()).owner,null)
assert(command('a','leaveParty'))
assert.equal(zone().owner,'a')
tick(1)
assert.equal(zone(b).ours,false)
assert.equal(land.bonus(b),0)
const restored=make(JSON.parse(JSON.stringify(land.serialize())))
assert.equal(zone(a,'ember',restored).owner,'a')
assert.equal(zone(a,'sunspire',restored).owner,'a')
assert.equal(restored.bonus(a),0)
join('a','b')
assert(zone(b).ours)
for(const id of 'efg')join('a',id)
assert.equal(land.snapshot(a).members.length,5)
assert.deepEqual(land.snapshot(a).candidates,[])
assert(command('c','leaveParty'))
assert(!command('a','invite','c'))
c.hero.hp=10
a.hero.inactive=true
tick(60)
assert.equal(zone().owner,'c')
assert.equal(zone().cacheAwarded,false)
assert.equal(c.stash.length,0)
assert.equal(zone().cooldown,1109)
assert.equal(land.bonus(c),0)
console.log('Party limits, solo and party capture, contest, ownership, cooldown, disband and reset passed')
