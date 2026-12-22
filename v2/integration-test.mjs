import assert from 'node:assert/strict'
import {Game, ITEMS, SPELLS} from './game.js'
import {pathTo, walkable, riverX, BRIDGES, wildLevel} from './navigation.js'

const saves = new Map()
globalThis.localStorage = {
  getItem: key => saves.get(key) ?? null,
  setItem: (key, value) => saves.set(key, value),
  removeItem: key => saves.delete(key)
}
Math.random = () => 0.55
const count = (list,id) => list.filter(item => item===id).length
function fresh() {
  saves.clear()
  saves.set('wilds-save-v1','untouched')
  const g = new Game()
  return g
}
function advance(g, seconds) {
  for(let i=0; i<Math.round(seconds*20); i++) g.update(.05)
}
function equipped() {
  const g = fresh()
  Object.assign(g.hero,{x:g.merchant.x,z:g.merchant.z})
  assert.ok(g.claimKit())
  assert.ok(!g.claimKit())
  return g
}
function sparring() {
  const g = equipped()
  g.rivals.length = 1
  Object.assign(g.hero,{x:0,z:-2})
  Object.assign(g.rivals[0],{x:1,z:-2,hp:100,maxHp:100,level:g.hero.level})
  return g
}

for(const z of BRIDGES) assert.ok(walkable(riverX(z),z))
assert.ok(!walkable(riverX(-20),-20))
assert.ok(!walkable(6,0))
assert.deepEqual([2,-1,-10,-50,-87].map(wildLevel),[0,1,2,6,9])
for(const [x,z,tx,tz] of [[0,2,36,-55],[-45,-41,56,-41],[25,-23,0,8],[-20,-75,-8,-75],[1,11,7,11]]) {
  let previous = {x,z}
  for(const point of pathTo(x,z,tx,tz)) {
    const dx=point.x-previous.x,dz=point.z-previous.z
    const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)*24))
    for(let i=1;i<=steps;i++) {
      const a=previous.x+dx*i/steps,b=previous.z+dz*i/steps
      assert.ok(walkable(a,b), 'Illegal path segment at '+a+','+b)
    }
    previous=point
  }
  assert.ok(Math.hypot(previous.x-tx,previous.z-tz)<.15,'Route must reach destination')
}
{
  const g=fresh()
  g.rivals.length=0
  Object.assign(g.hero,{x:1,z:11})
  g.move(1,0)
  advance(g,2)
  assert.ok(g.hero.x>1 && g.hero.x<riverX(g.hero.z))
  g.move(0,0)
  g.walk(7,11)
  for(let i=0;i<400;i++) {
    g.update(.05)
    assert.ok(walkable(g.hero.x,g.hero.z))
  }
  assert.ok(Math.hypot(g.hero.x-7,g.hero.z-11)<.3)
}
console.log('Terrain, bridges, movement and route legality passed')

