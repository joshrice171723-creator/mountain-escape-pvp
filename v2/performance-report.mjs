import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'

// node performance-report.mjs ../owner50/running-fps.ndjson http://127.0.0.1:43127
// The stamp comes from the running server, never the last client to report.
export async function servedStamp(origin){
  const url=new URL(origin)
  if(url.protocol!=='http:'||!['127.0.0.1','localhost'].includes(url.hostname))throw Error('Use the private loopback realm')
  const get=path=>fetch(new URL(path,url),{redirect:'error',signal:AbortSignal.timeout(10000)})
  const response=await get('/private-build')
  let revision
  if(response.ok)revision=(await response.json()).revision
  else if(response.status===404){
    const page=await get('/play')
    if(page.ok)revision=(await page.text()).match(/"([a-f0-9-]{36})"\.slice\(0,8\)/)?.[1]
  }
  if(!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(revision))throw Error('Cannot verify the active client revision')
  return revision.slice(0,8)
}
function category(r){
  if(r.hidden)return 'hidden'
  if(r.throttled||r.resumed||r.stallResume)return 'throttledOrResumed'
  if(r.startup||r.stallFirstFrame)return 'startup'
  if(r.startup==null||r.resumed==null)return 'unknownLifecycle'
  if(r.combatPct>0)return 'fight'
  if(r.movePct>=50||r.runSeconds>0&&r.runSeconds>=r.seconds/2)return 'steadyMovement'
  if(r.movePct>0||r.moveFps>0||r.runSeconds>0)return 'partialMovement'
  return 'idle'
}
function summary(rows){
  const sum=key=>rows.reduce((n,r)=>n+(r[key]||0),0)
  const stats=key=>{
    const a=rows.map(r=>r[key]).filter(Number.isFinite).sort((a,b)=>a-b)
    if(!a.length)return null
    const middle=(a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2
    return [+middle.toFixed(3),a[Math.ceil(a.length*.95)-1],a.at(-1)]
  }
  const largest=rows.reduce((a,r)=>r.worstFrameMs>a.worstFrameMs?r:a)
  const exact=rows.filter(r=>Number.isInteger(r.frames))
  return {intervals:rows.length,seconds:+sum('seconds').toFixed(1),
    frames:exact.reduce((n,r)=>n+r.frames,0),
    estimatedAdditionalFrames:Math.round(rows.reduce((n,r)=>n+(Number.isInteger(r.frames)?0:r.fps*r.seconds),0)),
    over100ms:sum('over100ms'),syncErrors:sum('syncErrors'),
    intervalStats:Object.fromEntries(['fps','frameP95Ms','worstFrameMs','updateMs','sceneMs','hudMs','syncP95Ms','simulationPeakMs','savePeakMs','serverLateMs'].map(k=>[k,stats(k)])),
    worstGap:Object.fromEntries(['worstFrameMs','stallStartDelayMs','stallUpdateMs','stallSceneMs','stallHudMs'].map(k=>[k,largest[k]??null]))}
}
export function report(text,stamp){
  if(!/^[a-f0-9]{8}$/.test(stamp))throw Error('Invalid client stamp')
  const groups={},all=[]
  let malformed=0
  for(const line of text.split('\n')){
    if(!line.trim())continue
    let r
    try{r=JSON.parse(line)}catch{malformed++;continue}
    if(r?.clientStamp!==stamp)continue
    if(![r.fps,r.seconds,r.worstFrameMs].every(Number.isFinite)){malformed++;continue}
    all.push(r)
    ;(groups[category(r)]??=[]).push(r)
  }
  return {stamp,malformed,intervals:all.length,withoutLifecycleFlags:all.filter(r=>r.startup==null||r.resumed==null).length,
    statsOrder:'p50, p95, max across interval summaries. No pooled frame percentiles.',
    all:all.length?summary(all):null,groups:Object.fromEntries(Object.entries(groups).map(([key,rows])=>[key,summary(rows)]))}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const stamp=await servedStamp(process.argv[3]||'http://127.0.0.1:43127')
  console.log(JSON.stringify(report(readFileSync(process.argv[2],'utf8'),stamp),null,2))
}
