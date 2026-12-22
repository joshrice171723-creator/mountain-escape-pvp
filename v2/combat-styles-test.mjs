// Repeatable, isolated combat probes in an accepted, zero-stake Realm duel.
// No loot, character saves, live network connection, or changes to production.
import assert from 'node:assert/strict'
import {ITEMS} from './game.js'
import {Realm} from './realm.js'
import {xpForLevel} from './progression.js'
import {beginRound,endRound,STEP} from './gameplay-clock.js'
import {meleeContact} from './combat-grid.js'
const r=new Realm(),games=['oak','ash'].map(id=>r.join(id,id))
const [a,b]=games,s=r.social,duels=s.duels
let now=1e12,seed=1771157,tick=0
const oldNow=Date.now,random=Math.random
const L=(attack,strength,defence,hitpoints,prayer=31,ranged=1,magic=1)=>({attack,strength,defence,hitpoints,prayer,ranged,magic})
const pure=L(50,70,1,65,31,80,80),maul=L(15,71,1,55,1),wall=L(40,40,55,62,31,1,1)
const hybrid=L(80,80,1,75,31,80,80)
const styles={
  openMaul:[hybrid,'faultMaul','aggressive'],
  tank60:[L(60,60,53,75,31,1,1),'sword7','accurate',7],
  marksman:[hybrid,'bow9','accurate'],
  openBow:[hybrid,'shortBow9','accurate'],
  swapMaul:[hybrid,'shortBow9','accurate',null,null,'faultMaul'],
  frost:[pure,'staff8','accurate',null,'frost3'],
  rotate:[pure,'staff8','accurate',null,'frost3'],
  punish:[pure,'shortBow8','accurate',null,null,'greatSword7'],
  kite:[pure,'staff8','accurate',null,'glacier'],
  quick:[pure,'staff8','accurate',null,'frost3'],
  maul:[maul,'slateHammer','aggressive'],
  close:[L(40,45,1,55,1),'dagger3','aggressive'],
  mail:[L(20,32,40,57,1),'sword5','accurate',3],
  pure:[pure,'dagger7','aggressive'],
  finisher:[pure,'greatSword7','aggressive'],
  tank:[wall,'sword3','accurate',3],
  ranger:[pure,'bow8','accurate'],
  caster:[pure,'staff8','accurate',null,'glacier'],
  short:[pure,'shortBow8','accurate'],
  duelist:[L(60,60,1,65),'dagger8','aggressive'],
  mage:[pure,'staff8','accurate',null,'leech']
}
function setup(g,k,i){
 const [skills,weapon,stance,tier,spell,swap]=styles[k],h=g.hero
 g.levels={...skills};g.skillXP=Object.fromEntries(Object.entries(skills).map(([k,v])=>[k,12*xpForLevel(v)]))
 g.points=1;g.xp=0;g.allocations=[];g.spell=spell||'spark'
 const armor=tier?{helm:'fullHelm'+tier,armor:'plate'+tier,legs:'legs'+tier,shield:'shield'+tier,boots:'boots'+tier,gloves:'gloves'+tier}:{}
 Object.assign(h,{x:22.5+i,z:168.5,stance,equipped:{weapon,...armor},autocast:!!spell,aggro:{},ward:null,blessing:null,
   cd:0,recovery:0,stun:0,dead:0,attackTick:-1,applied:0,attack:0,fragile:0,immunity:0,root:0,weaken:0,slow:0,poison:0,
   markTime:0,comboTime:0,specialEnergy:100,specialQueued:false,doubleStrike:false,autoRetaliate:false,foe:null,
   bag:[...Array(12).fill('rune'),...Array(8).fill('fireRune'),...Array(8).fill('voidRune'),'bolt','arrow','arrow',...swap?[swap]:[]]})
 g.energy=100;g.running=true;g.events.length=0;g.pendingStrikes=[];g.stats();h.hp=h.maxHp
 assert(h.armed&&!h.inactive?.length,k+' gear')
}
function duel(left,right,start=1,tests=200){
 const casts=[0,0];let wins=0,losses=0,draws=0,firstWins=0,length=0,stalls=0,openingDamage=0
 const sides=[left,right]
 for(let n=0;n<tests;n++){
  for(let i=0;i<2;i++)setup(games[i],sides[i],i*start)
  const [l,f]=games.map(g=>g.hero)
  assert(a.isDuel(l,f)&&b.isDuel(f,l))
  // Read double knockouts at end-of-tick, before the arena returns fighters
  // to the concourse. The rules, weapon checks, shots and damage are live.
  duels.contacts.clear();duels.collecting=true
  const hp=[l.hp,f.hp]
  for(let j=0;j<160;j++){
   beginRound(games,++tick);now+=600
   for(const [i,g] of games.entries()){
    const h=g.hero,target=games[1-i].hero,k=sides[i]
    g.tickActor(h,STEP)
    if(k==='rotate'||k==='quick'){
      const spell=target.immunity>0?'comet':'frost3'
      if(g.spell!==spell)assert(g.setSpell(spell))
    }
    if(k==='punish'){
      if(h.equipped.weapon!=='greatSword7'&&meleeContact(h,target)&&target.hp<target.maxHp*.60){
        const cd=h.cd;assert(g.use(g.bag.indexOf('greatSword7')));assert.equal(h.cd,cd)
      }
    }
    if(k==='kite'||k==='quick'){
      if(target.root>0&&Math.abs(h.x-target.x)<8&&h.cd>0)g.step(h,{x:h.x+Math.sign(h.x-target.x),z:h.z},0,STEP,true)
    }
    if(k==='swapMaul'&&h.equipped.weapon!=='faultMaul'&&meleeContact(h,target)&&h.cd>0){
      const cd=h.cd;assert(g.use(g.bag.indexOf('faultMaul')));assert.equal(h.cd,cd)
      assert(g.chainSpecial())
    }else if(k==='openMaul'&&h.specialEnergy===100&&!h.specialQueued)assert(g.chainSpecial())
    else if(k!=='swapMaul'&&!h.specialQueued&&h.cd===0&&h.specialEnergy>=ITEMS[h.equipped.weapon].special?.cost)g.toggleSpecial()
    if(!h.moving)g.fight(h,target,STEP)
   }
   endRound(games)
   if(j===2)openingDamage+=hp[1]-f.hp
   for(let i=0;i<2;i++)if(games[i].hero.attackTick===tick)casts[i]++
   if(!l.hp||!f.hp){
     if(!l.hp&&!f.hp)draws++
     else if(f.hp===0)wins++
     else losses++
     if(j===0&&f.hp===0)firstWins++
     length+=j+1;break
   }
   if(j===159)stalls++
  }

  assert(!games.some(g=>g.events.some(e=>/^Need |^Requires /.test(e.text||''))),left+right)
  assert.equal(hp[0],l.maxHp)
  assert.equal(hp[1],f.maxHp)
 }
 assert.equal(stalls,0)
 assert.equal(a.hero.level,b.hero.level)
 assert.equal(wins+draws+losses,tests)
 const result={left,right,casts,levels:[a.hero.level,b.hero.level],start,tests,wins,losses,draws,firstWins,stalls,openingDamage,seconds:+(length*STEP/tests).toFixed(1)}
 console.log(JSON.stringify(result))
 return result
}
try{
 Date.now=()=>now
 Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 for(let i=0;i<2;i++)Object.assign(games[i].hero,{x:i,z:81})
 assert(s.command(a,['duel','ash',{style:'any',stake:0}]))
 assert(s.command(b,['acceptDuel','oak',s.snapshot('ash').duel.id]))
 const match=duels.active.get('oak')
 now+=3100;match.until=Infinity
 // The same builds trade places as the opponent and tactics change.
 // No outcome is forced. Rates are diagnostics for these specific scripts.
 const n=Number(process.env.DUEL_COUNT||48)
 assert(Number.isSafeInteger(n)&&n>=48)
 const light=duel('openMaul','marksman',1,n),heavy=duel('openMaul','tank60',1,n)
 const novice=duel('openBow','marksman',1,n),expert=duel('swapMaul','marksman',1,n)
 assert(light.wins>heavy.wins)
 assert(expert.openingDamage>novice.openingDamage,'an immediate maul swap puts more damage into the first three ticks')
 const tanked=duel('swapMaul','tank60',1,n)
 assert(expert.wins>tanked.wins)
 const vsBow=duel('duelist','ranger',1,n),vsPlate=duel('duelist','tank',1,n)
 assert(vsBow.wins>vsPlate.wins)
 const freeze=duel('rotate','tank',1,n),shoot=duel('rotate','ranger',8,n)
 assert(freeze.wins>shoot.wins)
 const hold=duel('frost','finisher',2,n),move=duel('quick','finisher',2,n)
 assert(move.casts[1]<hold.casts[1])
 // Full win rates depend on the script and the matchup. Keep the earlier probes for comparison.
 duel('pure','ranger',1,n)
 duel('pure','tank',1,n)
 duel('short','ranger',1,n)
 duel('punish','ranger',1,n)
 duel('maul','close',1,n)
 duel('maul','mail',1,n)
 duel('duelist','pure',1,n)
 duel('mage','finisher',1,n)
 duel('ranger','kite',8,n)
 duel('ranger','rotate',8,n)
 duel('finisher','tank',1,n)
}finally{Date.now=oldNow;Math.random=random}
