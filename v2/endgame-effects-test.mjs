import assert from 'node:assert/strict'
import {Game,ITEMS,actor,SPELLS} from './game.js'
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
    g.gainSkill('hitpoints',MAX_XP*12)
    g.rivals=[peer];g.sameParty=()=>true
    for(const [spell,amount] of [['balm',2],['mend',4],['restore',12]]){
      assert.equal(SPELLS[spell].heal,amount)
      for(const paired of [true,false]){
        h.hp=60;h.cd=0;peer.hp=10
        if(paired)h.equipped.armor='solaceVest'
        else delete h.equipped.armor
        g.stats()
        assert.equal(h.hp,60)
        for(const [id,n] of Object.entries(SPELLS[spell].cost))g.bag.push(...Array(n).fill(id))
        assert(g.setSpell(spell))
        const heal=Math.round(amount*(paired?1.35:1))
        assert.equal(h.hp-60,heal)
        assert.equal(peer.hp-10,paired?Math.ceil(heal/2):0)
      }
    }
  }else{
    const [a,b]=role==='Tank'?[peer,h]:[h,peer]
    const hp=b.hp
    g.resolveStrike({a,b,duel:true,style:'melee',rolled:20})
    assert.equal(hp-b.hp,role==='Tank'?18:22)
  }
}
console.log('PvP allocations, equipment pairs, damage and healing passed')
