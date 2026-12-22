import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import crypto from 'node:crypto'
import {gzipSync} from 'node:zlib'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import assert from 'node:assert/strict'
import collect from './dungeon-host.cjs'
import {runId} from './control.mjs'
import DungeonPlan from './dungeon-plan.cjs'

const helper=path.join(os.homedir(),'.codex/tools/MepCloud.ps1')
const runRemote=cmd=>spawn('pwsh.exe',['-NoProfile','-File',helper,'-Command','cd /workspace/mep/v2 && '+cmd],
  {windowsHide:true,stdio:['ignore','pipe','ignore']})
const read=file=>fs.readFileSync(new URL(file,import.meta.url),'utf8')
const styles=['melee','ranged','magic','hybrid']
const tactics=['charge','cover','dodge']
const sizes=[1,3,5]
export function catalog(){
  const plan=JSON.parse(read('dungeon-catalog.json'))
  assert.deepEqual(plan.map(d=>d.dungeon).sort(),[0,1,2,3,4,5,6,7,8])
  for(const d of plan){
    assert(Number.isInteger(d.level)&&d.level>0&&d.level<=99&&d.bosses.length&&d.mobs.length)
    assert.equal(new Set(d.bosses.map(b=>b.id)).size,d.bosses.length)
    assert.equal(d.objective,d.dungeon===7?'Ledger cache':undefined)
    assert(d.bosses.every(b=>!!b.optional===(d.dungeon===7)))
  }
  return plan
}
// Only send the original inputs. Never copy outcomes, commands or inventory
// from an archived row into the next process.
function selectedCase(id,plan,suite,row){
  if(row===undefined)return
  assert(row&&row.suite===suite&&row.runId!==id,'Choose a saved attempt from a different run')
  const {dungeon,size,tactic,seed,style,level,seq}=row
  assert(Number.isInteger(size)&&size>=1&&size<=5)
  const startingLevels=row.startingLevels??Array(size).fill(level)
  assert(startingLevels.length===size&&startingLevels[0]===level)
  const d=plan.find(x=>x.dungeon===dungeon)
  assert(d&&d.name===row.name&&d.level===row.entryLevel,'The dungeon or entry requirement changed')
  assert(Number.isSafeInteger(seq)&&seq>=0)
  if(suite==='solo'){
    assert(size===1&&tactic==='dodge'&&seed===1&&styles.includes(style))
    assert(Number.isInteger(level)&&level>=d.level&&level<=99)
  }else{
    assert(style===null)
    DungeonPlan.normalize({dungeon,levels:startingLevels,tactics:[tactic],attempts:seed},plan)
  }
  return {dungeon,size,tactic,seed,style,level,startingLevels,sourceSeq:seq}
}
export function packCommand(id,expected,plan,suite='dungeons',part,rev,row,custom){
  assert(runId.test(id)&&/^[a-f0-9]{64}$/.test(expected))
  assert(typeof rev==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(rev),'Missing private revision')
  assert(['dungeons','solo'].includes(suite))
  assert.deepEqual(plan,catalog())
  assert(part===undefined||part===suite)
  const replay=selectedCase(id,plan,suite,row)
  if(custom!=null){
    assert(suite==='dungeons'&&!replay)
    custom=DungeonPlan.normalize(custom,plan)
  }
  const config={id,expected,rev,catalog:plan,driver:read('dungeon-driver.mjs'),suite,styles,part,replay,custom}
  const prefix=read('probe.cjs').split('function run(')[0]
  const program=prefix+'\n;('+collect.toString()+')('+JSON.stringify(config)+',fingerprint,'+DungeonPlan.normalize.toString()+').catch(()=>process.exitCode=1)'
  const payload=gzipSync(program).toString('base64')
  assert(payload.length<28000,'The remote command is too long')
  return 'node --input-type=commonjs -e "eval(require(\'node:zlib\').gunzipSync(Buffer.from(\''+payload+'\',\'base64\')).toString())"'
}

