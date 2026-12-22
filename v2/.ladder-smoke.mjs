import {gridVersion,rulesVersion} from './grid-version.js'
import {INN} from './shop-sites.js'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,rmSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {setTimeout as delay} from 'node:timers/promises'
import {DatabaseSync} from 'node:sqlite'
import {statSync,writeFileSync} from 'node:fs'
import {join as pathJoin} from 'node:path'

const cwd=fileURLToPath(new URL('.',import.meta.url))
const folder=mkdtempSync(fileURLToPath(new URL('../test-realm-',import.meta.url)))
const port='43239', origin='http://127.0.0.1:'+port
let child
async function start(){
  child=spawn(process.execPath,['server.mjs'],{windowsHide:true,cwd,
    env:{...process.env,RIFTMARCH_PORT:port,RIFTMARCH_DATA:folder},stdio:['ignore','pipe','inherit']})
  const [line]=await once(child.stdout,'data',{signal:AbortSignal.timeout(8000)})
  assert.equal(String(line).trim(),'Riftmarch ready at '+origin)
}
async function stop(){
  if(!child||child.exitCode!==null||child.signalCode!==null)return
  const done=once(child,'exit')
  child.kill()
  await done
}
async function post(p,path,data,status=200){
  const res=await fetch(origin+path,{method:'POST',headers:{origin,'content-type':'application/json',cookie:p.cookie||'',connection:'close'},body:JSON.stringify({gridVersion,rulesVersion,...data})})
  assert.equal(res.status,status,path)
  if(path==='/join')p.cookie=res.headers.get('set-cookie').split(';')[0]
  return res.json()
}
async function join(p){
  const {controller,state}=await post(p,'/join',{})
  Object.assign(p,{controller,seq:0})
  return state
}
const sync=(p,...actions)=>post(p,'/sync',{controller:p.controller,seq:++p.seq,actions})
const peer=s=>s.rivals.find(r=>r.id==='p1')
async function kit(p){
  await sync(p,['target','rangedTrader'])
  for(let i=0;i<220;i++){
    await delay(150)
    const state=await sync(p)
    if(!state.events.some(e=>e.type==='shop'&&e.actorId==='rangedTrader'))continue
    const s=await sync(p,['claimKit'])
    if(s.kitClaimed){
      assert.equal(s.hero.equipped.weapon,'sword1')
      for(const id of Object.values(s.hero.equipped))assert(!s.hero.bag.includes(id))
      assert.equal(s.hero.bag.filter(x=>x==='arrow').length,20)
      return
    }
  }
  assert.fail('Shop unreachable')
}
function fields({hero,gold,xp,levels,skillXP,kitClaimed,stash,bankGold,market}){
  const {x,z,bag,equipped}=hero
  return {x,z,bag,equipped,gold,xp,levels,skillXP,kitClaimed,stash,bankGold,market}
}
try{
 await start()
 const a={},b={}
 const first=await join(a)
 await join(b)
 await sync(a,['move',1,0])
 await delay(1350)
 await sync(a,['move',0,0])
 await delay(700)
 const saved=await sync(a)
 assert(saved.hero.x>first.hero.x)
 await stop()
 await start()
 const next=await join(a)
 assert.deepEqual([next.hero.x,next.hero.z],[saved.hero.x,saved.hero.z])
 console.log('Position restored',next.hero.x,next.hero.z)
}finally{if(child.exitCode===null)await stop()}
