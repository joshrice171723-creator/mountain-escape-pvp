import assert from 'node:assert/strict'
import {Game,ITEMS,SKILLS} from './game.js'
import {compareGear} from './gear-compare.js'
import {Realm} from './realm.js'
import {PACK_SIZE} from './pack-size.js'
import {xpForLevel,validBuild} from './progression.js'
import {standardReach} from './equipment.js'
import {conditions} from './weather.js'

const catalog=JSON.stringify(ITEMS)
let writes=0
globalThis.localStorage={getItem:()=>null,setItem(){writes++},removeItem(){writes++}}
const solo=new Game(),realm=new Realm(),host=realm.join('p1','Tester')
const client=new Game({server:true,shared:true})
const modes=[solo,host]
const row=(p,label)=>p.changes.find(c=>c.label===label)
const light='plate3~1~1~'+'a'.repeat(32)+'~m2000'
const ruby='sword12~2~1~'+'b'.repeat(32)+'~16~0'
const duplicate='vitalityRing~1~1~'+'c'.repeat(32)
const armor8=Object.fromEntries(['plate','helm','legs','boots','gloves','cape'].map(k=>[k==='plate'?'armor':k,k+'8']))

function setup(g,worn={},level=1){
  for(const k in SKILLS){g.levels[k]=level;g.skillXP[k]=xpForLevel(level)*12}
  Object.assign(g,{testUnlock:false,allocations:[],xp:0,points:1,gold:0,spell:'spark',weather:'Clear'})
  Object.assign(g.hero,{bag:[],x:5.5,z:-80.5,equipped:{...worn},boosts:{},autocast:false,hp:50})
  g.stats()
  assert(validBuild(g))
}
function unchanged(g,id,hand){
  const snapshot=()=>JSON.stringify([g.hero,g.levels,g.skillXP,g.events,g.gold,g.gearSave,g.pendingInput,writes])
  const before=snapshot()
  const p=compareGear(g,id,hand)
  assert.equal(snapshot(),before,id)
  return p
}
function preview(g,id,hand){
  const p=unchanged(g,id,hand)
  if(g===host){
    const data=JSON.parse(JSON.stringify(realm.snapshot('p1')))
    Object.assign(client,data)
    client.use=client.equipOffhand=client.save=client.log=()=>assert.fail('live client side effect')
    assert.deepEqual(unchanged(client,id,hand),p,id)
  }
  return p
}
function ratings(g){
  const s=g.combatStats(),h=g.hero,w=h.armed?ITEMS[g.equipped.weapon]:null
  const reach=standardReach(h,w)
  return {Interval:s.speed.toFixed(1)+' s','Max hit (rank 1)':String(s.maxHit),
    Reach:reach+(reach===1?' tile':' tiles'),'Max HP':String(h.maxHp),Weight:(h.weight+h.jewels.weight)+' kg',
    Defence:String(h.defence),'Gear power':String(h.gearPower),'Weapon power':String(w?.stats.Power||0)}
}
let checked=0
function swap(g,id,hand,reason){
  const i=g.bag.push(id)-1
  const p=preview(g,id,hand)
  const before=ratings(g),style=g.hero.style
  const ok=hand==='shield'?g.equipOffhand(i):g.use(i)
  assert.equal(ok,!reason,id)
  checked++
  if(!ok){
    assert.deepEqual(p.changes,[])
    assert.deepEqual(p.replaces,[])
    assert.match(p.note,reason)
    return p
  }
  assert.deepEqual(p.replaces,g.bag.slice(i),id)
  const after=ratings(g)
  for(const [label,value] of Object.entries(before)){
    const actual=row(p,label)
    if(value===after[label]||label==='Max hit (rank 1)'&&style!==g.hero.style)assert(!actual,label)
    else assert.deepEqual([actual?.before,actual?.after],[value,after[label]],id+' '+label)
  }
  return p
}
// The first preview must not initialize a Solo world, roll random values or persist anything.
const initialize=Game.prototype.init,random=Math.random
let starts=0
try{
  Game.prototype.init=function(){
    starts++
    assert(this.server&&this.shared)
    initialize.call(this)
    assert.equal(this.rivals.length,0)
  }
  Math.random=()=>assert.fail('preview consumed game randomness')
  unchanged(solo,'sword1')
  assert.equal(starts,1)
}finally{Game.prototype.init=initialize;Math.random=random}
for(const g of modes){
  const shield={weapon:'sword1',shield:'shield1'}
  setup(g,shield)
  const shop=preview(g,'greatSword1')
  assert.deepEqual(shop,swap(g,'greatSword1'))
  assert.equal(row(shop,'Interval').better,false)
  assert.equal(row(shop,'Weight').better,true)
  assert.equal(row(shop,'Defence').better,false)
  assert.deepEqual(shop.replaces,['sword1','shield1'])
  swap(g,'shield1',null,/both hands/)
  swap(g,'dagger1','shield',/one-handed melee/)
  setup(g,shield)
  swap(g,'dagger1','shield')
  assert.deepEqual(swap(g,'staff1').replaces,['sword1','dagger1'])
  setup(g,{weapon:'staff1'},5)
  assert(g.setStyle('magic'))
  assert.match(swap(g,'staff2').note,/select a spell/)
  assert.equal(g.hero.style,'melee')
  setup(g,shield)
  g.gold=1
  g.hero.bag=Array(PACK_SIZE-2).fill('food')
  swap(g,'bow1',null,/Inventory full/)
  g.hero.bag.splice(-2)
  assert.equal(row(swap(g,'bow1'),'Style').better,null)
  setup(g,{ring:'pursuitRing'})
  assert.deepEqual(swap(g,'vitalityRing').replaces,[])
  assert.equal(g.equipped.ring2,'vitalityRing')
  swap(g,duplicate,null,/different rings/)
  const ring=swap(g,'precisionRing')
  assert.deepEqual(ring.replaces,['pursuitRing'])
  assert.equal(row(ring,'Run drain').better,false)
  assert.equal(row(ring,'Crit bonus').after,'+2%')
  swap(g,'mountainNecklace')
  setup(g,{weapon:'sword3',shield:'shield3'},35)
  assert(g.hero.inactive.includes('weapon'))
  swap(g,'dagger1','shield',/Attack 40/)
  assert.match(swap(g,'sword1').note,/inactive/)
  swap(g,'sword3',null,/Requires Attack 40/)
  g.hero.boosts.attack=300
  g.stats()
  swap(g,'sword3',null,/Requires Attack 40/)
  assert.equal(g.hero.equipped.weapon,'sword1')
  setup(g,{armor:'plate3',weapon:'sword12'},99)
  assert.equal(row(swap(g,light),'Armor bonus').after,'-6%')
  assert.equal(row(swap(g,ruby),'Gear power').after,'9')
  setup(g,armor8,99)
  assert.equal(row(swap(g,'sword8'),'Set').after,'Dragonsteel')
  swap(g,'worldbreaker',null,/Strength 185/)
  g.allocations=Array(86).fill('strength')
  g.levels.strength=185;g.xp=xpForLevel(86);g.points=0;g.stats()
  assert(validBuild(g))
  swap(g,'worldbreaker')
}

