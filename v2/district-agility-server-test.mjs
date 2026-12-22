import {gridVersion,rulesVersion} from './grid-version.js'
import {shortcutLanding,linkTicks} from './grid-links.js'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {fileURLToPath} from 'node:url'
import {Game} from './game.js'
import {Realm} from './realm.js'
import {shortcuts} from './pilot-ground.js'

const dt=.05
const xpFor=level=>20*(level-1)**2
const close=(n,target,label)=>assert(Math.abs(n-target)<1e-7,label+' expected '+target+', got '+n)
const fresh=()=>new Game({server:true,shared:true})
const profile=()=>structuredClone(fresh().character())
const id='p1'
function reconnect(realm,g){
  const saved=realm.profile(id)
  realm.leave(id)
  const next=realm.join(id,'Traveler 1',JSON.parse(JSON.stringify(saved)))
  assert.equal(next.agilityXP,g.agilityXP)
  assert.equal(next.agilityLevel,g.agilityLevel)
  assert.deepEqual(next.agilityRewards,g.agilityRewards)
  return next
}

function routeTests(){
  assert.equal(shortcuts.length,8)
  assert.equal(new Set(shortcuts.map(t=>t.id)).size,8)
  const realm=new Realm(null,()=>false,{iceMembers:new Set([id])})
  // Isolate the level check from incidental occupants of destination pads.
  realm.sim.rivals=[]
  realm.syncActors()
  const baseline=profile()
  let trials=0
  for(const route of shortcuts){
    assert.equal(route.direction,'Both')
    for(const reverse of [false,true])for(const offset of [-1,0,1]){
      const level=route.level+offset
      const label=route.id+' '+(reverse?'reverse':'forward')+' level '+level
      const [{x,z},{x:u,z:v}]=(reverse?route.shortcut_XZY.slice().reverse():route.shortcut_XZY).map(p=>shortcutLanding(...p))
      const save=structuredClone(baseline)
      Object.assign(save.hero,{x,z,upper:false})
      Object.assign(save,{agilityXP:xpFor(level),agilityLevel:offset<0?99:1,energy:42})
      let g=realm.join(id,'Traveler 1',save)
      assert.equal(g.agilityLevel,level,label+' XP authority')
      g=reconnect(realm,g)
      assert.equal(g.useShortcut(route.id),offset>=0,label+' entry')
      if(offset<0){
        assert(!g.shortcut,label+' started while locked')
        close(g.hero.x,x,label+' rejected X')
        close(g.hero.z,z,label+' rejected Z')
      }else{
        const energy=g.energy
        for(let i=0;i<linkTicks(route.action_s)&&g.shortcut;i++){
          g.tick(.6,false)
          close(g.energy,energy,label+' obstacle recovery')
        }
        assert(!g.shortcut,label+' finish')
        const fell=g.hero.hp<save.hero.hp
        close(g.hero.x,fell?x:u,label+' destination X')
        close(g.hero.z,fell?z:v,label+' destination Z')
      }
      realm.leave(id)
      trials++
    }
  }
  assert.equal(trials,shortcuts.length*6)
  console.log('M09 reconnect and shortcut trials',trials)
}

function energyTests(){
  for(const level of [1,99]){
    const scale=1+.15*(level-1)/98
    const save=profile()
    Object.assign(save,{agilityXP:xpFor(level),agilityLevel:level})
    const g=fresh()
    assert(g.restoreCharacter(save))
    const weight=18
    function sample(mode,recovery,label){
      const h=g.hero
      Object.assign(h,{x:.5,z:2.5,weight,upper:false,route:null})
      g.energy=40
      g.running=mode==='run'
      g.move(mode==='rest'?0:1,0)
      g.tick(dt,false)
      const tiles=mode==='run'?2:mode==='walk'?1:0
      const change=mode==='run'?-(8+.18*weight):(mode==='walk'?2.5:5)*recovery
      close(h.x-.5,tiles,label+' tiles per tick')
      close(h.z,2.5,label+' direction')
      close(g.energy,40+(mode==='run'?2/6.5:dt)*change,label+' energy')
      g.move(0,0)
    }
    for(const mode of ['walk','rest','run']){
      const label='level '+level+' '+mode
      sample(mode,scale,label+' normal')
      g.combatTimer=1
      g.shortcutLock=10
      sample(mode,1,label+' combat')
      for(let i=1;i<20;i++)g.tick(dt,false)
      close(g.combatTimer,0,label+' combat end')
      // Sample throughout the ten seconds after combat, including the
      // interval after the independent shortcut lock has expired.
      for(let i=0;i<199;i++)sample(mode,1,label+' post-combat tick '+i)
      g.tick(dt,false)
      sample(mode,scale,label+' recovered')
    }
    g.energy=99.99
    g.move(0,0)
    g.tick(dt,false)
    assert.equal(g.energy,100)
  }
  console.log('M09 walking, running, load drain and recovery passed at levels 1 and 99')
}

