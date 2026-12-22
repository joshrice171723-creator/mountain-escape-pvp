import {transferReady} from './gear-transfer.js'
import {PACK_SIZE} from './pack-size.js'
import {sparringPosts} from './duel-venue.js'
import {ITEMS} from './game.js'
import {returnCargo,packAction,packSnapshot} from './companion-pack.js'
import {Duels} from './duels.js'

const empty=()=>({items:{},gold:0})
const record=value=>value!==null&&typeof value==='object'&&!Array.isArray(value)
function validOffer(g,value){
  if(!record(value)||!record(value.items)||!Number.isSafeInteger(value.gold)||value.gold<0||value.gold>g.gold)return false
  const counts=new Map()
  for(const key of g.bag)counts.set(key,(counts.get(key)??0)+1)
  return transferReady(g,value.items)&&Object.entries(value.items).every(([key,n])=>Object.hasOwn(ITEMS,key)&&Number.isSafeInteger(n)&&n>0&&n<=(counts.get(key)??0))
}
function exchange(g,give,take){
  const gold=g.gold-give.gold+take.gold
  if(!Number.isSafeInteger(gold))return null
  const remove={...give.items}
  const bag=g.bag.filter(key=>{
    if(!remove[key])return true
    remove[key]--
    return false
  })
  for(const [key,n] of Object.entries(take.items))for(let i=0;i<n;i++)bag.push(key)
  const stacks=new Set()
  let slots=0
  for(const key of bag){
    if(!ITEMS[key].stackable||!stacks.has(key))slots++
    stacks.add(key)
  }
  return slots+Number(gold>0)<=PACK_SIZE?{bag,gold}:null
}

