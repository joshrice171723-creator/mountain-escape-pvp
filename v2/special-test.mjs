import assert from 'node:assert/strict'
import {ITEMS,Game,SPELLS} from './game.js'
import {beginRound,endRound,STEP} from './gameplay-clock.js'
import {xpForLevel,validBuild} from './progression.js'
import {mineWalkable} from './mines.js'
import {meleeContact} from './combat-grid.js'
import {Realm} from './realm.js'
import {pvpLevel,depthStep} from './pvp-zones.js'
const realm=new Realm(),a=realm.join('p1','Attacker'),b=realm.join('p2','Target')
assert.equal(pvpLevel(0),0)
for(let band=5;band<=50;band+=5){
  const z=-(band-.5)*depthStep
  assert.equal(pvpLevel(z),band)
  Object.assign(a.hero,{x:0,z,level:1})
  Object.assign(b.hero,{x:1,z,level:band+1})
  assert(a.canFight(b.hero)&&b.canFight(a.hero))
  b.hero.level++
  assert(!a.canFight(b.hero)&&!b.canFight(a.hero))
  if(band>5){
    b.hero.level--;a.hero.z+=5*depthStep
    assert(!a.canFight(b.hero)&&!b.canFight(a.hero))
  }
}
assert.equal(pvpLevel(-1500),70)
const random=Math.random
const g=new Game(),h=g.hero,t=g.rivals.find(a=>a.mineSlot&&a.name==='Construct')
for(const k of Object.keys(g.levels)){g.levels[k]=99;g.skillXP[k]=12*xpForLevel(99)}
h.autocast=true
g.spell='spark'
const d=[[1,0],[-1,0],[0,1],[0,-1]].find(([x,z])=>mineWalkable(t.x+x,t.z+z)&&meleeContact(t,{x:t.x+x,z:t.z+z}))
Object.assign(h,{x:t.x+d[0],z:t.z+d[1]})
g.save=()=>{}
const names=new Set()
try{
  Math.random=()=>0
  for(const [id,w] of Object.entries(ITEMS)){
    assert.equal(!!w.special,w.slot==='weapon'&&!w.book&&w.requirement?.level>=20,id)
    if(!w.special)continue
    assert(!names.has(w.special.name),id)
    names.add(w.special.name)
    const fx=w.special
    for(const k of g.allocations)g.levels[k]--
    g.allocations=[];g.xp=xpForLevel(99);g.points=99
    if(w.requirement.pvp){
      assert(!g.meetsRequirement(id),id+' requires PvP')
      for(const [k,min] of Object.entries(w.requirement.gates??{[w.requirement.skill]:w.requirement.level})){
        for(let lv=99;lv<min;lv++){g.allocations.push(k);g.points--;g.levels[k]++}
      }
    }
    assert(validBuild(g)&&g.points>=0&&g.meetsRequirement(id),id)
    Object.assign(h,{equipped:{weapon:id},hp:40,bag:['rune','bolt','arrow','arrow'],specialEnergy:100,specialRecharge:0,autocast:true,cd:0})
    g.stats()
    Object.assign(t,{hp:2000,maxHp:2000,level:h.level,immunity:0,slow:0,fragile:0,weaken:0,root:0})
    assert(g.toggleSpecial())
    assert(g.toggleSpecial()&&!h.specialQueued)
    assert(g.toggleSpecial())
    g.worldTick=names.size*20-1;h.cd=1;g.fight(h,t,STEP)
    assert(h.specialQueued&&h.specialEnergy===100,id)
    h.cd=0;g.events.length=0
    // A hit on the first roll, followed by maximum damage on each die.
    let roll=0
    Math.random=()=>roll++%3===0?0:.9999999
    beginRound([g],names.size*20);g.fight(h,t,STEP,true);endRound([g])
    const shot=g.events.find(e=>e.type==='attack')
    assert.equal(shot?.special?.name,fx.name,id)
    assert.equal(shot.weapon,id)
    if(shot.flight){
      assert.equal(t.hp,2000)
      for(let tick=2;tick<16&&g.pendingStrikes.length;tick++){beginRound([g],names.size*20+tick);endRound([g])}
      assert.equal(g.pendingStrikes.length,0)
    }
    assert(!h.specialQueued&&t.hp<2000,id)
    assert(fx.cost>=25&&fx.cost<=60)
    assert.equal(h.specialEnergy,100-fx.cost)
    if(fx.cost<=50)assert(g.toggleSpecial()&&g.toggleSpecial())
    else assert(!g.toggleSpecial())
    h.specialEnergy=fx.cost-1
    assert(!g.toggleSpecial())
    if(fx.leech)assert(h.hp>40,id)
    for(const prop of ['root','weaken','slow','fragile'])if(fx[prop])assert.equal(t[prop],prop==='root'?(Math.ceil(fx[prop]/STEP)+1)*STEP:fx[prop],id+' '+prop)
    g.tickActor(h,1)
    assert.equal(h.specialEnergy,fx.cost-1)
    g.tickActor(h,29)
    assert.equal(h.specialEnergy,fx.cost+9)
    g.tickActor(h,240)
    assert.equal(h.specialEnergy,100)
  }
  for(const k of g.allocations)g.levels[k]--
  g.allocations=[];g.xp=xpForLevel(99);g.points=99
  h.specialEnergy=83;h.equipped.weapon='sword12';g.stats();g.toggleSpecial()
  h.equipped.weapon='sword11';g.stats();assert(!h.specialQueued)
  for(const weapon of ['sword1','sword2','sword4','dagger1','staff1']){
    h.equipped.weapon=weapon;g.stats();assert(!g.toggleSpecial(),weapon)
  }
  h.equipped.weapon='sword8';g.stats();assert(g.toggleSpecial()&&g.toggleSpecial())
  h.equipped.weapon='bow12';g.stats();h.bag=[];h.cd=0;g.toggleSpecial()
  g.fight(h,t,.05);assert(h.specialQueued&&h.specialEnergy===83)
  for(const [id,spell] of Object.entries(SPELLS))if(spell.instant){
    h.cd=0;h.hp=3;h.root=0;h.poison=spell.instant==='cleanse'?6:0;g.combatTimer=0
    h.bag=Object.entries(spell.cost).flatMap(([key,n])=>Array(n).fill(key))
    if(spell.level>99){assert(!g.setSpell(id),id);continue}
    if(spell.members){
      g.iceMember=false;assert(!g.setSpell(id),id)
      g.iceMember=true
    }
    assert(g.setSpell(id),id+' '+g.events.at(-1)?.text)
    assert(g.events.some(e=>e.type==='cast'&&e.spell===spell.name))
  }
}finally{Math.random=random}
console.log(names.size+' weapon specials, spell events and 10 original two-sided wilderness bands plus the northern cap passed.')