// Validate independently before indexing. Never infer success across a missing
// level, a repeated attempt, or an invalid trial. Retain other chains' evidence.
function progress(r){
  const search=r.suite==='solo',seen=new Set(),next=new Map()
  const plan=new Map(r.catalog.map(d=>[d.dungeon,d]))
  const replay=selectedCase(r.id,r.catalog,r.suite,r.case)
  if(replay)assert.equal(r.total,1,'A targeted retest runs only one attempt')
  else if(r.custom)assert.equal(r.total,DungeonPlan.total(r.custom))
  else if(search){
    for(const d of r.catalog)for(const style of styles)next.set(d.dungeon+'/'+style,d.level)
    Object.assign(r,{searches:0,blocked:0,maxTotal:[...next.values()].reduce((sum,n)=>sum+100-n,0)})
    assert.equal(r.total,r.maxTotal)
  }else assert.equal(r.total,plan.size*sizes.length*tactics.length*16)
  return t=>{
    const d=plan.get(t.dungeon)
    assert(t.suite===r.suite&&t.entryLevel===d.level&&t.name===d.name)
    assert(['clear','wipe','stall','invalid'].includes(t.status))
    assert.equal(t.runId,r.id)
    if(replay){
      assert(t.retest===true&&t.seq===0&&!t.searchEnd&&t.bosses.every(b=>!b.firstKill))
      for(const [key,value] of Object.entries(replay))assert.deepEqual(t[key],value,'Retest input mismatch')
    }else if(search){
      const key=t.dungeon+'/'+t.style
      assert(t.size===1&&t.tactic==='dodge'&&t.seed===1&&next.has(key)&&next.get(key)===t.level)
      const end=t.status==='invalid'?'blocked':t.status==='clear'?'clear':t.level===99?'ceiling':undefined
      assert.equal(t.searchEnd,end)
      if(end){
        next.delete(key)
        r.searches++
        if(end==='blocked')r.blocked++
        r.total-=99-t.level
      }else next.set(key,t.level+1)
    }else{
      const key=[t.dungeon,t.size,t.tactic,t.seed].join('/')
      if(r.custom){
        const p=r.custom
        assert(d.dungeon===p.dungeon&&t.size===p.levels.length&&t.level===p.levels[0]&&t.style===null)
        assert.deepEqual(t.startingLevels,p.levels)
        assert(p.tactics.includes(t.tactic))
      }else{
        assert(t.level===d.level&&sizes.includes(t.size)&&tactics.includes(t.tactic))
        assert(t.startingLevels.length===t.size&&t.startingLevels.every(n=>n===d.level))
      }
      assert(Number.isInteger(t.seed)&&t.seed>=1&&t.seed<=(r.custom?.attempts??16)&&!seen.has(key))
      seen.add(key)
    }
  }
}
export async function collectTrials(r,check,save){
  const id=r.id,dir='local/'+id+(r.part?'/'+r.part:'')
  const command=packCommand(id,r.base.hash,r.catalog,r.suite,r.part,r.base.rev,r.case,r.custom)
  const accept=progress(r)
  check()
  fs.mkdirSync(dir,{mode:0o700,recursive:true})
  assert(!fs.existsSync(dir+'/index.jsonl'),'Cannot overwrite a previous run')
  const child=runRemote(command)
  const ended=new Promise(resolve=>{
    child.once('close',code=>resolve(code))
    child.once('error',()=>resolve(-1))
  })
  let requested=false,acked=false,parts=[],size=0
  const cancel=()=>{
    if(requested)return
    requested=true
    const stopper=runRemote('test "$(hostname)" = e65e68413c84 && mkdir -p ../game-lab/agent/'+id+' && touch ../game-lab/agent/'+id+'/STOP')
    stopper.once('error',()=>child.kill())
    stopper.once('close',code=>{if(code!==0)child.kill()})
  }
  const poll=setInterval(()=>{try{check()}catch{cancel()}},400)
  const rows=[]
  try{
    for await(const line of createInterface({input:child.stdout,crlfDelay:Infinity})){
      if(requested)continue
      if(line.startsWith('NEXT ')){
        check()
        const x=JSON.parse(line.slice(5))
        r.current=x.name+' · '+(x.style?x.style+' · Level '+x.level:(r.custom?DungeonPlan.levels(r.custom):x.size===1?'Solo':x.size+' players')+' · '+DungeonPlan.names[x.tactic]+' · Attempt '+x.seed+' of '+(r.custom?.attempts??16))
        save()
      }else if(line.startsWith('DATA ')){
        size+=line.length-5
        assert(size<144*1024*1024)
        parts.push(line.slice(5))
      }else if(line.startsWith('SAVE ')){
        check()
        const [,digest,record]=line.split(' ')
        const packet=Buffer.from(parts.join(''),'base64')
        assert.equal(crypto.createHash('sha256').update(packet).update(record).digest('hex'),digest)
        const t=JSON.parse(Buffer.from(record,'base64').toString('utf8'))
        assert(t.seq===rows.length&&t.seq<r.total&&parts.length>0)
        parts=[];size=0
        accept(t)
        fs.writeFileSync(dir+'/'+t.seq+'.json.gz',packet,{flag:'wx',flush:true})
        fs.appendFileSync(dir+'/index.jsonl',JSON.stringify(t)+'\n',{flush:true})
        rows.push(t)
        r.completed=rows.length
        if(t.status==='invalid')r.invalid++
        save()
      }else if(line==='COMPLETE '+rows.length)acked=true
      else if(line.trim())throw Error('Unexpected cloud response')
    }
    const code=await ended
    check()
    assert(!requested&&code===0&&acked&&rows.length===r.total&&parts.length===0,'Incomplete run')
    if(r.suite==='solo'&&!r.case)assert.equal(r.searches,r.catalog.length*styles.length,'Missing solo search')
    return rows
  }finally{
    clearInterval(poll)
    delete r.current
    if(!acked&&child.exitCode===null&&!child.signalCode)cancel()
  }
}

