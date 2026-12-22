// Independent reference cases checked against OldSchool.tools and the Old
// School RuneScape Wiki. Equipment totals here are test inputs, not item IDs.
import assert from 'node:assert/strict'
import {effectiveLevel,physicalMax,spellMax,hitChance,meanHit} from './hit-calculation.js'
import {Game,SKILLS,ITEMS} from './game.js'
import {Realm} from './realm.js'
import {MAX_XP,xpForLevel,trainingShares} from './progression.js'
import {beginRound,endRound,STEP} from './gameplay-clock.js'
import {mineWalkable} from './mines.js'
import {meleeContact} from './combat-grid.js'
const examples={
  melee:[[1,0,1,1,1],[10,3,2,2,2],[15,12,3,3,3],[20,13,3,4,3],[40,24,7,7,7],[40,44,8,9,8],[50,31,9,9,9],[60,24,9,10,9],[70,31,12,12,12],[80,45,15,15,15],[85,66,19,20,19],[98,100,27,28,27],[99,0,11,11,11],[99,74,23,24,23],[99,112,29,30,29],[99,150,36,37,36],[119,74,27,28,27],[198,99,52,53,52]],
  ranged:[[1,0,1,1,1],[10,3,2,2,2],[15,12,3,3,3],[20,13,4,3,3],[40,24,7,7,7],[40,44,9,8,8],[50,31,9,9,9],[60,24,10,9,9],[70,31,12,12,12],[80,45,15,15,15],[85,66,20,19,19],[98,100,28,27,27],[99,0,11,11,11],[99,74,24,23,23],[99,112,30,29,29],[99,150,37,36,36],[119,74,28,27,27],[198,99,53,52,52]]
}
const stances=['accurate','aggressive','defensive']
for(const [style,rows] of Object.entries(examples)){
  for(const [level,bonus,...hits] of rows)
    assert.deepEqual(stances.map(s=>physicalMax(style,level,bonus,s)),hits,style+' '+level+' +'+bonus)
}
for(const [bonus,hit] of [[0,5],[70,10],[80,11],[90,12],[95,12],[99,12],[107,13],[113,13],[127,14],[129,14],[130,15],[133,15],[142,15],[143,16]]){
  assert.equal(physicalMax('melee',40,bonus,'accurate'),hit)
}
assert.equal(effectiveLevel(1,5),10)
assert.equal(physicalMax('melee',40,133,'aggressive'),16)
assert.equal(physicalMax('melee',40,133,'balanced'),15)
assert.equal(physicalMax('melee',40,133,'accurate',23),18)
assert.equal(physicalMax('melee',40+11,133,'accurate',23),22)
assert.equal(physicalMax('melee',60,133,'accurate'),21)
assert.equal(physicalMax('melee',99,133,'accurate'),33)
for(const base of [8,12,16,20,24,16,22,25,30,29,28])assert.equal(spellMax(base),base)
assert.equal(spellMax(30,15),34)
assert.equal(meanHit(1),1)
assert.equal(hitChance(200,300),200/602)
assert.equal(hitChance(300,200),1-202/602)
assert.equal(hitChance(0,0),0)
assert.equal(MAX_XP,1303444)
assert.equal(Math.ceil(MAX_XP/(50*trainingShares('melee','accurate').attack/12)),6518)
assert.equal(Math.ceil(MAX_XP/(75*trainingShares('ranged','aggressive').ranged/12)),4345)
const realm=new Realm(null,()=>false,{encounters:true}),rng=Math.random
for(const [mode,g] of [['Solo',new Game()],['Realm',realm.join('sample','Sample')]]){
  g.save=()=>{}
  const h=g.hero
  assert.equal(h.stance,'accurate')
  for(const k in SKILLS){g.levels[k]=40;g.skillXP[k]=12*xpForLevel(40)}
  h.bag=['greatSword3'];h.equipped={}
  assert(g.use(0))
  assert(h.armed)
  assert.equal(g.combatStats().strengthBonus,70)
  assert.equal(g.combatStats().maxHit,10)
  // Reproduce the extra +63 from the owner's screenshot without inventing
  // equipment, weakening requirements or changing the shared item table.
  h.gearPower=63
  const plate={style:'melee',playerDefence:55*1.5,resistances:{slash:72}}
  const stats=g.combatStats(plate)
  assert.equal(stats.strengthBonus,133)
  assert.equal(stats.maxHit,15)
  assert.equal(stats.attackRoll,51*(64+ITEMS.greatSword3.stats.Accuracy))
  assert.equal(stats.defenceRoll,63*(64+72))
  assert.equal(g.combatStats({...plate,style:'ranged'}).accuracy,stats.accuracy)
  assert.equal(g.combatStats().maxHit,stats.maxHit)
  assert(g.combatStats().accuracy>stats.accuracy)
  assert(g.setStance('aggressive'))
  assert.equal(g.combatStats().maxHit,16)
  assert(g.setStance('accurate'))
  const enemy=g.rivals.find(a=>a.mineSlot&&a.name==='Construct')
  const at=[[1,0],[-1,0],[0,1],[0,-1]].map(([x,z])=>({x:enemy.x+x,z:enemy.z+z})).find(p=>mineWalkable(p.x,p.z)&&meleeContact(enemy,p))
  assert(at)
  Object.assign(h,at,{hp:40,cd:0,moving:false})
  // Forced hit then highest die. No special or other external damage modifiers.
  const from=g.skillXP.attack,old=enemy.hp,def=g.skillXP.defence
  try{
    let n=0
    Math.random=()=>n++===0?0:.999999
    beginRound([g],1);g.fight(h,enemy,STEP,true);endRound([g])
  }finally{Math.random=rng}
  assert.equal(old-enemy.hp,15,mode+' at +133')
  assert.equal(g.skillXP.attack-from,15*48)
  assert.equal(g.skillXP.defence,def)
  g.stats()
  assert.equal(g.combatStats().strengthBonus,70)
  assert.equal(g.combatStats().maxHit,10)
  console.log(mode,'40 Strength / +133 hit 15, awarded 60 Attack XP and 0 Defence XP')
}
