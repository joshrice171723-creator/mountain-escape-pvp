// Only the owner-started agent imports this transport. The desk never starts cloud work.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import cp from 'node:child_process'
import {gzipSync} from 'node:zlib'
import {createHash,randomUUID} from 'node:crypto'
import {runId} from './control.mjs'
import {createInterface} from 'node:readline'
import probe from './probe.cjs'

export const hash=b=>createHash('sha256').update(b).digest('hex')
export const read=f=>fs.readFileSync(f,'utf8')
export const git=(...args)=>execute('git',args)
export const repo='joshrice171723-creator/mountain-escape-pvp'
export const localFingerprint=()=>probe.fingerprint('../v2')
const tool=path.join(os.homedir(),'.codex/tools/MepCloud.ps1')
const prefix=()=>read('probe.cjs').split('if(require.main===module)')[0]
const host='e65e68413c84'
export const utilityHash=()=>hash(fs.readdirSync('.').filter(n=>/\.(?:cjs|mjs|ps1|json|js)$/.test(n)&&!['enable.json'].includes(n)&&!n.startsWith('qa-')).sort().map(n=>n+'\0'+hash(read(n))).join('\n'))
export function execute(cmd,args,opts={}){
 return cp.execFileSync(cmd,args,{encoding:'utf8',timeout:45000,windowsHide:true,maxBuffer:24*1024*1024,
   stdio:['ignore','pipe','pipe'],...opts}).trim()
}
export function preflight(commit){
 if(git('remote','get-url','origin')!=='https://github.com/'+repo+'.git'||git('branch','--show-current')!=='main'||
    execute('gh',['api','repos/'+repo,'--jq','.visibility'])!=='private')throw Error('PRIVATE_REPO')
 const head=git('rev-parse','HEAD')
 if(git('status','--porcelain')||(commit&&head!==commit)||git('ls-remote','origin','refs/heads/main').split(/\s/)[0]!==head)
   throw Error('SOURCE_CHANGED')
 return head
}
// Use only pinned SSH. Split unusually large generated scripts before the Windows
// command-line limit. The server checks every reassembled program before use.
function ssh(cmd,timeout){
 return execute('pwsh.exe',['-NoProfile','-File',tool,'-Command',
  'set -eu; cd /workspace/mep/v2; test "$(hostname)" = '+host+'; umask 077; '+cmd],{timeout})
}
function packedCommand(program,id,check,seconds){
 assert(runId.test(id))
 const zipped=gzipSync(program),payload=zipped.toString('base64')
 const remote='../game-lab/agent/'+id+'/transport'
 let blob='Buffer.from(\''+payload+'\',\'base64\')'
 if(payload.length>22000){
   const file=remote+'/'+randomUUID()+'.b64'
   for(let i=0;i<payload.length;i+=22000){
     check()
     ssh('mkdir -p '+remote+" && printf '%s' '"+payload.slice(i,i+22000)+"' >> "+file,35000)
   }
   blob="Buffer.from(require('node:fs').readFileSync('"+file+"','ascii'),'base64')"
 }
 const loader="const buf="+blob+";if(require('node:crypto').createHash('sha256').update(buf).digest('hex')!=='"+hash(zipped)+"')throw Error('transport');eval(require('node:zlib').gunzipSync(buf).toString())"
 check()
 return 'timeout -k 12 '+seconds+' node --input-type=commonjs -e "'+loader+'"'
}
function transport(program,id,check,seconds=90){
 const text=ssh(packedCommand(program,id,check,seconds),(seconds+60)*1000)
 check()
 return JSON.parse(text)
}
function identify(id){
 const info=run(id,'identify'), version=Number(fs.readFileSync(qaStage+'/Riftmarch.html','utf8').match(/<!-- private-release: (\d+) -->\s*$/)?.[1])
 const digest=file=>crypto.createHash('sha256').update(fs.readFileSync(qaStage+'/'+file)).digest('hex')
 const ready=['node_modules/playwright-core','node_modules/esbuild','/usr/bin/chromium',
   '/usr/bin/timeout','../game-lab/astra/drive.mjs','../graphics'].every(p=>fs.existsSync(p))
 console.log(JSON.stringify({...info,host:require('node:os').hostname(),rev:fs.readFileSync(qaStage+'/private-build.txt','utf8').trim(),
   version,ready,sha256:digest('Riftmarch.html'),soloSha256:digest('Solo.html'),css:crypto.createHash('sha256').update(fs.readFileSync('compass-vitals.css')).digest('hex')}))
}
export function baseline(id,check){
 const info=transport(prefix()+'\n;('+identify.toString()+')('+JSON.stringify(id)+')',id,check)
 if(!info.rev||!Number.isInteger(info.version)||info.version<1||info.host!==host||!info.ready)
   throw Error('HOST_TOOLS')
 const record=JSON.parse(read('releases/'+info.version+'.json'))
 if(['rev','hash','sha256','soloSha256'].some(k=>record[k]!==info[k]))throw Error('SOURCE_CHANGED')
 if(info.hash!==localFingerprint()||info.css!==hash(fs.readFileSync('../v2/compass-vitals.css')))throw Error('SOURCE_CHANGED')
 return info
}
export function assertBaseline(id,base,check){
 const now=baseline(id,check)
 if(now.hash!==base.hash||now.rev!==base.rev||now.version!==base.version)throw Error('SOURCE_CHANGED')
}
export function guardedProgram(code){
 return read('probe.cjs').split('function run(')[0]+'\n'+code
}
export function standardProgram(job,id,expected){
 return prefix()+'\nconsole.log(JSON.stringify(run(...'+JSON.stringify([id,job,expected])+')))'
}
export const generalJobs=[...probe.allowed,
 ...['solo','realm'].flatMap(mode=>['balanced','accurate','range','mage','switch'].map(style=>'hunt-'+mode+'-'+style+'-3167'))]

