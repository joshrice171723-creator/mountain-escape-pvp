import {spawn} from 'node:child_process'
import {createHash,randomBytes} from 'node:crypto'
import {once} from 'node:events'
import {mkdtempSync,readFileSync,rmSync,statSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {DatabaseSync,backup} from 'node:sqlite'
import {fileURLToPath} from 'node:url'
import {isDeepStrictEqual} from 'node:util'
import {GATES,validGateLanding} from './instances.js'
import {nearestGrid} from './navigation.js'

const cwd=fileURLToPath(new URL('.',import.meta.url))
const port='43985', origin='http://127.0.0.1:'+port
const client=readFileSync(join(cwd,'online.js'),'utf8')
import {gridVersion,rulesVersion} from './grid-version.js'
const mapRevision=client.match(/\bmapRevision\s*:\s*['"]([^'"]+)['"]/)?.[1]
const digest=text=>createHash('sha256').update(text).digest('hex')
const check=(ok,why)=>{if(!ok)throw Error(why)}
const same=(a,b,why)=>check(isDeepStrictEqual(a,b),why)
const scratch=mkdtempSync(join(tmpdir(),'rift-reconnect-'))
let child,phase='setup'

// Never log response bodies, snapshots, session tokens or database contents.
async function start(folder){
  const env={RIFTMARCH_DATA:folder,RIFTMARCH_PORT:port,RIFTMARCH_PRACTICE:'off',
    RIFTMARCH_REVIEW:'on',RIFTMARCH_DEMO_SHOP:'on'}
  child=spawn(process.execPath,['server.mjs'],{cwd,env,windowsHide:true,stdio:['ignore','pipe','ignore']})
  const signal=AbortSignal.timeout(30000)
  const event=await Promise.race([
    once(child.stdout,'data',{signal}).then(([line])=>String(line).trim()),
    once(child,'exit',{signal}).then(()=>null)
  ])
  check(event==='Riftmarch ready at '+origin,'scratch server unavailable')
}
async function stop(){
  const server=child
  if(!server||server.exitCode!==null||server.signalCode!==null)return
  const done=once(server,'exit')
  const timeout=setTimeout(()=>server.kill('SIGKILL'),10000)
  try{
    server.kill('SIGTERM')
    const [code]=await done
    check(code===0,'scratch shutdown failed')
  }finally{clearTimeout(timeout)}
}
async function post(session,path,payload,status=200){
  const response=await fetch(origin+path,{method:'POST',redirect:'error',
    headers:{origin,connection:'close','content-type':'application/json',cookie:session.cookie||''},
    body:JSON.stringify({...payload,rulesVersion}),signal:AbortSignal.timeout(15000)})
  check(response.status===status,path+' HTTP '+response.status)
  if(path==='/join'){
    const cookie=response.headers.get('set-cookie')?.split(';')[0]
    check(cookie?.startsWith('riftmarch_'+port+'='),'missing guest cookie')
    if(session.cookie)same(cookie,session.cookie,'guest identity changed')
    session.cookie=cookie
  }
  return response.json()
}
function inspect(file,fn,readOnly=true){
  const db=new DatabaseSync(file,{readOnly})
  try{return fn(db)}finally{db.close()}
}
const profiles=file=>inspect(file,db=>db.prepare('SELECT id,profile FROM players ORDER BY id').all()
  .map(({id,profile})=>({id,profile:profile?JSON.parse(profile):null})))
const pick=(s,keys)=>Object.fromEntries(keys.map(k=>[k,s[k]]))
// The snapshot-only canRequestRevival flag is not saved quest progress.
const quests=s=>Object.fromEntries(Object.entries(s).filter(([key])=>/(?<!re)quest|journal|mission/i.test(key)))
function persisted(s){
  if(!s)return null
  return {...pick(s,['xp','gold','bankGold','stash','levels','skillXP','points','kills','kitClaimed','agilityLevel']),
    hero:pick(s.hero,['id','bag','equipped','quiver','returnGate','boundHome','packs']),
    quests:quests(s),heroQuests:quests(s.hero)}
}
function compare(before,after,label){
  for(const key of Object.keys(before))same(before[key],after[key],label+' changed '+key)
}
function verifyRows(file,baseline){
  const rows=profiles(file)
  same(rows.map(r=>r.id),baseline.map(r=>r.id),'player IDs changed')
  for(let i=0;i<rows.length;i++){
    const old=baseline[i].profile, next=rows[i].profile
    same(!!next,!!old,'profile lost or created')
    if(!old)continue
    compare(persisted(old),persisted(next),'stored profile')
    compare(pick(old,['friends','allocations','format']),next,'stored player')
  }
}
function roster(state){
  check(Array.isArray(state.distant),'missing full actor snapshot')
  const ids=[...state.rivals.map(a=>a.id),...state.distant.map(a=>a[0])].sort()
  check(ids.length>0&&ids.every(id=>typeof id==='string')&&new Set(ids).size===ids.length,'invalid actor IDs')
  return ids
}
async function exercise(label,folder,session,baseline,id,landing){
  const file=join(folder,'realm.sqlite')
  function checkLanding(profile){
    if(!landing)return
    same(pick(profile.hero,['x','z','upper','returnGate']),{...landing,upper:false,returnGate:undefined},'portal actor returned to wrong tile')
  }
  let ids,prior,expected,globalIds
  for(const step of ['join','second join','restart reconnect']){
    phase=label+' '+step
    if(step!=='second join')await start(folder)
    const {controller,state}=await post(session,'/join',{gridVersion,mapRevision})
    check(controller&&controller!==prior,'controller not renewed')
    if(!baseline){
      baseline=profiles(file)
      check(baseline.length===1,'fresh profile count')
      id=baseline[0].id
    }
    expected=persisted(baseline.find(r=>r.id===id).profile)
    const current=roster(state)
    if(ids)same(current,ids,'actor IDs changed')
    ids=current
    // The realm includes elites only within sight. At one location compare
    // the entire roster. Across locations compare the map-wide actor IDs.
    const localElites=new Set(state.rivals.filter(a=>a.eliteTier).map(a=>a.id))
    globalIds=current.filter(id=>!localElites.has(id))
    compare(expected,persisted(state),'join snapshot')
    checkLanding(state)
    if(prior)await post(session,'/sync',{gridVersion,controller:prior,seq:1,actions:[]},409)
    const synced=await post(session,'/sync',{gridVersion,controller,seq:1,actions:[]})
    compare(expected,persisted(synced),'reconnected snapshot')
    checkLanding(synced)
    verifyRows(file,baseline)
    prior=controller
    if(step!=='join'){
      await stop()
      verifyRows(file,baseline)
      if(landing)checkLanding(profiles(file).find(r=>r.id===id).profile)
    }
  }
  console.log(label,JSON.stringify({joins:3,restarts:1,players:baseline.length,actors:ids.length,
    questFields:Object.keys(expected.quests).length+Object.keys(expected.heroQuests).length,
    portalReturn:landing??false,nearbyElites:ids.length-globalIds.length,protectedFieldDifferences:0}))
  return {ids,id,globalIds}
}

try{
  check(mapRevision,'missing online.js map revision')
  const fresh=mkdtempSync(join(scratch,'fresh-')), session={}
  const clean=await exercise('fresh',fresh,session)
  // By default, clone this run's stopped disposable database.
  const input=process.env.RIFT_COPY_SOURCE||fresh
  const source=statSync(input).isDirectory()?resolve(input,'realm.sqlite'):resolve(input)
  const copied=mkdtempSync(join(scratch,'copy-')), file=join(copied,'realm.sqlite')
  phase='read-only SQLite backup'
  const db=new DatabaseSync(source,{readOnly:true})
  try{await backup(db,file)}finally{db.close()}
  // Assign a new disposable guest secret only to the cloned review profile.
  // No source credential is selected or passed to the child.
  phase='copied guest selection'
  const secret=randomBytes(32).toString('hex')
  const copiedId=inspect(file,db=>{
    const row=db.prepare('SELECT id FROM players WHERE profile IS NOT NULL AND NOT EXISTS (SELECT 1 FROM accounts WHERE player=players.id) ORDER BY id LIMIT 1').get()
    check(row,'no saved review guest')
    db.prepare('UPDATE players SET credential=? WHERE id=?').run(digest(secret),row.id)
    return row.id
  },false)
  const saved=await exercise('copy',copied,{cookie:'riftmarch_'+port+'='+secret},profiles(file),copiedId)
  same(saved.ids,clean.ids,'fresh and copied actor IDs differ')
  // Exercise a non-empty portal return even when the source guest is in town.
  // This change applies only to the disposable fresh profile while stopped.
  phase='fresh portal setup'
  const freshFile=join(fresh,'realm.sqlite')
  const gate=GATES.find(g=>g.kind==='entry'&&g.dungeon===0)
  const exit=GATES.find(g=>g.kind==='exit'&&g.dungeon===gate?.dungeon)
  check(gate&&exit,'no returnable rift')
  const landing=nearestGrid({},exit.toX,exit.toZ)
  check(validGateLanding(exit,landing)&&[landing.x,landing.z].every(v=>Math.abs(v%1)===.5),'invalid actor landing')
  inspect(freshFile,db=>{
    const profile=JSON.parse(db.prepare('SELECT profile FROM players WHERE id=?').get(clean.id).profile)
    const entry=nearestGrid(profile.hero,gate.toX,gate.toZ)
    check(validGateLanding(gate,entry),'invalid actor entry')
    Object.assign(profile.hero,entry,{returnGate:gate.id,upper:false})
    db.prepare('UPDATE players SET profile=? WHERE id=?').run(JSON.stringify(profile),clean.id)
  },false)
  // A restarted realm has no active party run. It returns the player to
  // the exterior tile and consumes the return gate before the first sync.
  const baseline=profiles(freshFile)
  const guest=baseline.find(r=>r.id===clean.id).profile
  same(guest.hero.returnGate,gate.id,'portal actor missing saved entry')
  delete guest.hero.returnGate
  const portal=await exercise('portal',fresh,session,baseline,clean.id,landing)
  same(portal.globalIds,clean.globalIds,'portal actor IDs changed')
  console.log('M08 scratch reconnect passed',mapRevision)
}catch(error){
  const message=error.message
  const safe=/^(missing |scratch |invalid actor|guest |fresh |controller |actor IDs|no |RIFT_COPY_SOURCE|stored |join snapshot|reconnected snapshot|player IDs|profile lost|portal actor|\/(?:join|sync) HTTP )/
  console.error('M08 reconnect failed',phase,safe.test(message)?message:(error.code||error.name))
  process.exitCode=1
}finally{
  try{await stop()}finally{rmSync(scratch,{recursive:true,force:true})}
}
