// OSRS Wiki (Old School), Attack speed, Ranged Strength and Fire spells.
// Reference calculations and intentional exceptions are in the QA notes.
// Signature set haste remains an intentional local exception.
import assert from 'node:assert/strict'
import {Game,ITEMS,SKILLS,SPELLS} from './game.js'
import {Realm} from './realm.js'
import {xpForLevel,MAX_XP} from './progression.js'
import {beginRound,endRound,STEP,period} from './gameplay-clock.js'
import {meleeContact} from './combat-grid.js'
import {mineWalkable} from './mines.js'
import {signatureWeapons} from './sets.js'
import {spellCost} from './spell-schools.js'
import {runeStatus} from './spell-layout.js'
import {combatPrayer} from './prayers.js'
import {pvpImpact} from './pvp-impact.js'
import {PACK_SIZE} from './pack-size.js'

const realm=new Realm(null,()=>false,{encounters:true,iceMembers:new Set(['tester'])})
const weapons=Object.entries(ITEMS).filter(([,v])=>v.slot==='weapon'&&v.requirement.level<=99)
const attacks=Object.entries(SPELLS).filter(([,s])=>!s.instant&&s.level<=99)
const duration={
  dagger:4,shortSword:4,sword:5,hatchet:5,greataxe:6,warhammer:6,greatSword:7,
  shortBow:4,bow:6,crossbow:6,heavyCrossbow:7,staff:5,
  galeKnife:4,slateHammer:6,giltPick:6,riftFang:4,sunAnvil:6,faultMaul:7,nightSpire:5,
  reedArc:4,cragBow:6,foxArc:4,riftArc:4,daybreakBow:6,thornHowl:4,
  underNettlefang:4,underVeyssabre:4,underSilentgavel:6,underWyrmfang:4,
  underCinderfangdagger:4,underMagistrateswarhammer:6
}
const variant=id=>id+'~1~1~'+'a'.repeat(32)
function train(g,n){
  for(const key in SKILLS){g.levels[key]=n;g.skillXP[key]=xpForLevel(n)*12}
}
function test(mode,g){
  g.save=()=>true
  if(mode==='Solo')g.iceMember=true
  g.rested=0
  const h=g.hero,b=g.rivals.find(a=>a.mineSlot&&a.name==='Construct')
  const pos=[[1,0],[-1,0],[0,1],[0,-1]].map(([x,z])=>({x:b.x+x,z:b.z+z})).find(p=>mineWalkable(p.x,p.z)&&meleeContact(b,p))
  assert(pos)
  let t=1,intervals=0,pairs=0,shortages=0
  train(g,99)
  g.actors=[h,b]
  function equip(id,set=0){
    Object.assign(h,pos,{stance:'accurate',autocast:true,bag:[id],equipped:{},specialQueued:false,blessing:null,
      ward:null,boosts:{},moving:false,aggro:{},cd:0,attackTick:-1,quiver:null,stun:0,mealDelay:0})
    if(set)for(const k of ['plate','helm','legs','boots','gloves','cape'])h.equipped[k==='plate'?'armor':k]=k+set
    Object.assign(b,{hp:b.maxHp,foe:null,ward:null,aggro:{},root:0,immunity:0,fragile:0,markTime:0,comboStage:0})
    g.pendingStrikes=[];g.events=[];g.stats();h.hp=h.maxHp
    assert(g.use(0),id)
    assert.equal(h.equipped.weapon,id)
  }
  function fire(){
    b.hp=b.maxHp
    beginRound([g],++t)
    g.tickActor(h,STEP)
    g.fight(h,b,STEP,true)
    endRound([g])
    return h.attackTick===t
  }
  function interval(id,rapid=false,set=0){
    equip(id,set)
    const w=ITEMS[id],family=id.replace(/\d+$/,'')
    const magic=w.style==='magic',ranged=w.style==='ranged'
    const base=duration[family]??(magic?5:undefined)
    assert(base,id)
    assert.equal(w.stats['Seconds per hit'],base*6/10,id)
    const ammo=/crossbow/i.test(id)?'bolt':'arrow'
    if(magic)assert(g.setSpell('spark'))
    if(magic||ranged)h.bag.push(...Array(2).fill(magic?'rune':ammo))
    if(rapid)assert(g.setStance('aggressive'))
    const stats=g.combatStats(b),expected=base-Number(rapid)-Number(set===8||set===11)
    assert.equal(stats.set,set)
    assert.equal(period(stats.speed),expected,id)
    if(ranged){
      assert.equal(w.ammo,ammo)
      assert.equal(stats.ammoBonus,ammo==='arrow'?7:10)
      assert(w.launcherPower>=0)
      assert.equal(w.launcherPower,w.stats.Power)
      assert.equal(stats.strengthBonus,w.launcherPower+stats.ammoBonus+h.gearPower+(h.jewels?.power||0))
      assert.equal(stats.ammoId,ammo)
      assert(stats.ammoBonus<=w.ammoCap)
      assert.equal(w.twoHanded,family!=='crossbow')
    }
    assert(fire(),id)
    for(let i=1;i<=expected;i++)assert.equal(fire(),i===expected,id)
    assert.equal(h.bag.length,0)
    if(ranged||magic){
      for(let i=1;i<=expected;i++)assert(!fire(),id+' empty')
    }
    intervals++
  }
  for(const [id,w] of weapons){
    interval(id)
    if(w.style==='ranged')interval(id,true)
  }
  for(const [i,id] of signatureWeapons.entries()){
    interval(id,false,i+8)
    if(ITEMS[id].style==='ranged')interval(id,true,i+8)
  }
  assert.equal(intervals,224)

  const focuses=weapons.filter(([,v])=>v.style==='magic')
  for(const [id] of [...focuses,[variant('riftRod')]]){
    const supplied=id==='foxRod'?'fireRune':id.startsWith('riftRod')?'rune':null
    for(const [key,s] of attacks){
      equip(id)
      assert(g.setSpell(key))
      const need={...s.cost}
      if(supplied&&Object.keys(need).length>1)delete need[supplied]
      assert.deepEqual(spellCost(s,h,ITEMS),need)
      const stock=(missing=null)=>Object.entries(need).flatMap(([k,n])=>Array(n-Number(k===missing)).fill(k))
      for(const k of Object.keys(need)){
        const bag=stock(k)
        h.bag=[...bag]
        assert.equal(runeStatus(g,s).casts,0)
        assert(!fire(),id+' short '+key)
        assert.deepEqual(h.bag,bag)
        assert.equal(g.pendingStrikes.length,0)
        shortages++
      }
      h.bag=stock()
      const status=runeStatus(g,s)
      assert(!status.locked&&status.casts===1,id+' preview '+key)
      assert.equal(g.combatStats(b).speed,((s.castTicks||0)+5)*STEP)
      for(let i=0;i<(s.castTicks||0);i++){
        assert(!fire(),key+' charged early')
        assert.deepEqual(h.bag,stock())
      }
      assert(fire(),id+' release '+key)
      assert.equal(h.bag.length,0)
      assert.equal(runeStatus(g,s).casts,0)
      pairs++
    }
  }
  console.log(mode,intervals,'intervals,',focuses.length,'staves,',attacks.length,'spells,',pairs,'casts,',shortages,'shortages')

  for(const [id,level,damage,xp] of [['flame',13,8,11.5],['fire1',35,12,22.5],['fire2',59,16,34.5],['fire3',75,20,42.5],['fire4',95,24,50.5],['permafrost',94,30,52]]){
    const s=SPELLS[id]
    assert.deepEqual([s.level,s.damage,s.castXP],[level,damage,xp])
  }
  for(const n of [40,50,80]){
    train(g,n);equip('staff1')
    assert(g.setSpell('fire1'))
    for(const stance of ['accurate','aggressive','balanced','defensive']){
      assert(g.setStance(stance))
      assert.equal(g.combatStats(b).maxHit,12)
    }
  }
  function addRunes(spell){
    for(const [id,n] of Object.entries(spellCost(spell,h,ITEMS)))h.bag.push(...Array(n).fill(id))
  }
  // A genuine splash grants only casting XP. No resources means no cast.
  equip('foxRod');assert(g.setSpell('fire1'))
  addRunes(SPELLS.fire1)
  assert.equal(runeStatus(g,SPELLS.fire1).casts,1)
  h.bag.push('staff1')
  assert(g.use(h.bag.indexOf('staff1')))
  assert(g.setSpell('fire1'))
  const magic=g.skillXP.magic,hp=g.skillXP.hitpoints,def=g.skillXP.defence
  assert(!fire())
  assert.equal(g.skillXP.magic,magic)
  assert.equal(runeStatus(g,SPELLS.fire1).casts,0)
  assert(g.use(h.bag.indexOf('foxRod')))
  assert(g.setSpell('fire1'));assert(g.setStance('defensive'))
  const random=Math.random
  try{
    Math.random=()=>.999999
    assert(fire())
    assert.equal(g.pendingStrikes[0].rolled,0)
    for(let i=0;i<4;i++){beginRound([g],++t);endRound([g])}
    assert.equal(g.pendingStrikes.length,0)
  }finally{Math.random=random}
  assert.equal(g.skillXP.magic-magic,22.5*12)
  assert.equal(g.skillXP.hitpoints,hp)
  assert.equal(g.skillXP.defence,def)
  train(g,94);equip('riftRod')
  assert(g.setSpell('permafrost'))
  addRunes(SPELLS.permafrost)
  const before=g.skillXP.magic
  assert(!fire())
  h.bag.push('staff1');assert(g.use(h.bag.indexOf('staff1')))
  assert(g.setSpell('permafrost'))
  assert(!fire())
  assert.equal(g.skillXP.magic,before)
  h.bag.push(...Array(SPELLS.permafrost.cost.rune).fill('rune'))
  assert(!fire());assert(!fire());assert(fire())
  assert.equal(g.skillXP.magic-before,52*12)
  // Armour resists each physical style separately and can lower magic defence.
  train(g,99)
  assert.equal(g.skillXP.magic,MAX_XP*12)
  equip('dagger8')
  assert.deepEqual(Object.values(ITEMS.plate3.resistances),[82,80,72,80,-6])
  assert(ITEMS.chain3.resistances.crush>ITEMS.plate3.resistances.crush)
  assert(ITEMS.medHelm5.stats.Defence<ITEMS.helm5.stats.Defence)
  for(const [family,style] of [['craftedRobe','magic'],['craftedHide','ranged']]){
    for(let i=1;i<=6;i++)assert(ITEMS[family+i].aimByStyle[style]>ITEMS[family+(i-1)].aimByStyle[style])
  }
  // V.93, Mountain Escape rules. The ammunition cap, family weaknesses
  // and burst curve are deliberate differences from Old School.
  for(const [family,style,expected,aim] of [
    ['fieldHide','ranged',[55,55,55,60,45],37],
    ['fieldRobe','magic',[10,10,10,8,60],42]
  ]){
    const parts=['armor','helm','legs','boots','gloves','cape']
    h.equipped=Object.fromEntries(parts.map(k=>[k,family+k+'3']))
    g.stats()
    assert.deepEqual(Object.values(h.resistances),expected)
    assert.equal(parts.reduce((n,k)=>n+ITEMS[h.equipped[k]].aimByStyle[style],0),aim)
  }
  equip('shortBow3')
  h.bag.push('arrow','arrow8')
  assert.equal(g.combatStats(b).ammoBonus,7)
  assert(g.use(h.bag.indexOf('arrow8')))
  const aimed=g.combatStats(b)
  assert.equal(aimed.ammoId,'arrow8')
  assert.equal(aimed.ammoBonus,49)
  assert(fire())
  assert.equal(h.quiver,null)
  assert.equal(g.combatStats(b).ammoBonus,7)
  equip('giltPick')
  assert.equal(g.combatStats(b).matchedBonus,50)
  const rival={...b,species:null,player:true}
  assert.equal(g.combatStats(rival).matchedBonus,0)
  equip('staff3')
  assert(g.setSpell('fire1'))
  const ice={...b,name:'Ice Giant'}
  assert.equal(g.combatStats(ice).matchedBonus,75)
  assert.equal(g.combatStats({...ice,player:true,species:null}).matchedBonus,0)
  equip('dagger8')
  for(const [blessing,level,aim,power] of [['edge3',70,20,23],['flight3',74,20,23],['ember3',77,25,4]]){
    h.blessing=null;h.ward=null;h.wardCharge=100
    g.levels.prayer=level;g.levels.defence=69
    assert(g.setWard('melee'));assert(g.setWard(blessing))
    assert.equal(h.ward,'melee')
    assert(!combatPrayer(g,h).defence)
    g.levels.defence=70;g.levels.prayer=level-1
    assert(!combatPrayer(g,h).defence)
    g.levels.prayer=level
    const active=combatPrayer(g,h)
    assert.deepEqual([active.aim,active.power,active.defence],[aim,power,25])
  }

}
for(const [mode,g] of [['Solo',new Game()],['Realm',realm.join('tester','Tester')]])test(mode,g)

