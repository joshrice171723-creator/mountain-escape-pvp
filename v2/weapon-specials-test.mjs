// Timed, independent attacks through the real Solo and Realm combat loop.
import assert from 'node:assert/strict'
import {Game,SKILLS,ITEMS} from './game.js'
import {Realm} from './realm.js'
import {xpForLevel} from './progression.js'
import {beginRound,endRound,STEP} from './gameplay-clock.js'
import {mineWalkable} from './mines.js'
import {meleeContact} from './combat-grid.js'
import {getLaunchMods,modifierOptions,weaponPoison} from './gear-modifiers.js'
const realm=new Realm(null,()=>false,{encounters:true})
const hit=[0,.999999,.999999],extra=[0,.999999],miss=[.999999]
function rolls(values,run){
  const random=Math.random
  let i=0
  try{Math.random=()=>values[i++]??.999999;return run()}finally{Math.random=random}
}
for(const [mode,g] of [['Solo',new Game()],['Realm',realm.join('sample','Sample')]]){
  g.save=()=>{}
  const h=g.hero,enemy=g.rivals.find(a=>a.mineSlot&&a.name==='Construct')
  const at=[[1,0],[-1,0],[0,1],[0,-1]].map(([x,z])=>({x:enemy.x+x,z:enemy.z+z})).find(p=>mineWalkable(p.x,p.z)&&meleeContact(enemy,p))
  assert(at)
  for(const k in SKILLS){g.levels[k]=80;g.skillXP[k]=12*xpForLevel(80)}
  h.bag=['dagger8','faultMaul','dagger7','shortBow8','toolBox','coating0','dagger9','coating0'];h.equipped={}
  function equip(id){assert(g.use(g.bag.indexOf(id)),mode+' equip '+id)}
  equip('dagger8')
  Object.assign(h,at,{hp:80,cd:0,moving:false})
  Object.assign(enemy,{hp:500,maxHp:500})
  let t=0
  function strike(r,wait=0){
    const old=enemy.hp,xp=g.skillXP.attack
    g.events=[]
    rolls(r,()=>{
      beginRound([g],++t)
      if(wait)g.tickActor(h,wait)
      g.fight(h,enemy,STEP,true)
      endRound([g])
    })
    const hits=g.events.filter(e=>e.type==='damage'&&e.sourceId===h.id&&e.actorId===enemy.id)
    const amounts=hits.map(e=>e.amount)
    assert.equal(old-enemy.hp,amounts.reduce((v,a)=>v+a,0))
    if(h.style==='melee')assert.equal(g.skillXP.attack-xp,(old-enemy.hp)*48)
    return amounts
  }
  const normal=g.combatStats(enemy)
  assert.equal(normal.maxHit,14)
  assert(g.toggleSpecial())
  const special=g.combatStats(enemy)
  assert.equal(special.attackRoll,Math.floor(normal.attackRoll*1.15+1e-8))
  assert.equal(special.defenceRoll,(enemy.beastSkill+9)*(64+enemy.resistances.slash))
  assert.deepEqual(strike([...hit,...extra]),[16,16])
  const recovery=h.cd
  assert.equal(h.specialEnergy,75)
  assert(g.toggleSpecial())
  assert.deepEqual(strike([...miss,...extra],recovery),[0,16])
  assert.deepEqual(g.events.filter(e=>e.type==='damage').map(e=>e.part),[undefined,2])
  assert(g.chainSpecial())
  assert.deepEqual(strike([...hit,...miss],recovery),[16,0])
  assert.equal(h.specialEnergy,25)
  assert(h.specialQueued)
  assert.deepEqual(strike([...miss,...miss],recovery),[0,0])
  assert.equal(h.specialEnergy,0);assert(!g.toggleSpecial())
  h.specialRecharge=0
  for(let i=0;i<49;i++)g.tickActor(h,STEP)
  assert.equal(h.specialEnergy,0)
  g.tickActor(h,STEP);assert.equal(h.specialEnergy,10)
  h.specialEnergy=100
  equip('dagger7')
  assert.equal(ITEMS.dagger7.special.hits,undefined)
  assert(g.toggleSpecial())
  assert.deepEqual(strike(hit),[g.combatStats(enemy).maxHit])
  assert.equal(h.cd,3*STEP)
  assert.equal(h.specialEnergy,75)
  g.levels.strength=74
  assert(!g.meetsRequirement('faultMaul'));g.levels.strength=80
  g.levels.attack=79
  assert(!g.meetsRequirement('faultMaul'));g.levels.attack=80
  equip('faultMaul')
  // A stone Construct takes a 50% crush bonus. Preserve the neutral cap separately.
  const {normalHit,matchedBonus,maxHit:maul}=g.combatStats(enemy)
  assert.equal(normalHit,20)
  assert.equal(matchedBonus,50)
  assert.equal(maul,30)
  assert(!g.chainSpecial())
  h.specialEnergy=100
  assert(g.chainSpecial())
  assert.deepEqual(strike([...hit,...extra,...extra],h.cd),[maul,maul,maul])
  assert.equal(h.specialEnergy,0)
  assert.equal(h.cd,7*STEP)
  assert(!g.chainSpecial())
  assert.deepEqual(strike(hit,STEP),[])
  // Switch on the tick after a dagger hit. No third free maul hit during recovery.
  equip('dagger8');h.specialEnergy=100
  assert.deepEqual(strike(hit,h.cd),[14])
  equip('faultMaul')
  assert(g.chainSpecial())
  assert.deepEqual(strike([...hit,...miss],STEP),[maul,0])
  assert.equal(h.specialEnergy,0);assert.equal(h.cd,recovery-STEP)
  h.specialEnergy=100
  assert(g.chainSpecial())
  assert.deepEqual(strike([...hit,...miss,...extra],h.cd),[maul,0,maul])
  assert.equal(h.specialEnergy,0)
  h.specialEnergy=50
  assert(g.toggleSpecial())
  h.mealDelay=1.8
  assert.deepEqual(strike(hit,STEP),[])
  assert.equal(h.specialEnergy,50)
  assert(g.toggleSpecial())
  const social=g.social
  const duel={status:'active',specials:false}
  if(mode==='Solo')g.social={duel}
  else realm.social.duels.active.set(h.id,{rules:duel})
  assert(!g.toggleSpecial());assert(!g.chainSpecial())
  if(mode==='Solo')g.social=social
  else realm.social.duels.active.delete(h.id)
  h.cd=0;h.mealDelay=0;h.specialEnergy=100
  equip('shortBow8');h.quiver={id:'arrow',n:5}
  assert(g.toggleSpecial())
  const bow=g.combatStats(enemy).maxHit
  assert.deepEqual(strike([...hit,...extra]),[])
  assert.equal(h.specialEnergy,45);assert.equal(h.quiver.n,3)
  assert.equal(g.pendingStrikes.length,2)
  assert.equal(g.pendingStrikes[1].dueTick-g.pendingStrikes[0].dueTick,1)
  assert.deepEqual(g.pendingStrikes.map(s=>s.rolled),[bow,bow])
  const old=enemy.hp
  for(let i=0;i<3;i++){beginRound([g],++t);endRound([g])}
  assert.equal(old-enemy.hp,2*bow)
  equip('dagger8')
  g.combatTimer=0
  assert(g.modifyGear('weapon','dagger8',0,'coating0'))
  const coated=h.equipped.weapon
  assert.equal(getLaunchMods(h).coating,0)
  for(const [style,p] of [['melee',.25],['ranged',.125],['magic',0]]){
    const roll=r=>rolls([r],()=>weaponPoison(g,h,enemy,getLaunchMods(h),style))
    if(p)assert(roll(p-.0001))
    assert(!roll(p))
  }
  assert(!weaponPoison(g,h,enemy,{coating:0,expires:1},'melee'))
  h.specialEnergy=100
  assert(g.toggleSpecial())
  assert.deepEqual(strike([...miss,...extra,0],h.cd),[0,16])
  assert.equal(enemy.poison,12)
  const pre=enemy.hp
  for(let i=0;i<5;i++)g.tickActor(enemy,STEP)
  assert.equal(pre-enemy.hp,Math.max(1,Math.floor(enemy.maxHp*.018)))
  enemy.hp=1
  for(let i=0;i<15;i++)g.tickActor(enemy,STEP)
  assert.equal(enemy.poison,0);assert.equal(enemy.hp,1)
  equip('dagger9')
  assert(g.equipOffhand(g.bag.indexOf(coated)))
  assert.equal(getLaunchMods(h).coating,undefined)
  assert.deepEqual(modifierOptions(g,ITEMS,'shield'),[])
  assert(!g.modifyGear('shield',coated,1,'coating0'))
  // Never train a second cut or pay a second death when one HP is left.
  let deaths=0
  const die=g.die.bind(g)
  g.die=(...args)=>{deaths++;return die(...args)}
  h.specialEnergy=100;h.cd=0
  assert(g.toggleSpecial())
  assert.deepEqual(strike([...hit,...extra]),[1])
  assert.equal(deaths,1);assert.equal(h.specialEnergy,75)
  console.log(mode,'80 Strength, +40 dagger 16/16, 0/16, 16/0, 0/0. +79 maul',maul,'×3 ready, ×2 recovery. Arrows, energy, coating, death and XP passed.')
}
