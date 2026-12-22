// Private player workflow using only UI input. The temporary profile has no test rights.
// Watch for a human-readable action file so the player can select visible scenery.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {setTimeout as delay} from 'node:timers/promises'
import {readFileSync,mkdtempSync,mkdirSync,writeFileSync,rmSync,existsSync,watch,renameSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {DatabaseSync} from 'node:sqlite'
const [cwd,out]=process.argv.slice(2).map(x=>resolve(x))
mkdirSync(out,{recursive:true})
const data=mkdtempSync(join(tmpdir(),'v88-outing-')),port=43785
const env={...Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^RIFT(MARCH)?_/i.test(k))),
  RIFTMARCH_DATA:data,RIFTMARCH_PORT:String(port),RIFTMARCH_ADVENTURE:'on',RIFT_TEST_OUTPUT:join(cwd,'stage')}
const origin='http://127.0.0.1:'+port
const proc=spawn(process.execPath,['server.mjs'],{cwd,env,stdio:['ignore','pipe','inherit']})
const revision=readFileSync(join(cwd,'stage','private-build.txt'),'utf8').trim()
const exit=once(proc,'exit')
let browser,p,step=0,done=false
const errors=[],played=[]
const log=(...args)=>console.log(new Date().toISOString().slice(11,19),...args)
const cue=join(out,'input.json')
function action(){
 const read=()=>{
   const dest=join(out,'step-'+(++step)+'.json')
   renameSync(cue,dest)
   return JSON.parse(readFileSync(dest,'utf8'))
 }
 if(existsSync(cue))return read()
 return new Promise((resolve,reject)=>{
   const w=watch(out,(event,file)=>{if(file==='input.json'&&existsSync(cue)){w.close();clearTimeout(end);resolve(read())}})
   const end=setTimeout(()=>{w.close();reject(Error('No more steps'))},720000)
 })
}
async function shot(id){
 assert(/^[a-zA-Z0-9-]+$/.test(id))
 await p.screenshot({path:join(out,id+'.jpg'),quality:93,timeout:90000})
 const visible=await p.locator('body').innerText()
 log(id,visible.replaceAll('\n',' ').slice(-230))
 writeFileSync(join(out,id+'.txt'),visible)
}
async function press(selector){
 const el=p.locator(selector).first()
 await el.waitFor({state:'visible',timeout:70000})
 await el.click({timeout:70000})
}
async function act(seq){
 for(const [op,value,extra] of seq){
   log(op,value??'')
   if(op==='shot')await shot(value)
   else if(op==='press')await press(value)
   else if(op==='right')await p.mouse.click(value,extra,{button:'right'})
   else if(op==='untilText')await p.getByText(value,{exact:false}).first().waitFor({state:'visible',timeout:90000})
   else if(op==='read')log('Visible',String(await p.locator(value).first().innerText({timeout:5000})).slice(0,280))
   else if(op==='button')await p.getByRole('button',{name:new RegExp(value,'i')}).first().click({timeout:45000})
   else if(op==='wait')await delay(Math.min(value,60000))
   else if(op==='key')await p.keyboard.press(value)
   else if(op==='click')await p.mouse.click(value,extra)
   else if(op==='hold'){await p.keyboard.down(value);await delay(extra);await p.keyboard.up(value)}
   else if(op==='wheel')await p.mouse.wheel(0,value)
   else if(op==='resize')await p.setViewportSize({width:value,height:extra})
   else if(op==='until')await p.locator(value).first().waitFor({state:'visible',timeout:70000})
   else if(op==='reload'){
     await p.reload({waitUntil:'domcontentloaded'})
     await ready()
   }
   else if(op==='done'){done=true;return}
   else throw Error(op)
   played.push([op,value,extra])
 }
}
async function ready(){
 await p.locator('#world canvas').waitFor({state:'attached'})
 await p.locator('.adventure-loading').waitFor({state:'detached'})
 assert.equal(await p.evaluate(()=>!!window.testGame),false)
}
try{
 await once(proc.stdout,'data',{signal:AbortSignal.timeout(20000)})
 browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
 p=await browser.newPage({viewport:{width:1250,height:760}})
 p.setDefaultTimeout(200000)
 p.on('pageerror',e=>{log('error',e.message.slice(0,160));errors.push(e.message)})
 await p.goto(origin+'/adventure')
 await p.getByText('Play solo',{exact:true}).click()
 await p.getByLabel('Character name').fill('Juniper')
 await p.getByLabel('World name').fill('Amber Valley')
 await p.getByRole('button',{name:'Enter world'}).click()
 await p.waitForURL('**/adventure/play')
 await ready()
 log('Play started',revision)
 let seq=[['press','[data-utility=guide]'],['shot','guide'],['press','[data-action=outing][data-value=shop]'],
  ['until','[data-action=kit]'],['shot','supplies'],['press','[data-action=kit]'],['wait',1700],
  ['press','[data-action=close]:visible'],['shot','kit'],['press','[data-utility=guide]'],['press','[data-action=outing][data-value=iron]'],['wait',25500],['shot','iron']]
 while(!done){
  try{await act(seq)}catch(e){log('Input error',String(e).slice(0,263));await shot('issue-'+step)}
  if(!done){log('Ready for input');seq=await action()}
 }
}finally{
 await browser?.close()
 if(proc.exitCode===null)proc.kill('SIGTERM')
 await exit
 if(existsSync(join(data,'adventure','travelers.sqlite'))){
  const db=new DatabaseSync(join(data,'adventure','travelers.sqlite'),{readOnly:true})
  const row=db.prepare('SELECT profile FROM travelers WHERE id=1').get()
  db.close()
  const s=JSON.parse(row?.profile||'{}'),h=s.hero||{}
  const record={revision,steps:played,errors,earned:{kit:s.kitClaimed,x:h.x,z:h.z,gear:h.equipped,mineXP:s.mineXP,smithXP:s.smithXP,pick:s.pick,bag:h.bag,stash:s.stash,bankGold:s.bankGold}}
  writeFileSync(join(out,'result.json'),JSON.stringify(record,null,2))
  log('Final save',record.earned)
 }
 rmSync(data,{recursive:true,force:true})
}
assert.deepEqual(errors,[])
