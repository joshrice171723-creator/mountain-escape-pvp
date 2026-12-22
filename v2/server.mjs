import {parentPort,workerData,isMainThread} from 'node:worker_threads'
import {privateRoom} from './desktop/local-room.mjs'
import {adventureHost} from './adventure-host.mjs'
import {PACK_SIZE} from './pack-size.js'
import {WebSocketServer} from 'ws'
import './sync-delta.js'
import {craftData} from './game.js'
import {serviceRoutes} from './navigation.js'
import {enqueue,TICK_MS,STEP,ticks} from './gameplay-clock.js'
import {gridVersion,rulesVersion} from './grid-version.js'
import {craftCommand,craftState} from './craft.js'
import {bindIcefallRewards} from './icefall-reward.mjs'
import {gzipSync} from 'node:zlib'
import {towerLevelAt} from './district-stairs.js'
import {grantTestBox} from './sets.js'
import {accountService} from './accounts.mjs'
import {openOwnerReview,jumpToMap} from './owner-review.mjs'
import {studioAssets} from './studio-assets.js'
import {skillProgress} from './progression.js'
import {cancelReset,resetPreview,performReset} from './pvp-reset.js'
import {createServer} from 'node:http'
import {spawn} from 'node:child_process'
import {DatabaseSync} from 'node:sqlite'
import {randomBytes,createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {existsSync,readFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {Realm} from './realm.js'
import {isInsideInn} from './shop-sites.js'
import {addPracticePlayers} from './practice.js'
import {Exchange} from './exchange.js'
import {createSiegeGuards} from './district-guards.js'
import {Territories} from './territories.js'
import {Renown} from './renown.js'
import {Market} from './market.js'
import {Game,ITEMS,SKILLS,SPELLS} from './game.js'
import {earnedPoints,MAX_XP,MAX_LEVEL} from './progression.js'

const instance=workerData?.kind==='adventure'?workerData:null
if(isMainThread)process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const port=Number(process.env.RIFTMARCH_PORT||43127),host='127.0.0.1'
// An HTTPS reverse proxy can share this realm. Keep the listener on loopback.
const external=process.env.RIFTMARCH_PUBLIC_ORIGIN
const origin=external||'http://'+host+':'+port
const site=new URL(origin)
if(external&&(site.protocol!=='https:'||site.origin!==external))throw Error('Expected an HTTPS origin without a path')
const allowedHost=site.host
const html=resolve(process.env.RIFT_TEST_OUTPUT||(existsSync('node_modules/esbuild')?'../outputs':'../../outputs'),'Riftmarch.html')
const desktop=!instance&&!external&&process.env.RIFTMARCH_ADVENTURE==='on'
const autoReload=!instance&&!desktop&&!external&&process.env.RIFTMARCH_RELOAD==='on'&&typeof process.execve==='function'
const readBuild=()=>readFileSync(resolve(html,'../private-build.txt'),'utf8').trim()
const activeBuild=autoReload?readBuild():null
const folder=instance?.folder||resolve(process.env.RIFTMARCH_DATA||'../realm-data')
const supportsAdventure=desktop||autoReload
let lobby,localRoom
function adventures(){
  if(lobby)return lobby
  let network
  if(desktop&&process.env.MEP_DIRECTORY_URL){
    network={url:process.env.MEP_DIRECTORY_URL,key:process.env.MEP_DIRECTORY_KEY}
  }else if(desktop&&process.env.MEP_LOCAL_ROOM){
    try{
      localRoom=privateRoom(process.env.MEP_LOCAL_ROOM,()=>!!lobby?.directoryReady)
      network=localRoom.network
    }catch{console.warn('Local lobby unavailable. Continuing offline.')}
  }
  return lobby=adventureHost({folder,entry:new URL(import.meta.url),cookie:'mep_world_'+port,revision:readBuild(),
    network})
}
// Local, server-only opt-in. The file is outside the served game and source archive.
const testerFile=resolve(folder,'test-player.txt')
const testerId=!instance&&!desktop&&!external&&existsSync(testerFile)?readFileSync(testerFile,'utf8').trim():''
// Map travel alone never grants test gear, speed, immunity or account privileges.
const mapFile=resolve(folder,'map-player.txt')
const mapId=!instance&&!desktop&&!external&&existsSync(mapFile)?readFileSync(mapFile,'utf8').trim():''
const mapAccess=g=>!!mapId&&g.hero.id===mapId&&!accounts.isAccount(Number(mapId.slice(1)))
const demoShop=!instance&&!desktop&&(process.env.RIFTMARCH_DEMO_SHOP==='on'||(!external&&process.env.RIFTMARCH_DEMO_SHOP!=='off'))
const shopAccess=g=>demoShop&&/^p[0-9]+$/.test(g.hero.id)&&!accounts.isAccount(Number(g.hero.id.slice(1)))||canTest(g)
let accounts
// Only an explicitly selected local Solo owner gets the private test controls.
const soloTester=instance?.solo===true&&!external&&process.env.RIFTMARCH_SOLO_TESTER==='p'+instance.id
const canTest=g=>soloTester&&g.hero.id==='p'+instance.id||!instance&&!desktop&&(accounts.isOmni(Number(g.hero.id.slice(1)))||!!testerId&&g.hero.id===testerId&&!accounts.isAccount(Number(testerId.slice(1))))
const token=()=>randomBytes(32).toString('hex')
const hash=value=>createHash('sha256').update(value).digest('hex')
const cookie='riftmarch_'+port
const sessions=new Map()
// Only the transport survives a slow initial render. Never keep the avatar online.
const startupTickets=new Map()
function rememberStartup(id,s,now){
  if(!(s.startupUntil>now)||(!s.seq&&!instance))return
  const ticket={controller:s.controller,seq:s.seq,startupUntil:s.startupUntil}
  startupTickets.set(id,ticket)
  setTimeout(()=>{
    if(startupTickets.get(id)!==ticket)return
    startupTickets.delete(id)
    if(instance)parentPort.postMessage({expired:Number(id.slice(1))})
  },s.startupUntil-now).unref()
}
function loadingPacket(actions){
  return actions.every(a=>Array.isArray(a)&&a[0]==='move'&&a[1]===0&&a[2]===0)
}
let market,practice,exchange,territories,renown,ownerReview
import {awardWorld,restoreAwardWorld} from './underground-awards.js'
import {mineTimers,restoreMineTimers} from './mine-life.js'
import {oreTimers,restoreOreTimers} from './mining.js'
import {openRoster} from './roster-store.js'
function worldState(){
  return JSON.stringify({awardSave:awardWorld(realm.dungeons),mineTimers:mineTimers(realm.sim.rivals),ore:oreTimers(realm),market:market.snapshot(),exchange:exchange.serialize(),territories:territories.serialize(),renown:renown.serialize()})
}
let db,realm,worldWrite,playerWrite,travelerWrite,findPlayer,createPlayer,timer,dirty=false,lastFlush=0
function restoreDemo(g,saved){
  if(!shopAccess(g))return
  for(const id of ['rune','fireRune','voidRune']){
    const n=saved?.testRunes?.[id]
    if(Number.isSafeInteger(n)&&n>0&&n<=1000000)g.testRunes[id]=n
  }
  if(saved?.testUnlock===true){g.testUnlock=true;g.stats()}
}
function openWorld(){
  mkdirSync(folder,{recursive:true})
  db=new DatabaseSync(resolve(folder,'realm.sqlite'))
  db.exec(`PRAGMA journal_mode=TRUNCATE; PRAGMA synchronous=FULL;
    PRAGMA journal_size_limit=65536; PRAGMA max_page_count=4096;
    CREATE TABLE IF NOT EXISTS players(id INTEGER PRIMARY KEY, credential TEXT NOT NULL UNIQUE, profile TEXT);
    CREATE TABLE IF NOT EXISTS art_reviews(player INTEGER,asset TEXT,score INTEGER CHECK(score BETWEEN 1 AND 10),name TEXT,note TEXT,paint TEXT,updated INTEGER,PRIMARY KEY(player,asset));
    CREATE TABLE IF NOT EXISTS world(id INTEGER PRIMARY KEY, state TEXT NOT NULL);`)
  if(instance){
    db.exec('PRAGMA busy_timeout=3000')
    db.prepare('ATTACH DATABASE ? AS vault').run(instance.vault)
    // SQLite commits a trade, both inventories and this host's world together.
    travelerWrite=db.prepare('UPDATE vault.travelers SET profile=?,lastWorld=?,updated=?,level=?,gold=? WHERE id=?')
  }
  accounts=accountService(db,cookie,external,token,hash)
  const stored=db.prepare('SELECT state FROM world WHERE id=1').get()
  const state=stored?JSON.parse(stored.state):null
  // Restore shared resources and adventurers before admitting players.
  realm=new Realm(null,canTest,{encounters:true,
    iceMembers:new Set((process.env.RIFTMARCH_ICE_MEMBERS||'').split(',').map(id=>id.trim()).filter(id=>/^p[1-9]\d*$/.test(id)))})
  restoreOreTimers(realm,state?.ore||{})
  rosterStore=openRoster(db,realm.sim,state?.adventurers)
  bindIcefallRewards(db,realm)
  restoreMineTimers(realm.sim.rivals,state?.mineTimers??{})
  restoreAwardWorld(realm.dungeons,state?.awardSave)
  exchange=new Exchange(state?.exchange)
  exchange.online=owner=>realm.players.has(owner)
  realm.exchange=exchange
  realm.territories=territories=new Territories(realm.social,state?.territories)
  territories.guards=createSiegeGuards(realm.sim.rivals)
  realm.renown=renown=new Renown(state?.renown)
  renown.players=realm.players
  renown.hostedWorld=instance&&!instance.solo?instance.title:null
  renown.isOnline=id=>sessions.has(id)&&!ownerReview?.detached(id)&&Date.now()-sessions.get(id).last<12000
  renown.loadScores(db.prepare("SELECT 'p'||id AS id, 'Traveler '||id AS name, json_extract(profile,'$.xp') AS xp FROM players WHERE profile IS NOT NULL AND json_valid(profile)").iterate())
  if(!instance&&process.env.RIFTMARCH_PRACTICE!=='off')practice=addPracticePlayers(realm)
  if(state?.rivals&&Array.isArray(state.loot)){
    realm.sim.serial=state.serial||0
    realm.sim.loot=state.loot.filter(p=>p.expiresAt>Date.now()&&p.ownerId?.startsWith('p'))
    realm.sim.refreshLoot()
  }
  realm.marketService=realm.sim.marketService=market=new Market(state?.market)
  for(const g of realm.players.values())g.marketService=market
  worldWrite=db.prepare('INSERT INTO world(id,state) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET state=excluded.state WHERE state<>excluded.state')
  playerWrite=db.prepare('UPDATE players SET profile=?1 WHERE id=?2 AND profile IS NOT ?1')
  if(state?.rivals){
    worldWrite.run(worldState())
    db.exec('VACUUM')
  }
  // Restore a hunted avatar after restart even if its browser disconnected.
  if(!instance)for(const id of renown.people.keys()){
    if(!/^p[1-9][0-9]*$/.test(id)||!(renown.lockUntil(id)>Date.now()))continue
    const row=db.prepare('SELECT id,profile FROM players WHERE id=?').get(Number(id.slice(1)))
    if(!row?.profile)continue
    const saved=JSON.parse(row.profile)
    const g=realm.join(id,'Traveler '+row.id,saved)
    restoreDemo(g,saved)
    g.save=()=>{dirty=true;return true}
    sessions.set(id,{controller:token(),seq:1,last:0})
  }
  findPlayer=db.prepare('SELECT id,profile FROM players WHERE credential=?')
  createPlayer=db.prepare('INSERT INTO players(credential) VALUES(?)')
  realm.privateMapAccess=mapAccess
  ownerReview=openOwnerReview({enabled:!instance&&process.env.RIFTMARCH_REVIEW==='on',external,testerId,canTest,folder,realm,checkpoint:flush})
}
let rosterStore
function flush(force=false){
  db.exec('BEGIN IMMEDIATE')
  try{
    for(const id of sessions.keys()){
      if(ownerReview?.detached(id))continue
      renown.syncScore(realm.players.get(id))
      const profile=realm.profile(id)
      // A traveler has exactly one active worker. Its escrow and the winning
      // player's reward are committed by the same SQLite transaction.
      if(renown.hostedWorld)profile.hostedBounty=renown.people.get(id)?.bounty||0
      if(!(renown.lockUntil(id)>Date.now())&&profile.hero.hp>0&&isInsideInn(profile.hero.x,profile.hero.z))profile.innAt=Date.now()
      if(shopAccess(realm.players.get(id)))Object.assign(profile,{testUnlock:!!realm.players.get(id).testUnlock,testRunes:realm.players.get(id).testRunes})
      delete profile.savedAt
      const {x,z,yaw,hp,skull,bag,equipped,quiver,autocast,spellSlots,returnGate,cd,slow,healCd,root,immunity,fragile,stance,boosts,poison,weaken,potionCd,poisonTick,poisonSource}=profile.hero
      profile.hero={id:'hero',glyphs:profile.hero.glyphs,boltCount:profile.hero.boltCount,mineNotes:profile.hero.mineNotes,towerY:towerLevelAt(x,z,profile.hero.towerY)?.y,upper:!!profile.hero.upper,appearance:profile.hero.appearance,specialEnergy:profile.hero.specialEnergy,wardCharge:profile.hero.wardCharge,mealDelay:profile.hero.mealDelay,autoRetaliate:profile.hero.autoRetaliate,boundHome:profile.hero.boundHome,packs:profile.hero.packs,x,z,yaw,hp,skull,bag,equipped,quiver,autocast,spellSlots,returnGate,cd,slow,healCd,root,immunity,fragile,stance,boosts,poison,weaken,potionCd,poisonTick,poisonSource,aggro:{}}
      const payload=JSON.stringify(profile),player=Number(id.slice(1))
      playerWrite.run({'1':payload,'2':player})
      if(instance)travelerWrite.run(payload,instance.id,Date.now(),realm.players.get(id).hero.level,profile.gold,player)
    }
    if(force)rosterStore.saveAll()
    worldWrite.run(worldState())
    db.exec('COMMIT')
    dirty=false;lastFlush=Date.now()
  }catch(e){db.exec('ROLLBACK');throw e}
}
// Service transport continuously and commit at fixed gameplay boundaries.
let simPeak=0,savePeak=0,peak=0,late=0,windowStart=0
let lastTick=performance.now()
function advance(){
  const t=performance.now()
  if(!sessions.size){lastTick=t;return}
  if(t-windowStart>=10000){simPeak=savePeak=peak=late=0;windowStart=t}
  late=Math.max(late,t-lastTick-TICK_MS)
  const steps=Math.min(3,Math.floor((t-lastTick)/TICK_MS))
  if(!steps){serviceRoutes(3);return}
  lastTick+=steps*TICK_MS
  const now=Date.now()
  for(let i=0;i<steps;i++){practice?.(STEP);realm.step(STEP);ownerReview?.step(STEP)}
  // Only connected, persistent characters can claim a site or collect bank supplies.
  const participants=new Map()
  for(const [id,s] of sessions)if(now-s.last<=12000&&!ownerReview?.detached(id)){
    const g=realm.players.get(id)
    if(g)participants.set(id,g)
  }
  if(territories.tick(participants,steps*STEP))dirty=true
  if(renown.tick(realm.players,steps*STEP))dirty=true
  if(market.expire(now))dirty=true
  const simulated=performance.now()
  simPeak=Math.max(simPeak,simulated-t)
  if(rosterStore.tick(now))savePeak=Math.max(savePeak,performance.now()-simulated)
  if(dirty||now-lastFlush>=4000){
    flush()
    savePeak=Math.max(savePeak,performance.now()-simulated)
  }
  for(const [id,s] of sessions){
    if(ownerReview?.detached(id)){
      if(now-s.last>2000)ownerReview.halt(id)
      if(now-s.last<=12000)continue
      ownerReview.restore(id)
    }
    const g=realm.players.get(id)
    if(now-s.last>2000)g.move(0,0)
    if(now-s.last>(instance?45000:s.seq===0?60000:12000)&&!g.combatTimer&&!g.shortcut&&!(renown.lockUntil(id)>now)){
      realm.social.duels.leave(id);flush();realm.leave(id);sessions.delete(id)
      rememberStartup(id,s,now)
      if(instance&&!startupTickets.has(id))parentPort.postMessage({expired:Number(id.slice(1))})
    }
  }
  peak=Math.max(peak,performance.now()-t)
}
// Only the first local character can migrate from the standalone prototype.
function migrate(data){
  if(!data)return null
  const check=new Game({server:true})
  // A first-join browser import has no server history for Agility.
  const clean=check.readCharacter({...data,...craftData({}),eliteTokens:0,eliteCosmetics:[],agilityXP:0,agilityLevel:1,agilityRewards:{},recoveryLock:0})
  if(!clean)return null
  clean.xp=Math.min(MAX_XP,clean.xp)
  let spent=0
  for(const key in clean.levels){
    clean.levels[key]=Math.min(MAX_LEVEL,clean.levels[key])
    spent+=Math.max(0,clean.levels[key]-skillProgress(clean.skillXP[key]).level)
  }
  const remaining=Object.fromEntries(Object.keys(clean.levels).map(k=>[k,Math.max(0,clean.levels[k]-skillProgress(clean.skillXP[k]).level)]))
  clean.allocations=clean.allocations.filter(k=>remaining[k]-->0)
  clean.points=Math.max(0,earnedPoints(clean.xp,clean.pvpResetVersion)-spent)
  return clean
}
const socialActions=new Set(['duel','duelCounter','acceptDuel','declineDuel','forfeitDuel','pack','chat','invite','acceptParty','declineParty','leaveParty','trade','acceptTrade','cancelTrade','offer','confirmTrade'])
const none=new Set(['visitExchange','visitArena','toggleRetaliate','toggleSpecial','toggleStrafe','breakAway','chainSpecial','bindHome','claimKit','shop','bank','home','respawn','toggleRun','eat','depositAll'])
const integer=n=>Number.isSafeInteger(n)&&n>0
const duelActions=new Set(['toggleRetaliate','toggleSpecial','toggleStrafe','breakAway','chainSpecial','setWard','forfeitDuel','eat','use','move','walk','setStyle','setStance','setSpell','target','toggleRun','chat','unequip','equipOffhand'])
const gearChanges=new Set(['use','equipOffhand','unequip','setStyle','setSpell'])
function command(g,entry){
  if(!Array.isArray(entry)||g.inDuel()&&realm.social.duels.permits?.(g,entry)===false)return
  if(Array.isArray(entry)&&(entry[0]==='resetPreview'||entry[0]==='performReset')){
    if(instance||external||ownerReview?.detached(g.hero.id)){
      cancelReset(g)
      g.pvpReset={ok:false,reason:'Reset is available only in the private world.'}
      return
    }
    g.pvpReset=entry[0]==='resetPreview'?resetPreview(g):performReset(g,entry[1])
    if(g.pvpReset.reset)dirty=true
    return
  }
  if(g.shortcut&&entry[0]!=='ownerMap'&&!(entry[0]==='walk'&&g.shortcut.route.circuit)&&!['chat','move','setStance','setStyle','eat'].includes(entry?.[0]))return
  if(g.inDuel()&&Array.isArray(entry)&&gearChanges.has(entry[0]))return realm.social.duels.withGearChange(g,()=>applyCommand(g,entry))
  return applyCommand(g,entry)
}
function applyCommand(g,entry){
  if(!Array.isArray(entry))return
  const [op,a,b,c]=entry
  if(op==='ownerMap'&&(g.hero.immortal||g.vaultReview||mapAccess(g)))return jumpToMap(realm,g,a,b,c)
  if(op==='ownerMobility'){
    if(canTest(g)&&typeof a==='boolean'){
      g.ownerMobility=a
      if(a)g.energy=100
    }
    return
  }
  if(op==='undergroundAction'&&a&&typeof a==='object'&&!Array.isArray(a))return g.undergroundAction(a)
  if(op==='requestRevival'&&g.run&&g.hero.hp===0&&g.run.members.has(g.hero.id)){
    g.hero.reviveConsent=!g.hero.reviveConsent
    g.log(g.hero.reviveConsent?'Party revival allowed.':'Party revival cancelled.')
    return
  }
  if(op==='setAppearance')return g.setAppearance(a)
  if(g.hero.hp<=0&&op!=='respawn')return
  if(op==='assignGlyph'&&!g.inDuel())return g.assignGlyph(a)
  if(op==='modifyGear'&&!g.inDuel()&&typeof a==='string'&&typeof b==='string'&&Number.isSafeInteger(c)&&typeof entry[4]==='string')return g.modifyGear(a,b,c,entry[4])
  if(op==='fieldTrap'&&!g.inDuel()&&typeof a==='string'&&a.length<=32)return g.fieldTrap(a,b,c)
  if(op==='useSpecialist'&&!g.inDuel()&&typeof a==='string'&&typeof c==='string'&&c.length<=60)return g.useSpecialist(a,b,c)
  if(op==='shieldAction')return g.shieldAction()
  if(op==='setMasteryLoadout')return g.setMasteryLoadout(a)
  if(op==='useMastery'){
    if(typeof a==='string'&&typeof c==='string'&&c.length<=60&&(!g.inDuel()||g.duelRules()?.masteries))g.useMastery(a,b,c)
    return
  }
  if(g.inDuel()&&!duelActions.has(op))return
  if(op==='testItem'||op==='testLevels'){
    if(op==='testItem'&&[a,b,c].some(x=>typeof x==='string'&&x.includes('~')))return
    if(!shopAccess(g))return
    if(op==='testLevels'){
      if(typeof a!=='boolean')return
      g.testUnlock=a
      g.save()
      g.stats()
      g.log(a?'Test gear and spells unlocked.':'Normal level checks restored.')
      return
    }
    if(a==='equipHatchet'){
      if(!canTest(g)||typeof b!=='string'||!/^hatchet[0-9]+$/.test(b)||!Object.hasOwn(ITEMS,b))return
      if(g.equipped.weapon===b||!g.meetsRequirement(b,true))return
      const bagIndex=g.bag.indexOf(b)
      if(bagIndex>=0)return g.use(bagIndex)
      if(g.equipped.weapon&&(g.usedSlots(g.bag)>=PACK_SIZE||g.bag.length>=10000))return g.log('Free a slot for your current weapon.')
      const bankIndex=g.stash.indexOf(b)
      if(bankIndex>=0)g.stash.splice(bankIndex,1)
      g.bag.push(b)
      if(!g.use(g.bag.length-1)){
        g.bag.pop()
        if(bankIndex>=0)g.stash.splice(bankIndex,0,b)
      }
      return
    }
    if(a==='skillTool'){
      if(!canTest(g)||typeof b!=='string'||!['pick','rod','bait'].includes(b)||typeof c!=='string')return
      const {mining,fishing}=craftState(g,true)
      const tool=(b==='pick'?mining.picks:b==='rod'?fishing.rods:fishing.baits).find(t=>t.id===c)
      if(!tool||tool.level>(b==='pick'?mining.mining:fishing.level))return
      if(b==='pick'){
        if(mining.active||tool.level<=mining.picks.find(t=>t.id===mining.pick).level)return
        g.pick=tool.id
      }else{
        if(fishing.active)return
        if(b==='rod')g.lastRod=tool.id
        else g.lastBait=tool.id
      }
      g.log('Test shop · '+tool.name+' selected.')
      g.save()
      return
    }
    if(a==='setBox')return grantTestBox(g,b,ITEMS,SPELLS)
    if(typeof a!=='string'||!Object.hasOwn(ITEMS,a))return
    const stack=ITEMS[a].stackable
    if(!(stack?[1,25,100]:[1,5]).includes(b))return
    const space=PACK_SIZE-g.usedSlots(g.bag)
    if(stack?space<1&&!g.bag.includes(a):space<b)return g.log('Not enough pack space.')
    if(g.bag.length+b>10000)return g.log('Bank some supplies before adding more.')
    g.bag.push(...Array(b).fill(a))
    g.log('Test shop · '+ITEMS[a].name+' × '+b)
    g.save()
    return
  }
  if(op==='setWard')return g.setWard(a)
  if(op==='setStance'&&['balanced','accurate','aggressive','defensive'].includes(a))return g.setStance(a)
  if(op==='exchange'||op==='renown'){
    if(({exchange,renown})[op].command(g,entry))dirty=true
    return
  }
  if(socialActions.has(op))return realm.social.command(g,entry)
  if(op==='friendByName'&&typeof a==='string'&&a.length<=48){
    const key=a.trim().replace(/ +/g,' ')
    const target=[...realm.players.values()].find(other=>other.hero.name.toLowerCase()===key.toLowerCase())
    const row=!target&&instance&&db.prepare('SELECT id FROM vault.travelers WHERE name=?').get(key)
    const who=target?.hero.id||(row?'p'+row.id:null)
    const ok=who?g.friend(who,true):g.friendByName(key)
    g.friendReply={token:Number.isSafeInteger(b)?b:0,text:ok?'Friend added.':who===g.hero.id?'That is your name.':g.friends.includes(who)?'Already on your list.':'Could not add that name. Check the spelling and try again.'}
    return ok
  }
  if(op==='friend'&&typeof a==='string'&&typeof b==='boolean')return g.friend(a,b)
  if(op==='follow'&&typeof a==='string')return g.follow(a)
  if(op==='sell')return market.sell(g,a,b)
  if(op==='buyResale')return market.buy(g,a,b)
  if(op==='visitTraveler'&&(a==null||typeof a==='string'))return g.visitTraveler(a)
  if(none.has(op))return g[op]()
  if(op==='glide'&&typeof a==='string')return g.glide(a)
  if(op==='enterGate'&&typeof a==='string')return g.enterGate(a)
  if(op==='tryObstacle'&&typeof a==='string')return g.tryObstacle(a)
  if(op==='petDragon')return g.petDragon()
  if(op==='useShortcut'&&typeof a==='string')return g.useShortcut(a)
  if(op==='galleryStairs'&&Number.isSafeInteger(a))return g.galleryStairs(a)
  if(['fish','woodcraft','mine','jewel','enchant','profession'].includes(op))return craftCommand(g,entry)
  if(op==='tomato'&&typeof a==='string')return g.tomato(a)
  if(op==='towerStairs'&&entry.length===2&&Number.isSafeInteger(a))return g.towerStairs(a)
  if(op==='scopePoint'){
    if(g.skywatchAccess&&g.hero.galleryY===114&&Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a)<=425&&b>=-1520&&b<=177)
      g.scopePoint={x:a,z:b,until:Date.now()+1400}
    return
  }
  if(op==='fireSkyOrb')return g.fireSkyOrb(a,b,c)
  if(op==='walk'&&Number.isFinite(a)&&Number.isFinite(b))return g.walk(a,b,c===true,Number.isFinite(entry[4])?entry[4]:undefined)
  if(op==='move'&&Number.isFinite(a)&&Number.isFinite(b)){
    const scale=Math.max(1,Math.hypot(a,b));return g.move(a/scale,b/scale)
  }
  if(op==='target'&&(a===null||typeof a==='string')){
    if(a===null)g.goal=null
    return g.target(a)
  }
  if(op==='unequip'&&['weapon','shield','armor','helm','legs','boots','gloves','cape','necklace','ring','ammo'].includes(a))return g.unequip(a)
  if((op==='use'||op==='equipOffhand')&&Number.isSafeInteger(a)&&a>=0&&a<g.bag.length){
    if(b!==undefined&&b!==g.bag[a])return
    return g[op](a)
  }
  if(op==='drop')return g.drop(a,b,realm.sim)
  if(op==='inspectLoot'&&typeof a==='string')return g.inspectLoot(a)
  if(op==='takeAll'&&typeof a==='string')return g.takeAll(a)
  if(op==='take'&&typeof a==='string'&&Number.isSafeInteger(b)&&integer(c)){
    if(entry.length>4&&b>=0&&entry[4]!==g.visibleLoot.find(p=>p.id===a)?.items[b])return
    return g.take(a,b,c)
  }
  if(op==='train'&&typeof a==='string'&&Object.hasOwn(SKILLS,a))return g.train(a)
  if(op==='bindSpell')return g.bindSpell(a,b)
  if(op==='setSpell'&&typeof a==='string'&&Object.hasOwn(SPELLS,a))return g.setSpell(a)
  if(op==='setStyle'&&['melee','ranged','magic'].includes(a))return g.setStyle(a)
  if((op==='depositGold'||op==='withdrawGold')&&integer(a))return g[op](a)
  if(['buy','withdraw','deposit'].includes(op)&&typeof a==='string'&&Object.hasOwn(ITEMS,a)&&integer(b)){
    if(op==='buy'&&b!==1&&!(ITEMS[a].stackable&&b===10))return
    return g[op](a,b)
  }
}
import {encodeMarkers} from './marker-sync.js'
function snapshot(id,chatSeen,ack){
  market.expire()
  const g=realm.players.get(id),s=sessions.get(id)
  const worldTick=realm.worldTick??0,h=g?.hero
  const timing={worldTick,rulesVersion,acceptedSeq:s?.seq??0,remainingPath:h?.route?.steps?.slice(0,16)??[],
    deadlines:{impacts:(g?.pendingStrikes??[]).filter(q=>q.a===h||q.b===h).map(q=>q.dueTick).filter(Number.isFinite),attack:worldTick+ticks(h?.cd),food:worldTick+ticks(h?.mealDelay),root:worldTick+ticks(h?.root),nextTick:worldTick+1}}
  const preview=ownerReview?.snapshot(id)
  if(preview)return {...preview,...timing,gridVersion,weather:realm.weather||'Clear',simAt:performance.timeOrigin+lastTick,population:1}
  const now=Date.now()
  let updates
  if(!s.refreshAt||now>=s.refreshAt){
    s.refreshAt=now+400
    const friendRows=g.friends.map(key=>{
      const online=realm.players.get(key)?.hero
      if(online)return {id:key,name:online.name,online:true}
      if(key.startsWith('p')){
        const name=g.friendLookup(key)?.name||'Traveler '+key.slice(1)
        return {id:key,name,online:false}
      }
      const bot=realm.sim.rivals.find(a=>a.id===key)
      return {id:key,name:bot?.name||'Adventurer',online:!!bot&&!bot.dormant,npc:true}
    })
    updates={friendRows,friendReply:g.friendReply,huntLock:renown.lockUntil(id)||0,exchange:exchange.snapshot(g),party:territories.snapshot(g),renown:renown.snapshot(g)}
  }
  const refreshMap=!s.mapAt||now>=s.mapAt
  if(refreshMap)s.mapAt=now+1000
  const packet=realm.snapshot(id,chatSeen,refreshMap)
  if(refreshMap)encodeMarkers(s,packet,ack)
  return {...packet,...timing,gridVersion,...updates,privateMap:mapAccess(g),ownerMobility:g.ownerMobility,mapTravelMessage:g.mapTravelMessage,ownerReview:ownerReview?.state(g),...(shopAccess(g)?{testImmortal:!!g.hero.immortal,testShop:true,testRunes:g.testRunes,testUnlock:!!g.testUnlock}:{}),weather:realm.weather||'Clear',simAt:performance.timeOrigin+lastTick,market:market.snapshot(),population:sessions.size}
}
function reply(res,status,body){
  const data=JSON.stringify(body)
  const headers={'Content-Type':'application/json'}
  if(status===200&&['/sync','/adventure/sync'].includes(res.req.url)&&data.length>=1500&&
    /(?:^|,)\s*gzip\s*(?:,|$)/i.test(res.req.headers['accept-encoding']||'')){
    const bytes=gzipSync(data,{level:1})
    res.writeHead(status,{...headers,'Vary':'Accept-Encoding','Content-Encoding':'gzip','Content-Length':bytes.length})
    return res.end(bytes)
  }
  res.writeHead(status,headers)
  res.end(data)
}
const server=createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('X-Frame-Options','DENY')
  if(req.headers.host!==allowedHost)return reply(res,403,{})
  try{
    if(supportsAdventure&&req.method==='GET'&&['/adventure','/adventure/play'].includes(req.url)){
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'})
      return res.end(readFileSync(html))
    }
    if(desktop&&!req.url.startsWith('/adventure/')&&!req.url.startsWith('/studio/')&&
      !['/health','/private-build','/favicon.ico','/sunset.webp'].includes(req.url))return reply(res,404,{})
    if(!autoReload&&!external&&req.method==='GET'&&req.url==='/private-build')return reply(res,200,{revision:desktop?readBuild():null})
    if(autoReload&&req.method==='GET'&&req.url==='/private-build')return reply(res,200,{revision:readBuild()===activeBuild?activeBuild:null})
    if(req.method==='GET'&&req.url==='/favicon.ico'){res.writeHead(204);return res.end()}
    if(req.method==='GET'&&req.url==='/sunset.webp'){
      const art=readFileSync('sunset.webp')
      res.writeHead(200,{'Content-Type':'image/webp'})
      return res.end(art)
    }
    if(req.method==='GET'&&['/','/welcome','/play','/live','/arena'].includes(req.url)){
      const welcome=req.url==='/welcome'||(req.url==='/'&&external&&!accounts.current(req))
      const file=readFileSync(welcome?'welcome.html':html)
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'})
      return res.end(file)
    }
    if(req.method==='GET'&&['/loot','/atlas','/plan'].includes(req.url)){
      const file=resolve(html,'../'+({'/loot':'Riftmarch-Loot.html','/atlas':'Atlas.html','/plan':'Plan.html'})[req.url])
      if(!existsSync(file))return reply(res,404,{})
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'})
      return res.end(readFileSync(file))
    }
    if(req.method==='GET'&&['/guide','/wiki'].includes(req.url)){
      res.writeHead(302,{Location:'/loot#item'})
      return res.end()
    }
    if(req.method==='GET'&&req.url==='/atelier'){
      const path=resolve(html,'../Riftmarch-Atelier.html')
      if(!existsSync(path))return reply(res,404,{error:'Page unavailable.'})
      const file=readFileSync(path)
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'})
      return res.end(file)
    }
    if(req.method==='GET'&&req.url.startsWith('/review-fit/')){
      const parts=['armor','weapon','cape','helm','legs','boots','gloves']
      const file=part=>resolve('../tencent/staged/studio-celestial'+part+'.glb')
      if(req.url==='/review-fit/list')return reply(res,200,parts.filter(part=>existsSync(file(part))))
      const part=parts.find(part=>req.url==='/review-fit/'+part+'.glb')
      if(!part||!existsSync(file(part)))return reply(res,404,{error:'Fitting unavailable'})
      res.writeHead(200,{'Content-Type':'model/gltf-binary','Cache-Control':'no-store'})
      return res.end(readFileSync(file(part)))
    }
    if(req.method==='GET'&&req.url==='/review-sun.glb'&&existsSync('../tencent/staged/studio-sungiant.glb')){
      res.writeHead(200,{'Content-Type':'model/gltf-binary'})
      return res.end(readFileSync('../tencent/staged/studio-sungiant.glb'))
    }
    if(req.method==='GET'&&req.url.startsWith('/studio/')){
      const asset=studioAssets.find(a=>req.url==='/studio/'+a.id+'.glb')
      if(!asset||!existsSync(resolve('studio',asset.id+'.glb')))return reply(res,404,{error:'Unknown model.'})
      const file=readFileSync(resolve('studio',asset.id+'.glb'))
      res.writeHead(200,{'Content-Type':'model/gltf-binary'})
      return res.end(file)
    }
    if(req.method==='GET'&&req.url==='/owner-atlas'){
      const secret=(req.headers.cookie||'').split(/; */).find(c=>c.startsWith(cookie+'='))?.slice(cookie.length+1)
      const row=ownerReview&&!external&&secret&&!accounts.current(req)?findPlayer.get(hash(secret)):null
      const g=row&&realm.players.get('p'+row.id)
      const file=resolve(html,'../Atlas.html')
      if(!g||!canTest(g)||!sessions.has(g.hero.id)||!existsSync(file))return reply(res,404,{})
      res.setHeader('X-Frame-Options','SAMEORIGIN')
      res.setHeader('Content-Security-Policy',"frame-ancestors 'self'; default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline' 'unsafe-eval' blob:; img-src data: blob:; worker-src blob:; base-uri 'none'; form-action 'none'")
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'})
      return res.end(readFileSync(file))
    }
    if(req.method==='GET'&&req.url==='/health')return reply(res,200,{game:'Riftmarch',online:sessions.size})
    if(req.method!=='POST'||req.headers.origin!==origin||req.headers['content-type']!=='application/json')return reply(res,403,{})
    let body=''
    req.setEncoding('utf8')
    for await(const chunk of req){
      body+=chunk
      if(body.length>(req.url==='/join'?400000:8192))return reply(res,413,{})
    }
    let data
    try{data=JSON.parse(body)}catch{return reply(res,400,{})}
    if(!data||typeof data!=='object')return reply(res,400,{})
    if(supportsAdventure&&req.url.startsWith('/adventure/')){
      const [code,headers,body]=await adventures().handle(req,res,req.url.slice(11),data)
      for(const [key,value] of Object.entries(headers))res.setHeader(key,value)
      return reply(res,code,body)
    }
    if(desktop)return reply(res,404,{})
    let {secret,guest,account}=identity(req)
    if(req.url==='/startup'&&!external&&guest&&'p'+guest.id===testerId){
      console.log('Private client',JSON.stringify([Date.now(),String(data.stage).slice(0,150),!!data.hidden]))
      return reply(res,200,{})
    }
    if(req.url==='/startup')return reply(res,200,{})
    if(req.url.startsWith('/account/'))return await accounts.handle(req,res,data,account,!!guest,reply)
    let row=account||guest
    if(req.url==='/review-ratings'){
      if(!row||(!account&&'p'+row.id!==testerId))return reply(res,403,{})
      if(data.asset!==undefined){
        const {asset,name,note,score,paint}=data
        if(typeof asset!=='string'||!asset.length||asset.length>180||
          typeof name!=='string'||name.length>110||typeof note!=='string'||note.length>240||
          typeof paint!=='string'||paint.length>100||!Number.isInteger(score)||score<1||score>10)
          return reply(res,400,{})
        db.prepare('INSERT OR REPLACE INTO art_reviews VALUES(?,?,?,?,?,?,?)').run(row.id,asset,score,name,note,paint,Date.now())
      }
      return reply(res,200,db.prepare('SELECT asset,score,name,note,paint,updated FROM art_reviews WHERE player=?').all(row.id))
    }
    if(req.url==='/review-character'){
      const h=row&&(realm.players.get('p'+row.id)?.hero||JSON.parse(row.profile||'{}').hero)
      if(!h)return reply(res,200,{})
      const {equipped,style,armed,armored,tier,stance,capeColor,variant,color}=h
      return reply(res,200,{equipped,style,armed,armored,tier,stance,capeColor,variant,color})
    }
    if(req.url==='/join'){
      if(data.rulesVersion!==rulesVersion||data.gridVersion!==gridVersion||process.env.RIFTMARCH_REVIEW==='on'&&data.mapRevision!=='09.12A.15')
        return reply(res,426,{error:'New Wilderness map available. Refresh to load the matching build.'})
      if(external&&!account)return reply(res,401,{error:'Sign in to play.'})
      if(!row){
        secret=token()
        row={id:Number(createPlayer.run(hash(secret)).lastInsertRowid)}
      }
      if(!account)res.setHeader('Set-Cookie',cookie+'='+secret+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=31536000')
      const id='p'+row.id
      const legacy=!external&&!account&&row.id===1&&!row.profile?migrate(data.legacy):null
      startupTickets.delete(id)
      attachPlayer(row,legacy)
      const last=Date.now()
      const s={controller:token(),seq:0,last,startupUntil:last+60000}
      sessions.set(id,s)
      flush()
      return reply(res,200,{playerId:id,controller:s.controller,imported:!!legacy,state:snapshot(id)})
    }
    if(req.url!=='/sync')return reply(res,401,{})
    const [status,headers,state]=syncState(row,data)
    for(const [name,value] of Object.entries(headers))res.setHeader(name,value)
    return reply(res,status,state)
  }catch(e){console.error('Realm request failed',e.message);reply(res,500,{})}
})
function attachPlayer(row,legacy=null){
  const id='p'+row.id
  ownerReview?.restore(id)
  let g=realm.players.get(id)
  if(!g){
    const saved=row.profile?JSON.parse(row.profile):null
    g=realm.join(id,row.name||'Traveler '+row.id,saved||legacy)
    if(renown.hostedWorld){
      const hunter=renown.profile(g)
      hunter.bounty=Number.isSafeInteger(saved?.hostedBounty)&&saved.hostedBounty>0?saved.hostedBounty:0
      delete hunter.tips
      delete hunter.lockedUntil
    }
    if(legacy&&Math.abs(g.hero.x)<=425&&g.hero.z<=-896)g.teleportTo()
    g.enterAfterRest(saved)
    restoreDemo(g,saved)
  }
  cancelReset(g)
  g.pvpReset=null
  const names=new Map()
  const lookup=instance?db.prepare('SELECT name FROM vault.travelers WHERE id=?'):null
  g.friendLookup=key=>{
    if(!/^p[1-9][0-9]{0,14}$/.test(key))return
    const active=realm.players.get(key)?.hero
    if(active)return active
    if(!lookup)return
    if(!names.has(key)){
      const row=lookup.get(Number(key.slice(1)))
      if(row&&names.size<100)names.set(key,{id:key,player:true,name:row.name})
    }
    return names.get(key)
  }
  g.resetBusy=()=>Array.from(exchange.rows.values()).some(row=>row.owner===id)
  g.save=()=>{dirty=true;return true}
  if(canTest(g)){
    if(!external&&id===testerId&&process.env.RIFTMARCH_VAULT_REVIEW==='on'){
      g.vaultReview=true
      Object.defineProperty(g.hero,'immortal',{value:false})
    }
    g.ownerMobility??=true
    if(g.ownerMobility)g.energy=100
  }else delete g.ownerMobility
  g.move(0,0)
  if(g.goal?.stairIndex!=null)g.goal=g.hero.route=null
}
function identity(req){
    let secret=(req.headers.cookie||'').split('; ').find(c=>c.startsWith(cookie+'='))?.slice(cookie.length+1)
    const guest=!external&&secret?findPlayer.get(hash(secret)):null
    const account=accounts.current(req)
    return {secret,guest,account}
}
import {statSync} from 'node:fs'
import {appendFile,rename} from 'node:fs/promises'
const metricsPath=resolve(folder,'running-fps.ndjson')
let writingMetrics=false
async function saveMetrics(s,rows){
  if(writingMetrics||!Array.isArray(rows)||rows.length!==2||Date.now()-(s.metricsAt||0)<15000)return
  if(!rows.every(r=>r&&Number.isFinite(r.fps)&&Number.isFinite(r.seconds)))return
  s.metricsAt=Date.now()
  writingMetrics=true
  try{
    const lines=rows.map(r=>{
      const out={received:s.metricsAt,clientStamp:/^[a-f0-9]{8}$/.test(r.clientStamp)?r.clientStamp:null,build:/^09[.]12A[.]\d{2}$/.test(r.build)?r.build:null,wild:r.area==='wild',ultra:r.quality==='ultra',throttled:!!r.throttled}
      for(const key of ['frames','movePct','startup','resumed','fps','minFps','pacedPct','updateMs','runFps','runSeconds','seconds','moveFps','frameP95Ms','worstFrameMs','stallUpdateMs','stallSceneMs','stallHudMs','stallStartDelayMs','stallFirstFrame','stallResume','over100ms','sceneMs','hudMs','syncP95Ms','syncP50Ms','simulationPeakMs','savePeakMs','serverPeakMs','serverLateMs','bufferMs','syncErrors','pixels','triangles','emptyFrames','combatPct','drawCalls'])if(Number.isFinite(r[key]))out[key]=r[key]
      return JSON.stringify(out)+'\n'
    }).join('')
    if(existsSync(metricsPath)&&statSync(metricsPath).size>=512*1024)await rename(metricsPath,metricsPath+'.previous')
    await appendFile(metricsPath,lines,{mode:0o600})
  }catch{console.warn('Performance log unavailable')}finally{writingMetrics=false}
}
function syncState(row,data){
    if(!row)return [401,{},{}]
    const id='p'+row.id,active=sessions.get(id)
    const s=active??startupTickets.get(id)
    if(!s||(!active&&s.startupUntil<=Date.now()))return [401,{},{}]
    if(data.rulesVersion!==rulesVersion||data.gridVersion!==gridVersion)return [426,{},{}]
    if(data.controller!==s.controller)return [409,{},{}]
    if(!integer(data.seq)||!Array.isArray(data.actions)||data.actions.length>32)return [400,{},{}]
    // A socket can lose both replies after accepting two pipelined inputs.
    // Allow an explicit retry for the preceding sequence without replaying either action.
    const recovery=data.recoverNext===true&&data.seq===s.seq-1
    if((data.seq<s.seq&&!recovery)||data.seq>s.seq+1||data.seq<1)return [400,{},{}]
    const loading=loadingPacket(data.actions)
    if(!active){
      if(!loading||!row.profile)return [401,{},{}]
      attachPlayer(row)
      startupTickets.delete(id)
      sessions.set(id,s)
    }
    s.last=Date.now()
    if(data.seq>s.seq){
      if(!loading)s.startupUntil=0
      if(!external&&id===testerId&&data.metrics)void saveMetrics(s,data.metrics)
      const g=realm.players.get(id)??ownerReview?.detached(id)
      for(const action of data.actions){
        if(!Array.isArray(action))continue
        if(action[0]==='exchange'||action[0]==='renown')s.refreshAt=0
        if(action[0]==='ownerMap')s.mapAt=s.refreshAt=0
        const controller=s.controller
        const food=action[0]==='use'&&Number.isSafeInteger(action[1])?g.bag[action[1]]:null
        const at=(realm.worldTick??0)+1+Math.max(0,Math.floor((performance.now()-lastTick)/TICK_MS))
        enqueue(g,action[0],()=>{
          if(sessions.get(id)?.controller!==controller)return
          if(food&&action[2]===food&&g.bag[action[1]]!==food&&['food','potion'].includes(ITEMS[food]?.slot)){
            action[1]=g.bag.indexOf(food)
            if(action[1]<0)return
          }
          if((action[0]==='ownerMap'&&(accounts.isOmni(row.id)||mapAccess(g)))||!ownerReview?.command(g,action))command(g,action)
        },at)
      }
      s.seq=data.seq
    }
    if(dirty)flush()
    return [200,{'X-Sim-Peak':simPeak.toFixed(2),'X-Save-Peak':savePeak.toFixed(2),
      'X-Tick-Peak':peak.toFixed(2),'X-Tick-Late':late.toFixed(2)},snapshot(id,data.chatSeen,data.markerVersion)]
}

