import assert from 'node:assert/strict'
import {TERRITORIES,Territories} from './territories.js'

const players=new Map(),parties=new Map()
const social={players,parties,invites:new Map(),leaders:new Map(),companions:new Set()}
let now=1_800_000_000_000
const clock=()=>now
const make=saved=>new Territories(social,saved,clock)
const logs=[]
function join(id){
  const g={stash:[],usedSlots:list=>list.length,hero:{id,name:id,hp:10,x:0,z:2.7,player:true},log:text=>logs.push([id,text])}
  players.set(id,g)
  return g
}
let a=join('a')
const b=join('b'),c=join('c')
function move(g,t,offset=0){
  g.hero.x=t.x+offset
  g.hero.z=t.z
}
const away=g=>move(g,{x:0,z:2.7})
const roundTrip=land=>make(JSON.parse(JSON.stringify(land.serialize())))
const small=TERRITORIES.filter(t=>!t.guards)
const castle=TERRITORIES.find(t=>t.guards)
const index=TERRITORIES.indexOf(castle)
assert.equal(small.length,5)
assert.deepEqual([castle.x,castle.z,castle.radius,castle.duration,castle.guards],[190,-629,10,60,8])
assert.deepEqual(TERRITORIES.map(t=>[t.id,t.x,t.z]),[
  ['west',-185,-365],['ember',160,-168],['frost',-195,-966],
  ['red',180,-510],['sunspire',190,-629],['sunwall',300,-724]
])
const legacy=make({west:{id:'a',name:'a'},frost:{id:'b',name:'b'}})
assert.equal(roundTrip(legacy).serialize().west.id,"a")
assert.equal(roundTrip(legacy).serialize().frost.id,"b")
for(const t of small){
  const land=make()
  assert.equal(t.radius,10)
  assert.equal(t.duration,30)
  move(a,t,10.001)
  assert.equal(land.tick(players,30),false)
  move(a,t,10)
  assert.equal(land.tick(players,29.95),false)
  assert.equal(land.tick(players,.05),true)
  assert.equal(land.bonus(a),0)
  assert.equal(roundTrip(land).serialize()[t.id].id,a.hero.id)
  assert.deepEqual(a.stash.splice(0),["food","food"])
  assert.equal(land.tick(players,1200),true)
  assert.equal(land.serialize()[t.id],null)
  assert.equal(a.stash.length,0)
  away(a)
}
let land=make()
const status=()=>land.snapshot(a).territories[index]
const events=[]
land.guards={update(active,challengers,captured){
  events.push([active,challengers.map(h=>h.id),captured])
  return active?0:8
}}
move(a,castle)
a.hero.districtRole='rival'
assert.equal(land.tick(players,60),false)
delete a.hero.districtRole
a.hero.hp=0
assert.equal(land.tick(players,60),false)
a.hero.hp=10
land.tick(players,15)
assert.equal(status().challenger,'a')
assert.equal(status().progress,25)
move(b,castle)
land.tick(players,90)
assert.equal(status().contested,true)
assert.equal(status().seconds,15)
assert.equal(status().guardsAlive,0)
assert.equal(events.at(-1)[0],true)
away(a);away(b)
land.tick(players,.05)
assert.equal(status().seconds,0)
assert.equal(status().challenger,null)
assert.equal(events.at(-1)[0],false)
move(a,castle)
land.tick(players,25)
away(a);move(b,castle)
land.tick(players,1)
assert.equal(status().seconds,1,'a different claimant must start fresh')
away(b);move(a,castle)
logs.length=0
for(let i=0;i<1199;i++)assert.equal(land.tick(players,.05),false)
assert.equal(status().progress,99)
assert.equal(land.tick(players,.05),true)
assert.deepEqual(events.at(-1),[false,[],true])
assert.equal(status().captureId,'sunspire-1')
assert.equal(land.bonus(a),0)
assert.equal(logs.length,2)
const savedStash=a.stash.slice()
players.delete('a')
a=join('a')
a.stash=savedStash
move(a,castle)
land=roundTrip(land)
assert.equal(land.tick(players,60),false)
assert.equal(land.settle(index,1),false)
assert.equal(land.bonus(a),0)
assert.equal(logs.length,2)
assert.deepEqual(a.stash,['food','food'])
assert.equal(status().cacheAwarded,true)
const team=new Set(['b','c'])
parties.set('b',team);parties.set('c',team)
move(b,castle);move(c,castle)
land.tick(players,60)
assert.equal(status().contested,true)
away(a)
assert.equal(land.tick(players,60),true)
assert.equal(status().captureId,'sunspire-2')
assert.equal(land.bonus(a),0)
assert.equal(land.bonus(b),0)
assert.equal(status().cacheAwarded,false)
assert.equal(b.stash.length,0)
assert.equal(land.bonus(c),0)
assert.equal(logs.length,4)
land=roundTrip(land)
assert.equal(land.settle(index,1),false)
assert.equal(land.settle(index,2),false)
assert.equal(land.tick(players,120),false)
assert.equal(logs.length,4)
assert.equal(status().owner,'b')
away(b);away(c)
assert.equal(land.tick(players,1200),true)
assert.equal(status().owner,null)
assert.equal(status().cooldown,0)
move(a,castle)
a.stash=Array(49).fill('food')
assert.equal(land.tick(players,60),true)
assert.equal(land.serialize().pending.length,1)
land=roundTrip(land)
a.stash.pop()
assert.equal(land.tick(players,.05),true)
assert.equal(a.stash.length,50)
assert.equal(land.serialize().pending.length,0)
land=roundTrip(land)
a.stash.length=0
assert.equal(land.tick(players,1),false)
assert.equal(a.stash.length,0)
const saved=land.serialize()
const seconds=saved.captures.sunspire.remaining
now+=seconds*1000-50
const resumed=make(saved)
assert.equal(resumed.snapshot(a).territories[index].owner,'a')
assert.equal(resumed.snapshot(a).territories[index].cooldown.toFixed(2),'0.05')
now+=50
assert.equal(resumed.snapshot(a).territories[index].owner,null)
assert.equal(resumed.serialize().captures.sunspire.cooldown,0)
assert.equal(make(saved).snapshot(a).territories[index].owner,null)
const idle=make()
idle.tick(players,60)
const current=()=>idle.snapshot(a).territories[index]
now+=1_199_950
assert.equal(current().owner,'a')
now+=50
idle.tick(players,.05)
assert.equal(current().owner,null)
assert.equal(current().cooldown,0)
assert.ok(current().seconds<=.05)
const paused=make()
paused.tick(players,35)
now+=120_000
paused.tick(players,.05)
assert.equal(paused.snapshot(a).territories[index].seconds,.05)
console.log('M11 siege timing, cooldown, eligibility, bank delivery, replay and offline expiry passed')
