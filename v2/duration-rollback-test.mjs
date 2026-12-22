// L30 rehearsal only. Generate private copies with the existing seconds reader.
// This file has no command-line save paths, browser storage or persistent database.
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {Game} from './game.js'
import {Realm} from './realm.js'
import {ticks,STEP,pump} from './gameplay-clock.js'
import {gridVersion,rulesVersion} from './grid-version.js'
import {clientVersion} from './client-version.js'
import {normalKey} from './play-mode.js'
import {walkable,gridCenter} from './navigation.js'

const heroTimes=['cd','mealDelay','root','healCd','slow','immunity','fragile','skull','poison','weaken','potionCd','poisonTick']
const playerTimes=['combatTimer','shortcutLock']
const reader=createHash('sha256')
for(const path of ['game.js','realm.js','grid-save.js','gameplay-clock.js','grid-version.js'])
  reader.update(readFileSync(new URL(path,import.meta.url)))
const originalBuild={clientVersion,reader:reader.digest('hex')}
const current={gridVersion,rulesVersion}
function convert(source,epoch,client=current){
  assert.deepEqual(client,current,'incompatible client')
  assert.ok(Number.isSafeInteger(epoch)&&epoch>=0)
  const copy=structuredClone(source),{profile}=copy,{hero}=profile
  const legacy=copy.schema===1&&copy.unit==='seconds'
  assert.ok(legacy||copy.schema===2&&copy.unit==='ticks','unknown duration schema')
  assert.equal(profile.gridVersion,gridVersion)
  const deadlines={}
  function rebase(object,key,name){
    if(!Object.hasOwn(object,key))return
    const value=object[key]
    assert.ok(Number.isFinite(value)&&value>=0,'invalid duration '+name)
    const remaining=legacy?ticks(value):value
    assert.ok(Number.isSafeInteger(remaining)&&Number.isSafeInteger(epoch+remaining))
    object[key]=remaining
    deadlines[name]=epoch+remaining
  }
  for(const key of heroTimes)rebase(hero,key,'hero.'+key)
  for(const key of playerTimes)rebase(profile,key,key)
  for(const key of Object.keys(hero.boosts??{}))rebase(hero.boosts,key,'boost.'+key)
  for(const key of ['pendingInput','pendingStrikes','acceptedSeq','remainingPath'])delete copy[key]
  for(const key of ['gridPose','gridMotion','specialQueued','specialWeapon'])delete hero[key]
  hero.route=null
  hero.moving=false
  return Object.assign(copy,{schema:2,unit:'ticks',epoch,deadlines})
}

const game=new Game({server:true}),realm=new Realm()
realm.join('p1','Fixture')
function fixture(slot,index){
  const profile=structuredClone(index===2?realm.profile('p1'):game.character())
  Object.assign(profile.hero,{x:.5,z:3.5,cd:1.21,root:.6,mealDelay:1.2,boosts:{attack:2.41},
    bag:['arrow','arrow','food'],route:{steps:[{x:1.5,z:3.5}]},moving:true,gridMotion:{progress:.5}})
  profile.bankGold=83+index
  profile.stash=['sword1']
  return {slot,schema:1,unit:'seconds',epoch:900,profile,build:originalBuild,
    account:'fixture-'+index,home:{x:.5,z:3.5},membership:['party-1'],instance:{id:'vault',owner:'fixture-'+index},
    pendingInput:[{op:'eat'}],pendingStrikes:[{dueTick:902}],deadlines:{'hero.cd':903}}
}
const inputs=[normalKey,normalKey+'-dev','private-realm'].map(fixture)
const db=new DatabaseSync(':memory:')
db.exec('CREATE TABLE copies(slot TEXT PRIMARY KEY, data TEXT NOT NULL)')
const put=db.prepare('INSERT OR REPLACE INTO copies VALUES (?,?)')
const rows=()=>db.prepare('SELECT * FROM copies ORDER BY slot').all()
for(const entry of inputs)put.run(entry.slot,JSON.stringify(entry))
const before=rows()
function stage(interrupt){
  db.exec('BEGIN')
  try{
    for(const {slot,data} of rows()){
      put.run(slot,JSON.stringify(convert(JSON.parse(data),40)))
      if(interrupt)throw new Error('interrupted after first write')
    }
    db.exec('COMMIT')
  }catch(e){db.exec('ROLLBACK');throw e}
}
assert.throws(()=>stage(true),/interrupted/)
assert.deepEqual(rows(),before)
for(const {data} of rows()){
  const original=JSON.parse(data)
  assert.deepEqual(original.build,originalBuild)
  const restored=game.readCharacter(original.profile)
  assert.equal(restored.hero.cd,1.21)
  assert.deepEqual(restored.hero.bag,original.profile.hero.bag)
  assert.equal(restored.bankGold,original.profile.bankGold)
}
stage(false)
for(const [index,{data}] of rows().entries()){
  const record=JSON.parse(data),previous=JSON.parse(before[index].data)
  const {hero}=record.profile
  assert.deepEqual(convert(record,40),record)
  assert.deepEqual([hero.cd,hero.root,hero.mealDelay,hero.boosts.attack],[3,1,2,5])
  assert.equal(record.deadlines['hero.cd'],43)
  assert.equal(convert(record,200).deadlines['hero.cd'],203)
  assert.equal(hero.route,null)
  assert.equal(hero.moving,false)
  for(const key of ['pendingInput','pendingStrikes'])assert.ok(!(key in record))
  assert.ok(!('gridMotion' in hero))
  for(const key of ['slot','account','home','membership','instance'])assert.deepEqual(record[key],previous[key])
  for(const key of ['stash','bankGold','levels','skillXP','xp','gold'])assert.deepEqual(record.profile[key],previous.profile[key])
  for(const key of ['bag','equipped','x','z','upper','towerY'])assert.deepEqual(hero[key],previous.profile.hero[key])
  assert.ok(walkable(hero.x,hero.z,hero.upper))
  assert.deepEqual(gridCenter(hero,hero.x,hero.z),{x:hero.x,z:hero.z})
  const events=[]
  pump({worldTick:record.epoch},3*STEP,tick=>{
    if(tick===record.deadlines['hero.cd'])events.push(tick)
  })
  assert.deepEqual(events,[43])
}
for(const key of ['gridVersion','rulesVersion'])
  assert.throws(()=>convert(inputs[0],40,{...current,[key]:current[key]-1}),/incompatible/)
assert.throws(()=>convert({...inputs[0],unit:'ticks'},40),/schema/)
db.close()
console.log('Offline L30 passed',{...originalBuild,...current,slots:inputs.map(r=>r.slot),
  seconds:1.21,ticks:3,readyAt:43,rebased:203,restoredRows:before.length})