async function serverTests(){
  const cwd=fileURLToPath(new URL('.',import.meta.url))
  const mapRevision=readFileSync(join(cwd,'online.js'),'utf8').match(/\bmapRevision\s*:\s*['"]([^'"]+)['"]/)?.[1]
  assert(mapRevision,'Missing online map revision')
  const port='43986',origin='http://127.0.0.1:'+port
  const folder=mkdtempSync(join(tmpdir(),'rift-agility-'))
  let child,cookie=''
  async function start(){
    child=spawn(process.execPath,['server.mjs'],{cwd,windowsHide:true,stdio:['ignore','pipe','ignore'],
      env:{RIFTMARCH_DATA:folder,RIFTMARCH_PORT:port,RIFTMARCH_REVIEW:'on',
        RIFTMARCH_PRACTICE:'off',RIFTMARCH_DEMO_SHOP:'off'}})
    const signal=AbortSignal.timeout(30000)
    const ready=await Promise.race([
      once(child.stdout,'data',{signal}).then(([line])=>String(line).trim()),
      once(child,'exit',{signal}).then(()=>null)
    ])
    assert(ready==='Riftmarch ready at '+origin,'Scratch realm did not start')
  }
  async function stop(){
    if(!child||child.exitCode!==null||child.signalCode!==null)return
    const done=once(child,'exit')
    const guard=setTimeout(()=>child.kill('SIGKILL'),10000)
    try{
      child.kill('SIGTERM')
      const [code]=await done
      assert.equal(code,0,'Scratch shutdown')
    }finally{clearTimeout(guard)}
  }
  async function post(path,body){
    const res=await fetch(origin+path,{method:'POST',redirect:'error',
      headers:{origin,connection:'close','content-type':'application/json',cookie},
      body:JSON.stringify({gridVersion,rulesVersion,...body}),signal:AbortSignal.timeout(15000)})
    assert.equal(res.status,200,path+' failed')
    if(path==='/join'){
      const value=res.headers.get('set-cookie')?.split(';')[0]
      assert(value&&(!cookie||value===cookie),'Unexpected guest identity')
      cookie=value
    }
    return res.json()
  }
  function stored(update){
    assert(child.exitCode===0,'Read the database only after clean shutdown')
    const db=new DatabaseSync(join(folder,'realm.sqlite'))
    try{
      const rows=db.prepare('SELECT id,profile FROM players').all()
      assert.equal(rows.length,1)
      const record=JSON.parse(rows[0].profile)
      if(update){
        Object.assign(record,update)
        db.prepare('UPDATE players SET profile=? WHERE id=?').run(JSON.stringify(record),rows[0].id)
      }
      return record
    }finally{db.close()}
  }
  const forged={agilityXP:xpFor(99),agilityLevel:99,agilityRewards:{'course:1':Date.now()}}
  const legacy={...profile(),...forged}
  async function attack(xp,level){
    const {controller,state}=await post('/join',{mapRevision,legacy,...forged})
    function verify(snapshot){
      assert.equal(snapshot.agilityXP,xp,'Client XP injection')
      assert.equal(snapshot.agilityLevel,level,'Client level injection')
      assert(!Object.hasOwn(snapshot,'agilityRewards'),'Reward clock leaked')
    }
    verify(state)
    const actions=[['agilityLevel',99],['agilityXP',xpFor(99)],['awardAgility',xpFor(99)],
      ['setAgility',99],['agilityRewards',forged.agilityRewards],['useShortcut','AG20A',99]]
    const synced=await post('/sync',{controller,seq:1,actions,...forged})
    verify(synced)
    assert(!synced.shortcutId,'Forged shortcut accepted from town')
  }
  try{
    await start()
    await attack(0,1)
    await stop()
    const first=stored()
    assert.equal(first.agilityXP,0)
    assert.equal(Object.keys(first.agilityRewards).length,0)
    // The trusted scratch DB has earned XP but a stale cached level.
    const rewards={'course:1':Date.now()-1000}
    stored({agilityXP:320,agilityLevel:99,agilityRewards:rewards})
    await start()
    await attack(320,5)
    await stop()
    const reloaded=stored()
    assert.equal(reloaded.agilityXP,320)
    assert.deepEqual(reloaded.agilityRewards,rewards)
    console.log('M09 server reload, reward clocks and forged client checks passed',mapRevision)
  }finally{
    try{await stop()}finally{rmSync(folder,{recursive:true,force:true})}
  }
}

await serverTests()
routeTests()
energyTests()
