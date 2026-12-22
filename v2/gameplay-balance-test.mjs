// Field checks use real items, attack releases, resource commands and payout code.
// OSRS comparison and deliberate differences are recorded with the staged build.
import assert from 'node:assert/strict'
import {Game,SKILLS,ITEMS} from './game.js'
import {Realm} from './realm.js'
import {xpForLevel,MAX_XP} from './progression.js'
import {beginRound,endRound,period,recoveryTicks,STEP} from './gameplay-clock.js'
import {meleeContact} from './combat-grid.js'
import {mineBanks,mineWalkable} from './mines.js'
import {miningNodes,miningCommand,tickMining,swingTime,picks} from './mining.js'
import {fishCommand,tickFishing} from './angling.js'
import {meals,fishTier,fishAwards,cookChance} from './fishing.js'
import {woodlandCommand} from './woodland.js'
import {Market,tradePrice} from './market.js'
import {monsterDrops} from './drops.js'
import {boneDrop,bones} from './burial.js'
import {gearRolls,signatureId,sourceTable} from './underground-gear.js'
import {icon} from './icons.js'

function train(g,level){
  g.save=()=>{}
  for(const k in SKILLS){g.levels[k]=k==='hitpoints'?Math.max(10,level):level;g.skillXP[k]=xpForLevel(g.levels[k])*12}
  g.allocations=[];g.points=1;g.xp=0;g.rested=0;g.spell='spark'
  Object.assign(g.hero,{equipped:{},stance:'accurate',autocast:true,moving:false,bag:[]})
  g.stats();g.hero.hp=g.hero.maxHp
}
const original=Math.random
const realm=new Realm(null,()=>false,{encounters:true})
const both=[['Solo',new Game()],['Realm',realm.join('test-a','Oak')]]
const summaries=[]
try{
  for(const [mode,g] of both){
    const h=g.hero,actors=g.rivals.filter(a=>a.mineSlot)
    const pick=name=>actors.find(a=>a.name===name)
    assert.equal(actors.length,556)
    assert(actors.every(a=>new Set(Object.values(a.resistances)).size>=3))
    const unique=new Set(actors.map(a=>signatureId(sourceTable(a)[0])))
    assert.equal(unique.size,37)
    const effects=new Set()
    train(g,99)
    for(const id of unique){
      const item=ITEMS[id]
      h.equipped={[item.slot]:id};g.stats()
      assert(!h.inactive?.length,id)
      for(const [k,n] of Object.entries(item.trophyEffects||{}))assert.equal(h.jewels[k],n,id+' '+k)
      effects.add(JSON.stringify([item.slot,item.stats,h.jewels]))
    }
    assert.equal(effects.size,37)
    const t=pick('Construct'),rat=pick('Candle rat')
    assert.equal(boneDrop(rat),'smallBones')
    assert.equal(monsterDrops(pick('Keeper'),()=>.99).includes('mithrilBar'),true)
    for(const a of actors.filter(a=>a.card.kind==='Training')){
      assert(!a.hostile)
      assert.equal(monsterDrops(a,()=>0).length,1)
      assert.deepEqual(gearRolls(a,()=>0),[signatureId(sourceTable(a)[0])])
      assert.deepEqual(gearRolls(a,()=>.02),[])
    }
    train(g,40)
    g.spell='earth1'
    const dps=['sword3','bow3','staff3'].map(id=>{
      h.equipped={weapon:id};g.stats()
      return +g.combatStats(t).dps.toFixed(2)
    })
    // A comparison target is not a parity target. Test the actual counter.
    h.equipped={weapon:'slateHammer'};g.stats()
    const vs=(id,target)=>{
      h.equipped={weapon:id};g.stats()
      assert(h.armed,id)
      return g.combatStats(target).dps
    }
    assert(vs('slateHammer',t)>1.6*vs('dagger3',t))
    assert(vs('staff3',pick('Shade'))>1.65*vs('slateHammer',pick('Shade')))
    assert(vs('bow3',pick('Gloom archer'))>1.5*vs('staff3',pick('Gloom archer')))
    assert(vs('staff3',pick('Keeper'))>1.5*vs('sword3',pick('Keeper')))
    assert(vs('sword3',pick('Crank hound'))>vs('slateHammer',pick('Crank hound')))
    assert(t.resistances.crush<t.resistances.stab)
    for(let n=1;n<=12;n++){
      const [m,r,f]=['medHelm','helm','fullHelm'].map(k=>ITEMS[k+n])
      assert(m.weight<r.weight&&r.weight<f.weight)
      assert(m.stats.Defence<=r.stats.Defence&&r.stats.Defence<f.stats.Defence)
    }
    train(g,43)
    h.hp=10;g.awardKill(rat,null,20);assert.equal(h.hp,10)
    g.awardKill(t,null,500);assert.equal(h.hp,12)
    train(g,1)
    for(const [id,,xp] of bones){
      const old=g.skillXP.prayer
      h.bag=[id];assert(g.use(0));assert.equal(h.bag.length,0)
      assert.equal(g.skillXP.prayer-old,xp*12)
      assert(icon(id).includes('<svg'))
    }
    g.skillXP.prayer=MAX_XP*12;g.levels.prayer=99
    h.bag=['wyrmBones'];assert(!g.use(0));assert.deepEqual(h.bag,['wyrmBones'])
    const names=[]
    for(const spot of mineBanks){
      Object.assign(h,{bag:[],x:spot.x,z:spot.z,moving:false})
      g.fishXP=xpForLevel(spot.level);g.combatTimer=0
      assert(fishCommand(g,'start',spot.id,'reed','worm'),spot.name)
      let i=0
      const base=g.fishXP
      tickFishing(g,3,()=>i++===0?0:.99)
      const fish=ITEMS[h.bag[0]].name
      assert.equal(fish,spot.works?'Raw bream':({5:'Raw dace',20:'Raw bream',38:'Raw slate char',54:'Raw umbral eel'})[spot.level])
      assert.equal(g.fishXP-base,fishAwards[fishTier(spot)])
      names.push(fish)
      fishCommand(g,'stop')
    }
    Object.assign(h,{x:19.5,z:-8.5,bag:['logs','toolBox']})
    assert(woodlandCommand(g,'light','logs'))
    for(const m of meals){
      h.bag=[m.raw]
      if(m.level>1){
        g.cookXP=xpForLevel(m.level)-1
        assert(!fishCommand(g,'cook',m.raw,h.x,h.z))
        assert.deepEqual(h.bag,[m.raw])
        assert.equal(g.fishStatus,'Requires Cooking '+m.level+'.')
      }
      const start=g.cookXP=xpForLevel(m.level)
      assert(fishCommand(g,'cook',m.raw,h.x,h.z))
      tickFishing(g,2,()=>0)
      assert.equal(g.cookXP,start+m.xp)
      assert.deepEqual(h.bag,[m.cooked])
    }
    const town=g.townMerchants[0]
    Object.assign(h,{x:town.x,z:town.z})
    const market=new Market()
    for(const [id,payout] of [['ironOre',4],['wyrmOre',136]]){
      const before=g.gold
      h.bag=Array(4).fill(id)
      assert(market.sell(g,id,4),id)
      assert.equal(g.gold-before,payout)
      assert.equal(h.bag.length,0)
    }
    for(const node of miningNodes.filter(n=>n.yield>1)){
      const at=[[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1],[2,0],[0,2],[-2,0],[0,-2]]
        .map(([x,z])=>({x:Math.floor(node.x)+.5+x,z:Math.floor(node.z)+.5+z})).find(p=>mineWalkable(p.x,p.z))
      assert(at,node.name);Object.assign(h,at,{bag:[],moving:false})
      g.mineXP=xpForLevel(node.level)-1;g.pick='dragonsteel'
      assert(!miningCommand(g,'mine',node.id))
      g.mineXP++;const before=g.mineXP
      assert(miningCommand(g,'mine',node.id),node.id+' '+g.miningStatus)
      tickMining(g,1.2,()=>0)
      assert.equal(g.mineXP-before,node.xp)
      assert.deepEqual(h.bag,[node.ore,node.ore])
      assert(!miningCommand(g,'mine',node.id))
    }
    train(g,60)
    const at=[[1,0],[-1,0],[0,1],[0,-1]].map(([x,z])=>({x:t.x+x,z:t.z+z})).find(p=>mineWalkable(p.x,p.z)&&meleeContact(t,p))
    assert(at)
    const times=[]
    for(const special of [false,true]){
      Object.assign(h,at,{hp:h.maxHp,cd:0,equipped:{weapon:'dagger7'},specialQueued:false,specialEnergy:100,aggro:{}})
      Object.assign(t,{hp:t.maxHp,aggro:{},foe:null})
      g.stats();g.events.length=0
      Math.random=()=>.1
      if(special)assert(g.toggleSpecial())
      const start=g.worldTick||0,shots=[],xp=g.skillXP.attack,hp=g.skillXP.hitpoints,old=t.hp
      for(let i=0;i<5&&shots.length<2;i++){
        beginRound([g],start+i+1)
        h.cd=Math.max(0,h.cd-STEP)
        g.fight(h,t,STEP,true);endRound([g])
        if(g.events.splice(0).some(e=>e.type==='attack'))shots.push(i)
      }
      Math.random=original
      assert.deepEqual(shots,[0,special?1:2])
      assert.equal(h.specialEnergy,special?75:100)
      assert.equal(g.skillXP.attack-xp,(old-t.hp)*48)
      assert.equal(g.skillXP.hitpoints-hp,(old-t.hp)*16)
      times.push((shots[1]-shots[0])*STEP)
    }
    summaries.push({mode,dps,recovery:times,bones:bones.length,catches:names.length,rewards:effects.size})
  }
}finally{Math.random=original}
const a=both[1][1],b=realm.join('test-b','Sage')
for(const g of [a,b]){
  train(g,40)
  g.hero.equipped={weapon:'sword3',helm:'helm3',armor:'armor3',legs:'legs3',shield:'shield3'}
  g.stats()
}
const base=a.combatStats(b.hero).dps
a.xp=xpForLevel(20);a.points=20
for(let i=0;i<20;i++)a.train('strength')
const bonus=a.combatStats(b.hero).dps/base-1
assert.equal(a.hero.level,b.hero.level)
assert.equal(a.levels.strength,60)
assert(bonus>.35,bonus)
assert.deepEqual(a.readCharacter(realm.profile(a.hero.id)).levels,a.levels)
const focused=a.combatStats(b.hero)
// A point earned through PvP has the same combat effect as training.
train(a,40);a.levels.strength=60;a.skillXP.strength=xpForLevel(60)*12
a.hero.equipped={...b.hero.equipped};a.stats()
assert.equal(a.combatStats(b.hero).maxHit,focused.maxHit)
assert.deepEqual(a.readCharacter(realm.profile(a.hero.id)).levels,a.levels)
const faster=Object.values(ITEMS).filter(i=>i.special?.recovery<1)
for(const w of faster){
  const speed=w.stats['Seconds per hit']
  assert(recoveryTicks(speed,w.special.recovery)<period(speed),w.name)
}
assert.equal(swingTime(picks.at(-1),85),STEP)
for(const m of meals){
  assert(cookChance(m.level,m.tier,m.rare,0)>0)
  assert.equal(cookChance(m.level-1,m.tier,m.rare,99),0)
}
assert(tradePrice('sell','wyrmOre',1)>tradePrice('sell','ironOre',1))
console.log(JSON.stringify({summaries,bonus,faster:faster.length,meals:meals.length}))
