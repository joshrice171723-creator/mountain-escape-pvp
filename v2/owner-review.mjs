import {teleportOnMap} from './map-teleport.js'
import {inDome,PRISON_CENTER} from './prison-site.js'
import {iceAccess} from './ice-access.js'
import {resetAgilityAttempt} from './district-agility.js'
import {newDemo,pauseDemo,playDemo,tickDemo} from './owner-demo.mjs'
import {DatabaseSync} from 'node:sqlite'
import {existsSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {Game} from './game.js'
import {instanceAt} from './instances.js'
import {courtAt} from './duel-venue.js'
import {pilotUpper} from './pilot-ground.js'
import {walkable,clampPoint,WILD_HALF,WILD_DEPTH} from './navigation.js'
import {elevation} from './passes.js'

const label=s=>typeof s==='string'&&s.trim().length>0
const supported=(x,z,upper=false)=>Number.isFinite(x+z)&&walkable(x,z,upper)&&Number.isFinite(elevation(x,z,upper))
const spawn={x:0,z:2.7,yaw:Math.PI}
const manifest=new URL('./review-stops.json',import.meta.url)

function readQueue(){
  return existsSync(manifest)?JSON.parse(readFileSync(manifest,'utf8')):[]
}
function validate(stops){
  const known=new Set()
  if(!Array.isArray(stops))throw Error('Invalid review queue')
  for(const s of stops){
    if(!s||![s.id,s.revision,s.title,s.change].every(label)||known.has(s.id)||
      !Array.isArray(s.checks)||s.checks.length<2||s.checks.length>4||!s.checks.every(label)||
      ![s.x,s.z,s.lookX,s.lookZ].every(Number.isFinite)||s.reference!=null&&!label(s.reference)||
      Math.abs(s.x)>WILD_HALF||s.z>0||s.z< -WILD_DEPTH||s.x===s.lookX&&s.z===s.lookZ)
      throw Error('Invalid review stop '+s?.id)
    known.add(s.id)
  }
}

// The same score bands as review-queue.mjs. Each build keeps its own vote.
const disposition=score=>score<=7?'revise':score===8?'reviewed':'reference'
function openRatings(folder,owner,stops){
  const db=new DatabaseSync(resolve(folder,'world-reviews.sqlite'))
  db.exec(`PRAGMA synchronous=FULL;
    CREATE TABLE IF NOT EXISTS world_reviews(
      owner TEXT NOT NULL, feature TEXT NOT NULL, revision TEXT NOT NULL,
      score INTEGER NOT NULL CHECK(score BETWEEN 1 AND 10), note TEXT NOT NULL,
      x REAL NOT NULL,y REAL NOT NULL,z REAL NOT NULL,yaw REAL NOT NULL,view TEXT NOT NULL,
      updated INTEGER NOT NULL, disposition TEXT NOT NULL,
      PRIMARY KEY(owner,feature,revision))`)
  const prior=db.prepare(`SELECT revision,score,note,updated,disposition FROM world_reviews
    WHERE owner=? AND feature=? AND revision<>? ORDER BY updated DESC,rowid DESC LIMIT 1`)
  const current=db.prepare(`SELECT revision,score,note,updated,disposition FROM world_reviews
    WHERE owner=? AND feature=? AND revision=?`)
  const write=db.prepare(`INSERT INTO world_reviews VALUES(?,?,?,?,?,?,?,?,?,?,?,?)
    ON CONFLICT(owner,feature,revision) DO UPDATE SET
      score=excluded.score,note=excluded.note,x=excluded.x,y=excluded.y,z=excluded.z,
      yaw=excluded.yaw,view=excluded.view,updated=excluded.updated,disposition=excluded.disposition`)
  for(const s of stops){
    s.rating=current.get(owner,s.id,s.revision)??null
    s.prior=prior.get(owner,s.id,s.revision)??null
  }
  return {
    close:()=>db.close(),
    save(s,{x,z,yaw,upper,shortcutY},score,note,view){
      const updated=Date.now(),group=disposition(score)
      write.run(owner,s.id,s.revision,score,note,x,shortcutY??elevation(x,z,upper),z,yaw,view,updated,group)
      s.rating={revision:s.revision,score,note,updated,disposition:group}
    }
  }
}

function busy(realm,g,allowMove=false){
  const {hero:h}=g,{id}=h,{social}=realm
  return g.shortcut||h.hp<=0||h.dead>0||h.root>0||h.poison>0||g.combatTimer>0||g.targetId||(!allowMove&&(g.goal||g.dx||g.dz))||
    realm.renown.lockUntil(id)>Date.now()||social.duels.busy(id)||social.trades.has(id)||
    social.parties.has(id)||social.invites.has(id)||realm.sim.actors.some(a=>a.foe===id)||
    [realm.sim,...realm.players.values()].some(p=>p.pendingStrikes.some(s=>s.a===h||s.b===h))
}

// Only the authenticated tester on a private, explicitly enabled server can enter.
// Review stops use pinned coordinates. Free travel is a separate private tester action.
export function openOwnerReview({enabled,external,testerId,canTest,folder,realm,checkpoint,queue}){
  if(!enabled||external||!/^p[1-9][0-9]*$/.test(testerId))return null
  const stops=structuredClone(queue??readQueue())
  validate(stops)
  if(!stops.length)return null
  const ratings=openRatings(folder,testerId,stops)
  let trip=null,message=''
  const owns=g=>g?.hero.id===testerId&&canTest(g)
  function state(g){
    if(owns(g))return {stops,active:trip?.stop.id??null,touring:!!trip?.touring,demo:trip?.demo?.view,message}
  }
  function enter(g,stop){
    if(!supported(stop.x,stop.z)){
      message='This approach is blocked. The stop remains queued.'
      return
    }
    if(!trip){
      if(realm.players.get(testerId)!==g||busy(realm,g)||g.hero.towerY==null&&!supported(g.hero.x,g.hero.z,g.hero.upper)){
        message='Stop moving and finish combat, travel, parties or trades before review.'
        return
      }
      // Save the original realm, pose and profile before taking the character offline.
      // A restart will load that profile even if the preview ends unexpectedly.
      checkpoint()
      const {x,z,yaw}=g.hero
      const frame=realm.snapshot(testerId)
      const preview=new Game({server:true,shared:true})
      preview.hero=structuredClone(frame.hero)
      preview.running=true
      preview.energy=100
      realm.leave(testerId)
      trip={g,origin:{x,z,yaw,upper:!!g.hero.upper,realm:instanceAt(x)},preview,frame,stop}
    }
    trip.stop=stop
    const p=trip.preview
    trip.demo=newDemo(stop)
    p.move(0,0)
    p.goal=p.shortcut=null
    delete p.hero.towerY
    delete p.hero.shortcutY
    // The demo can show the timed obstacle without granting levels to the player.
    p.ownerMobility=g.ownerMobility
    p.actors=[p.hero]
    p.agilityLevel=21
    p.energy=100
    p.running=true
    Object.assign(p.hero,{x:stop.x,z:stop.z,yaw:Math.atan2(stop.lookX-stop.x,stop.lookZ-stop.z),moving:false,running:false,route:null,upper:false})
    message=''
  }
  function restore(id){
    if(!trip||id!==testerId)return
    const {g,origin}=trip
    const safe=instanceAt(origin.x)===origin.realm&&(g.hero.towerY!=null||supported(origin.x,origin.z,origin.upper))
    const {x,z,yaw}=safe?origin:spawn
    Object.assign(g.hero,{x,z,yaw,moving:false,running:false,route:null,upper:safe&&origin.upper})
    g.move(0,0)
    realm.players.set(id,g)
    realm.syncActors()
    trip=null
    message=safe?'Returned to your starting point.':'The original floor is unavailable. Returned to town.'
    if(!safe)g.save()
  }
  function review(g,[,action,id,revision,score,note='',view='']){
    if(!owns(g))return
    if(action==='return')return restore(testerId)
    const stop=stops.find(s=>s.id===id&&s.revision===revision)
    if(!stop){message='Unknown stop or build revision.';return}
    if(action==='visit'&&!trip)return enter(g,stop)
    if(action==='tour'&&!trip){
      const first=stops.find(s=>!s.rating)
      if(!first){message='All stops scored. Choose a stop to revisit.';return}
      enter(g,first)
      if(trip){trip.touring=true;playDemo(trip)}
      return
    }
    if(trip?.stop!==stop){message='Finish the current stop before switching.';return}
    if(action==='start'||action==='restart'){
      if(!trip.demo)return
      enter(g,stop)
      playDemo(trip)
    }else if(action==='pause')pauseDemo(trip)
    else if(action==='resume'&&trip.demo?.view.status==='paused')playDemo(trip)
    else if(action==='save'){
      if(!Number.isInteger(score)||score<1||score>10||typeof note!=='string'||note.length>240||
        typeof view!=='string'||view.length>100){message='Choose a score from 1 to 10 and a note of up to 240 characters.';return}
      ratings.save(stop,trip.preview.hero,score,note,view)
      message='Score saved.'
      if(!trip.touring)return
    }
    if(action==='next'||action==='later'||action==='save'){
      const next=stops.slice(stops.indexOf(stop)+1).find(s=>!trip.touring||!s.rating)
      if(next){
        enter(g,next)
        if(trip.touring&&trip.stop===next)playDemo(trip)
      }else restore(testerId)
    }
  }
  function command(g,entry){
    if(!Array.isArray(entry))return false
    const [op,x,z]=entry
    if(op==='ownerMap'){if(owns(g)&&!trip)jumpToMap(realm,g,x,z,entry[3]);return true}
    if(op==='ownerReview'){review(g,entry);return true}
    if(!trip||trip.g!==g)return false
    // No gameplay commands or world ticks in the preview. Use only the shared
    // movement algorithm so a walker cannot collect loot, trigger combat or earn XP.
    if(op==='ownerMobility'&&typeof x==='boolean'&&typeof g.ownerMobility==='boolean'){
      trip.preview.ownerMobility=g.ownerMobility=x
      if(x)trip.preview.energy=g.energy=100
    }
    if(Number.isFinite(x)&&Number.isFinite(z)){
      if(op==='walk'||op==='move'&&(x||z)){
        if(trip.demo?.view.status==='playing')pauseDemo(trip)
        if(trip.preview.shortcut)trip.preview.finishShortcut(false)
      }
      if(op==='move'){
        const scale=Math.max(1,Math.hypot(x,z))
        trip.preview.move(x/scale,z/scale)
      }
      if(op==='walk'&&Math.abs(x)<=WILD_HALF&&z<=0&&z>=-WILD_DEPTH){trip.preview.move(0,0);trip.preview.walk(x,z,entry[3]===true)}
    }
    return true
  }
  function step(dt){
    if(!trip||tickDemo(trip,dt))return
    const p=trip.preview,{hero:h,dx,dz,goal}=p
    h.moving=false
    if(dx||dz)p.step(h,{x:h.x+dx,z:h.z+dz},0,dt,true)
    else if(goal){
      if(Math.hypot(h.x-goal.x,h.z-goal.z)>.05)p.step(h,goal,0,dt)
      else p.goal=null
    }
    h.running=p.running&&h.moving
  }
  function snapshot(id){
    if(!trip||id!==testerId)return
    const {frame,g,preview}=trip
    return {...frame,ownerMobility:g.ownerMobility,hero:{...preview.hero,route:null},energy:preview.energy,running:preview.running,
      events:[],loot:[],rivals:[],distant:[],travelers:[],traveler:null,ownerReview:state(g)}
  }
  return {state,command,step,snapshot,restore,close:ratings.close,
    detached:id=>id===testerId?trip?.g:undefined,
    halt:id=>{if(trip&&id===testerId)pauseDemo(trip)}}
}

export function jumpToMap(realm,g,x,z,preferDeck){
  if(realm.players.get(g.hero.id)!==g)return false
  return teleportOnMap(g,x,z,preferDeck,realm)
}