const sockets=new WebSocketServer({noServer:true,maxPayload:32768,perMessageDeflate:{
  serverNoContextTakeover:true,clientNoContextTakeover:true,threshold:1500,zlibDeflateOptions:{level:1}
}})
server.on('upgrade',(req,socket,head)=>{
  const hosted=supportsAdventure&&req.url==='/adventure/sync'
  if(req.headers.host!==allowedHost||req.headers.origin!==origin||(!hosted&&(desktop||!['/sync','/sync?delta=0'].includes(req.url)))){
    return socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n')
  }
  sockets.handleUpgrade(req,socket,head,ws=>{
    const encode=hosted||req.url==='/sync'?globalThis.SyncDelta.encoder(true):JSON.stringify
    // A disconnected client can leave a half-open transport after session expiry.
    const idle=setTimeout(()=>ws.terminate(),60000)
    ws.once('close',()=>clearTimeout(idle))
    ws.on('error',()=>ws.terminate())
    ws.on('message',async(bytes,binary)=>{
      idle.refresh()
      if(ws.bufferedAmount>1048576)return ws.terminate()
      const body=bytes.toString()
      if(body.length>8192)return ws.send('[413,{},{}]')
      let data
      try{data=JSON.parse(body)}catch{return ws.send('[400,{},{}]')}
      if(binary||!data||typeof data!=='object')return ws.send('[400,{},{}]')
      try{
        // Recheck account expiration and revocation on every message.
        const client=hosted?null:identity(req)
        const [status,headers,state]=hosted
          ?await adventures().handle(req,null,'sync',data)
          :syncState(client.account||client.guest,data)
        if(ws.readyState!==1)return
        ws.send(status===200?'[200,'+JSON.stringify(headers)+','+encode(state)+']':JSON.stringify([status,headers,state]))
      }catch(error){
        console.error('Realm socket failed',error.message)
        ws.terminate()
      }
    })
  })
})

