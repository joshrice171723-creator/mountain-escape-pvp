import assert from 'node:assert/strict'
import {Realm} from './realm.js'
import {STEP} from './gameplay-clock.js'

const now=Date.now,random=Math.random
let time=now()
try{
  Date.now=()=>time
  const realm=new Realm(),s=realm.social
  realm.sim.rivals=[]
  const [a,b]=['left','right'].map(id=>realm.join(id,id))
  const results=[]
  realm.renown={kill:()=>assert.fail('Duel granted a wilderness kill'),duelResult:(winner,loser)=>results.push([winner.hero.id,loser.hero.id])}
  function setup(){
    for(const [i,g] of [a,b].entries()){
      Object.assign(g.hero,{x:i+.5,z:81.5,hp:g.hero.maxHp,cd:0})
      g.gold=100
      g.bag.push('food')
    }
    assert(s.command(a,['duel','right',{stake:10,style:'melee',food:false,unarmored:true,fixed:true}]))
    assert(s.command(b,['acceptDuel','left',s.snapshot('right').duel.id]))
    time+=3000
    s.tick()
    for(const [g,peer] of [[a,b],[b,a]]){
      assert(g.isDuel(g.hero,peer.hero))
      g.hero.hp=1
      const food=g.food
      assert(!g.eat())
      assert.equal(g.food,food)
      const x=g.hero.x
      g.step(g.hero,{x:x+1,z:g.hero.z},0,STEP,true)
      assert.equal(g.hero.x,x)
      g.target(peer.hero.id)
    }
  }
  setup()
  Math.random=()=>.01
  realm.step(STEP)
  assert(!a.inDuel()&&!b.inDuel())
  assert.deepEqual([a.gold,b.gold,results.length],[100,100,0])
  assert.equal(a.hero.attackTick,b.hero.attackTick)
  assert.equal(a.hero.attackTick,realm.worldTick)
  setup()
  const prior=b.hero.attackTick
  a.pendingStrikes.push({a:a.hero,b:b.hero,duel:true,style:'ranged',rolled:20,
    sourceId:a.hero.id,targetId:b.hero.id,origin:{x:a.hero.x,z:a.hero.z},dueTick:realm.worldTick+1})
  realm.step(STEP)
  assert.equal(b.hero.attackTick,prior)
  assert.deepEqual(results,[['left','right']])
  assert.deepEqual([a.gold,b.gold],[110,90])
  assert(!a.inDuel()&&!b.inDuel())
  assert.equal(realm.sim.loot.length,0)
  console.log('Duel draw, restricted food and movement, early lethal impact, single settlement passed')
}finally{
  Date.now=now
  Math.random=random
}

