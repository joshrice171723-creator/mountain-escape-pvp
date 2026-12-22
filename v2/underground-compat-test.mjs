import {gridVersion,rulesVersion} from './grid-version.js'
import {Realm} from './realm.js'
import {shaftOres} from './shaft-ores.js'
import {soloGame} from './solo-profiles.js'
import {createHash} from 'node:crypto'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'


const folder=mkdtempSync(join(tmpdir(),'mep-recovery-'))
const port=43637,origin='http://127.0.0.1:'+port
let child,cookie='',controller,seq
async function start(){
  child=spawn(process.execPath,['server.mjs'],{stdio:['ignore','pipe','inherit'],
    env:{...process.env,RIFTMARCH_DATA:folder,RIFTMARCH_RELOAD:'off',RIFTMARCH_DEMO_SHOP:'off',RIFTMARCH_ICE_MEMBERS:'p42',RIFTMARCH_PORT:String(port),RIFTMARCH_PRACTICE:'off',RIFTMARCH_REVIEW:'off',RIFTMARCH_PUBLIC_ORIGIN:''}})
  const [line]=await once(child.stdout,'data',{signal:AbortSignal.timeout(15000)})
  assert.match(String(line),/Riftmarch ready/)
}
async function visit(id){
  cookie='riftmarch_'+port+'=disposable-'+id
  const response=await post('/join',{})
  assert.equal(response.playerId,'p'+id)
  assert.equal(response.imported,false)
  controller=response.controller
  seq=0
  await sync()
  return response.state
}
async function stop(){
  if(!child||child.exitCode!==null||child.signalCode!==null)return
  const done=once(child,'exit')
  child.kill()
  await done
}
async function post(path,data){
  const result=await fetch(origin+path,{method:'POST',headers:{origin,cookie,'content-type':'application/json',connection:'close'},
    body:JSON.stringify({gridVersion,rulesVersion,...data})})
  assert.equal(result.status,200,path)
  if(path==='/join')cookie=result.headers.get('set-cookie').split(';')[0]
  return result.json()
}
const sync=(...commands)=>post('/sync',{controller,seq:++seq,actions:commands.map(c=>['undergroundAction',c])})
function database(fn){
  const db=new DatabaseSync(join(folder,'realm.sqlite'))
  try{return fn(db)}finally{db.close()}
}
const storage=new Map()
globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)}
const result={gridVersion,rulesVersion}
try{
  const key='wilds-save-v2',dev=key+'-dev'
  const solo=soloGame()
  assert(solo.save())
  const old=JSON.parse(storage.get(key))
  for(const k of ['awardSave','fireKey','ore','mineTimers'])delete old[k]
  delete old.hero.mineNotes
  old.gold=17
  old.bankGold=23
  storage.set(key,JSON.stringify(old))
  storage.set(dev,'untouched')
  const loaded=soloGame()
  assert.equal(loaded.gold,17);assert.equal(loaded.bankGold,23)
  assert(!loaded.fireKey);assert(!loaded.saveIssue)
  assert(loaded.save())
  const twice=soloGame()
  assert.equal(twice.gold,17);assert.equal(twice.bankGold,23)
  assert.equal(storage.get(dev),'untouched')
  result.solo={key,devUnchanged:true,gold:twice.gold,bankGold:twice.bankGold}
  const realm=new Realm()
  const profiles=[41,42].map(id=>{
    const g=realm.join('p'+id,'Traveler '+id)
    g.gold=id
    g.bankGold=100+id
    g.hero.x=1.5;g.hero.z=2.5
    const record=realm.profile('p'+id)
    if(id===42)record.hero.mineNotes={M12W:3,M12X:2,M12Y:1,M12Z:3,unknown:7}
    return record
  })
  const expectedNotes={M12W:3,M12X:2,M12Y:1,M12Z:3}
  database(db=>{
    db.exec(`CREATE TABLE players(id INTEGER PRIMARY KEY,credential TEXT NOT NULL UNIQUE,profile TEXT);
      CREATE TABLE world(id INTEGER PRIMARY KEY,state TEXT NOT NULL);
      CREATE TABLE icefall_rewards(run TEXT PRIMARY KEY,owner TEXT UNIQUE);
      INSERT INTO world VALUES(1,'{}');
      INSERT INTO icefall_rewards VALUES('prior-claim','p42');`)
    for(const [i,p] of profiles.entries())db.prepare('INSERT INTO players VALUES(?,?,?)').run(41+i,
      createHash('sha256').update('disposable-'+(41+i)).digest('hex'),JSON.stringify(p))
  })
  const until=Date.now()+3600000,ore=shaftOres[0][0],slot='mine-M12W-1-G1-1'
  for(let pass=0;pass<2;pass++){
    await start()
    for(const id of [41,42]){
      const s=await visit(id)
      assert.equal(s.gold,id);assert.equal(s.bankGold,id+100)
      assert.deepEqual([s.hero.x,s.hero.z],[1.5,2.5])
      assert.equal(Boolean(s.fireKey),id===42)
      assert.deepEqual(s.hero.mineNotes,id===42?expectedNotes:undefined)
      assert.equal(s.underground,null)
    }
    await stop()
    database(db=>{
      assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok')
      const rows=db.prepare('SELECT id,state FROM world').all()
      assert.deepEqual(rows.map(row=>row.id),[1])
      const world=JSON.parse(rows[0].state)
      assert.deepEqual(world.awardSave,[])
      const people=db.prepare('SELECT id,profile FROM players ORDER BY id').all()
      assert.deepEqual(people.map(p=>p.id),[41,42])
      assert.deepEqual(JSON.parse(people[1].profile).hero.mineNotes,expectedNotes)
      assert.equal(db.prepare('SELECT owner FROM icefall_rewards WHERE run=?').get('prior-claim').owner,'p42')
      const roster=db.prepare('SELECT id FROM adventurers ORDER BY id').all().map(r=>r.id)
      assert.deepEqual(roster,[1,2,3,4,5,6,7,8,9,10])
      if(!pass){
        assert.deepEqual(world.mineTimers,{})
        assert.deepEqual(world.ore,{})
        world.ore[ore]=until
        world.mineTimers[slot]=until
        db.prepare('UPDATE world SET state=? WHERE id=1').run(JSON.stringify(world))
      }else{
        assert.equal(world.ore[ore],until)
        assert.equal(world.mineTimers[slot],until)
        result.realm={coldStarts:2,worldId:1,players:[41,42],roster,ore,slot,notes:expectedNotes,fireKeyOwner:'p42',integrity:'ok'}
      }
    })
  }
  writeFileSync('../audit/underground-compat.json',JSON.stringify(result,null,2)+'\n')
  console.log(JSON.stringify(result))
}finally{
  await stop()
  rmSync(folder,{recursive:true,force:true})
}