// Realm workers receive only authenticated lobby commands. They never open a port.
// A single traveler record moves with the player, while each host keeps world state.
function startAdventureRealm(){
  openWorld()
  const traveler=db.prepare('SELECT id,name,profile,lastWorld FROM vault.travelers WHERE id=?')
  const remember=db.prepare('INSERT OR IGNORE INTO players(id,credential) VALUES(?,?)')
  function respond({id,op,data}){
    const key='p'+id
    if(op==='join'){
      if(data.gridVersion!==gridVersion||data.rulesVersion!==rulesVersion)return [426,{},{}]
      const row=traveler.get(id)
      if(!row)return [401,{},{}]
      if(row.profile&&row.lastWorld!==instance.id){
        // In another world the old location, dungeon and encounter are invalid.
        const profile=JSON.parse(row.profile)
        Object.assign(profile.hero,{x:.5,z:2.5,upper:false,towerY:undefined,returnGate:undefined})
        delete profile.innAt
        row.profile=JSON.stringify(profile)
      }
      remember.run(id,hash(token()))
      startupTickets.delete(key)
      attachPlayer(row)
      if(!row.profile&&data.appearance)realm.players.get(key).setAppearance(data.appearance)
      const last=Date.now()
      // On a cold GPU the first frame can take longer than the active session.
      // Keep the transport only, and drop the avatar at the usual idle limit.
      const s={controller:token(),seq:0,last,startupUntil:last+180000}
      sessions.set(key,s)
      flush()
      return [200,{},{playerId:key,controller:s.controller,state:snapshot(key)}]
    }
    if(op==='leave'){
      const g=realm.players.get(key)
      startupTickets.delete(key)
      if(g&&(g.combatTimer>0||g.shortcut||renown.lockUntil(key)>Date.now()))
        return [409,{},{error:'Leave combat and finish your crossing before leaving.'}]
      if(g){
        realm.social.duels.leave(key)
        flush()
        realm.leave(key)
        sessions.delete(key)
      }
      return [200,{},{}]
    }
    if(op==='sync')return syncState(startupTickets.has(key)?traveler.get(id):{id},data)
    return [404,{},{}]
  }
  parentPort.on('message',msg=>{
    if(msg.op==='stop'){
      clearInterval(timer)
      flush(true)
      db.close()
      parentPort.close()
      return
    }
    try{parentPort.postMessage({n:msg.n,value:JSON.stringify(respond(msg))})}
    catch(e){
      console.error('Adventure request failed',e.message)
      parentPort.postMessage({n:msg.n,value:'[500,{},{"error":"Could not confirm this action."}]'})
    }
  })
  timer=setInterval(advance,12)
}

