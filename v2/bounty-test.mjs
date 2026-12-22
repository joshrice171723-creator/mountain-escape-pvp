import assert from 'node:assert/strict'
import {Renown} from './renown.js'
const player=(id,x)=>({hero:{id,name:id,x,z:0,hp:10},gold:100,xp:0,levels:{},sameParty:(a,b)=>a!=='p2'&&b!=='p2'})
const killer=player('p1',14),victim=player('p2',0),near=player('p3',12),far=player('p4',12.01),dead=player('p5',5)
dead.hero.dead=1
const players=new Map([killer,victim,near,far,dead].map(g=>[g.hero.id,g]))
let r=new Renown()
r.loadScores([...players.values()].map(g=>({...g.hero,xp:0})))
const fund=(g,id,n)=>r.command(g,['renown','bounty',id,n])
for(const n of [0,-1,1.5,101,'1',NaN,Infinity])assert.equal(fund(killer,'p2',n),false)
for(const id of ['p1','p3','bot1','p9'])assert.equal(fund(killer,id,1),false)
assert.equal(killer.gold,100)
assert(fund(killer,'p2',5))
assert(fund(near,'p2',6))
r=new Renown(JSON.parse(JSON.stringify(r.serialize())))
const balance=()=>r.snapshot(killer).bountyPlayers.find(p=>p.id==='p2').gold
assert.equal(balance(),11)
killer.sameParty=()=>true
r.kill(victim.hero,killer.hero,null,players)
assert.equal(balance(),11)
killer.sameParty=near.sameParty
r.kill(victim.hero,killer.hero,null,players)
assert.equal(balance(),0)
r.kill(victim.hero,killer.hero,null,players)
assert.deepEqual([...players.values()].map(g=>g.gold),[101,100,99,100,100])
console.log('Bounties passed')
r.players=players
assert(fund(killer,'p2',11))
const track=(g,quote=3)=>r.command(g,['renown','tip','p2',quote])
const target=g=>r.snapshot(g).bountyPlayers.find(p=>p.id==='p2')
r.isOnline=()=>false
assert(!track(killer))
assert(!target(killer).online)
r.isOnline=id=>players.has(id)
assert(!track(victim))
assert(!track(killer,2))
killer.sameParty=()=>true
assert(!track(killer))
killer.sameParty=near.sameParty
const before=killer.gold
assert(track(killer))
assert(!track(killer))
assert.equal(killer.gold,before-3)
assert.equal(balance(),12)
const until=r.lockUntil('p2')
assert(Math.abs(until-Date.now()-180000)<1000)
r=new Renown(JSON.parse(JSON.stringify(r.serialize())))
r.players=players
assert.equal(r.lockUntil('p2'),until)
assert.equal(target(near).tip,undefined)
assert.deepEqual(target(killer).tip,{x:0,z:0,region:'town',until})
victim.hero.x=17
assert.equal(target(killer).tip.x,17)
const now=Date.now
try{
  Date.now=()=>until
  assert.equal(r.lockUntil('p2'),0)
  assert.equal(target(killer).tip,undefined)
  assert(track(killer))
}finally{Date.now=now}
console.log('Location tips passed')
