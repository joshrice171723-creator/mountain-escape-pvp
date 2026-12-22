import {fieldReceipt} from './field-motion.js'
import {combatDistance,shotClear} from './combat-grid.js'
import {instanceAt} from './instances.js'
import {monsterDetect} from './monster-ranges.js'
import {gridVersion} from './grid-version.js'
import {restoreGrid} from './grid-save.js'
import {attachRevival} from './dungeon-revival.js'
import {matchFounders,stepFounders} from './founder-arena.js'
import {founderWorld} from './founder-court.js'
import {herbSnapshot} from './profession-sources.js'
import {trapSnapshot,clearTraps} from './field-traps.js'
import {beginRound,endRound,pump,STEP} from './gameplay-clock.js'
import {assignPreferences} from './rival-mastery.js'
import {concealedFrom} from './mastery-visibility.js'
import {SkyOrb} from './sky-orb.js'
import {mineTimers,mineAggressive} from './mine-life.js'
import {awardWorld,restoreAwardWorld,awardView,recordContribution} from './underground-awards.js'
import {DungeonRuns} from './dungeon-runs.js'
import {dungeonAt} from './dungeons.js'
import {clearCatchMob} from './fishing-encounter.js'
import {craftState,tickCraft} from './craft.js'
import {earnedRank,victories} from './arena-ranks.js'
import {volley} from './ice-volley.js'
import {bindIceAccess} from './ice-access.js'
import {densitySites} from './density-sites.js'
import {createPrison,gateRemaining} from './prison.js'
import {tickProspectors} from './mining.js'
import {actor,campCreature,slots} from './game.js'
import {activateRoster} from './district-activate.js'
import {createRivalCaps} from './district-rival-caps.js'
import {syncElites} from './district-elites.js'
import {Social} from './social.js'
import {Game,exposedRunStep} from './game.js'
import {forecast,conditions} from './weather.js'

function restoreIceCamp(prior,site,i){
  if(prior.healthRules===1&&site.z> -800&&!site.iceSpider&&!prior.name?.startsWith('Frost Giant'))return prior
  const fresh=campCreature(site,i)
  if(prior.healthRules===1&&prior.form===fresh.form&&prior.name===fresh.name&&prior.biome===fresh.biome)return prior
  const hp=prior.hp>0?Math.max(1,Math.round(fresh.maxHp*prior.hp/prior.maxHp)):0
  for(const k of ['density','level','beastSkill','rank','form','name','biome','species','style','spell','maxHp','defence','resistances','gearPower','tint'])
    prior[k]=fresh[k]
  return Object.assign(prior,{healthRules:1,hp,gold:hp?fresh.gold:0,eliteTier:fresh.eliteTier,eliteTarget:null,eliteWarning:null})
}

const publicEvents=new Set(['areaImpact','pageWarning','pageImpact','dragonPet','tomato','attack','damage','heal','cast','fizzle'])
import {jointHunt} from './npc-social.js'
function publicActor(a,self){
  const {id,name,x,z,hp,maxHp,yaw,moving,attack,hurt,dead,style,skull,color,armed,armored,tier,level,variant,rank,slow,player}=a
  const visible={id,name,mineSlot:a.mineSlot,mineZone:a.mineZone,kind:a.kind,mineWarning:a.mineWarning,gridFootprint:a.gridFootprint,mineNotes:a.mineNotes,tileTrail:a.tileTrail,tileTick:a.tileTick,tileOrigin:a.tileOrigin,gridMotion:a.gridMotion,ward:a.ward,rosterId:a.rosterId,interest:a.interest,x,z,upper:!!a.upper,stance:a.stance,running:a.running,species:a.species,form:a.form,biome:a.biome,boss:a.boss,dragonType:a.dragonType,warning:a.warning,equipped:a.equipped,yaw,moving,attack,hurt,dead,style,skull,color,armed,armored,tier,level,variant,slow,player,foe:self(a.foe)}
  // Other clients need an appearance and health bar, never a skill sheet.
  if(a.name==='Iron wardens'&&a.hp>0){
    // The locked shield angle can outlast its wind-up. Clear a previous
    // snapshot explicitly when the block ends, including on a stagger.
    visible.guarding=a.guarding?{yaw:a.guarding.yaw,until:a.guarding.until}:null
  }
  if(a.eliteTier)Object.assign(visible,{eliteTier:a.eliteTier,eliteCounter:a.eliteCounter,summitName:a.summitName,eliteWarning:a.eliteWarning})
  if(a.shortcutY!=null)visible.shortcutY=a.shortcutY
  if(a.galleryY)visible.galleryY=a.galleryY
  if(a.logPose)visible.logPose=a.logPose
  if(a.obstaclePhase!=null)visible.obstaclePhase=a.obstaclePhase
  if(a.glider)visible.glider=a.glider
  if(a.towerY!=null)visible.towerY=a.towerY
  if(player)return {...visible,reviveConsent:!!a.reviveConsent,appearance:a.appearance,hp:Math.ceil(100*hp/maxHp),maxHp:100,inactive:a.inactive,title:a.title,capeColor:a.capeColor}
  return {...visible,hp,maxHp,rank,playerDefence:a.playerDefence,playerMagic:a.playerMagic,beastSkill:a.beastSkill,beastMagic:a.beastMagic,resistances:a.resistances,defence:a.defence,fragile:a.fragile}
}

