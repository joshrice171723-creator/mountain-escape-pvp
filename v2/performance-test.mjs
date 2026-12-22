import assert from 'node:assert/strict'
const store=new Map()
globalThis.localStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}
globalThis.document={getElementById:()=>null}
globalThis.location={hostname:'localhost'}
const {sampleFrame,sampleSync}=await import('./performance-log.js')
const view={quality:'low',renderer:{info:{render:{calls:43,triangles:150}}}}
for(let i=0;i<730;i++){
 sampleSync(145,new Headers({'X-Tick-Peak':'7','X-Tick-Late':'3'}))
 for(let j=0;j<500;j++){
 const t=performance.now()
 sampleFrame(i*10000+j*20,t,t,t,view,{})
 }
}
assert.equal(store.size,721)
const row=JSON.parse(store.get('rift.performance.v1.0'))
assert.equal(row.fps,50);assert.equal(row.serverPeakMs,7);assert.equal(row.syncP50Ms,145)
console.log('Ring buffer passed',JSON.stringify(row).length)

const game={running:true,hero:{moving:true,id:'hero'},area:'wild'}
for(let i=0;i<=500;i++){
 const t=performance.now()
 sampleFrame(7300000+i*20,t,t,t,view,game)
}
const latest=(Number(store.get('rift.performance.v1.next'))+719)%720
const running=JSON.parse(store.get('rift.performance.v1.'+latest))
assert.equal(running.runFps,50)
assert.equal(running.area,'wild')
assert.ok(running.runPct>=99)

let visibility,clock
document.addEventListener=(event,fn)=>{if(event==='visibilitychange')visibility=fn}
globalThis.performance={now:()=>clock}
const log=await import('./performance-log.js?stalls')
const frame=(now,delay=0,update=1,scene=2,hud=1)=>{
  const start=now+delay
  clock=start+update+scene+hud
  log.sampleFrame(now,start,start+update,start+update+scene,view,game)
}
const hide=()=>{document.hidden=true;visibility()}
const resume=()=>{document.hidden=false;visibility()}
frame(0,800,4,105,6)
frame(950)
frame(970)
hide()
frame(40000)
resume()
frame(50000,2,3,184,2)
frame(50200)
frame(50220)
hide()
const [startup,resumed]=log.takePerformance()
assert.deepEqual([startup.worstFrameMs,startup.stallFirstFrame,startup.stallResume,
  startup.stallStartDelayMs,startup.stallUpdateMs,startup.stallSceneMs,startup.stallHudMs],
  [950,1,0,800,4,105,6])
assert.deepEqual([resumed.worstFrameMs,resumed.stallFirstFrame,resumed.stallResume,
  resumed.stallSceneMs,resumed.over100ms],[200,0,1,184,1])
console.log('Startup, hidden time, resumed frame and preceding callback timing passed')
assert.deepEqual([startup.frames,startup.startup,startup.resumed,resumed.startup,resumed.resumed],[2,1,0,0,1])

const {report,servedStamp}=await import('./performance-report.mjs')
const stamp='deadbeef'
const fixture={clientStamp:stamp,fps:60,seconds:10,frames:600,combatPct:0,movePct:0,worstFrameMs:20,startup:0,resumed:0}
const samples=[{startup:1},{resumed:1},{throttled:true},{combatPct:5,movePct:60},{movePct:50},{movePct:10},{},
 {worstFrameMs:200,stallSceneMs:155,over100ms:1},{clientStamp:'12345678',worstFrameMs:5000}]
const result=report(samples.map(d=>JSON.stringify({...fixture,...d})).join('\n')+'\n{',stamp)
assert.equal(result.intervals,8)
assert.equal(result.malformed,1)
assert.equal(result.all.frames,4800)
assert.equal(result.groups.throttledOrResumed.intervals,2)
assert.equal(result.groups.steadyMovement.intervals,1)
assert.equal(result.groups.fight.intervals,1)
assert.equal(result.groups.partialMovement.intervals,1)
assert.equal(result.groups.startup.intervals,1)
assert.deepEqual(result.groups.idle.intervalStats.worstFrameMs,[110,200,200])
assert.equal(result.groups.idle.worstGap.stallSceneMs,155)
assert.equal(report('',stamp).all,null)
await assert.rejects(servedStamp('https://example.org'))
const mixed=[{hidden:true},{startup:undefined},{resumed:undefined},{stallFirstFrame:1},{stallResume:1},{}]
const flagged=report(mixed.map(r=>JSON.stringify({...fixture,movePct:100,...r})).join('\n'),stamp)
assert.equal(flagged.groups.hidden.intervals,1)
assert.equal(flagged.groups.unknownLifecycle.intervals,2)
assert.equal(flagged.groups.steadyMovement.intervals,1)
const originalFetch=globalThis.fetch
try{
  const revision=stamp+'-1234-4567-89ab-abcdef123456'
  globalThis.fetch=async()=>Response.json({revision})
  assert.equal(await servedStamp('http://127.0.0.1:43127'),stamp)
  globalThis.fetch=async()=>Response.json({revision:null})
  await assert.rejects(servedStamp('http://127.0.0.1:43127'))
  globalThis.fetch=async url=>url.pathname==='/private-build'?new Response(null,{status:404}):new Response('"'+revision+'".slice(0,8)')
  assert.equal(await servedStamp('http://127.0.0.1:43127'),stamp)
}finally{globalThis.fetch=originalFetch}
console.log('Current stamp, lifecycle, movement, combat, idle and phase summaries passed')