import {inviteRival} from './npc-social.js'
export class Social {
  constructor(realm){
    this.players=realm.players
    this.rival=id=>realm.sim?.roster?.find(a=>a.id===id)
    this.companions=new Set()
    this.duels=new Duels(this)
    this.leaders=new Map()
    this.parties=new Map()
    this.invites=new Map()
    this.trades=new Map()
    this.messages=new Map()
    this.lastChat=new Map()
    this.serial=0
  }
  sameParty(a,b){
    const ownerA=this.leaders.get(a),ownerB=this.leaders.get(b)
    return ownerA?.id===b||ownerB?.id===a||!!(ownerA&&ownerA===ownerB)||!!this.parties.get(a)?.has(b)
  }
  canLead(id){
    const party=this.parties.get(id)
    return !this.companions.has(id)&&(!party||party.values().next().value===id)
  }
  recruitNpc(actor,g){
    const id=g.hero.id
    if(!actor.home||actor.species||!actor.hp||actor.dead||actor.returning||!g.hero.hp||g.hero.dead||
      g.inTown||g.recruitDelay>0||Math.hypot(actor.x-g.hero.x,actor.z-g.hero.z)>4||
      this.players.get(id)!==g||!this.companions.has(id)||this.leaders.has(id)||
      this.duels.busy(id)||this.invites.has(id)||this.trades.has(id)||this.parties.has(id)||this.parties.has(actor.id)||
      Array.from(this.leaders.values()).filter(leader=>leader===actor).length>=4)return false
    this.leaders.set(id,actor)
    if(actor.foe===id)actor.foe=null
    if(this.sameParty(id,g.hero.foe))g.hero.foe=null
    for(const [bot,leader] of this.leaders){
      if(leader!==actor)continue
      const ally=this.players.get(bot)
      if(ally.targetId===id)ally.target(null)
      if(ally.hero.foe===id)ally.hero.foe=null
    }
    g.target(null)
    return true
  }
  release(id){
    for(const [bot,leader] of this.leaders){
      if(leader.id!==id&&bot!==id)continue
      returnCargo(leader,bot,this.players.get(leader.id)?.gold)
      this.leaders.delete(bot)
      const g=this.players.get(bot)
      g.target(null)
      g.hero.foe=null
      g.hero.route=null
      g.recruitDelay=8
      if(bot!==id)this.removeMember(bot)
    }
    for(const [peer,invite] of this.invites)if(invite.id===id&&this.companions.has(peer))this.invites.delete(peer)
  }
  leaveParty(id){
    const wasMember=this.parties.has(id)
    this.release(id)
    this.removeMember(id)
    return wasMember
  }
  removeMember(id){
    const party=this.parties.get(id)
    if(!party)return false
    const name=this.players.get(id)?.hero.name??this.rival(id)?.name
    party.delete(id)
    if(!Array.from(party).some(member=>this.players.has(member))){
      for(const member of party)this.parties.delete(member)
      party.clear()
    }
    this.parties.delete(id)
    for(const member of party){
      if(party.size===1)this.parties.delete(member)
      this.players.get(member)?.log(name+' left the party.')
    }
    return true
  }
  leave(id){
    this.duels.leave(id)
    this.leaveParty(id)
    this.invites.delete(id)
    for(const [peer,invite] of this.invites)if(invite.id===id)this.invites.delete(peer)
    this.messages.delete(id)
    this.lastChat.delete(id)
    const trade=this.trades.get(id)
    if(trade)this.close(trade,'Trade cancelled.')
  }
  close(t,message){
    for(const id of t.ids){
      this.trades.delete(id)
      this.players.get(id)?.log(message)
    }
  }
  available(t){
    const [a,b]=t.ids.map(id=>this.players.get(id))
    return t.until>Date.now()&&[a,b].every(g=>g&&g.hero.hp>0&&!g.hero.dead&&g.combatTimer<=0)&&
      Math.hypot(a.hero.x-b.hero.x,a.hero.z-b.hero.z)<=6
  }
  tick(){
    const now=Date.now()
    this.duels.tick(now)
    for(const [id,invite] of this.invites)if(invite.until<=now)this.invites.delete(id)
    for(const [id,t] of this.trades)if(t.ids[0]===id&&!this.available(t))this.close(t,'Trade expired or interrupted.')
  }
  snapshot(id,chatSeen){
    const party=Array.from(this.parties.get(id)??[],member=>{
      const {id,name,hp,maxHp,level}=this.players.get(member)?.hero??this.rival(member)
      return {id,name,hp,maxHp,level}
    })
    const invitation=this.invites.get(id)
    const invite=invitation?{id:invitation.id,name:this.players.get(invitation.id).hero.name}:null
    const t=this.trades.get(id)
    let trade=null
    if(t){
      const i=t.ids.indexOf(id)
      const peer=this.players.get(t.ids[1-i]).hero
      trade={id:t.id,peer:{id:peer.id,name:peer.name},status:t.open?'open':i?'incoming':'outgoing',
        revision:t.revision,mine:t.offers[i],theirs:t.offers[1-i],confirmed:t.confirmed[i],peerConfirmed:t.confirmed[1-i]}
    }
    const history=this.messages.get(id)??[]
    const chat=chatSeen===(history.at(-1)?.id??0)?undefined:history.map(m=>({...m,remaining:Math.max(0,6000-(Date.now()-m.sentAt))}))
    const leaders=Object.fromEntries(Array.from(this.leaders,([bot,leader])=>[bot,leader.id]))
    return structuredClone({party,invite,trade,chat,selfId:id,leaders,packs:packSnapshot(this,id),...this.duels.snapshot(id)})
  }
  command(g,entry){
    const {id,name}=g.hero
    if(!Array.isArray(entry)||this.players.get(id)!==g)return false
    const [op,key,value]=entry
    const peer=this.players.get(key)
    const now=Date.now()
    if(['duel','duelCounter','acceptDuel','declineDuel','forfeitDuel'].includes(op))return this.duels.command(g,op,key,value,entry[3])
    if(this.duels.active.has(id)&&op!=='chat')return false
    if(['invite','acceptParty','trade'].includes(op)&&(this.duels.busy(id)||this.duels.busy(key)))return false
    if((op==='invite'||op==='trade')&&sparringPosts.has(key))return false
    if(op==='pack')return packAction(this,g,key,value)
    if(op==='chat'){
      if(typeof key!=='string'||!['world','party'].includes(value)||now-(this.lastChat.get(id)??-Infinity)<800)return false
      const text=Array.from(key.replace(/[\p{Cc}\p{Cf}]/gu,' ').trim()).slice(0,93).join('')
      const recipients=value==='world'?this.players.keys():this.parties.get(id)
      if(!text||!recipients)return false
      this.lastChat.set(id,now)
      const message={id:++this.serial,speaker:id,sentAt:now,name,text,channel:value}
      for(const member of recipients){
        const history=this.messages.get(member)??[]
        history.push(message)
        if(history.length>24)history.shift()
        this.messages.set(member,history)
      }
      return true
    }
    if(op==='leaveParty')return this.leaveParty(id)
    if(op==='declineParty')return this.invites.delete(id)
    if(op==='invite'){
      if(!peer&&this.rival(key))return inviteRival(this,g,this.rival(key))
      if(!peer||peer===g||this.leaders.has(key)||this.parties.has(key)||this.invites.has(key)||this.parties.get(id)?.size>=5)return false
      if(this.companions.has(key)&&(!this.canLead(id)||!g.hero.hp||!peer.hero.hp||this.trades.has(key)))return false
      this.invites.set(key,{id,until:now+60000})
      peer.log(name+' invited you to a party.')
      return true
    }
    if(op==='acceptParty'){
      const invite=this.invites.get(id)
      if(!peer||!invite||invite.id!==key||invite.until<=now||this.parties.has(id))return false
      this.invites.delete(id)
      const party=this.parties.get(key)??new Set([key])
      if(party.size>=5)return false
      if(this.companions.has(id)){
        if(!this.canLead(key)||!peer.hero.hp||!g.hero.hp||this.leaders.has(id)||this.trades.has(id))return false
        this.leaders.set(id,peer.hero)
        g.target(null)
      }
      party.add(id)
      for(const member of party){
        this.parties.set(member,party)
        const ally=this.players.get(member)
        if(!ally)continue
        if(party.has(ally.targetId))ally.targetId=null
        if(party.has(ally.hero.foe))ally.hero.foe=null
        ally.log(name+' joined the party.')
      }
      return true
    }
    const t=this.trades.get(id)
    if(op==='trade'){
      if(!peer||peer===g||t||this.trades.has(key))return false
      if(this.companions.has(key)&&(this.invites.has(key)||this.leaders.has(key)&&!this.sameParty(id,key)))return false
      const request={id:++this.serial,ids:[id,key],until:now+120000,revision:0,offers:[empty(),empty()],confirmed:[false,false]}
      if(!this.available(request)){g.log('Trade within six steps and outside combat.');return false}
      this.trades.set(id,request)
      this.trades.set(key,request)
      peer.log(name+' wants to trade.')
      return true
    }
    if(!t||t.id!==key)return false
    if(!this.available(t)){this.close(t,'Trade expired or interrupted.');return false}
    if(op==='cancelTrade'){this.close(t,'Trade cancelled.');return true}
    const i=t.ids.indexOf(id)
    if(op==='acceptTrade'&&i===1&&!t.open){t.open=true;return true}
    if(!t.open)return false
    if(op==='offer'){
      if(!validOffer(g,value)||t.ids.some(id=>this.companions.has(id))&&Object.keys(value.items).some(key=>key.includes('~'))){g.log('Check your bag and gold.');return false}
      t.offers[i]={items:{...value.items},gold:value.gold}
      t.revision++
      t.confirmed.fill(false)
      return true
    }
    if(op!=='confirmTrade'||value!==t.revision)return false
    t.confirmed[i]=true
    if(!t.confirmed[1-i])return true
    const pair=t.ids.map(member=>this.players.get(member))
    if(!pair.every((player,j)=>validOffer(player,t.offers[j]))){
      this.close(t,'Trade cancelled. An offer is no longer available.')
      return false
    }
    const results=pair.map((player,j)=>exchange(player,t.offers[j],t.offers[1-j]))
    if(results.includes(null)){this.close(t,'Trade cancelled. Check bag space and gold.');return false}
    for(const [j,player] of pair.entries()){
      player.hero.bag=results[j].bag
      player.gold=results[j].gold
    }
    this.close(t,'Trade complete.')
    for(const player of pair)player.save()
    return true
  }
}