const counts=(rows,status)=>rows.filter(t=>t.status===status).length
const sum=values=>values.reduce((n,x)=>n+x,0)
const bossLabel=b=>b.name.replace(/^M\d+ /,'')+' '+b.level+(b.optional?' optional':'')
function references(rows){
  const first=new Map()
  for(const t of rows)if(!first.has(t.status))first.set(t.status,t.seq)
  return [...first].map(([status,seq])=>status[0]+seq).join(' ')
}
function singleLine(t){
  const result=['Single retest only. No minimum level or reliability estimate.',
    t.suite+' row '+t.seq+' repeats original row '+t.sourceSeq,
    t.name+' start '+(t.startingLevels?.join('/')??t.level)+' party '+t.size+' '+(t.style||'')+' '+t.tactic+' seed '+t.seed,
    'Outcome '+t.status]
  if(t.status!=='invalid'){
    result.push('end levels '+t.levels.join('/'),'meals '+t.food,'survivors '+t.survivors)
    if(t.cache)result.push('Ledger cache opened')
    for(const b of t.bosses)result.push(bossLabel(b)+' '+(b.killed?'killed at '+b.killLevels.join('/'):b.reached?'reached':'never reached'))
  }
  return result.join(' | ')
}
function soloLine(rows,d,style){
  const trials=[]
  for(const t of rows){
    if(t.dungeon!==d.dungeon||t.style!==style)continue
    if(t.level!==d.level+trials.length)break
    trials.push(t)
    if(t.status==='invalid'||t.status==='clear'||t.level===99)break
  }
  const valid=trials.filter(t=>t.status!=='invalid')
  const end=trials.at(-1)
  const outcome=end?.status==='invalid'?'invalid at '+end.level:end?.status==='clear'?
    'first clear '+end.level+'/'+end.levels[0]:end?.level===99?'No successful solo clear through 99':'unfinished'
  const bosses=d.bosses.map(b=>{
    const hit=valid.find(t=>t.bosses.some(x=>x.id===b.id&&x.firstKill))
    if(!hit)return valid.some(t=>t.bosses.some(x=>x.id===b.id&&x.reached))?'no kill':
      !valid.length?'no evidence':b.optional?'optional, not targeted':'never reached'
    const x=hit.bosses.find(x=>x.id===b.id)
    return hit.level+'/'+x.killLevels[0]+' food '+x.killFood[0]+' row '+hit.seq
  })
  return [style,outcome,counts(valid,'wipe')+' wipes',counts(valid,'stall')+' stalls',...bosses,references(trials)].join(', ')
}
// Keep prompts compact. Full gear, supplies and map frames stay in local archives.
export function comparison(rows,plan,suite='dungeons',custom){
  if(rows.some(t=>t.retest)){
    assert.equal(rows.length,1,'Keep single retests separate from the original measurements')
    return singleLine(rows[0])
  }
  const search=suite==='solo', attempts=custom?.attempts??16
  const lines=[search?
    'Solo. One attempt per ascending level with cover and dodges. First observed clear and first boss kills use starting/actual combat level. Invalid blocks that search. No reliability estimate.':
    (custom?'Custom. '+DungeonPlan.describe(custom,plan):'Entry.')+' Columns: size,tactic,valid/'+attempts+',invalid,clears,wipes,stalls,meals used,survivors,safe shots,dodges,then reached/killed per boss. Totals exclude invalid. Stalls count as starts. Zero reached means never reached only when valid > 0.']
  lines.push('Final field cites the first '+suite+' row (seq) for each outcome. c clear, w wipe, s stall, i invalid.')
  for(const d of plan){
    if(custom&&custom.dungeon!==d.dungeon)continue
    lines.push(d.name+' entry '+d.level+' recommended '+d.recommended+(d.objective?' goal '+d.objective:'')+' | '+
      d.bosses.map((b,i)=>'#'+(i+1)+' of '+d.bosses.length+' '+bossLabel(b)).join(' / ')+
      ' | roster '+d.mobs.map(m=>m.name+' '+m.level+(m.wave?' ('+m.wave+')':'')).join(', '))
    if(search){
      for(const style of styles)lines.push(soloLine(rows,d,style))
      continue
    }
    for(const size of custom?[custom.levels.length]:sizes)for(const tactic of custom?.tactics??tactics){
      const group=rows.filter(x=>x.dungeon===d.dungeon&&x.size===size&&x.tactic===tactic)
      const valid=group.filter(x=>x.status!=='invalid')
      lines.push([size,tactic,valid.length+'/'+attempts,counts(group,'invalid'),...['clear','wipe','stall'].map(k=>counts(valid,k)),
        ...['food','survivors','safeShots','dodges'].map(k=>sum(valid.map(t=>t[k]))),
        ...d.bosses.map(b=>{
          const n=field=>valid.filter(t=>t.bosses.find(x=>x.id===b.id)[field]).length
          return n('reached')+'/'+n('killed')
        }),references(group)].join(','))
      if(custom&&valid.length){
        lines.push('Starting levels '+custom.levels.join('/')+', total meals remaining '+sum(valid.flatMap(t=>t.foodLeft))+', furthest observed levels '+custom.levels.map((_,i)=>Math.max(...valid.map(t=>t.levels[i]))).join('/'))
      }
    }
  }
  return lines.join('\n')
}