{
  const g=equipped()
  const inventory=()=>[...g.bag,...Object.values(g.equipped)].sort()
  const original=inventory()
  assert.equal(original.length,44)
  assert(!g.unequip('__proto__'))
  assert(g.unequip('weapon'))
  assert(!g.unequip('weapon'))
  assert.equal(count(g.bag,'sword1'),1)
  assert(!g.hero.armed)
  assert(g.use(g.bag.indexOf('sword1')))
  assert.equal(count(g.bag,'sword1'),0)
  assert.deepEqual(inventory(),original)
  assert.equal(g.usedSlots(['arrow','arrow','rune','rune','food','food','shield1','shield1']),6)
  for(const [id,item] of Object.entries(ITEMS)) {
    assert.equal(Boolean(item.stackable),['arrow','bolt','rune','fireRune','voidRune'].includes(id),id)
    assert.ok(item.stats && Object.values(item.stats).every(Number.isFinite),id)
  }
  g.gold=5000
  while(g.usedSlots(g.bag)<20) g.bag.push('food')
  const full=inventory()
  assert(!g.unequip('weapon'))
  assert.equal(g.equipped.weapon,'sword1')
  assert(g.use(g.bag.indexOf('bow1')))
  assert.equal(g.equipped.weapon,'bow1')
  assert.equal(count(g.bag,'sword1'),1)
  assert.equal(count(g.bag,'bow1'),0)
  assert.deepEqual(inventory(),full)
  const previous=g.gold
  g.buy('food')
  assert.equal(g.gold,previous)
  assert.equal(g.usedSlots(g.bag),20)
  const ranged=g.townMerchants.find(a=>a.shopLabel==='Ranged')
  Object.assign(g.hero,{x:ranged.x,z:ranged.z})
  const arrows=count(g.bag,'arrow')
  g.buy('arrow',10)
  assert.equal(count(g.bag,'arrow'),arrows+10)
  assert.equal(g.usedSlots(g.bag),20)
  Object.assign(g.hero,{x:g.vault.x-1.6,z:g.vault.z})
  const total=g.gold
  g.depositGold(42)
  assert.equal(g.bankGold,42)
  g.withdrawGold(12)
  assert.equal(g.gold,total-30)
  g.stash=Array(50).fill('food')
  const before=g.bag.slice()
  g.deposit('food')
  assert.deepEqual(g.bag,before)
  g.save()
  assert.equal(saves.get('wilds-save-v1'),'untouched')
  assert.ok(saves.has('wilds-save-v2'))
  const loaded=new Game()
  assert.equal(loaded.bankGold,30)
  assert.deepEqual(loaded.stash,g.stash)
  assert.deepEqual(loaded.bag,g.bag)
}
console.log('Slots, stackability, stats, coins and save isolation passed')
{
  const g=equipped()
  g.bag.push('sword1')
  const old=JSON.parse(JSON.stringify(g.character()))
  delete old.gearSeparated
  old.hero.bag.push(...Object.values(old.hero.equipped))
  const migrated=fresh()
  assert(migrated.restoreCharacter(old))
  for(const player of [migrated,new Game()]){
    assert.deepEqual(player.equipped,g.equipped)
    assert.deepEqual(player.bag.slice().sort(),g.bag.slice().sort())
    assert.equal(count(player.bag,'sword1'),1)
    assert.equal(player.character().gearSeparated,true)
  }
}
{
  const g=equipped()
  const key='wilds-save-v2',backup=key+'-character'
  const stale=new Game()
  g.xp=307;g.kills=17;g.points=1;g.levels.magic=3;g.gold=240;g.setSpell('frost')
  Object.assign(g.hero,{x:g.vault.x-1.6,z:g.vault.z})
  assert(g.depositGold(91))
  assert(g.deposit('food',2))
  assert(g.deposit('arrow',13))
  g.toggleRun()
  const check=h=>{
    for(const field of ['gold','bankGold','xp','points','kills','levels','running','spell','energy','stash','equipped','bag'])
      assert.deepEqual(h[field],g[field],field)
    assert.equal(h.hero.x,g.hero.x)
    assert.equal(h.hero.z,g.hero.z)
  }
  check(new Game())
  assert(!stale.save())
  assert(stale.saveIssue.includes('another tab'))
  check(new Game())
  const saved=JSON.parse(saves.get(key))
  saved.rivals.pop()
  saves.set(key,JSON.stringify(saved))
  const changedWorld=new Game()
  check(changedWorld)
  assert.equal(changedWorld.rivals.length,g.rivals.length)
  saves.set(key,'bad json')
  const recovered=new Game()
  check(recovered)
  assert(recovered.save())
  const portable=JSON.parse(JSON.stringify(recovered.character()))
  recovered.reset()
  assert(!recovered.restoreCharacter({...portable,stash:['bogus']}))
  assert(recovered.restoreCharacter(portable))
  check(new Game())
  saves.set(key,'damaged')
  saves.delete(backup)
  const broken=new Game()
  assert(!broken.save())
  assert.equal(saves.get(key),'damaged')
  saves.clear()
  delete portable.spell
  saves.set('wilds-save-v1',JSON.stringify(portable))
  const legacy=new Game()
  assert.equal(legacy.legacy.xp,g.xp)
  assert(legacy.restoreCharacter(legacy.legacy))
  assert.deepEqual(new Game().stash,g.stash)
  assert.equal(saves.get('wilds-save-v1'),JSON.stringify(portable))
  const normal=globalThis.localStorage
  globalThis.localStorage={getItem(){throw Error('Storage blocked')},setItem(){throw Error('Storage blocked')}}
  const blocked=new Game()
  assert(!blocked.save())
  assert(blocked.saveIssue)
  globalThis.localStorage=normal
}
console.log('Character recovery, stale tabs, blocked storage, world upgrades and backup restores passed')