// All game code runs on the pinned host in a fresh process. The shared source is
// read-only during trials. Never forward Windows credentials or a real save file.
function worker(config,fingerprint) {
 const fs=require('node:fs'), cp=require('node:child_process'), path=require('node:path')
 const {id,job,code,expected,rev,seconds}=config
 const root=path.resolve('../game-lab/agent',id)
 const same=()=>fingerprint()===expected&&fs.readFileSync(qaStage+'/private-build.txt','utf8').trim()===rev
 const send=o=>console.log(JSON.stringify(o))
 if(!same())return send({error:'SOURCE_CHANGED'})
 fs.mkdirSync(root,{recursive:true,mode:0o700})
 if(fs.existsSync(root+'/STOP'))return send({error:'STOP_REQUESTED'})
 const env={PATH:process.env.PATH,HOME:process.env.HOME,LANG:'C.UTF-8',
   RIFTMARCH_DATA:path.join(root,job+'-data'),MEP_QA_DIR:root,MEP_QA_RUN:id}
 const args=['-k','10',String(seconds),'nice','-n','5',process.execPath,'--input-type=commonjs','-e',code]
 const child=cp.execFile('timeout',args,{env,encoding:'utf8',maxBuffer:18*1024*1024},(error,out,err)=>{
   clearInterval(timer)
   if(!same())return send({error:'SOURCE_CHANGED'})
   if(fs.existsSync(root+'/STOP'))return send({error:'STOP_REQUESTED'})
   if(error||err)fs.writeFileSync(path.join(root,job+'.log'),(err||'').slice(-12000),{mode:0o600})
   try{
     if(error)throw error
     const result=JSON.parse(out.trim())
     if(!result||typeof result!=='object'||Array.isArray(result)||result.job&&result.job!==job)throw Error('Invalid result')
     send({job,...result})
   }catch{
     send({job,status:'invalid',summary:error?.code===124?'The scenario reached its time limit.':'The scenario could not produce a valid record. Review the private host log.'})
   }
 })
 const timer=setInterval(()=>{if(fs.existsSync(root+'/STOP'))child.kill('SIGTERM')},800)
}
export async function runProgram(r,job,code,check,seconds=720){
 assert(/^[a-z0-9-]{1,80}$/.test(job)&&Buffer.byteLength(code)<124000)
 check()
 const config={id:r.id,job,expected:r.base.hash,rev:r.base.rev,code,seconds}
 const program=prefix()+'\n;('+worker.toString()+')('+JSON.stringify(config)+',fingerprint)'
 // A single in-flight job can finish after Stop. No new operations follow.
 const out=transport(program,r.id,check,seconds+45)
 if(out.error)throw Error(out.error)
 assert.equal(out.job,job)
 return out
}
// One isolated game stays alive between decisions. Only action IDs cross
// back to it. A lost controller cannot continue on its own.
function interactive(config){
 const {id,job,mode,code,expected,rev}=config
 const dir=require('node:path').resolve('../game-lab/agent',id,job)
 const guard=()=>fingerprint()===expected&&fs.readFileSync(qaStage+'/private-build.txt','utf8').trim()===rev
 if(!guard())throw Error('Changed')
 fs.mkdirSync(dir,{recursive:true,mode:0o700})
 const env={PATH:process.env.PATH,HOME:dir,LANG:'C.UTF-8',MAX_SPEED:'100',POLICY:'ammo',MEP_QA_DIR:dir,RIFTMARCH_DATA:dir+'/data'}
 const log=fs.openSync(dir+'/driver.log','w',0o600)
 const child=cp.spawn(process.execPath,['--input-type=module','-',mode,'balanced','3167','16',dir+'/journey.json'],
   {env,stdio:['pipe','inherit',log]})
 child.stdin.end(code)
 for(const signal of ['SIGTERM','SIGINT','SIGHUP'])process.once(signal,()=>child.kill())
 child.on('exit',code=>{if(code||!guard())process.exitCode=1})
}
export async function playCloud(r,job,mode,code,check,handle){
 assert(runId.test(r.id)&&['solo','realm'].includes(mode)&&job==='play-'+mode)
 const config={id:r.id,job,mode,code,expected:r.base.hash,rev:r.base.rev}
 const program=prefix()+'\n;('+interactive.toString()+')('+JSON.stringify(config)+')'
 const remote='set -eu; cd /workspace/mep/v2; test "$(hostname)" = '+host+'; umask 077; '
 const cmd=remote+packedCommand(program,r.id,check,1500)
 const dir='../game-lab/agent/'+r.id+'/'+job
 const child=cp.spawn('pwsh.exe',['-NoProfile','-File',tool,'-Command',cmd],{windowsHide:true,stdio:['ignore','pipe','ignore']})
 const ended=new Promise(resolve=>{child.once('close',c=>resolve(c));child.once('error',()=>resolve(-1))})
 let done=false,round=0
 const stop=()=>{if(done)return;done=true
   try{ssh('test -d '+dir+' && touch '+dir+'/STOP',22000)}catch{child.kill()}
 }
 const timer=setInterval(()=>{try{check()}catch{stop()}},750)
 try{
   for await(const line of createInterface({input:child.stdout,crlfDelay:Infinity})){
     check()
     assert(line.startsWith('PLAY ')&&line.length<60000)
     const event=JSON.parse(Buffer.from(line.slice(5),'base64').toString('utf8'))
     assert(event.round===round)
     if(event.finished){await handle(event);done=true;continue}
     assert(!done&&round<8)
     const actions=await handle(event)
     check()
     assert(Array.isArray(actions)&&actions.length>=1&&actions.length<=4&&actions.every(x=>/^[a-z0-9-]{1,64}$/.test(x)))
     const out=dir+'/decision-'+round++
     const data=Buffer.from(JSON.stringify(actions)).toString('base64')
     ssh("printf '%s' '"+data+"' | base64 -d > "+out+".tmp && mv "+out+".tmp "+out,35000)
   }
   check()
   assert(await ended===0&&done)
 }finally{
   clearInterval(timer)
   if(!done)stop()
 }
}
