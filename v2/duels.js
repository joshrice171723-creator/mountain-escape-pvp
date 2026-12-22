import {projectileFor} from './ammunition.js'
import {transferReady} from './gear-transfer.js'
import {leaveFounderCourt} from './founder-court.js'
import {challengeDecision} from './npc-social.js'
import {PACK_SIZE} from './pack-size.js'
import {clearSetEffects} from './sets.js'
import {sparringPosts,STARTS,courtAt,inVenue,OBSTACLES} from './duel-venue.js'
import {ITEMS,SPELLS} from './game.js'
import {spellCost,spellAccess} from './spell-schools.js'

const person=({hero:{id,name,style}})=>({id,name,style})
const other=(match,id)=>match.ids[0]===id?match.ids[1]:match.ids[0]
function terms(value={}){
  if(!value||typeof value!=='object'||Array.isArray(value))return null
  const {stake=0,style='any',food=false,fixed=false,unarmored=false}=value
  if(!Number.isSafeInteger(stake)||stake<0||!['any','melee','ranged','magic'].includes(style)||
     ![food,fixed,unarmored].every(flag=>typeof flag==='boolean'))return null
  if(value.version==null||value.version===1)return Object.freeze({stake,style,food,fixed,unarmored})
  const {version,bestOf=1,masteries=false,ranked=false}=value
  if(version!==2||![1,3,5].includes(bestOf)||typeof masteries!=='boolean'||typeof ranked!=='boolean')return null
  if(ranked&&(stake||style!=='any'||fixed||unarmored||food||!masteries||bestOf!==3))return null
  const {shields=true,specials=true,prayers=true,potions=false,swaps=true,obstacles=false,bonuses=true,practice=false,levelGap=98}=value
  const styles=value.styles??(style==='any'?['melee','ranged','magic']:[style])
  if(!Array.isArray(styles)||!styles.length||styles.length>3||new Set(styles).size!==styles.length||
    !styles.every(key=>['melee','ranged','magic'].includes(key))||!Number.isInteger(levelGap)||levelGap<0||levelGap>98||
    ![shields,specials,prayers,potions,swaps,obstacles,bonuses,practice].every(flag=>typeof flag==='boolean'))return null
  if(practice&&stake||!bonuses&&masteries||fixed&&obstacles)return null
  if(ranked&&(!shields||!specials||!prayers||potions||!swaps||obstacles||!bonuses||practice||levelGap!==98||styles.length!==3))return null
  return Object.freeze({version,stake,style:styles.length===1?styles[0]:'any',styles:Object.freeze([...styles]),food,fixed,unarmored,bestOf,masteries,ranked,
    shields,specials,prayers,potions,swaps,obstacles,bonuses,practice,levelGap})
}
function funded(g,stake){
  return Number.isSafeInteger(g.gold)&&g.gold>=stake&&Number.isSafeInteger(g.gold+stake)
}
function offer(g,items={}){
  if(!items||typeof items!=='object'||Array.isArray(items)||Object.getPrototypeOf(items)!==Object.prototype)return null
  const counts=new Map()
  for(const key of g.bag)counts.set(key,(counts.get(key)??0)+1)
  for(const [key,n] of Object.entries(items)){
    if(!Object.hasOwn(ITEMS,key)||!Number.isSafeInteger(n)||n<=0||n>(counts.get(key)??0))return null
  }
  return transferReady(g,items)?Object.freeze({...items}):null
}
function separate(g,items){
  const left=[],held=[],remaining={...items}
  for(const key of g.bag){
    if(remaining[key]>0){remaining[key]--;held.push(key)}
    else left.push(key)
  }
  return Object.values(remaining).some(Boolean)?null:{left,held}
}
function fits(bag,prize,gold){
  const stacks=new Map()
  let used=Number(gold>0)
  for(const list of [bag,prize])for(const key of list){
    if(!ITEMS[key].stackable)used++
    else{
      const n=stacks.get(key)??0
      if(!n)used++
      if(n>=1000000)return false
      stacks.set(key,n+1)
    }
    if(used>PACK_SIZE)return false
  }
  return true
}
function practiceStyle(g){
  const h=g.hero
  if(h.style==='ranged'){
    const ammo=projectileFor(h,ITEMS[h.equipped.weapon]?.ammo||'arrow')
    if(!g.bag.includes(ammo)&&!(h.quiver?.id===ammo&&h.quiver.n))return 'melee'
  }
  if(h.style==='magic'){
    const spell=SPELLS[g.spell]
    if(!spell||!spellAccess(g,spell)||Object.entries(spellCost(spell,h,ITEMS)).some(([k,n])=>g.bag.filter(id=>id===k).length+(g.testRunes?.[k]||0)<n))return 'melee'
  }
  return h.style
}