if(instance)startAdventureRealm()
else server.listen(port,host,()=>{
  if(desktop&&process.send){
    // Only the bundled desktop parent owns this private lifetime channel.
    process.once('disconnect',()=>stop())
    process.on('message',message=>{if(message==='save-and-stop')stop()})
    process.send({ready:readBuild(),port})
  }
  if(!desktop){
    openWorld()
    timer=setInterval(advance,12)
  }
  if(autoReload)setInterval(()=>{
    let next
    try{next=readBuild()}catch{return}
    if(!next||next===activeBuild||lobby?.active)return
    for(const id of sessions.keys()){
      const g=realm.players.get(id)
      if(g?.run||g?.inDuel?.()||g?.hero?.foe||g?.shortcut||realm.social.trades.has(id))return
    }
    console.log('Activating completed private build',next)
    stop(true)
  },3000).unref()
  console.log('Riftmarch ready at '+origin)
  if(process.argv.includes('--open')&&process.platform==='win32'){
    spawn('explorer.exe',[origin+'/'],{windowsHide:true,stdio:'ignore'}).unref()
  }
})
let stopping=false
async function stop(reload=false){
  if(stopping)return
  stopping=true
  clearInterval(timer)
  server.close()
  if(lobby)await lobby.stop()
  localRoom?.close()
  if(db){flush(true);db.close()}
  ownerReview?.close()
  if(reload===true)process.execve(process.execPath,process.argv,process.env)
  process.exit(0)
}
process.once('SIGINT',stop)
process.once('SIGTERM',stop)