import {installRivals} from './game.js'
import {restoreRivals} from './npc-roster.js'
export class Realm {
  constructor(state=null,canTest=()=>false,{encounters=false,iceMembers=new Set(),fireKeys=new Set()}={}){
    this.canTest=canTest
    this.iceMembers=iceMembers
    this.fireKeys=fireKeys
    this.players=new Map()
    this.social=new Social(this)
    this.dungeons=new DungeonRuns(this,actor)
    if(state?.awardSave)restoreAwardWorld(this.dungeons,state.awardSave)
    this.skyOrb=new SkyOrb(this)
    this.social.duels.onResult=(winner,loser)=>this.renown?.duelResult?.(winner,loser)
    const sim=new Game({server:true})
    this.sim=sim
    sim.sameParty=(a,b)=>this.social.sameParty(a,b)
    sim.partyTarget=a=>{
      const party=this.social.parties.get(a.id)
      if(!party)return null
      for(const id of party){
        const ally=this.players.get(id)
        if(ally?.targetId&&ally.hero.hp>0&&Math.hypot(a.x-ally.hero.x,a.z-ally.hero.z)<8)return ally.targetId
      }
      return null
    }
    const savedRoster=state?.rivals?.filter(a=>a.rosterId)
    if(state){
      if(state.gridVersion!=null&&state.gridVersion!==gridVersion)throw Error('Unsupported world position version')
      sim.rivals=structuredClone(state.rivals)
      sim.loot=state.loot
      sim.serial=state.serial
    }
    sim.ensureBosses()
    if(encounters){
      const saved=sim.rivals.splice(720)
      for(const a of sim.rivals)if(a.rosterId&&a.districtRole==='reserve')a.dormant=true
      activateRoster(sim.rivals)
      this.updateCaps=createRivalCaps()
      this.updateCaps(sim.rivals,[],Date.now())
      syncElites(sim.rivals,[])
      for(const site of densitySites(sim.rivals)){
        const i=sim.rivals.length,prior=saved[i-720]
        // Relocate matching northern field actors once without reviving dead creatures.
        if(prior?.id==='r'+i&&prior.density?.camp===site.camp&&site.z<=-896&&
          (prior.home.x!==site.x||prior.home.z!==site.z)){
          const {x,z}=site
          Object.assign(prior,{x,z,home:{x,z},density:site,route:null,dest:null,foe:null,moving:false})
        }
        sim.rivals.push(prior?.density&&prior.id==='r'+i&&prior.home.x===site.x&&prior.home.z===site.z?
          restoreIceCamp(prior,site,i):campCreature(site,i))
      }
    }
    if(encounters){
      installRivals(sim,!!state)
      restoreRivals(sim,savedRoster)
    }
    if(state)for(const a of sim.rivals)if(!a.rosterId)restoreGrid(a)
    if(encounters)sim.installMines(state?.mineTimers)
    assignPreferences(sim.roster??[])
    this.vesper=sim.rivals.find(a=>a.boss==='dragon')
    if(this.vesper)delete this.vesper.gateTick
    if(this.vesper&&this.vesper.home.z!==-865)
      Object.assign(this.vesper,{x:-13,z:-865,home:{x:-13,z:-865},warning:null,foe:null})
    if(encounters&&this.vesper)this.prison=createPrison(this,actor)
    sim.actors=[...sim.rivals.filter(a=>!a.dormant),...(this.prison?.mages??[])]
    sim.refreshLoot()
    this.bind(sim)
  }
  bind(g){
    Object.defineProperty(g,"resourceRealm",{value:this})
    g.fireSkyOrb=(x,z,support)=>this.skyOrb.fire(g,x,z,support)
    g.dungeonRuns=this.dungeons
    g.dungeonGate=p=>this.dungeons.enter(g,p)
    const teleport=g.teleportTo.bind(g)
    g.teleportTo=(...args)=>{
      if(!g.run)return teleport(...args)
      const {entry,gateId}=g.run.d
      g.targetId=g.goal=g.request=null
      Object.assign(g.hero,{x:entry.x,z:entry.z-2,upper:false,moving:false,route:null,foe:null,returnGate:gateId})
      g.log('Returned to the entry hall. Use the portal to leave.')
    }
    g.syncCatchActors=()=>this.syncActors()
    Object.defineProperty(g,'skywatchAccess',{get:()=>!!g.hero.immortal||!!this.renown?.arenaStanding?.(g.hero.id)?.eligible})
    Object.defineProperty(g,'arenaRank',{get:()=>g.hero.immortal?3:earnedRank(this.renown?.people?.get(g.hero.id))})
    g.canTakeKey=p=>this.canTakeKey?.(g,p)
    g.claimKey=p=>this.claimKey?.(g,p)
    g.prison=this.prison
    g.icefallTime=()=>gateRemaining(this.vesper,this.worldTick)
    g.landingReserved=(x,z)=>[...this.players.values()].some(other=>
      other!==g&&other.shortcut?.end.x===x&&other.shortcut.end.z===z)
    g.shortcutBusy=()=>this.social.trades.has(g.hero.id)||this.social.duels.busy(g.hero.id)
    g.combatModifiers=a=>conditions(this.weather,a,a.player&&this.territories?this.territories.bonus(this.players.get(a.id)):0)
    const canFight=g.canFight.bind(g)
    g.canFight=a=>!concealedFrom(g.hero,a)&&canFight(a)
    g.sameParty=(a,b)=>this.social.sameParty(a,b)
    attachRevival(g,this.players)
    const duels=this.social.duels
    g.duelBlocked=(a,b)=>duels.blocked(a,b)
    g.isContestant=id=>duels.active.has(id)
    g.inDuel=()=>duels.active.has(g.hero.id)
    g.duelRules=()=>duels.active.get(g.hero.id)?.rules??null
    g.isDuel=(a,b)=>duels.allows(a,b)
    g.duelReplyDue=(a,b)=>duels.replyDue(a,b)
    g.finishDuel=(winner,loser)=>duels.finish(winner,loser)
    g.emit=(type,a,extra={})=>{
      if(g.run)recordContribution(g,type,a,extra)
      if(type==='damage'&&extra.amount>0)this.players.get(a.id)?.agilityHit()
      const event={type,actorId:a.id,x:a.x,z:a.z,upper:!!a.upper,shortcutY:a.shortcutY,towerY:a.towerY,...extra}
      if(publicEvents.has(type)){
        if(type==='attack'){
          const victim=this.players.get(extra.targetId)
          if(victim){
            if(!duels.allows(a,victim.hero)){victim.combatTimer=8;victim.shortcutLock=10}
            if(victim.hero.autoRetaliate&&!victim.targetId&&!victim.goal&&!victim.dx&&!victim.dz&&victim.canFight(a))victim.target(a.id)
          }
        }
        for(const peer of this.players.values())if(peer.run===g.run&&(Math.hypot(peer.hero.x-a.x,peer.hero.z-a.z)<(type==='damage'&&a.wardIndex!=null&&extra.sourceId===this.vesper?.id?49:43)||
          type==='tomato'&&(peer.hero.id===extra.targetId||Math.hypot(peer.hero.x-extra.targetX,peer.hero.z-extra.targetZ)<43)))peer.events.push(event)
      }else if(g!==this.sim)g.events.push(event)
    }
    // Resolve death in the victim's inventory context. The world owns pile IDs.
    g.die=(a,killer)=>{
      if(a.immortal||a.dead>0)return
      const tester=this.players.get(a.id)
      if(tester?.vaultReview&&tester.hero===a){
        Object.assign(a,{hp:a.maxHp,dead:0,poison:0,root:0,foe:null,route:null})
        tester.targetId=tester.goal=null
        tester.move(0,0)
        tester.log('Test death · Respawned here with full health.')
        return
      }
      if(this.prison?.fall(a,killer))return
      // A fallen companion respawns with the same leader. A fallen leader
      // releases the group before death resolves its inventory and drops.
      if(!this.social.companions.has(a.id))this.social.release(a.id)
      jointHunt(this,a,killer)
      if(a.rosterId)this.social.removeMember(a.id)
      const bountyHp=a.maxHp
      const owner=this.players.get(a.id)??this.sim
      owner.serial=this.sim.serial
      const pile=Game.prototype.die.call(owner,a,killer,this.players.get(killer.id)??owner)
      if(a===this.vesper)this.prison?.open()
      this.sim.serial=owner.serial
      for(const peer of this.players.values()){
        if(peer.targetId===a.id)peer.targetId=null
        if(peer.hero.foe===a.id)peer.hero.foe=null
      }
      const killerGame=this.players.get(killer.id)
      if(killerGame)killerGame.serial=this.sim.serial
      if(!a.rosterId&&!killer.rosterId&&a.districtRole!=='rival'&&killer.districtRole!=='rival')this.renown?.kill(a,killer,pile,this.players)
      this.players.get(killer.id)?.awardKill(a,pile,bountyHp)
      this.sim.serial=Math.max(this.sim.serial,this.players.get(killer.id)?.serial||0)
    }
  }
  join(id,name,profile=null){
    if(this.players.has(id))throw new Error('Already online')
    const g=new Game({server:true,shared:true})
    if(profile&&!g.restoreCharacter(profile))throw new Error('Invalid character')
    g.duelRating=Number.isSafeInteger(profile?.duelRating)?profile.duelRating:1000
    Object.assign(g.hero,{id,name,player:true})
    const stats=g.stats.bind(g)
    g.stats=()=>{
      stats()
      g.hero.rank=Math.max(1,Math.ceil(g.hero.level/4))
      g.hero.playerDefence=g.levels.defence*1.5
    }
    g.stats()
    // Never inherit test privileges from a saved or imported profile.
    Object.defineProperty(g.hero,'immortal',{value:!!this.canTest(g),enumerable:false,configurable:true})
    bindIceAccess(g,g.hero.immortal||this.iceMembers.has(id),this.fireKeys)
    if(g.hero.immortal){
      Object.assign(g.hero,{hp:g.hero.maxHp,dead:0,poison:0})
      g.energy=100
      g.running=true
    }
    this.bind(g)
    this.prison?.relocate(g.hero)
    g.marketService=this.marketService
    g.travelers=this.sim.travelers
    g.adventurers=this.sim.adventurers
    g.traveler=this.sim.traveler
    g.loot=this.sim.loot
    this.players.set(id,g)
    this.dungeons.reconnect(g)
    this.syncActors()
    return g
  }
  leave(id){
    const leaving=this.players.get(id)
    if(leaving)clearTraps(leaving)
    this.dungeons.disconnect(leaving)
    clearCatchMob(this.players.get(id))
    this.players.get(id)?.finishShortcut(false)
    this.social.leave(id)
    if(!this.players.delete(id))return
    for(const a of this.sim.actors)if(a.foe===id)a.foe=null
    for(const peer of this.players.values())if(peer.targetId===id)peer.targetId=null
    this.syncActors()
  }
  syncActors(){
    this.nextCells=0
    const surface=[],trapOwners=[],byRun=new Map()
    this.sim.rivalIndex=new Map()
    for(const {catchMob} of this.players.values())if(catchMob&&!dungeonAt(catchMob.x))surface.push(catchMob)
    for(const a of this.sim.rivals){
      this.sim.rivalIndex.set(a.id,a)
      if(!a.dormant&&!dungeonAt(a.x))surface.push(a)
    }
    for(const a of this.prison?.mages??[])if(!dungeonAt(a.x))surface.push(a)
    for(const {hero,run} of this.players.values()){
      if(!dungeonAt(hero.x)){surface.push(hero);trapOwners.push(hero)}
      if(run){
        if(!byRun.has(run))byRun.set(run,[...run.monsters])
        byRun.get(run).push(hero)
      }
    }
    this.sim.actors=surface
    for(const g of this.players.values()){
      g.actors=g.run?byRun.get(g.run):surface
      g.trapActors=g.run?null:trapOwners
      g.rivals=[]
      g.rivalIndex=new Map()
      for(const a of g.actors)if(a!==g.hero){
        g.rivals.push(a)
        g.rivalIndex.set(a.id,a)
      }
    }
  }
  step(dt){
    if(!Number.isFinite(dt))return
    this.weather=forecast()
    pump(this,dt,tick=>{
      const t=STEP,games=[this.sim,...this.players.values()]
      beginRound(games,tick)
      this.social.tick()
      if(this.sim.roster&&(this.founderMatchWait=(this.founderMatchWait??0)-t)<=0){
        this.founderMatchWait=matchFounders(this)?60:15
      }
      const sim=this.sim
      if(this.updateCaps){
        const heroes=Array.from(this.players.values(),g=>g.hero)
        if(this.updateCaps(sim.rivals,heroes,Date.now()))this.syncActors()
        syncElites(sim.rivals,heroes)
      }

      sim.botBudget={left:48}
      for(const g of this.players.values())g.botBudget=sim.botBudget
      sim.routeTime=(sim.routeTime??0)+t
      for(const g of this.players.values())g.routeTime=sim.routeTime

      sim.travelTick(t)
      tickProspectors(this,t,slots)
      sim.refreshLoot(t)


      const viewers=Array.from(this.players.values()).filter(g=>!g.run)
      // Reuse the near-player classification until the next cell update.
      const proximityChanged=!this.viewerPositions||this.viewerPositions.size!==viewers.length||
        viewers.some(g=>{const p=this.viewerPositions.get(g.hero.id);return !p||Math.abs(g.hero.x-p.x)>8||Math.abs(g.hero.z-p.z)>8})
      const frame=this.backgroundFrame=((this.backgroundFrame??0)+1)%5
      const spatial=this.preyCells??=new Map()
      const index=(x,z)=>Math.floor(x/16)*4096+Math.floor(z/16)
      this.botClock=(this.botClock??0)+t
      if(proximityChanged||!this.nextCells||(this.nextCells-=t)<=1e-8||this.actorCount!==sim.rivals.length){
        spatial.clear();this.nextCells=.25
        this.actorCount=sim.rivals.length
        this.viewerPositions=new Map(viewers.map(({hero:h})=>[h.id,{x:h.x,z:h.z}]))
        const batches=this.botBatches=Array.from({length:5},()=>[])
        for(let i=0;i<sim.rivals.length;i++){
          const a=sim.rivals[i]
          if(a.dormant)continue
          if(a.hp>0){
            const cell=index(a.x,a.z)
            if(!spatial.has(cell))spatial.set(cell,[])
            spatial.get(cell).push(a)
          }
          const local=a.foe||a.pursuing||a.returning||a.boss||a.dragonType||a.eliteWarning||this.players.has(a.foe)||
            viewers.some(g=>Math.abs(a.x-g.hero.x)<74&&Math.abs(a.z-g.hero.z)<74)
          if(local)for(const batch of batches)batch.push(i)
          else batches[i%5].push(i)
        }
      }
      const due=this.botBatches[frame]
      // Rotate admission to the shared search budget without resetting a waiting job.
      if(due.length>1){
        const first=tick*47%due.length
        due.push(...due.splice(0,first))
      }
      const clocks=this.actorClocks??=new WeakMap()
      for(const i of due){
        const a=sim.rivals[i]
        const elapsed=this.botClock-(clocks.get(a)??(this.botClock-t))
        clocks.set(a,this.botClock)
        a.botDelta=elapsed
        if(a.dormant||a.density&&a.sleeping&&a.hp===a.maxHp&&!a.foe&&!a.returning)continue
        sim.tickActor(a,elapsed)
      }
      sim.nearbyPrey=a=>{
        const found=[],key=index(a.x,a.z)
        for(let x=-4096;x<=4096;x+=4096)for(let z=-1;z<=1;z++){
          const group=spatial.get(key+x+z)
          if(group)found.push(...group)
        }
        return found
      }
      const duels=this.social.duels
      duels.collecting=duels.active.size>0
      for(const g of this.players.values()){g.tick(t,false);volley(g,t);tickCraft(g,t)}
      this.prison?.step(t)
      this.skyOrb.tick(t)
      this.dungeons.tick(t)
      if(duels.founders.size)stepFounders(this,t)

      // Sleep remote, undamaged creatures outside the active fighters' cells.
      // Timers and respawns still tick even when nobody can see the camp.
      if(!(this.awakeFor>0)){
        this.awakeFor=.75
        const active=new Set()
        for(const a of sim.actors)if(!a.species&&a.hp>0){
          const cell=128*Math.floor(a.x/32)+Math.floor(a.z/32)
          for(let i=-128;i<=128;i+=128)for(let j=-1;j<=1;j++)active.add(cell+i+j)
        }
        for(const a of sim.rivals)if(a.species)a.sleeping=!active.has(128*Math.floor(a.x/32)+Math.floor(a.z/32))
      }
      this.awakeFor-=t
      // Choose a player context for aggro without ticking a bot per session.
      for(const i of due){
        const a=sim.rivals[i]
        if(a.dormant||duels.founders.has(a.id)||this.prison&&a===this.vesper&&a.hp>0)continue
        if(a.sleeping&&!a.returning&&!a.pursuing&&a.hp===a.maxHp&&!a.foe&&a.pilotCamp!=='C30'&&a.pilotCamp!=='C32')continue
        let view=this.players.get(a.foe)
        if(!view){
          // Outside aggro range, wandering and returning use the shared simulation.
          // Boss mechanics and existing fights still need their full player context.
          let nearest=a.foe||a.boss||a.dragonType?Infinity:Math.max(16,2+(a.rank??0)*.6)**2
          // Only competing viewers need a sight check here. The bot still owns attack reach.
          const surfaceDetect=viewers.length>1&&a.species&&a.hostile&&!a.foe&&!a.returning&&a.hp>0&&
            !a.mineSlot&&!a.encounterId&&!a.rosterId&&!a.boss&&!a.dragonType&&instanceAt(a.x)==='wild'
            ?monsterDetect(a)**2:null
          for(const g of viewers){
            const d=a.species?combatDistance(a,g.hero)**2:(g.hero.x-a.x)**2+(g.hero.z-a.z)**2
            if(d>=nearest||!g.canFight(a))continue
            // A nearer player behind a rock must not mask a visible runner.
            if(a.mineSlot&&!a.foe&&!a.returning&&a.hp>0&&
              (g.shortcut||g.hero.shortcutY!=null||g.hero.hp<=0||!mineAggressive(a,g.hero,tick)))continue
            if(surfaceDetect!=null&&(d>surfaceDetect||!!a.upper!==!!g.hero.upper||!shotClear(a,g.hero))&&
              !exposedRunStep(a,g.hero,tick))continue
            nearest=d;view=g
          }
        }

        ;(view??sim).bot(a,i,a.botDelta||t)
      }
      endRound(games)
      if(duels.collecting)duels.settleContacts()
    })
  }
  profile(id){
    const g=this.players.get(id)
    const profile=g.character()
    profile.duelRating=g.duelRating
    const resources=this.social.duels.active.get(id)?.resources?.get(id)
    if(resources)Object.assign(profile,resources)
    profile.hero={...profile.hero,id:'hero',name:'You',bag:this.social.duels.savedBag(g)}
    const overlay=this.social.duels.active.get(id)?.overlays?.get(id)
    if(overlay){
      if(overlay.kit)Object.assign(profile.hero,overlay.kit)
      if(overlay.shield)profile.hero.equipped={...profile.hero.equipped,shield:overlay.shield}
      profile.hero.boosts=overlay.boosts
    }
    return structuredClone(profile)
  }
  world(){
    const {rivals,loot,serial}=this.sim
    return structuredClone({gridVersion,rivals:rivals.filter(a=>!a.mineSlot&&!a.density?.wallSite).map(founderWorld),mineTimers:mineTimers(rivals),awardSave:awardWorld(this.dungeons),loot,serial})
  }
  snapshot(id,chatSeen,refreshMap=true){
    const g=this.players.get(id)
    const self=value=>value===id?'hero':value
    const {gold,xp,levels,skillXP,points,kills,combatTimer,kitClaimed,stash,bankGold,energy,running,spell,targetId}=g
    const hero={...g.hero,id:'hero',foe:self(g.hero.foe),route:null}
    const rivals=[],distant=refreshMap?[]:undefined
    const sendRadius=g.run?132:44
    const scouting=g.skywatchAccess&&hero.galleryY===114&&!g.run
    const scopePoint=scouting&&g.scopePoint?.until>Date.now()?g.scopePoint:null
    let farDragon=null
    const landings=g.skywatchAccess&&hero.galleryY===114
      ?this.skyOrb.shots.filter(e=>e.owner===id&&e.shot.left<=2.5).map(e=>e.shot):[]
    // Between world ticks only the viewer, target and visibility exceptions can change.
    // Keep the original actor order and recheck concealment on every response.
    const simple=!scouting&&!landings.length
    const cache=g.snapshotRange
    const reuse=simple&&!refreshMap&&cache&&cache.tick===this.worldTick&&cache.source===g.rivals&&
      cache.x===hero.x&&cache.z===hero.z&&cache.radius===sendRadius&&cache.target===targetId
    const candidates=reuse?cache.rows:g.rivals
    const rows=simple&&!reuse?[]:null
    for(const a of candidates){
      const nearby=reuse||a.player||a.id===targetId||(a.x-hero.x)**2+(a.z-hero.z)**2<=(a.wardIndex!=null?49:sendRadius)**2
      if(rows&&nearby)rows.push(a)
      if(concealedFrom(g.hero,a))continue
      if(scouting&&a.form==='fireDragon'&&a.hp>0&&!a.dormant&&a.z<(farDragon?.z??-1320))farDragon={x:a.x,z:a.z}
      if(nearby||scopePoint&&a.species&&!a.dormant&&Math.hypot(a.x-scopePoint.x,a.z-scopePoint.z)<66||landings.length&&landings.some(p=>(p.x-a.x)**2+(p.z-a.z)**2<32**2))rivals.push(publicActor(a,self))
      else if(refreshMap&&!a.eliteTier)distant.push([a.id,a.species,Math.round(a.x*10)/10,Math.round(a.z*10)/10,a.hp,a.level,a.boss,a.dragonType])
    }
    if(rows)g.snapshotRange={tick:this.worldTick,source:g.rivals,x:hero.x,z:hero.z,radius:sendRadius,target:targetId,rows}
    const loot=g.visibleLoot.map(p=>({...p,ownerId:self(p.ownerId)}))
    const events=g.events.splice(0).map(e=>({...e,actorId:self(e.actorId),sourceId:self(e.sourceId),targetId:self(e.targetId)}))
    const adventurers=[]
    for(const a of g.adventurers)if((a.x-hero.x)**2+(a.z-hero.z)**2<=55**2)
      adventurers.push({...publicActor(a,self),adventurer:true,role:a.role,skillPose:a.skillPose})
    const travelers=g.travelers.map(a=>({...publicActor(a,self),merchant:true}))
    return {gridVersion,underground:awardView(g),canRequestRevival:!!g.run&&hero.hp===0&&g.run.members.size>1,strafe:!!g.strafe,disengage:g.disengage||0,farDragon,...this.skyOrb.snapshot(g),...trapSnapshot(g),...herbSnapshot(g),...craftState(g,refreshMap),pvpResetVersion:g.pvpResetVersion??0,pvpReset:g.pvpReset??null,masteryLoadout:g.masteryLoadout,mana:g.mana,masteryCooldowns:{...g.masteryCooldowns},allocations:g.allocations,skywatchAccess:g.skywatchAccess,arenaRank:g.arenaRank,arenaWins:victories(this.renown?.people?.get(id)),stairTarget:g.goal?.stairIndex??null,eliteTokens:g.eliteTokens,eliteCosmetics:g.eliteCosmetics,agilityXP:g.agilityXP,circuit:g.circuit??null,agilityProgress:g.agilityProgress,agilityLevel:g.agilityLevel,fieldMotion:fieldReceipt(g.shortcut),shortcutId:g.shortcut?.id??null,shortcutLock:g.shortcutLock,
      rested:g.rested,friends:g.friends.slice(),following:g.goal?.player?g.goal.id:null,traveler:travelers[0],travelers,adventurers,social:{...this.social.snapshot(id,chatSeen),duelRating:g.duelRating},layoutOwner:id,iceMember:g.iceMember,fireKey:g.fireKey,prisonPhase:this.prison?.phase,prisonLiving:this.prison?.living(),prisonChannel:this.prison?.channel,icefallSeconds:Math.ceil(g.icefallTime()/1000),iceShot:g.iceShot??null,hero,rivals,distant,loot,gold,xp,levels,skillXP,points,kills,combatTimer,kitClaimed,stash,bankGold,energy,running,spell,targetId,events}
  }
}