// Third installed core must fail even when all three pieces fit their slots.
const core=(base,uid)=>base+'~0~1~'+uid.repeat(32)+'~m0010'
setup(solo,{weapon:core('sword1','1'),armor:core('plate1','2')})
swap(solo,core('shield1','3'),null,/core limits/)
setup(solo,{weapon:'bow1'},99)
solo.weather='Thunderstorm'
solo.combatModifiers=a=>conditions(solo.weather,a)
swap(solo,'heavyCrossbow12')
solo.hero.hp=0
assert.match(preview(solo,'shield1').note,/Respawn/)
for(const id of ['unknown','__proto__','food','arrow','ironOre','rune','toolBox',null])assert.equal(compareGear(solo,id),null)

// Repeated inspections need no additional characters or live input, storage or logging.
setup(solo,{},99)
solo.testUnlock=true
const original=Game.prototype.init
const start=performance.now()
let count=0,blocked=0
try{
  Game.prototype.init=()=>assert.fail('repeated world initialization')
  for(const [id,it] of Object.entries(ITEMS)){
    const result=compareGear(solo,id)
    if(['raw','food','ammo','tool','potion','bones'].includes(it.slot)){
      assert.equal(result,null,id)
      continue
    }
    assert(result,id)
    count++
    solo.hero.bag=[id]
    if(solo.use(0)){
      assert.equal(compareGear(solo,id),null,id)
      assert(result.changes.length||result.note,id)
      for(const c of result.changes){
        assert(c.label&&c.before&&c.after&&c.before!==c.after,id)
        assert([true,false,null].includes(c.better),id)
        assert.doesNotMatch(c.before+c.after,/NaN|Infinity|undefined/,id)
      }
      solo.hero.equipped={}
      solo.stats()
    }else{
      blocked++
      assert(result.note&&!result.changes.length,id)
    }
    solo.hero.bag=[]
  }
}finally{Game.prototype.init=original}
assert(count>0)
assert.equal(JSON.stringify(ITEMS),catalog)
console.log({checked,wearable:count,blocked,allItems:Object.keys(ITEMS).length,scanAndEquipMs:Math.round(performance.now()-start)})
