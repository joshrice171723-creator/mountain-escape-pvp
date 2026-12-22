import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join as pathJoin} from 'node:path'

const cwd=fileURLToPath(new URL('.',import.meta.url))
const folder=mkdtempSync(fileURLToPath(new URL('../test-realm-',import.meta.url)))
const port='43657', origin='http://127.0.0.1:'+port
let child
async function start(){
  child=spawn(process.execPath,['server.mjs'],{windowsHide:true,cwd,
    env:{...process.env,RIFTMARCH_PORT:port,RIFTMARCH_DATA:folder},stdio:['ignore','pipe','inherit']})
  const [line]=await once(child.stdout,'data',{signal:AbortSignal.timeout(45000)})
  assert.equal(String(line).trim(),'Riftmarch ready at '+origin)
}
async function stop(){
  if(!child||child.exitCode!==null||child.signalCode!==null)return
  const done=once(child,'exit')
  child.kill()
  await done
}
async function post(p,path,data,status=200){
  const res=await fetch(origin+path,{method:'POST',headers:{origin,'content-type':'application/json',cookie:p.cookie||'',connection:'close'},body:JSON.stringify(data)})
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

try{
  writeFileSync(pathJoin(folder,'test-player.txt'),'p1')
  await start()
  const a={},b={}
  const original=await join(a),guest=await join(b)
  assert(original.testImmortal&&!guest.testImmortal)
  const axe=['testItem','equipHatchet','hatchet1']
  const denied=await sync(b,axe,['testItem','skillTool','pick','mithril'])
  assert.deepEqual(denied.hero.equipped,guest.hero.equipped)
  assert.deepEqual(denied.hero.bag,guest.hero.bag)
  const first=await sync(a,axe,axe)
  assert.equal(first.hero.equipped.weapon,'hatchet1')
  assert.equal(first.woodland.axe,'Iron hatchet')
  assert(!first.hero.bag.includes('hatchet1'))
  const second=await sync(a,['testItem','hatchet2',1],['testLevels',true],['testItem','equipHatchet','hatchet2'],axe)
  assert.equal(second.hero.equipped.weapon,'hatchet1')
  assert.equal(second.hero.bag.filter(x=>x==='hatchet2').length,1)
  assert(!second.hero.bag.includes('hatchet1'))
  const s=await sync(a,['testItem','ironOre',1],['testItem','grilledFish1',1],['testItem','skillTool','pick','mithril'],['testItem','skillTool','rod','reed'],['testItem','skillTool','bait','worm'])
  assert.equal(s.mining.pick,'basic')
  assert(s.hero.bag.includes('ironOre')&&s.hero.bag.includes('grilledFish1'))
  assert.equal(s.hero.bag.length,second.hero.bag.length+2)
  console.log('Owner equipment, levels, duplicate protection, guest denial, raw, food and tool commands passed.')
}finally{
  await stop()
  rmSync(folder,{recursive:true,force:true})
}
