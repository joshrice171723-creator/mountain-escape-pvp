import {qualifyDungeon} from './dungeon-test-player.mjs'
import {gridVersion,rulesVersion} from './grid-version.js'
import {Realm} from './realm.js'
import {DUNGEONS} from './dungeons.js'
import {awardWorld} from './underground-awards.js'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {setTimeout as delay} from 'node:timers/promises'

const folder=mkdtempSync(join(tmpdir(),'mep-recovery-'))
const port=43597,origin='http://127.0.0.1:'+port
let child,cookie='',controller,seq
async function start(){
  child=spawn(process.execPath,['server.mjs'],{stdio:['ignore','pipe','inherit'],
    env:{...process.env,RIFTMARCH_DATA:folder,RIFTMARCH_PORT:String(port),RIFTMARCH_PRACTICE:'off',RIFTMARCH_REVIEW:'off',RIFTMARCH_PUBLIC_ORIGIN:''}})
  const [line]=await once(child.stdout,'data',{signal:AbortSignal.timeout(15000)})
  assert.match(String(line),/Riftmarch ready/)
  const response=await post('/join',{})
  controller=response.controller
  seq=0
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
try{
  await start()
  await stop()
  // Create a paid boss, a corpse and a legitimate player return in an isolated realm.
  const realm=new Realm(),g=realm.join('p1','Traveler 1'),gate=DUNGEONS[7].gates[0]
  qualifyDungeon(g,DUNGEONS[7])
  assert(g.dungeonGate(gate))
  const r=g.run,boss=r.monsters.find(a=>a.vaultGuardian)
  Object.assign(g.hero,{x:gate.toX,z:gate.toZ})
  g.die(boss,g.hero)
  g.gold=37
  g.die(g.hero,r.monsters[0])
  assert(g.dungeonGate(gate))
  const grave=r.awards.graves[0]
  Object.assign(g.hero,{x:grave.x,z:grave.z})
  const db=new DatabaseSync(join(folder,'realm.sqlite'))
  try{
    const state=JSON.parse(db.prepare('SELECT state FROM world WHERE id=1').get().state)
    state.awardSave=awardWorld(realm.dungeons)
    db.prepare('UPDATE world SET state=? WHERE id=1').run(JSON.stringify(state))
    db.prepare('UPDATE players SET profile=? WHERE id=1').run(JSON.stringify(realm.profile('p1')))
  }finally{db.close()}
  const first=await start()
  assert.equal(first.underground?.graves[0]?.id,grave.id)
  assert.equal(first.gold,0)
  const command={action:'grave',id:grave.id,index:-1,request:'same-claim'}
  await sync(command,command)
  await delay(1350)
  const claimed=await sync()
  assert.equal(claimed.gold,37)
  assert.equal(claimed.hero.bag.filter(i=>i==='ledgerSignet').length,1)
  await stop()
  const restored=await start()
  assert.equal(restored.underground.graves.length,0)
  assert.equal(restored.gold,37)
  await sync(command)
  await delay(1350)
  const replay=await sync()
  assert.equal(replay.gold,37)
  assert.equal(replay.hero.bag.filter(i=>i==='ledgerSignet').length,1)
  console.log('Isolated SQLite server restart, /join, /sync, grave expiry state, duplicate and replay checks passed')
}finally{
  await stop()
  rmSync(folder,{recursive:true,force:true})
}