// Older saves could pair a shortbow or maul with a second hand.
function restore(){
  const source=new Game(),id=variant('shield3')
  train(source,99);source.stats();source.gold=0
  const world=new Realm()
  let counter=0
  for(const [weapon,shield] of [['shortBow1',id],['riftArc',id],['faultMaul','dagger1']]){
    assert(ITEMS[weapon].legacyShield,weapon)
    for(const full of [false,true])for(const mode of ['Solo','Realm']){
      const profile=structuredClone(source.character())
      profile.hero.equipped={weapon,shield}
      profile.hero.bag=Array(full?PACK_SIZE:PACK_SIZE-1).fill('food')
      let g=mode==='Solo'?new Game():world.join('p'+(++counter),'Hero',profile)
      g.save=()=>true
      if(mode==='Solo')assert(g.restoreCharacter(profile),'import '+weapon)
      const h=g.hero
      assert.equal(h.equipped.weapon,weapon)
      assert(h.armed)
      assert.equal(h.bag.length,PACK_SIZE)
      assert.equal(h.defence,0)
      assert.equal(h.equipped.shield,full?shield:undefined)
      assert.equal(!!h.inactive?.includes('shield'),full)
      if(full){
        assert(!g.shieldAction())
        h.bag.pop()
        if(mode==='Solo')assert(g.restoreCharacter(structuredClone(g.character())))
        else{
          const saved=world.profile(h.id)
          world.leave(h.id)
          g=world.join(h.id,'Hero',saved)
        }
        assert(!g.hero.equipped.shield)
      }
      assert.equal(g.bag.filter(i=>i===shield).length,1)
      const i=g.bag.indexOf(shield)
      assert(!(ITEMS[shield].offhand?g.equipOffhand(i):g.use(i)))
      assert.equal(g.equipped.weapon,weapon)
      assert.equal(g.bag.filter(i=>i===shield).length,1)
    }
  }
  const invalid=structuredClone(source.character())
  invalid.hero.equipped={weapon:'greatSword3',shield:id}
  assert(!source.readCharacter(invalid))
  console.log('Solo + Realm legacy hands, full packs and enchanted shield retention passed')
}
restore()

