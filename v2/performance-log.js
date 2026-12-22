const prefix='rift.performance.v1.',limit=720
const fresh=()=>({run:0,runTime:0,moving:0,moveTime:0,starved:0,buffer:0,intervals:[],sync:[],missed:0,update:0,scene:0,hud:0,calls:0,triangles:0,combat:0,server:0,late:0,sim:0,save:0})
let data=fresh(),last,quality,summary='Collecting performance data…'
const round=n=>Math.round(n*10)/10
const rubyItem=/^(helm|fullHelm|plate|chain|gloves|legs|boots|cape|sword)8$/
function hasRuby(gear){
  for(const slot in gear)if(rubyItem.test(gear[slot]))return true
  return false
}
function percentile(sorted,p){return sorted.length?round(sorted[Math.ceil(sorted.length*p)-1]):null}
export function sampleSync(ms,headers){
  if(document.hidden)return
  if(!headers){data.missed++;return}
  data.sync.push(ms)
  data.sim=Math.max(data.sim,Number(headers.get('X-Sim-Peak'))||0)
  data.save=Math.max(data.save,Number(headers.get('X-Save-Peak'))||0)
  data.server=Math.max(data.server,Number(headers.get('X-Tick-Peak'))||0)
  data.late=Math.max(data.late,Number(headers.get('X-Tick-Late'))||0)
}
// The private realm receives two completed intervals with its next regular sync.
const recent=[]
export function takePerformance(){
  if(recent.length===2)return recent.splice(0)
}
let meterAt,meterCount=0,firstFrame=true,resuming=false
// A gap ends at this frame's timestamp. The work that preceded it belongs
// to the previous callback, including the first callback after a load.
let prevUpdate,prevScene,prevHud,prevDelay,prevFirst,prevResume
export function sampleFrame(now,start,updated,drawn,view,game){
  if(document.hidden)return
  if(meterAt==null){meterAt=now;meterCount=0}
  else if(++meterCount&&now-meterAt>=750){
    const meter=document.getElementById('frameRate')
    if(meter)meter.textContent=Math.round(meterCount*1000/(now-meterAt))+' FPS'
    meterCount=0;meterAt=now
  }
  const update=updated-start,scene=drawn-updated,hud=performance.now()-drawn
  if(firstFrame)data.startup=1
  if(resuming)data.resumed=1
  const gap=last==null?null:now-last
  const suspended=gap>=950&&data.intervals.at(-1)>=950
  if(!suspended&&gap!=null&&gap>(data.worstGap??-1)){
    data.worstGap=gap
    data.stallUpdateMs=round(prevUpdate)
    data.stallSceneMs=round(prevScene)
    data.stallHudMs=round(prevHud)
    data.stallStartDelayMs=round(prevDelay)
    data.stallFirstFrame=prevFirst
    data.stallResume=prevResume
  }
  prevUpdate=update;prevScene=scene;prevHud=hud;prevDelay=Math.max(0,start-now)
  prevFirst=Number(firstFrame);prevResume=Number(resuming)
  firstFrame=resuming=false
  last=now
  if(gap==null)return
  // Embedded tabs can receive one callback per second while still "visible".
  // End the sample at a suspension boundary and keep single stalls in the log.
  if(suspended){
    data.throttled=true
    flush()
    return
  }
  const d=data
  d.intervals.push(gap)
  d.shortTime=(d.shortTime||0)+gap
  d.shortCount=(d.shortCount||0)+1
  if(d.shortTime>=1000){
    d.minFps=Math.min(d.minFps??Infinity,d.shortCount*1000/d.shortTime)
    d.shortTime=d.shortCount=0
  }
  if(view.paced)d.limitedFrames=(d.limitedFrames||0)+1
  if(game.hero?.moving){
    d.moving++;d.moveTime+=gap
    if(game.running&&game.energy!==0){d.run++;d.runTime+=gap}
  }
  d.area=game.inTown?'town':game.area
  d.ruby=!!view.models?.get(game.hero?.id)?.root.userData.ruby||hasRuby(game.hero?.equipped)
  const canvas=view.renderer.domElement
  if(canvas)d.pixels=canvas.width*canvas.height
  if(game.bufferEmpty)d.starved++
  d.buffer+=game.bufferMs||0
  d.update+=update;d.scene+=scene;d.hud+=hud
  const stats=view.renderer.info.render
  d.calls+=stats.calls;d.triangles+=stats.triangles
  if(game.combatTimer>0)d.combat++
  quality=view.quality
  if(now-d.start>=10000)flush()
  else d.start??=now-gap
}
function flush(){
  const d=data;data=fresh()
  const n=d.intervals.length
  if(!n||d.throttled&&n===1)return
  const frames=d.intervals.sort((a,b)=>a-b),net=d.sync.sort((a,b)=>a-b)
  const duration=frames.reduce((a,b)=>a+b,0)
  const row={utc:new Date().toISOString(),quality,build:clientVersion,clientStamp,area:d.area,ruby:d.ruby,pixels:d.pixels,throttled:!!d.throttled,
    frames:n,startup:d.startup||0,resumed:d.resumed||0,
    movePct:Math.round(100*d.moving/n),moveFps:d.moveTime?round(d.moving*1000/d.moveTime):null,
    runSeconds:round(d.runTime/1000),runFps:d.runTime?round(d.run*1000/d.runTime):null,seconds:round(duration/1000),fps:round(n*1000/duration),
    minFps:d.minFps==null?null:round(d.minFps),pacedPct:Math.round(100*(d.limitedFrames||0)/n),
    frameP95Ms:percentile(frames,.95),worstFrameMs:round(frames[n-1]),over100ms:frames.filter(x=>x>100).length,
    stallUpdateMs:d.stallUpdateMs,stallSceneMs:d.stallSceneMs,stallHudMs:d.stallHudMs,
    stallStartDelayMs:d.stallStartDelayMs,stallFirstFrame:d.stallFirstFrame,stallResume:d.stallResume,
    updateMs:round(d.update/n),sceneMs:round(d.scene/n),hudMs:round(d.hud/n),drawCalls:Math.round(d.calls/n),
    triangles:Math.round(d.triangles/n),runPct:Math.round(100*d.run/n),bufferMs:round(d.buffer/n),emptyFrames:d.starved,combatPct:Math.round(100*d.combat/n),syncCount:net.length,
    syncP50Ms:percentile(net,.5),syncP95Ms:percentile(net,.95),syncErrors:d.missed,
    simulationPeakMs:d.sim||0,savePeakMs:d.save||0,serverPeakMs:d.server||null,serverLateMs:d.server?d.late:null}
  if(location.hostname==='127.0.0.1'||location.hostname==='localhost'){recent.push(row);if(recent.length>2)recent.shift()}
  summary=row.fps+' fps · 95th percentile '+row.frameP95Ms+' ms · Sync '+(row.syncP50Ms??'—')+' ms'
  try{
    const i=Number(localStorage.getItem(prefix+'next'))||0
    localStorage.setItem(prefix+i,JSON.stringify(row))
    localStorage.setItem(prefix+'next',String((i+1)%limit))
  }catch{summary='Performance storage unavailable'}
  const el=document.getElementById('perf-summary')
  if(el)el.textContent=summary
}
document.addEventListener?.('visibilitychange',()=>{
  if(document.hidden)flush()
  else resuming=true
  last=meterAt=undefined
})
// A local report can be opened while playing. It never joins the realm,
// takes character control, starts WebGL or uploads the player's logs.
export function showRunReport(){
  document.title='Riftmarch · Wilderness performance'
  const report=document.createElement('main')
  report.style.cssText='position:fixed;inset:0;overflow:auto;background:#101522;color:#eaeef7;padding:24px;font:16px system-ui;z-index:1000;user-select:text'
  report.innerHTML='<h1 style="font:24px Cinzel,serif;color:#ffda8a">Wilderness performance</h1><p>Recent running samples on this device · Local time · Durations in seconds · Frame and sync times in milliseconds</p><pre style="font:14px/1.7 monospace;overflow:auto"></pre>'
  document.body.replaceChildren(report)
  const lines=['Time     Build            Preset    Run  RunFPS  p95  Scene  HUD  Sync95  Empty%  Draws  Triangles  Pixels']
  try{
    const next=Number(localStorage.getItem(prefix+'next'))
    for(let k=1;k<=limit&&lines.length<=41;k++){
      const r=JSON.parse(localStorage.getItem(prefix+((next-k+limit)%limit)))
      if(!r||r.area!=='wild'||!r.runSeconds||r.throttled||!r.runFps)continue
      const fields=[new Date(r.utc).toTimeString().slice(0,8),r.build,r.quality,r.runSeconds,r.runFps,r.frameP95Ms,r.sceneMs,r.hudMs,r.syncP95Ms,Math.round(100*r.emptyFrames/(r.seconds*r.fps)),r.drawCalls,r.triangles,r.pixels]
      lines.push(fields.map((v,i)=>String(v??'-').padEnd([9,17,9,5,8,5,7,5,8,8,7,11,8][i])).join(' '))
    }
    if(lines.length===1)lines.push('No running samples yet. Run in the Wilds with the game visible, then refresh this report.')
  }catch{lines.push('Performance storage unavailable.')}
  report.querySelector('pre').textContent=lines.join('\n')
}
export function mountLog(panel){
  const label=panel.querySelector('#perf-summary')
  label.textContent=summary
  const detail=document.createElement('details')
  detail.innerHTML='<summary>Recent performance samples</summary><pre style="overflow:auto;font:11px monospace;max-height:180px"></pre>'
  label.after(detail)
  detail.ontoggle=()=>{
    if(!detail.open)return
    const table=['FPS p95 worst scene sync95 empty% delay server late errors run% runFPS zone armor']
    try{
      const next=Number(localStorage.getItem(prefix+'next'))
      for(let k=1;k<=40;k++){
        const r=JSON.parse(localStorage.getItem(prefix+((next-k+limit)%limit)))
        if(r)table.push([r.fps,r.frameP95Ms,r.worstFrameMs,r.sceneMs,r.syncP95Ms,Math.round(100*r.emptyFrames/(r.seconds*r.fps)),r.bufferMs,r.serverPeakMs,r.serverLateMs,r.syncErrors,r.runPct??'-',r.runFps??'-',r.area??'-',r.ruby?'Ruby':'-'].join(' '))
      }
    }catch{}
    detail.querySelector('pre').textContent=table.join('\n')
  }
  panel.querySelector('#perf-export').onclick=()=>{
    try{
      const rows=[]
      for(let i=0;i<limit;i++){
        const s=localStorage.getItem(prefix+i)
        if(s)rows.push(JSON.parse(s))
      }
      if(!rows.length){label.textContent='Play for 10 seconds before exporting.';return}
      rows.sort((a,b)=>a.utc.localeCompare(b.utc))
      const a=document.createElement('a')
      a.href=URL.createObjectURL(new Blob([JSON.stringify(rows)],{type:'application/json'}))
      a.download='riftmarch-performance-'+Date.now()+'.json'
      a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
    }catch{label.textContent='Could not export performance data.'}
  }
}

import {clientVersion,clientStamp} from './client-version.js'