// A match is shared by its two participants. Only accepted matches grant
// a combat exception. Starting positions don't restrict movement afterward.
export class Duels {
  constructor(social){
    this.social=social
    this.players=social.players
    this.pending=new Map()
    this.active=new Map()
    this.founders=new Map()
    this.contacts=new Map()
    this.collecting=false
    this.serial=0
  }
  fighter(id){return this.players.get(id)??this.founders.get(id)}
  matchPractice(){
    // Leave the standing instructors free. Pair idle companions only when the lobby is quiet.
    if(this.active.size||this.pending.size)return false
    if([...this.players].some(([id,g])=>!this.practice(id)&&inVenue(g.hero)))return false
    const pair=[...this.players].filter(([id,g])=>this.social.companions.has(id)&&this.eligible(g)&&!g.goal&&!g.targetId)
      .map(([,g])=>g).slice(0,2)
    if(pair.length!==2)return false
    const [a,b]=pair,rules=terms({version:2,practice:true,bestOf:1})
    if(!pair.every((g,i)=>challengeDecision(g,pair[1-i],rules,practiceStyle(g))==='accept'&&practiceStyle(g)===g.hero.style))return false
    return this.start({id:++this.serial,ids:[a.hero.id,b.hero.id],offers:new Map(pair.map(g=>[g.hero.id,{}])),rules,practice:true})
  }
  practice(id){return sparringPosts.has(id)||this.social.companions.has(id)}
  busy(id){return this.pending.has(id)||this.active.has(id)}
  eligible(g){
    if(!g||!g.hero.hp||g.hero.dead||g.combatTimer>0||g.hero.root>0)return false
    const {id}=g.hero,s=this.social
    if(s.trades.has(id)||s.invites.has(id))return false
    if(g.hero.galleryY||g.flightOfStairs||!inVenue(g.hero)||courtAt(g.hero))return false
    return !s.companions.has(id)||!s.leaders.has(id)&&!s.parties.has(id)
  }
  allows(a,b){
    const match=this.active.get(a?.id)
    if(!match||other(match,a.id)!==b?.id)return false
    const now=Date.now()
    return match.startsAt<=now&&now<match.until&&!!courtAt(a)&&!!courtAt(b)
  }
  snapshot(id){
    const match=this.active.get(id)??this.pending.get(id)
    if(match){
      const status=this.active.has(id)?'active':match.ids[0]===id?'outgoing':'incoming'
      const peer=person(this.players.get(other(match,id)))
      const mine=match.offers.get(id),theirs=match.offers.get(peer.id)
      return {duel:{id:match.id,status,peer,wins:match.wins?.get(id)??0,losses:match.wins?.get(peer.id)??0,until:match.until,...match.rules,mine,theirs},duelCandidates:[]}
    }
    const duelCandidates=[]
    if(!this.practice(id)&&this.eligible(this.players.get(id))){
      for(const [key,g] of this.players)if(key!==id&&!this.busy(key)&&this.eligible(g)){
        const candidate=person(g)
        if(this.practice(key))candidate.style=practiceStyle(g)
        duelCandidates.push(candidate)
      }
    }
    return {duel:null,duelCandidates}
  }
  command(g,op,key,value,counter){
    const id=g.hero.id,peer=this.players.get(key)
    if(op==='forfeitDuel')return this.leave(id,'forfeited')
    if(op==='duel'){
      if(g===peer||this.practice(id)||this.busy(id)||this.busy(key)||!this.eligible(g)||!this.eligible(peer)){
        g.log('That opponent is no longer available. Choose another fighter in Arena.')
        return false
      }
      const rules=terms(value)
      if(!rules)return false
      const mine=offer(g,value?.items)
      if(rules.ranked&&this.practice(key)||(rules.ranked||rules.practice)&&Object.keys(mine??{}).length)return false
      if(!mine){g.log('Check the items in your inventory.');return false}
      if(!funded(g,rules.stake)||!funded(peer,rules.stake)){
        g.log('Both duelists need enough gold for the stake.')
        return false
      }
      const offers=new Map([[id,mine],[key,{}]])
      const match={id:++this.serial,ids:[id,key],rules,offers,practice:!!rules.practice,until:Date.now()+30000}
      if(this.practice(key)){
        const h=peer.hero,style=practiceStyle(peer)
        const decision=challengeDecision(peer,g,rules,style)
        if(decision==='decline'||Object.keys(mine).length||style!==h.style&&!peer.setStyle(style)){
          g.log('Practice duels require no stakes and a style your opponent can use.')
          return false
        }
        match.practice=true
        if(decision==='counter'){
          match.rules=terms({...rules,food:false,practice:true})
          match.ids.reverse()
          match.id=++this.serial
          for(const member of match.ids)this.pending.set(member,match)
          g.log(h.name+' offers the series without food. Review the new terms.')
          return true
        }
        return this.start(match)
      }
      for(const n of match.ids)this.pending.set(n,match)
      peer.log(g.hero.name+' challenged you to a friendly duel. Open Arena to respond.')
      g.log('Challenge sent to '+peer.hero.name+'.')
      return true
    }
    const match=this.pending.get(id)
    if(!match||other(match,id)!==key)return false
    if(op==='declineDuel')return this.leave(id,'cancelled the challenge')
    if(!['acceptDuel','duelCounter'].includes(op)||match.ids[1]!==id)return false
    const {stake}=match.rules
    // An acceptance of a cancelled invitation must never authorize new terms.
    if(value!==match.id)return false
    if(match.until<=Date.now()||!this.eligible(g)||!this.eligible(peer)||!funded(g,stake)||!funded(peer,stake)){
      this.end(match,'Duel challenge expired.')
      return false
    }
    if(op==='duelCounter'){
      if(this.practice(key))return false
      if(!counter||Object.keys(counter).length!==1||!Object.hasOwn(counter,'items'))return false
      const items=offer(g,counter.items)
      if(!items||(match.rules.ranked||match.practice)&&Object.keys(items).length)return false
      match.offers.set(id,items)
      match.ids.reverse()
      match.id=++this.serial
      match.until=Date.now()+30000
      peer.log(g.hero.name+' changed the stakes. Review the new offer in Arena.')
      g.log('Counteroffer sent to '+peer.hero.name+'.')
      return true
    }
    return this.start(match)
  }
  // Profiles saved mid-match include each player's own stake. A restart
  // cancels unfinished duels without giving either participant a payout.
  savedBag(g){
    const id=g.hero.id
    return g.bag.concat(this.active.get(id)?.escrow.get(id)??[])
  }
  permits(g,entry){
    const match=this.active.get(g.hero.id),rules=match?.rules
    if(!Array.isArray(entry)||!rules)return false
    const [op,arg]=entry
    if(op==='target'&&arg!==null&&arg!==other(match,g.hero.id))return false
    if(rules.version!==2)return true
    if(op==='setSpell'&&rules.ranked)return arg==='spark'
    if(op==='setWard')return rules.prayers
    if(op==='eat')return rules.food
    if(op==='useSpecialist'||op==='fieldTrap')return false
    if(rules.fixed&&['walk','move','follow','breakAway','towerStairs','useShortcut','glide'].includes(op))return false
    if(op==='toggleSpecial'||op==='chainSpecial')return rules.specials
    if(op==='shieldAction')return rules.shields&&rules.specials
    if(op==='useMastery')return rules.masteries
    if(op==='setStyle'&&(!rules.styles.includes(arg)||match.overlays.get(g.hero.id)?.shield))return false
    if(op==='use'){
      const slot=ITEMS[g.bag[arg]]?.slot
      if(slot==='food')return rules.food
      if(slot==='potion')return rules.potions
      if(slot==='shield'&&!rules.shields||slot==='weapon'&&match.overlays.get(g.hero.id)?.shield)return false
    }
    if(op==='equipOffhand'&&!rules.shields)return false
    if(['setStyle','use','unequip','equipOffhand'].includes(op))return rules.swaps
    return true
  }
  blocked(a,b){
    if(!this.active.get(a.id)?.rules.obstacles)return false
    // Intersect the attack segment with the existing visible cover footprints.
    return OBSTACLES.some(({x,z,w,d})=>{
      let near=0,far=1
      for(const [start,delta,center,radius] of [[a.x,b.x-a.x,x,w/2],[a.z,b.z-a.z,z,d/2]]){
        if(Math.abs(delta)<1e-9){if(Math.abs(start-center)>radius)return false;continue}
        const t=(center-radius-start)/delta,u=(center+radius-start)/delta
        near=Math.max(near,Math.min(t,u));far=Math.min(far,Math.max(t,u))
      }
      return near<=far
    })
  }
  withGearChange(g,change){
    const match=this.active.get(g.hero.id)
    if(!match?.prize.length)return change()
    const h=g.hero,events=g.events.length,spell=g.spell
    const before={bag:g.bag.slice(),equipped:{...h.equipped},quiver:h.quiver&&{...h.quiver},autocast:h.autocast}
    const result=change()
    if(fits(g.bag,match.prize,g.gold))return result
    Object.assign(h,before)
    g.spell=spell
    g.stats()
    g.events.length=events
    g.log('Keep enough inventory space for the duel stakes.')
    return false
  }
  start(match){
    const occupied=new Set(Array.from(this.active.values(),m=>m.start))
    match.start=STARTS.find(point=>!occupied.has(point))
    if(!match.start){
      this.end(match,'Six duels are underway. Try again when a match ends.')
      return false
    }
    const pair=match.ids.map(id=>this.fighter(id))
    if(match.rules.version===2&&!match.rules.bonuses&&pair.some(g=>{
      const base=Object.create(g)
      base.levels=Object.fromEntries(Object.keys(g.levels).map(k=>[k,g.trainedLevel(k)]))
      base.allocations=[];base.points=g.pvpResetVersion===1?0:1;base.xp=0
      return g.hero.equipped.weapon&&!base.meetsRequirement(g.hero.equipped.weapon)
    })){
      this.end(match,'Equip a weapon your permanent training permits.')
      return false
    }
    if(match.rules.version===2&&!match.rules.ranked&&(Math.abs(pair[0].hero.level-pair[1].hero.level)>match.rules.levelGap||pair.some(g=>practiceStyle(g)!==g.hero.style||
      !match.rules.styles.includes(g.hero.style)||
      !match.rules.bonuses&&g.hero.style==='magic'&&SPELLS[g.spell]?.level>g.trainedLevel('magic')||
      match.rules.fixed&&match.rules.style==='any'&&g.hero.style==='melee'&&pair.some(p=>p.hero.style!=='melee')))){
      this.end(match,'Both fighters must equip a usable style before accepting.')
      return false
    }
    if(!pair.every(g=>transferReady(g,match.offers.get(g.hero.id)))){
      this.end(match,'Duel cancelled. An item changed owner or revision.')
      return false
    }
    const split=pair.map(g=>separate(g,match.offers.get(g.hero.id)))
    if(split.includes(null)){
      this.end(match,'Duel cancelled. An offered item is no longer available.')
      return false
    }
    if(match.rules.version===2&&!match.rules.ranked&&pair.some((g,i)=>practiceStyle({hero:g.hero,bag:split[i].left,levels:g.levels,spell:g.spell,iceMember:g.iceMember,testRunes:g.testRunes,testUnlock:g.testUnlock})!==g.hero.style)){
      this.end(match,'Keep ammunition and runes available after staking.')
      return false
    }
    match.prize=split[0].held.concat(split[1].held)
    if(!pair.every((g,i)=>fits(split[i].left,match.prize,g.gold+match.rules.stake))){
      this.end(match,'Duel cancelled. Both fighters need room for all the stakes.')
      return false
    }
    match.escrow=new Map()
    for(const [i,g] of pair.entries()){
      match.escrow.set(g.hero.id,split[i].held)
      g.hero.bag=split[i].left
    }
    match.wins=new Map(match.ids.map(id=>[id,0]))
    match.resources=new Map(pair.map(g=>[g.hero.id,{mana:g.mana,masteryCooldowns:{...g.masteryCooldowns}}]))
    match.overlays=new Map()
    for(const g of pair)if(match.rules.version===2){
      const h=g.hero,rules=match.rules,world=match.resources.get(h.id)
      const overlay={ward:h.ward,blessing:h.blessing,boosts:{...h.boosts},shield:!rules.shields?h.equipped.shield:null}
      match.overlays.set(h.id,overlay)
      if(rules.ranked){
        overlay.kit={equipped:h.equipped,bag:h.bag,quiver:h.quiver,autocast:h.autocast,specialEnergy:h.specialEnergy,specialRecharge:h.specialRecharge,wardCharge:h.wardCharge}
        world.spell=g.spell
        world.energy=g.energy
      }
      if(!rules.bonuses){
        Object.assign(world,{levels:g.levels,xp:g.xp,allocations:g.allocations,points:g.points,masteryLoadout:g.masteryLoadout})
        g.levels=Object.fromEntries(Object.keys(g.levels).map(k=>[k,g.trainedLevel(k)]))
        g.xp=0;g.points=g.pvpResetVersion===1?0:1;g.allocations=[];g.masteryLoadout=[]
      }
      if(!rules.shields)delete h.equipped.shield
      if(!rules.prayers||!rules.bonuses)h.ward=h.blessing=null
      if(!rules.potions)h.boosts={}
      g.stats()
    }
    for(const id of match.ids){
      this.pending.delete(id)
      this.active.set(id,match)
    }
    this.round(match)
    return true
  }
  round(match){
    match.startsAt=Date.now()+3000
    match.until=match.startsAt+120000
    match.rules=Object.freeze({...match.rules,startsAt:match.startsAt})
    for(const [i,id] of match.ids.entries()){
      const g=this.fighter(id),opponent=this.fighter(other(match,id))
      const side=i?1:-1
      g.move(0,0)
      g.target(null)
      g.request=null
      if(match.rules.ranked){
        // Loan gear never enters a world inventory or a trade.
        g.hero.equipped={weapon:'sword1',armor:'armor1',shield:'shield1'}
        g.hero.bag=['staff1','bow1','arrow','rune']
        g.hero.quiver=null
        g.hero.autocast=false
        g.hero.ward=g.hero.blessing=null
        g.hero.specialEnergy=100
        g.hero.specialRecharge=0
        g.hero.wardCharge=100
        g.energy=100;g.spell='spark'
        g.stats()
      }
      g.mana=100
      g.masteryCooldowns={}
      g.pendingStrikes=g.pendingStrikes.filter(s=>!s.duel)
      clearSetEffects(g.hero)
      Object.assign(g.hero,{root:0,slow:0,immunity:0,fragile:0,weaken:0,poison:0,markTime:0,comboTime:0,masteryBranch:null})
      Object.assign(g.hero,{x:match.rules.fixed?match.start.x+side*.5:side*39.5,
        z:match.start.z+.5+(match.rules.fixed?0:Math.sign(match.start.x)*4),
        yaw:-side*Math.PI/2,hp:g.hero.maxHp,specialQueued:false,specialWeapon:null,doubleStrike:false,cd:0,foe:null,route:null,moving:false})
      g.log('Duel against '+opponent.hero.name+' begins in 3 seconds.')
    }
    return true
  }
  replyDue(a,b){
    const match=this.active.get(a.id)
    return !!match&&this.contacts.get(match)?.has(a.id)&&other(match,a.id)===b.id
  }
  settleContacts(){
    this.collecting=false
    for(const [match,knockouts] of this.contacts){
      if(this.active.get(match.ids[0])!==match)continue
      if(knockouts.size===2)this.end(match,'Simultaneous knockout. The series is a draw. Stakes returned.')
      else{
        const [loser]=knockouts
        this.finish(this.fighter(other(match,loser)).hero,this.fighter(loser).hero)
      }
    }
    this.contacts.clear()
  }
  finish(winner,loser){
    const match=this.active.get(winner.id)
    if(!match||other(match,winner.id)!==loser.id||match.startsAt>Date.now())return false
    if(this.collecting){
      if(!this.contacts.has(match))this.contacts.set(match,new Set())
      this.contacts.get(match).add(loser.id)
      return true
    }
    const score=match.wins.get(winner.id)+1
    match.wins.set(winner.id,score)
    if(score<=Math.floor((match.rules.bestOf??1)/2)&&Date.now()<match.until){
      this.round(match)
      return true
    }
    this.resolve(match,winner.id,winner.name+' won the duel against '+loser.name+'.')
    return true
  }
  resolve(match,winnerId,message){
    const winner=this.fighter(winnerId),loser=this.fighter(other(match,winnerId))
    const {stake}=match.rules
    if(!match.ids.every(id=>transferReady(this.fighter(id),match.offers.get(id),{escrow:match.escrow.get(id)}))){
      this.end(match,'Duel cancelled. The escrow check failed. Stakes returned.')
      return
    }
    if(match.until<=Date.now()||!funded(winner,stake)||!funded(loser,stake)){
      this.end(match,'Duel ended in a draw. No gold changed hands.')
      return
    }
    winner.gold+=stake
    loser.gold-=stake
    const prize=(stake?' '+winner.hero.name+' won '+stake+' gold.':'')+
      (match.prize.length?' '+winner.hero.name+' received the staked items.':'')
    this.end(match,message+prize,winnerId)
    if(!match.practice)this.onResult?.(winner,loser)
  }
  end(match,message,winnerId){
    if(match.rules.ranked&&match.resources&&!match.rated&&match.ids.every(id=>this.players.has(id))){
      match.rated=true
      const [a,b]=match.ids.map(id=>this.fighter(id))
      const score=winnerId==null?.5:Number(a.hero.id===winnerId)
      const delta=Math.round(24*(score-1/(1+10**((b.duelRating-a.duelRating)/400))))
      a.duelRating+=delta;b.duelRating-=delta
    }
    for(const id of match.ids){
      const g=this.fighter(id)
      this.pending.delete(id)
      if(this.active.delete(id)&&g){
        Object.assign(g,match.resources.get(id))
        const overlay=match.overlays.get(id)
        if(overlay){
          if(overlay.kit)Object.assign(g.hero,overlay.kit)
          if(overlay.shield)g.hero.equipped.shield=overlay.shield
          g.hero.ward=overlay.ward;g.hero.blessing=overlay.blessing
          g.hero.boosts=overlay.boosts
          g.stats()
        }
        g.pendingStrikes=g.pendingStrikes.filter(s=>!s.duel)
        const payout=winnerId===undefined?match.escrow.get(id):winnerId===id?match.prize:[]
        g.hero.bag=g.bag.concat(payout)
        g.move(0,0)
        g.target(null)
        g.combatTimer=0
        const lane=STARTS.indexOf(match.start),side=id===match.ids[0]?-1:1
        clearSetEffects(g.hero)
        Object.assign(g.hero,{x:side*(1+2*(lane%3)),z:81+2*Math.floor(lane/3),yaw:0,moving:false,
          hp:g.hero.maxHp,specialQueued:false,specialWeapon:null,doubleStrike:false,foe:null,cd:0,route:null,attack:0,hurt:0,
          slow:0,root:0,immunity:0,fragile:0,poison:0,weaken:0})
        if(sparringPosts.has(id))Object.assign(g.hero,sparringPosts.get(id))
        else if(this.social.companions.has(id))g.lobbyWait=12
        if(match.founder){
          const a=g.hero,peer=this.social.rival(other(match,id))
          leaveFounderCourt(a)
          this.founders.delete(id)
          a.founderRestUntil=Date.now()+180000
          a.lastArenaPeer=peer?.rosterId
          if(winnerId){
            const key=winnerId===id?'practiceWins':'practiceLosses'
            a[key]=(a[key]??0)+1
          }
        }else g.save()
      }
      g?.log(message)
    }
  }
  leave(id,reason='left the realm'){
    const match=this.pending.get(id)??this.active.get(id)
    if(!match)return false
    const message='Duel ended. '+this.fighter(id).hero.name+' '+reason+'.'
    if(this.active.has(id))this.resolve(match,other(match,id),message)
    else this.end(match,message)
    return true
  }
  tick(now){
    for(const [id,m] of this.pending){
      if(id===m.ids[0]&&(now>=m.until||!m.ids.every(k=>this.eligible(this.fighter(k)))))this.end(m,'Duel challenge expired.')
    }
    for(const [id,m] of this.active){
      if(id!==m.ids[0])continue
      if(now>=m.until){this.end(m,'Time expired. The duel was a draw.');continue}
      const outside=m.ids.find(key=>!courtAt(this.fighter(key).hero))
      if(outside){this.leave(outside,'left the arena');continue}
      if(now<m.startsAt)continue
      for(const key of m.ids){
        const g=this.fighter(key)
        if(this.practice(key)&&!g.targetId)g.target(other(m,key))
      }
      m.started=true
    }
  }
}