// A duel checks ingredients, but practice consumes neither runes nor XP.
for(const [raw,expected] of [[1,1],[40,40],[148,78],[339,89]]){
  assert.equal(pvpImpact(raw,false),expected)
  assert.equal(pvpImpact(raw,true),Math.round(expected*.6))
}
for(const [hits,expected] of [[[69,69],89],[[76,76],92],[[92,91,91],102]]){
  for(const guarded of [true,false]){
    const burst={targetId:'victim',raw:0,simultaneous:true}
    const total=hits.reduce((n,hit)=>n+pvpImpact(hit,guarded,burst,'victim'),0)
    assert.equal(total,guarded?Math.round(expected*.6):expected)
    assert.equal(pvpImpact(10,guarded,burst,'other'),guarded?6:10)
  }
}
function practice(){
  const match=new Realm(),social=match.social
  const a=match.join('p1','Caster'),b=match.join('p2','Guard')
  train(a,40);train(b,40)
  Object.assign(a.hero,{x:0,z:81,equipped:{weapon:'staff1'},autocast:true})
  Object.assign(b.hero,{x:1,z:81})
  a.stats();b.stats()
  a.hero.hp=b.hero.hp=40
  a.hero.bag=['rune']
  assert(a.setSpell('spark'))
  assert(social.command(a,['duel',b.hero.id,{style:'any'}]))
  assert(social.command(b,['acceptDuel',a.hero.id,social.snapshot(b.hero.id).duel.id]))
  const now=Date.now
  let time=a.duelRules().startsAt
  try{
    Date.now=()=>time
    social.tick()
    Object.assign(a.hero,{x:3,z:194})
    Object.assign(b.hero,{x:-3,z:194,autoRetaliate:false})
    a.target(b.hero.id);b.target(null)
    const before=structuredClone(a.skillXP)
    for(let i=0;i<4;i++){time+=600;match.step(STEP)}
    assert(a.events.some(e=>e.type==='attack'&&e.actorId===a.hero.id&&e.style==='magic'))
    assert.equal(a.pendingStrikes.length,0)
    assert.deepEqual(a.hero.bag,['rune'])
    assert.deepEqual(a.skillXP,before)
  }finally{Date.now=now}
}
practice()
