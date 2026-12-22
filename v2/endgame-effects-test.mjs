import assert from 'node:assert/strict'
import {Game,ITEMS,actor} from './game.js'
import {endgameStock,endgamePair} from './endgame.js'
import {MAX_XP,earnedPoints} from './progression.js'
for(const role of ['Tank','DPS','Healer']){
  const g=new Game({server:true}),h=g.hero
  g.xp=MAX_XP;g.points=earnedPoints(g.xp)
  for(const {id} of endgameStock.filter(s=>s.role===role)){
    const k=ITEMS[id].requirement.skill
    g.gainSkill(k,MAX_XP*12)
    g.testUnlock=true;h.boosts={[k]:3}
    assert(!g.meetsRequirement(id))
    g.testUnlock=false
    for(let i=0;i<6;i++)g.train(k)
    assert(g.meetsRequirement(id),id)
    g.bag.push(id)
    assert(g.use(g.bag.indexOf(id)),id)
  }
  assert.equal(endgamePair(h),role)
  const peer=actor('ally','Test',h.x+1,h.z,100,1)
  peer.player=true
  if(role==='Healer'){
    g.rivals=[peer];g.sameParty=()=>true;h.hp=h.maxHp-30;peer.hp=10
    const before=h.hp
    g.bag.push('rune','rune')
    g.setSpell('balm')
    assert.equal(h.hp-before,14)
    assert.equal(peer.hp,17)
  }else{
    const [a,b]=role==='Tank'?[peer,h]:[h,peer]
    const hp=b.hp
    g.resolveStrike({a,b,duel:true,style:'melee',rolled:20})
    assert.equal(hp-b.hp,role==='Tank'?18:22)
  }
}
console.log('PvP allocations, equipment pairs, damage and healing passed')