{
  const g=sparring(),r=g.rivals[0]
  r.level=g.hero.level+5
  assert.ok(g.canFight(r))
  r.level++
  assert.ok(!g.canFight(r))
  g.hero.z=-124
  assert.ok(!g.canFight(r))
  r.z=-125
  assert.ok(g.canFight(r))
  r.z=1
  assert.ok(!g.canFight(r))
}
for(const mode of ['magic','ranged']) {
  const g=sparring()
  if(mode==='magic') g.setSpell('spark')
  else g.setStyle(mode)
  const costs=mode==='magic'?SPELLS.spark.cost:{arrow:1}
  const before=g.bag.slice()
  g.target(g.rivals[0].id)
  advance(g,.35)
  assert.equal(g.hero.style,mode)
  for(const [id,n] of Object.entries(costs)) assert.equal(count(g.bag,id),count(before,id)-n)
}
console.log('Wilderness combat bounds, spell costs and arrows passed')

for(const skull of [0,60]) {
  const g=sparring()
  g.hero.skull=skull
  g.gold=63
  g.bankGold=42
  const inventory=[...g.bag,...Object.values(g.equipped)].sort()
  g.die(g.hero,g.rivals[0])
  const pile=g.loot[0]
  assert.equal(g.gold,0)
  assert.equal(g.bankGold,42)
  assert.equal(pile.gold,63)
  assert.equal(g.bag.length,skull?0:3)
  assert.deepEqual(g.equipped,{})
  assert.deepEqual([...pile.items,...g.bag].sort(),inventory)
  assert.ok(!g.visibleLoot.includes(pile))
}
{
  const g=fresh()
  const [victim,killer]=g.rivals
  victim.skull=60
  g.die(victim,killer)
  const pile=g.loot[0]
  assert.equal(pile.ownerId,killer.id)
  assert.equal(pile.ttl,60)
  g.rivals.length=0
  advance(g,29.8)
  assert.ok(!g.visibleLoot.includes(pile))
  g.inspectLoot(pile.id)
  assert.ok(!g.events.some(e=>e.type==='lootMenu'))
  advance(g,.4)
  assert.ok(g.visibleLoot.includes(pile))
  advance(g,30)
  assert.ok(!g.loot.includes(pile))
}
{
  const g=sparring(),victim=g.rivals[0]
  victim.skull=60
  g.die(victim,g.hero)
  const pile=g.visibleLoot[0],n=g.bag.length,m=pile.items.length
  g.inspectLoot(pile.id)
  assert.ok(g.events.some(e=>e.type==='lootMenu'&&e.id===pile.id))
  assert.equal(g.bag.length,n)
  g.take(pile.id,0)
  advance(g,1)
  assert.equal(g.bag.length,n+1)
  assert.equal(pile.items.length,m-1)
}
console.log('Death penalties, loot visibility, expiry and single-item collection passed')
{
  const g=sparring()
  const victim=g.rivals[0]
  victim.skull=120
  victim.bag=['food','food',...Array(24).fill('arrow'),...Array(11).fill('rune'),...Array(4).fill('fireRune'),...Array(5).fill('voidRune')]
  g.die(victim,g.hero)
  const pile=g.visibleLoot[0]
  for(const [id,n] of [['arrow',24],['rune',11],['fireRune',4],['voidRune',5],['food',2]]){
    const before=count(g.bag,id)
    assert(g.take(pile.id,pile.items.indexOf(id),1))
    advance(g,.1)
    assert.equal(count(g.bag,id)-before,n)
  }
  assert.deepEqual(pile.items,[])
}
{
  const g=sparring()
  g.hero.bag=[...Array(17).fill('food'),'arrow']
  const p={id:'many',ownerId:'hero',x:0,z:-2,items:['food','food','sword1','arrow','arrow','rune'],gold:24,ttl:60}
  g.loot.push(p)
  assert(g.takeAll(p.id))
  advance(g,.05)
  assert.equal(g.usedSlots(g.bag),20)
  assert.equal(count(g.bag,'arrow'),3)
  assert.equal(count(g.bag,'food'),18)
  assert.equal(g.gold,24)
  assert.deepEqual(p.items,['food','sword1','rune'])
  assert(g.takeAll(p.id))
  advance(g,.05)
  assert.deepEqual(p.items,['food','sword1','rune'])
  g.hero.bag.splice(0,3)
  assert(g.takeAll(p.id))
  advance(g,.05)
  assert(!g.loot.includes(p))
  assert.equal(g.usedSlots(g.bag),20)
  const hidden={id:'coins',ownerId:'other',x:0,z:-2,items:[],gold:7,ttl:31}
  g.loot.push(hidden)
  assert(!g.takeAll(hidden.id))
  advance(g,.5);assert.equal(g.gold,24)
  advance(g,.55);assert.equal(g.gold,31)
  assert(!g.loot.includes(hidden))
}
console.log('One-click food and ammo, overflow, existing stacks, private and automatic public coins passed')
