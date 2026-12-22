import fs from 'node:fs'
import {sourceInfo,labelRun,labelMath} from './versions.mjs'
import probe from './probe.cjs'
import {savedMath,mathIndex,computeMath} from './math.mjs'
import {createServer} from 'node:http'
import {randomUUID} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {execFileSync,spawn} from 'node:child_process'
import {balance,begin,blockedReason,currentSession,finish,readSettings,runId,stop,writeRecord,validSelection,selection,readBrief,suites,personas,deskVersion} from './control.mjs'

import {defaultModel,models,validModel} from './models.mjs'
import {listIssues,updateIssue,retestPlan} from './issues.mjs'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
delete process.env.OPENAI_API_KEY
const host='127.0.0.1', port=48763, origin='http://'+host+':'+port, token=randomUUID()
const read=f=>fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''), json=f=>JSON.parse(read(f))
fs.mkdirSync('local',{recursive:true})
const base={
  catalog:json('dungeon-catalog.json'), prior:json('history/blackpine-tactics.json'), charges:json('history/charges.json'), party:json('history/blackpine.json'), systems:json('history/systems.json'),
  extra:Object.fromEntries(fs.readdirSync('history').filter(f=>/\.md$|^(trials|followup|mechanics)\.json$/.test(f))
    .map(f=>[f,f.endsWith('json')?json('history/'+f):read('history/'+f)]))
}
let calculating=false,mathCache,mathTime
function calculations(){
 const stamp=fs.existsSync('local/calculations.json.gz')?fs.statSync('local/calculations.json.gz').mtimeMs:0
 if(mathTime!==stamp){
   mathCache=savedMath()
   mathTime=stamp
 }
 return mathCache
}
const assets=new Map([['/math-view.js',['math-view.js','text/javascript']],['/dungeon-plan.js',['dungeon-plan.cjs','text/javascript']],['/custom-dungeon.js',['custom-dungeon.js','text/javascript']],['/',['index.html','text/html']],['/dash.js',['dash.js','text/javascript']],['/dungeons.js',['dungeons.js','text/javascript']],['/maps.css',['maps.css','text/css']],['/desk.css',['desk.css','text/css']],['/crest.svg',['crest.svg','image/svg+xml']],['/ridge.svg',['ridge.svg','image/svg+xml']]])
let startKey=randomUUID()
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',windowsHide:true,timeout:10000}).trim()
const keyPresent=process.env.MEP_KEY_PRESENT==='yes'
const source=git('rev-parse','HEAD')
const commit=source.slice(0,8)
const target=sourceInfo(probe.fingerprint('../v2'))
let lastCheck=0,dirty=true
function localBlock(refresh){
  if(!keyPresent)return 'Set the Windows user API key, then reopen the desktop launcher.'
  if(refresh||Date.now()-lastCheck>30000){
    dirty=git('rev-parse','HEAD')!==source||git('branch','--show-current')!=='main'||!!git('status','--porcelain')
    lastCheck=Date.now()
  }
  return dirty?'The private copy changed. Finish the sync and restart the desk.':''
}
function state(refresh=false){
  const account=balance(), active=currentSession(), settings=readSettings()
  const runs=fs.readdirSync('local').filter(f=>/^qa-\d{13}\.json$/.test(f)).sort().reverse().map(f=>labelRun(json('local/'+f)))
  const issues=listIssues().map(issue=>({...issue,version:runs.find(r=>r.id===issue.runId)?.target.label||'Source unknown'}))
  return {...base,token,startKey,...account,active,paused:!active,runs,commit,source,target,deskVersion,keyPresent,model:defaultModel,models,suites,personas,issues,
    defaultCents:settings.runLimitCents,defaultSuite:settings.defaultSuite,defaultPersona:settings.defaultPersona,effort:settings.reasoning,
    blocked:active?'':blockedReason(account)||localBlock(refresh)}
}
function launch(id){
  const cleanup=()=>{
    if(currentSession()?.id!==id)return
    const file='local/'+id+'.json'
    const run=fs.existsSync(file)?json(file):{id,results:[],limitCents:currentSession().limitCents}
    if(!fs.existsSync('session.lock')){
      if(!run.endedAt)writeRecord(file,{...run,status:'Could not start',error:'Windows could not launch QA. Check the local setup.'})
      finish(id)
    }
  }
  try{
    const child=spawn('powershell.exe',['-NoProfile','-NonInteractive','-File','Run.ps1','-Ticket',id],{windowsHide:true,stdio:'ignore'})
    child.once('error',cleanup)
    child.once('close',cleanup)
  }catch(e){cleanup();throw e}
}
createServer(async(req,res)=>{
  const end=(s,code=200,type='text/plain')=>{
    res.writeHead(code,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',
      'Content-Security-Policy':"default-src 'self'; img-src 'self' data:; script-src 'self'; style-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"})
    res.end(s)
  }
  try{
    if(req.headers.host!==host+':'+port)return end('Local access only',403)
    const u=req.url
    if(req.method==='GET'){
      if(u==='/math')return end(JSON.stringify(labelMath(mathIndex(calculations()))),200,'application/json')
      if(/^\/math\/[a-z0-9-]+$/.test(u)){
        const record=calculations(),t=record?.tables.find(t=>t.id===u.slice(6))
        return t?end(JSON.stringify({generatedAt:record.generatedAt,rows:t.rows}),200,'application/json'):end('Unavailable',404)
      }
      if(u==='/state')return end(JSON.stringify(state()),200,'application/json')
      if(/^\/shots\/qa-\d{13}-[a-z0-9-]{1,42}\.jpg$/.test(u)&&fs.existsSync(u.slice(7)))
        return end(fs.readFileSync(u.slice(7)),200,'image/jpeg')
      const match=u.match(/^\/attempts\/(qa-\d{13})(?:\/(solo|dungeons))?(?:\/(\d{1,5}))?$/)
      if(match){
        const [,id,part,seq]=match, root='local/'+id+'/'+(part?part+'/':'')
        if(!seq){
          const list=fs.existsSync(root+'index.jsonl')?read(root+'index.jsonl').split('\n').filter(Boolean).map(JSON.parse):[]
          return end(JSON.stringify(list),200,'application/json')
        }
        const file=root+seq+'.json.gz'
        if(!fs.existsSync(file))return end('Map not found',404)
        res.writeHead(200,{'Content-Type':'application/json','Content-Encoding':'gzip','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})
        fs.createReadStream(file).on('error',()=>res.destroy()).pipe(res)
        return
      }
      if(assets.has(u)){const [file,mime]=assets.get(u);return end(read(file),200,mime)}
      if(/^\/history\/v92-[a-z-]+\.jpg$/.test(u)&&fs.existsSync(u.slice(1)))return end(fs.readFileSync(u.slice(1)),200,'image/jpeg')
    }
    if(req.method!=='POST'||!['/start','/stop','/issue','/math'].includes(u))return end('Not found',404)
    if(req.headers.origin!==origin||req.headers['x-review']!==token||req.headers['content-type']!=='application/json')return end('Reload this window and try again.',403)
    req.setEncoding('utf8')
    let input=''
    for await(const c of req){input+=c;if(input.length>250000)return end('Request too large',413)}
    let body
    try{body=JSON.parse(input)}catch{return end('Invalid request.',400)}
    if(!body||typeof body!=='object')return end('Invalid request.',400)
    if(u==='/stop'){
      if(!stop(body.id))return end('That run already ended.',409)
      return end('Stop requested. The current step may finish.')
    }
    const s=state(true)
    if(u==='/math'){
      if(s.active||calculating||body.source!==source||git('rev-parse','HEAD')!==source||git('status','--porcelain'))return end('Wait for the desk to be idle and the private source to be in sync.',409)
      calculating=true
      try{
        const results=await computeMath()
        mathTime=undefined
        return end(JSON.stringify(labelMath(mathIndex(results))),200,'application/json')
      }catch{return end('Could not verify matching source and calculations on the pinned game host. Previous results are unchanged.',503)}
      finally{calculating=false}
    }
    if(u==='/issue'){
      if(s.active)return end('Wait for the current run to finish before updating an issue.',409)
      try{updateIssue(body.id,body.status,body.note);return end('Issue saved.')}
      catch{return end('That issue update is unavailable. Check the current status.',409)}
    }
    if(calculating)return end('Wait for the calculations to finish.',409)
    if(body.startKey!==startKey||body.confirmed!==true||body.source!==s.source||s.active||s.blocked)return end(s.blocked||'This request has expired. Refresh the desk.',409)
    if(!Number.isInteger(body.limitCents)||body.limitCents<1||body.limitCents>s.availableCents)return end('Enter a valid amount within the remaining allowance.',400)
    if(!validSelection(body.suite,body.persona,body.retestId)||!validModel(body.model,body.effort))return end('Choose a valid plan, model and thinking level.',400)
    if(body.suite==='retest'){
      try{if(retestPlan(body.retestId).persona!==body.persona)throw Error()}
      catch{return end('The fixed issue must have matching saved evidence and a player profile.',409)}
    }
    let plan,instructions
    try{instructions=readBrief(body.instructions);if(body.suite==='brief'&&!instructions)throw Error('Paste your QA instructions.');plan=selection(body.suite,body.dungeonPlan)}catch(error){return end(error.message,400)}
    const id=begin(body.limitCents,body.suite,body.model,body.effort,s.source,body.persona,body.retestId,plan,instructions)
    startKey=randomUUID()
    launch(id)
    end(id,202)
  }catch{end('The desk could not read or update the local record. Refresh before trying again.',500)}
}).listen(port,host,()=>console.log(origin))
