import {creatureArmor} from './creature-armor.js'
import {captainAt,echoLevel} from './dungeon-tiers.js'
import {combatLevel,rescaleHealth} from './progression.js'
import {PACK_SIZE} from './pack-size.js'
import {alarmSpawns} from './dungeon-encounters.js'
import {tickEncounters,resetEncounter,syncBrokenCover} from './dungeon-ai.js'
import {useDungeonObjective,canUseStair,tickDungeonObjectives} from './dungeon-objectives.js'
import {initAwards,tickAwards,keepAwards,recoveryRun,missingSeals,joinActiveRun,leaveAwards,restoreAwards,reconnectAwards} from './underground-awards.js'
import {gridSize} from './creature-size.js'
import {gridSweep,gridCenter,nearestGrid} from './navigation.js'
import {DUNGEONS,dungeonAt,dungeonFloor,prepareDungeons} from './dungeons.js'
import {vaultPack} from './ashen-hall/pack.js'
import {vaultVents} from './ashen-hall/encounter.js'
import {vaultGate} from './ashen-hall/rewards.js'

function monster(actor,p,id,i){
  const {x,z,level,species,label,floor,kind}=p
  let hp=(p.boss?12:3)*level+12,gearPower=Math.ceil(level/5)
  // Blackpine is tuned for five Combat 20 entrants. No party-size scaling.
  const keep=p.encounterId?.startsWith('M12R-')&&!p.temporary
  if(keep&&p.boss)hp*=2
  if(kind==='Pack'&&!p.temporary){
    if(keep){hp*=3;gearPower+=8}
    else if(p.card.style==='melee'&&!p.card.motion){
      hp=45+5*level
      // Keep the pressure on a party between pulls.
      gearPower=Math.max(14,gearPower)
    }else hp=Math.ceil(hp*1.5)
  }
  // Preserve the original total to migrate an interrupted expedition.
  // A linked pack uses the same budget for a solo entrant or five teammates.
  const captain=captainAt(p.encounterId,p.slot)
  const old=p.legacyLevel??level
  const legacyMaxHp=p.temporary&&p.encounterId==='M12Q-1-G1'?36:
    !captain&&old===level?hp:p.temporary?old*3+12:
    !captain&&p.boss?12*old+12:
    p.card.style==='melee'&&!p.card.motion?45+5*old:Math.ceil((old*3+12)*1.5)
  if(keep)hp=Math.ceil(hp*(p.boss ? .10 : .077))
  else if(p.boss)hp=Math.ceil(level*(kind==='Boss'?3.2:kind==='Guardian'?3:2.15)+16)
  else if(p.temporary)hp=Math.ceil(4+level*.58)
  else hp=Math.max(8,Math.ceil(hp*(level<12 ? .24 : level<50 ? .17 : .19)))
  return Object.assign(actor(id,label,x,z,hp,i),{
    legacyMaxHp,
    home:{x,z},floor,kind,species,level,beastSkill:level,rank:Math.ceil(level/10),
    // Dungeon elites use a level-appropriate attack bonus against equipped armour.
    attackBonus:Math.min(99,level),gearPower,defence:Math.floor(level/8),resistances:creatureArmor(label,species,Math.floor(level/8)),
    hostile:true,roam:0,think:0,retreat:0,shopDelay:0,claimed:0,upper:false,returning:false,
    pickup:null,dest:null,root:0,poison:0,weaken:0,fragile:0,immunity:0,boosts:{},wait:0,gold:level
  })
}
export class DungeonRuns{
  constructor(realm,actor){
    prepareDungeons()
    this.realm=realm
    this.actor=actor
    this.runs=new Set()
    this.serial=0
  }
  createMonster(d,s,key,i,occupied=[]){
    const a=monster(this.actor,s,key+i,i)
    if(s.vaultGuardian)Object.assign(a,{vaultGuardian:true,form:'vaultGuard',biome:'fire',warning:null})
    else if(d.index===7)Object.assign(a,vaultPack({...s,kind:'Pack'}))
    if(s.form)Object.assign(a,{form:s.form,biome:'fire'})
    const {card,encounterId,slot,link,temporary,alarmGuard}=s
    Object.assign(a,{card,encounterId,slot,link,temporary,alarmGuard,style:card.style})
    if(a.style==='magic')a.spell=/Ice|Frost|Pale|Choir/.test(a.name)?'frost':/Cinder|Kiln|Rune drakes/.test(a.name)?'flame':'spark'
    if(s.kind==='Patrol')a.gridFootprint=1
    if(s.kind==='Boss'){
      const rect=d.deckTiles.find(t=>t.floor===s.floor&&t.x===s.x&&t.z===s.z&&t.w>50)
      if(rect)a.arena=[rect.w,rect.d]
      else if(captainAt(s.encounterId,s.slot))a.arena=[34,34]
    }
    const center=gridCenter(a,s.x,s.z),size=gridSize(a)
    // Search rings in a fixed order. Reserve the actual footprint, including large drakes.
    let home
    for(let r=0;r<=14&&!home;r++){
      let best=Infinity
      for(let u=-r;u<=r;u++)for(let v=-r;v<=r;v++){
        if(Math.max(Math.abs(u),Math.abs(v))!==r)continue
        const x=center.x+u,z=center.z+v,cost=(x-s.x)**2+(z-s.z)**2
        if(cost>=best||dungeonFloor(x,z)!==s.floor||!gridSweep(a,x,z,x,z))continue
        if(occupied.some(b=>b.hp>0&&Math.max(Math.abs(b.x-x),Math.abs(b.z-z))<(size+gridSize(b))/2))continue
        home={x,z}
        best=cost
      }
    }
    if(!home)throw new Error('No legal spawn for '+s.label+' in '+d.name)
    return Object.assign(a,home,{home})
  }
  createRun(d,party,members,key){
    const run={d,party,members,key,loot:[],used:new Set(),activations:new Map(),monsters:[],tick:0}
    const add=s=>{
      const a=this.createMonster(d,s,key,run.monsters.length,run.monsters)
      run.monsters.push(a)
      if(run.bossOverlay)Object.defineProperty(a,'gridOverlay',{value:run.bossOverlay,writable:true,configurable:true})
      return a
    }
    for(const s of d.spawns)add(s)
    const guard=run.monsters.find(a=>a.vaultGuardian)
    if(guard)run.vents=vaultVents(guard,run)
    run.spawn=s=>{
      const a=add({...s,temporary:true})
      if(this.realm.solo){
        for(const g of this.realm.players.values())if(g.run===run)g.actors.push(a)
      }else if(this.realm.sim)this.realm.syncActors()
      return a
    }
    run.spawnAlarm=s=>{
      const base=alarmSpawns[run.monsters.filter(a=>a.alarmGuard).length]
      if(base)return run.spawn({...base,alarmGuard:true})
    }
    run.resetEncounters=()=>{
      run.vents?.([],0)
      run.traps?.clear()
      run.hazards?.clear()
      run.channels?.clear()
      for(const a of run.monsters)resetEncounter(a,true)
      syncBrokenCover(run,this.realm.players.values())
    }
    run.detachForTown=g=>{
      if(![...this.realm.players.values()].some(p=>p!==g&&p.run===run&&p.hero.hp>0))run.resetEncounters()
      this.detach(g)
      if(this.realm.solo)g.restoreDungeonSurface?.()
    }
    if(this.realm.solo)run.tickVault=(g,dt)=>{
      tickAwards(run)
      if(g.run!==run)return
      this.advance(run,[g],dt)
    }
    this.runs.add(run)
    return run
  }
  restoreAwardRun(data){
    const d=DUNGEONS[data.dungeon]
    if(!d||!Array.isArray(data.monsters))return
    this.serial=Math.max(this.serial,Number(data.key.match(/^d(\d+)/)?.[1])||0)
    const run=this.createRun(d,undefined,new Set(data.members),data.key)
    for(const m of data.monsters){
      let a=run.monsters.find(a=>a.id===m.id)
      if(!a&&m.temporary){
        const s=[...d.spawns,...alarmSpawns].find(s=>s.encounterId===m.encounterId&&s.slot===m.slot)
        if(s){
          // A horn may summon a crew from a different floor's species table.
          const floor=dungeonFloor(m.home.x,m.home.z)
          if(!floor||dungeonAt(m.home.x)!==d)continue
          const echo=s.encounterId==='M12Q-1-G1'
          a=run.spawn({...s,...m.home,floor,level:echo?echoLevel:s.level,alarmGuard:s.kind==='Alarm',card:{...s.card,motion:null}})
        }
      }
      if(a&&a.encounterId===m.encounterId){
        a.hp=rescaleHealth(m.hp,m.maxHp??a.legacyMaxHp,a.maxHp)
        if(dungeonAt(m.x)===d&&dungeonFloor(m.x,m.z)===a.floor&&gridSweep(a,m.x,m.z,m.x,m.z))Object.assign(a,{x:m.x,z:m.z})
      }
    }
    restoreAwards(run,data,this.realm)
    if(Array.isArray(run.brokenCover)&&run.brokenCover.length){
      // Rebuild with approved fixtures only. Saved coordinates cannot create
      // walkable rectangles outside this instance's boss room.
      const boss=run.monsters.find(a=>a.kind==='Boss')
      const cover=d.cover.filter(b=>b.floor===boss?.floor&&['Ice rib','Pillar'].includes(b.kind))
      const broken=new Set()
      for(const [i,b] of cover.entries())if(run.brokenCover.some(p=>p.x===b.x&&p.z===b.z&&p.kind===b.kind))broken.add(i)
      if(boss)boss.phase={cover,broken}
      run.brokenCover=[]
      syncBrokenCover(run,[])
    }
    return run
  }
  enter(g,p){
    const d=DUNGEONS[p?.dungeon],id=g.hero.id
    // Bind every transition to the authored gate and the current player session.
    if(!d?.gates.includes(p)||g.hero.hp<=0||this.realm.players.get(id)!==g)return false
    const deny=msg=>{g.log(msg);return false}
    if(p.kind==='entry'){
      if(g.run||dungeonAt(g.hero.x))return false
      const reserved=recoveryRun(this.runs,g,d)
      let run=reserved
      const party=this.realm.social.parties.get(id)
      const members=new Set(party??[id])
      const memberIds=[...members]
      if(!run&&(!members.has(id)||!this.realm.solo&&members.size<d.min||members.size>d.max||memberIds.some(k=>!this.realm.players.has(k))))
        return deny('Requires '+d.min+'–'+d.max+' connected players.')
      // Runs reserve all party seats at once. Check trained levels before
      // joinActiveRun can change the roster, including during a late join.
      // A returning owner keeps the original seat, grave and won items.
      const unlocked=this.realm.solo&&g.testUnlock
      if(!run&&!unlocked)for(const member of memberIds){
        const player=this.realm.players.get(member)
        if(player.run?.d===d)continue
        const trained=Object.fromEntries(Object.keys(player.levels).map(k=>[k,player.trainedLevel(k)]))
        if(combatLevel(trained)<d.minCombat)
          return deny((member===id?'Requires ':'Each party member needs ')+'Combat level '+d.minCombat+'.')
      }
      if(!unlocked&&d.index===5&&(!g.iceMember||!run&&!g.icefallTime?.()))return deny('Requires membership and an open Vesper gate.')
      if(!unlocked&&d.index===8&&!g.fireKey)return deny('Requires your bound Fire Gate Key.')
      if(!run&&party){
        run=joinActiveRun(this.runs,g,d,party)
        if(run===false)return deny('The remaining seats are reserved for returning party members.')
      }
      if(!run)for(const r of this.runs)if(r.d===d&&r.party===party&&r.members.size===members.size&&memberIds.every(k=>r.members.has(k))){
        run=r
        break
      }
      if(run&&g.usedSlots(g.bag)+missingSeals(run,g).length>PACK_SIZE)
        return deny('Free enough space for your reserved seals, then use the portal again.')
      if(reserved||this.realm.solo)run?.offline?.delete(id)
      if(run?.offline?.has(id))return deny("Your previous run is still reserved.")
      if(!run){
        const key='d'+(++this.serial)+'-'
        run=this.createRun(d,party,members,key)
        initAwards(run,g,this.realm)
      }
      if(!run.offline?.size)delete run.expires
      g.run=run
      g.loot=run.loot
      syncBrokenCover(run,[g])
      reconnectAwards(g)
      if(d.index===7)g.log('Black Ledger · West to the Guard seal, east to the Thief seal. Claim your share at the northwest cache. The optional Cinder magistrate guards a signet in the mage hall.')
      return true
    }
    const r=g.run
    if(!this.runs.has(r)||r.d!==d||!r.members.has(id)||dungeonAt(g.hero.x)!==d)return false
    if(p.kind==='exit'){
      if(!leaveAwards(g))return false
      this.detach(g)
      if(!keepAwards(r)&&![...this.realm.players.values()].some(peer=>peer.run===r))this.runs.delete(r)
      return true
    }
    if(d.index===7&&!p.site)return vaultGate(g,r,p,r.spawnAlarm,this.realm.players.values())
    if(p.kind==='objective'){
      const done=useDungeonObjective(g,r,p)
      if(p.name==='Resonator'&&r.used.has(p.name)&&!r.echo){
        r.echo=true
        for(const s of d.spawns)if(s.encounterId==='M12Q-1-G1'&&s.slot%2)
          r.spawn({...s,level:echoLevel,link:'echo-'+s.slot,card:{...s.card,motion:null}})
      }
      return done
    }
    return (p.kind==='lift'||p.kind==='stair')&&canUseStair(g,r,p)
  }
  detach(g){
    g.run?.channels?.delete(g.hero.id)
    if(g.hero.gridOverlay?.vault||g.hero.gridOverlay?.dungeon)delete g.hero.gridOverlay
    if(g.run?.d.index===7)g.hero.bag=g.bag.filter(id=>id!=='guardSeal'&&id!=='thiefSeal')
    g.run=undefined
    g.loot=this.realm.sim.loot
  }
  reconnect(g){
    const d=dungeonAt(g.hero.x)
    if(!d)return
    let r
    for(const candidate of this.runs)if(candidate.d===d&&candidate.members.has(g.hero.id)&&candidate.offline?.has(g.hero.id)){
      r=candidate
      break
    }
    if(r&&(d.index!==5||g.iceMember)&&(d.index!==8||g.fireKey)){
      r.offline.delete(g.hero.id)
      g.run=r
      g.loot=r.loot
      syncBrokenCover(r,[g])
      reconnectAwards(g)
    }else{
      const exit=d.gates[1]
      Object.assign(g.hero,nearestGrid(g.hero,exit.toX,exit.toZ),{upper:false,returnGate:undefined,route:null})
    }
  }
  disconnect(g){
    if(!g?.run)return
    const r=g.run
    ;(r.offline??=new Set()).add(g.hero.id)
    r.expires=Date.now()+900000
  }
  advance(r,peers,t){
    if(peers.every(g=>g.hero.hp<=0)){
      r.resetEncounters()
      return
    }
    r.tick++
    tickDungeonObjectives(r,peers)
    r.vents?.(peers,t)
    const floors=new Map()
    for(const g of peers)if(g.hero.hp>0){
      const floor=dungeonFloor(g.hero.x,g.hero.z)
      if(!floors.has(floor))floors.set(floor,[])
      floors.get(floor).push(g)
    }
    for(const a of r.monsters)if(a.hp>0){
      if(!floors.has(a.floor)){
        if(a.engaged||a.foe||a.warning)resetEncounter(a,true)
        continue
      }
      if(!this.realm.solo)peers[0].tickActor(a,t)
    }
    tickEncounters(r,floors,t)
    syncBrokenCover(r,peers)
    if(!this.realm.solo)for(const [i,a] of r.monsters.entries()){
      if(a.hp<=0)continue
      const living=floors.get(a.floor)
      const g=living?.find(g=>g.hero.id===a.foe)
      if(g)g.bot(a,i,t)
    }
  }
  tick(t){
    if(!this.runs.size)return
    const groups=new Map()
    for(const g of this.realm.players.values())if(g.run){
      if(!groups.has(g.run))groups.set(g.run,[])
      groups.get(g.run).push(g)
    }
    for(const r of this.runs){
      tickAwards(r)
      const peers=groups.get(r)?.filter(g=>g.run===r)
      if(!peers?.length){
        r.vents?.([],t)
        if(!keepAwards(r)&&Date.now()>=(r.expires??0))this.runs.delete(r)
        continue
      }
      peers[0].refreshLoot(t)
      this.advance(r,peers,t)
    }
  }
}
