// The server and launcher share a Node process. Only this process receives stop events.
import {spawn} from 'node:child_process'
import {existsSync,readFileSync} from 'node:fs'
import {join, isAbsolute} from 'node:path'
import {once} from 'node:events'
import {setImmediate, setTimeout as wait} from 'node:timers/promises'

const env=process.env
const edge=[env['ProgramFiles(x86)'],env.ProgramFiles,env.LOCALAPPDATA]
  .filter(Boolean).map(root=>join(root,'Microsoft','Edge','Application','msedge.exe')).find(existsSync)
if(!edge)throw Error('Install Microsoft Edge before starting Mountain Escape PvP.')
if(!env.LOCALAPPDATA||!isAbsolute(env.LOCALAPPDATA))throw Error('This Windows user has no local app data folder.')
const home=join(env.LOCALAPPDATA,'Mountain Escape PvP','Private')
const data=join(home,'Realm')
const second=process.argv[2]==='--player-two'
const profile=join(home,second?'Browser2':'Browser')
for(const name of ['test-player.txt','map-player.txt']){
  if(existsSync(join(data,name)))throw Error('This edition requires a clean player configuration.')
}
for(const key of Object.keys(env)){
  if(/^RIFT(MARCH)?_/i.test(key))delete env[key]
}
const port=43188
const origin='http://127.0.0.1:'+port
Object.assign(env,{
  RIFTMARCH_DATA:data,
  RIFTMARCH_PORT:String(port),
  RIFTMARCH_ADVENTURE:'on',
  RIFTMARCH_DEMO_SHOP:'off',
  RIFT_TEST_OUTPUT:join(import.meta.dirname,'stage')
})

function saveAndExit(){
  // The game's own SIGTERM handler flushes the world and closes SQLite synchronously.
  process.emit('SIGTERM')
}
async function checkHost(){
  const revision=readFileSync(join(env.RIFT_TEST_OUTPUT,'private-build.txt'),'utf8').trim()
  const signal=AbortSignal.timeout(6000)
  async function get(path){
    const res=await fetch(origin+path,{redirect:'error',signal})
    if(!res.ok)throw Error('Check failed')
    return res.json()
  }
  try{
    const health=await get('/health')
    const build=await get('/private-build')
    if(health.game!=='Riftmarch'||!revision||build.revision!==revision)throw Error('Wrong host')
  }catch{
    throw Error('No matching local host. Start Mountain Escape PvP.cmd from this folder and wait for the lobby.')
  }
}
async function play(){
  if(second)await checkHost()
  else {
    process.chdir(import.meta.dirname)
    await import('./server.mjs')
    // Let the loopback listener complete or raise EADDRINUSE before any request.
    await setImmediate()
  }
  const url=origin+'/adventure'
  const signal=AbortSignal.timeout(30000)
  let ready
  while(!ready){
    try{ready=await fetch(url,{redirect:'error',signal})}
    catch(error){
      if(second||error.cause?.code!=='ECONNREFUSED')throw error
      await wait(250)
    }
  }
  if(!ready.ok||!ready.headers.get('content-type')?.startsWith('text/html')){
    throw Error('Adventure is unavailable. Check that this package contains matching server and game versions.')
  }
  if(second){
    const page=readFileSync(join(env.RIFT_TEST_OUTPUT,'Riftmarch.html'))
    if(!page.equals(Buffer.from(await ready.arrayBuffer())))throw Error('The running Adventure client differs from this package.')
  }else await ready.body.cancel()
  const browser=spawn(edge,['--user-data-dir='+profile,'--no-first-run','--no-default-browser-check',
    '--disable-background-mode','--app='+url],{stdio:'ignore',detached:second})
  if(second){
    await once(browser,'spawn')
    browser.unref()
    return
  }
  process.once('SIGHUP',saveAndExit)
  console.log('Close the game window to save. If Edge stays open in the background, press Enter here to finish.')
  if(process.stdin.isTTY)process.stdin.once('data',saveAndExit)
  const [code]=await once(browser,'exit')
  if(code!==0)throw Error('Edge closed unexpectedly. Check the dedicated game browser profile.')
  saveAndExit()
}
try{
  await play()
}catch(error){
  console.error(error.message)
  if(process.listenerCount('SIGTERM')){
    // stop() exits with code zero, so wait here to keep launch errors visible.
    if(process.stdin.isTTY){
      console.log('Press Enter to close.')
      await once(process.stdin,'data')
    }
    saveAndExit()
  }
  process.exitCode=1
}
