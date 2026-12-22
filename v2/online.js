import {posePool} from './pose-pool.js'
import {TICK_MS,noteTravelInput} from './gameplay-clock.js'
import {canAdvance} from './priority.js'
import './sync-delta.js'
import {gridVersion,rulesVersion} from './grid-version.js'
import {localPrediction,tilePose} from './prediction.js'
import {updateMarkers} from './marker-sync.js'
import {skillRates} from './skill-rates.js'
import {Game} from './game.js'
import {soloMode,soloGame} from './solo-profiles.js'

const base='http://127.0.0.1:43127/'
// A reply can arrive on either side of a tick boundary. Keep the unfinished
// leg until its endpoint, even when a new snapshot replaces the actor object.
export function onlineTiles(){
  const tracks=new Map()
  let tick,arrival,now
  function sample(next,received){
    if(next===tick)return
    if(next!==tick+1)tracks.clear()
    for(const [id,t] of tracks)if(t.tick!==tick)tracks.delete(id)
    tick=next
    arrival=now=received
  }
  function pose(a){
    let t=tracks.get(a.id)
    if(a.hp<=0||a.glider||a.shortcutY!=null||a.galleryY!=null||a.towerY!=null){
      tracks.delete(a.id)
      return
    }
    if(t?.tick!==tick){
      const moving=tilePose(a,tick,0)
      const origin=moving||a
      if(t&&(t.actor.x!==origin.x||t.actor.z!==origin.z||!!t.actor.upper!==!!a.upper))t=null
      if(!moving){
        if(!t||now>=t.end){tracks.delete(a.id);return}
      }else{
        // Start immediately. Build a small jitter margin during the first
        // stride, then correct its duration gradually on consecutive strides.
        const start=Math.max(arrival,t?.end??arrival)
        const duration=t?TICK_MS+Math.max(-45,Math.min(45,(arrival+60-start)*.35)):TICK_MS+45
        const short=moving.running&&a.tileTrail.length===1
        tracks.set(a.id,t={tick,actor:a,start,duration,end:start+duration*(short?.5:1),
          previous:t&&start>now?{...t,previous:null}:null})
      }
    }
    if(!t||t.actor.x!==a.x||t.actor.z!==a.z||!!t.actor.upper!==!!a.upper)return
    if(now<t.start&&t.previous)t=t.previous
    return tilePose(t.actor,t.tick,(now-t.start)*TICK_MS/t.duration)
  }
  return {sample,pose,render:time=>{now=time},reset:()=>{tracks.clear();tick=undefined}}
}
const adventure=location.pathname==='/adventure/play'
const endpoint=path=>adventure?'/adventure'+path:path
const fallback=location.protocol==='file:'&&['#test','#offline'].includes(location.hash)
function status(message){
  let banner=document.querySelector('#connection')
  if(!banner){
    banner=document.createElement('div')
    banner.id='connection'
    banner.style.cssText='position:fixed;inset:0;z-index:110;display:grid;place-items:center;background:#16120fe8;color:#ffe19c;text-align:center;font:600 22px "Barlow Condensed",sans-serif;padding:25px'
    document.body.append(banner)
  }
  banner.textContent=message
  banner.style.display=message?'grid':'none'
}
import {sampleSync,takePerformance} from './performance-log.js'
// A blocked renderer can dispatch an overdue timeout before queued network
// events. Give those events one turn to finish, never renew the deadline again.
function requestDeadline(ms,expire){
  const due=performance.now()+ms
  let timer=setTimeout(()=>{
    if(performance.now()-due>250)timer=setTimeout(expire,250)
    else expire()
  },ms)
  return ()=>clearTimeout(timer)
}
function syncTransport(){
  let socket,retryAt=0,decode
  const waiting=[]
  function disconnect(ws){
    if(socket!==ws)return
    socket=null
    ws.onmessage=ws.onclose=ws.onerror=ws.onopen=null
    ws.close()
    retryAt=performance.now()+30000
    for(const task of waiting.splice(0)){task.cancelDeadline();task.reject(new Error('Retry sync'))}
  }
  function open(){
    const url=new URL(endpoint('/sync'),location.href)
    url.protocol=location.protocol==='https:'?'wss:':'ws:'
    decode=globalThis.SyncDelta.decoder(true)
    const ws=socket=new WebSocket(url)
    ws.onerror=ws.onclose=()=>disconnect(ws)
    ws.onmessage=e=>{
      const task=waiting.shift()
      if(!task)return disconnect(ws)
      task.cancelDeadline()
      try{
        const [status,headers,packet]=JSON.parse(e.data)
        if(status!==200){task.reject(Object.assign(new Error('Connection failed'),{status}));return}
        sampleSync(performance.now()-task.start,{get:key=>headers[key]})
        task.resolve(decode(packet))
      }catch(err){task.reject(err);disconnect(ws)}
    }
    return ws
  }
  function submit(data){
    const ws=socket||open()
    return new Promise((resolve,reject)=>{
      waiting.push({resolve,reject,start:performance.now(),cancelDeadline:requestDeadline(2000,()=>disconnect(ws))})
      function send(){try{ws.send(JSON.stringify(data))}catch{disconnect(ws)}}
      if(ws.readyState===WebSocket.OPEN)send()
      else if(ws.readyState===WebSocket.CONNECTING)ws.onopen=send
      else disconnect(ws)
    })
  }
  let advanced
  async function request(data){
    try{
      if(advanced?.data===data){
        const result=advanced.result
        advanced=null
        const packet=await result
        if(packet.error)throw packet.error
        return packet.value
      }
      if(typeof WebSocket==='undefined'||performance.now()<retryAt)return post('/sync',{...data,recoverNext:true})
      return await submit(data)
    }catch(error){
      if(error?.status){sampleSync(0,null);throw error}
      return post('/sync',{...data,recoverNext:true})
    }
  }
  request.advance=data=>{
    if(advanced||waiting.length!==1||socket?.readyState!==1||socket.bufferedAmount)return false
    advanced={data,result:submit(data).then(value=>({value}),error=>({error}))}
    return true
  }
  request.reset=()=>{advanced=null;if(socket)disconnect(socket)}
  return request
}
async function post(path,data){
  const started=performance.now()
  const abort=new AbortController()
  const cancelDeadline=requestDeadline(5500,()=>abort.abort())
  try{
    const res=await fetch(endpoint(path),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:abort.signal})
    if(!res.ok)throw Object.assign(new Error('Connection failed'),{status:res.status})
    const result=await res.json()
    if(path==='/sync')sampleSync(performance.now()-started,res.headers)
    return result
  }catch(error){
    if(path==='/sync')sampleSync(0,null)
    throw error
  }finally{cancelDeadline()}
}
function launch(){
  // The fragment is local to the browser. Strip it before rendering the realm.
  const local=new Game()
  const old=local.kitClaimed||local.xp||local.gold||local.bag.length||local.stash.length||local.bankGold?local.character():local.legacy
  const fragment=old?'#transfer='+encodeURIComponent(JSON.stringify(old)):''
  location.replace(base+fragment)
}
const actions=['undergroundAction','assignGlyph','profession','modifyGear','jewel','enchant','shieldAction','setMasteryLoadout','fieldTrap','useSpecialist','useMastery','scopePoint','fireSkyOrb','fish','woodcraft','mine','galleryStairs','tomato','towerStairs','tryObstacle','petDragon','useShortcut','setAppearance','visitExchange','visitArena','testItem','testLevels','glide','enterGate','toggleRetaliate','toggleSpecial','toggleStrafe','breakAway','chainSpecial','setWard','bindHome','bindSpell','setStance','friend','friendByName','follow','visitTraveler','walk','target','shop','bank','claimKit','eat','unequip','take','train','deposit','withdraw','depositAll','depositGold','withdrawGold','setSpell','setStyle','buy','sell','buyResale','toggleRun','home','requestRevival','respawn','inspectLoot']
export async function connect(){
  if(soloMode)return soloGame()
  if(fallback)return new Game()
  if(location.protocol==='file:'){launch();return null}
  let legacy=null
  if(!adventure&&location.hash.startsWith('#transfer=')){
    try{legacy=JSON.parse(decodeURIComponent(location.hash.slice(10)))}catch{}
    history.replaceState(null,'',location.pathname)
  }
  if(!adventure)status('Entering the Wilds…')
  const game=new Game({server:true,shared:true})
  game.online=true
  const prediction=localPrediction(game)
  const tiles=onlineTiles()
  game.onlineTilePose=tiles.pose
  let controller='',seq=0,pending=null,lastMove='',timer,busy=false,stale=false,failures=0
  let lastMoveAt=0,clockOffset=0,delay=110,playhead=0,lastRender=0
  let resetReply=null
  function settleReset(result){
    const reply=resetReply
    resetReply=null
    reply?.(result??{ok:false,reason:'The registrar did not confirm the result. Check your PvP record.'})
  }
  const queue=[]
  const frames=[]
  const pool=posePool()
  function resetFrames(){
    while(frames.length)pool.release(frames.pop())
  }
  let ahead=null,flushQueued=false
  const markerCache=new Map()
  let markerVersion=0
  game.mapMarkers=[]
  function apply(snapshot,reviewAck=false){
    if(snapshot.gridVersion!==gridVersion||snapshot.rulesVersion!==rulesVersion)throw Object.assign(Error('Movement version mismatch'),{status:426})
    if(frames.length&&(snapshot.worldTick<game.worldTick||snapshot.acceptedSeq<game.acceptedSeq))return
    const {events,distant:markers,markerDelta,markerVersion:version,...state}=snapshot
    if(state.ownerReview?.active!==game.ownerReview?.active)resetFrames()
    if(markers||markerDelta){
      if(markers||markerDelta.changed.length||markerDelta.removed.length)
        game.mapMarkers=updateMarkers(markerCache,markers,markerDelta)
      markerVersion=version||0
    }
    // Only the map needs distant NPCs. The server always sends players and targets in full.
    const nearby=game.nearbyIds??=new Set()
    nearby.clear()
    for(const actor of state.rivals)nearby.add(actor.id)
    // A teleport replaces the whole visibility set. Never interpolate the old
    // camera into a snapshot where the former neighbors are minimap dots.
    const previous=frames.at(-1)?.poses.get('hero')
    const received=performance.now()
    game.recoveryStamp=received
    const at=Number.isFinite(state.simAt)?state.simAt-performance.timeOrigin:received
    // Fast running and flight can exceed three units between cloud responses.
    // Keep continuous movement buffered, but reset for actual map transfers.
    const speed=state.hero.glider||previous?.[7] ? .034 : state.ownerMobility ? .016 : .012
    const travel=Math.max(state.hero.galleryY&&previous?.[8]?4:3,Math.min(800,at-(frames.at(-1)?.at??at))*speed+.35)
    // A stair transfer can change floors while moving less than two units in XZ.
    if(previous&&(Math.abs((state.hero.galleryY||0)-(previous[8]||0))>travel||Math.hypot(state.hero.x-previous[0],state.hero.z-previous[1])>travel||
      Math.abs((state.hero.towerY??0)-(previous[5]??0))>1.1))resetFrames()
    // Store immutable server samples. Never use a rendered position as a new origin.
    if(!frames.length){
      prediction.reset()
      tiles.reset()
      delay=110
      // A remote clock offset between process starts
      // can place the entire buffer in the past or future.
      clockOffset=received-at
      playhead=at
      lastRender=received
    }
    if(!frames.length||at>frames.at(-1).at){
      if(frames.length&&Number.isFinite(state.simAt)){
        const gap=at-frames.at(-1).at
        // Keep enough samples for a slow cloud round trip. Decay gradually after jitter.
        // A scheduled tick is not network jitter. Track excess arrival time only.
        clockOffset=Math.min(clockOffset,received-at)
        const need=Math.min(420,Math.max(110,received-at-clockOffset+55))
        // Recover in simulation time. A single 400 ms stall used to cost
        // 310 more replies, even after the connection returned to normal.
        delay=Math.max(need,delay-gap*(delay>280?.10:.035))
      }
      const poses=pool.capture(state)
      frames.push({at,poses})
      while(frames.length>2&&frames[1].at<at-650)pool.release(frames.shift())
    }
    if(state.social)state.social.chat??=game.social?.chat??[]
    for(const key of ['fishing','woodland','mining','jewelry'])if(state[key])state[key]={...game[key],...state[key]}
    const vault=state.underground
    if(vault?.dungeonIndex===5||vault?.dungeonIndex===6){
      const removed=vault.brokenCover??[]
      const revision=vault.instanceKey+'|'+removed.map(p=>[p.floor,p.x,p.z].join(',')).join('|')
      state.hero.gridOverlay={removed,instance:vault.instanceKey,revision,dungeon:true}
    }
    Object.assign(game,state);prediction.sample(received)
    tiles.sample(state.worldTick,received)
    const rateStamp=[game.fishXP,game.cookXP,game.woodXP,game.mineXP,game.pick,game.fishing?.rod,game.fishing?.bait,game.hero.equipped.weapon,game.hero.equipped.gloves,game.woodland?.axe,game.testUnlock,game.levels.defence,game.hero.boosts?.defence>0].join('/')
    if(rateStamp!==game.rateStamp){game.rateStamp=rateStamp;game.rates=skillRates(game)}
    game.events.push(...events)
    game.adventurers=state.adventurers??[]
    game.travelers=state.travelers??[state.traveler]
    game.traveler=game.travelers[0]
    game.actors=[game.hero,...game.travelers,...game.rivals]
    game.connected=true
    if(document.querySelector('#connection')?.textContent)status('')
    game.strafe=!!state.strafe;game.disengage=state.disengage||0
    game.ownerMobility=state.ownerMobility
    game.ownerReview=state.ownerReview
    game.onOwnerReview?.(state.ownerReview,reviewAck)
  }
  game.update=()=>{
    if(!frames.length)return
    const render=performance.now()
    tiles.render(render)
    // Gallery strides arrive as endpoints once per world tick. Start at the
    // previous endpoint on receipt and spend the full tick moving to the new one.
    // Ordinary tile trails have their own clock. Keep their combat timing intact.
    const gallery=game.hero.galleryY!=null||game.hero.logPose
    const lag=gallery&&Number.isFinite(game.simAt)?TICK_MS+Math.max(0,delay-110):Number.isFinite(game.simAt)?delay:100
    const target=Math.min(frames.at(-1).at,render-clockOffset-lag)
    // After a late packet, recover at up to 115% speed. Bound the backlog
    // so a prolonged disconnect cannot leave the camera seconds behind.
    // Ease toward the new delay without freezing when an update arrives late.
    const elapsed=render-lastRender
    const step=Math.max(delay>110?.85*elapsed:0,Math.min(1.15*elapsed,target-playhead))
    const now=Math.min(frames.at(-1).at,Math.max(playhead,target-125,Math.min(target,playhead+step)))
    const advanced=now>playhead
    game.bufferMs=delay
    // Holding the last confirmed tile until the next scheduled tick is normal.
    game.bufferEmpty=!advanced&&now===frames.at(-1).at&&
      (!Number.isFinite(game.simAt)||render-clockOffset>=now+TICK_MS+delay)
    playhead=now
    lastRender=render
    while(frames.length>2&&frames[1].at<=now)pool.release(frames.shift())
    if(frames.length<2){
      for(const a of game.actors)a.moving=false
      prediction.render(render)
      for(const a of game.adventurers)a.moving=false
      return
    }
    const [first,next]=frames
    const t=Math.min(1,Math.max(0,(now-first.at)/Math.max(1,next.at-first.at)))
    // Frames are appended in order. Each pose has only one successor.
    for(const group of [game.actors,game.adventurers])for(const a of group){
      const from=first.poses.get(a.id),to=next.poses.get(a.id)
      // Confirmed tile trails are rendered through each corner in View.
      // The continuous sample buffer remains for flight, lifts and shortcuts.
      if(a.tileTick!=null&&!a.glider&&a.shortcutY==null&&a.galleryY==null&&a.towerY==null){
        delete a.gridPose
        continue
      }
      a.moving=false
      if(from&&to&&(Math.abs((from[8]||0)-(to[8]||0))>Math.max(3,(next.at-first.at)*.012)||Math.abs((from[5]??0)-(to[5]??0))>1.1||Math.abs((a.towerY??0)-(to[5]??0))>1.1))continue
      if(a.yaw==null||!from||!to||(from.distance??=Math.hypot(from[0]-to[0],from[1]-to[1]))>Math.max(from[8]&&to[8]?4:2,(next.at-first.at)*(a.glider ? .034 : (game.ownerMobility && a===game.hero ? .016 : .012))))continue
      a.gridPose={x:from[0]+t*(to[0]-from[0]),z:from[1]+t*(to[1]-from[1])}
      if(from[8]!=null||to[8]!=null)a.galleryY=(from[8]||0)+t*((to[8]||0)-(from[8]||0))
      if((a.glider&&from[7]===a.glider&&to[7]===a.glider)||
          (a.logPose&&from[6]!=null&&to[6]!=null))a.shortcutY=from[6]+t*(to[6]-from[6])
      if(a.logPose&&from[9]!=null&&to[9]!=null&&to[9]>=from[9])a.obstaclePhase=from[9]+t*(to[9]-from[9])
      const turn=to[2]-from[2]
      if(Number.isFinite(turn))a.yaw=from[2]+(from.rotation??=Math.atan2(Math.sin(turn),Math.cos(turn)))*t
      // An attack starts at the destination sample. Showing the newest
      // swing on an older running pose makes the attacker slide into melee.
      a.attack=from[3]>=to[3]?from[3]+t*(to[3]-from[3]):t<1?from[3]:to[3]
      a.hurt=from[4]>=to[4]?from[4]+t*(to[4]-from[4]):t<1?from[4]:to[4]
      // A stale server flag can say "walking" while the mesh stands still.
      a.moving=!(a.galleryY>12&&a.galleryY<37||a.galleryY>45&&a.galleryY!==114)&&!a.glider&&advanced&&(from[0]!==to[0]||from[1]!==to[1])
    }
    prediction.render(render)
  }
  const requestState=syncTransport()
  async function join(){
    const data=await post('/join',{gridVersion,rulesVersion,legacy,mapRevision:'09.12A.15',
      ...(adventure?{build:__PRIVATE_BUILD__}:{})})
    delete game.pendingLevels
    game.packOwner=data.playerId
    game.sharedLobby=adventure&&data.sharedLobby===true
    controller=data.controller
    legacy=null
    if(ahead)requestState.reset()
    ahead=null;seq=0;pending=null;queue.length=0;lastMove='';resetFrames()
    settleReset()
    apply(data.state,true)
    if(data.imported)game.log('Your earlier character and bank have moved to this realm.')
  }
  function schedule(ms){clearTimeout(timer);if(!stale)timer=setTimeout(sync,ms)}
  async function sync(){
    if(busy||stale)return
    busy=true
    const start=performance.now()
    try{
      if(!controller)await join()
      else{
        pending??={gridVersion,rulesVersion,controller,metrics:takePerformance(),markerVersion,seq:++seq,chatSeen:game.social?.chat.at(-1)?.id??0,actions:queue.splice(0,32)}
        const state=await requestState(pending)
        const trip=performance.now()-start
        if(!failures&&trip>2&&trip<500){
          const half=Math.min(.10,trip/2000)
          game.transitEstimate=(game.transitEstimate??half)*.75+half*.25
        }
        if(pending.actions.some(a=>a[0]==='testLevels')&&!queue.some(a=>a[0]==='testLevels'))delete game.pendingLevels
        const reviewAck=pending.actions.some(a=>a[0]==='ownerReview')
        const modification=pending.actions.find(a=>a[0]==='modifyGear')
        const registrarAck=pending.actions.some(a=>a[0]==='resetPreview'||a[0]==='performReset')
        pending=ahead;ahead=null
        apply(state,reviewAck)
        if(registrarAck)settleReset(state.pvpReset)
        if(modification)game.onGearReply?.(modification[1],modification[2])
      }
      failures=0
    }catch(e){
      game.connected=false
      failures++
      if(adventure&&e.status===410){
        game.staleTab=stale=true
        status('Your session has ended. Return to the lobby to continue from your last save.')
        const back=document.createElement('a')
        back.href='/adventure'
        back.style.cssText='color:#ffe19c;text-decoration:underline'
        back.textContent='Return to lobby'
        document.querySelector('#connection').append(back)
        window.realmStartStage?.()
      }else if(e.status===426){
        game.staleTab=stale=true
        status('New terrain is ready. Refresh to load the current milestone.')
      }else if(e.status===409){
        game.staleTab=stale=true
        status('This character is active in another tab. Refresh to play here.')
      }else if(e.status===401){
        if(failures>2){game.staleTab=stale=true;status('Allow cookies for this local game, then refresh to reconnect.')}
        else controller=''
      }else status('Reconnecting to the realm… Your progress stays on the server.')
    }finally{
      if(stale&&adventure){
        window.realmStartStage?.()
        for(const modal of document.querySelectorAll('dialog[open]'))modal.close()
        const popup=document.querySelector('#graphics-panel')
        if(popup?.hidePopover&&popup.matches(':popover-open'))popup.hidePopover()
      }
      if(stale)settleReset()
      busy=false
      schedule(failures?1200:pending||queue.length?0:document.hidden?1000:Math.max(0,50-(performance.now()-start)))
    }
  }
  function send(op,...args){
    if(!game.connected||stale||queue.length>=64)return false
    // Coalesce only adjacent absolute choices. Never reorder attacks, food or toggles.
    if(['move','setStance','walk','tryObstacle','petDragon'].includes(op)&&queue.at(-1)?.[0]===op)queue.pop()
    queue.push([op,...args])
    noteTravelInput(game,op,args)
    if(op!=='move'||args[0]||args[1])game.intentFeedback={op,at:performance.now()}
    if(op==='move')prediction.input(args[0],args[1],performance.now(),seq+Math.ceil(queue.length/32))
    if(!busy){
      // Flush one ordered batch before the next paint, even with clamped timers.
      clearTimeout(timer)
      if(!flushQueued){
        flushQueued=true
        queueMicrotask(()=>{flushQueued=false;if(queue.length&&!busy&&!stale)sync()})
      }
    }
    else if(!ahead&&canAdvance(pending,queue,op)){
      const packet={gridVersion,rulesVersion,controller,markerVersion,seq:seq+1,chatSeen:game.social?.chat.at(-1)?.id??0,actions:queue.slice()}
      if(requestState.advance(packet)){ahead=packet;seq++;queue.length=0}
    }
    return true
  }
  for(const op of ['use','equipOffhand'])game[op]=index=>send(op,index,game.bag[index])
  for(const op of actions)game[op]=(...args)=>send(op,...args)
  function registrar(op,...args){
    return new Promise(resolve=>{
      if(resetReply||!send(op,...args)){
        resolve({ok:false,reason:'Registrar unavailable. Check your connection and any pending request.'})
        return
      }
      resetReply=resolve
    })
  }
  game.resetPreview=()=>registrar('resetPreview')
  game.performReset=token=>registrar('performReset',token)
  game.socialAction=send
  game.testLevels=value=>{
    if(!game.testShop||game.inDuel()||!send('testLevels',value))return false
    game.pendingLevels=value
    return true
  }
  game.drop=(id,n)=>send('drop',id,n)
  game.takeAll=id=>send('takeAll',id)
  game.take=(id,index,n)=>send('take',id,index,n,game.loot.find(p=>p.id===id)?.items[index]??null)
  game.move=(x,z)=>{
    const v=x.toFixed(3)+','+z.toFixed(3)
    const now=performance.now()
    // The realm clears movement after two seconds without a request.
    if((v!==lastMove||((x||z)&&now-lastMoveAt>=1000))&&send('move',x,z)){
      lastMove=v
      lastMoveAt=now
    }
  }
  document.addEventListener?.('visibilitychange',()=>{if(!document.hidden&&!busy)schedule(0)})
  game.save=()=>true
  await sync()
  return game
}
