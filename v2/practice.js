import {sparringPosts} from './duel-venue.js'
import {manageGear,spendPracticePoints} from './practice-shop.js'
import {ITEMS} from './game.js'
import {instanceAt} from './instances.js'
import {clampPoint} from './navigation.js'

// Run simulated players through the same game and social commands as clients.
export function addPracticePlayers(realm){
  const bots=['Mira','Tor','Nell','Bryn','Finn'].map((name,i)=>{
    const g=realm.join('bot'+i,name)
    realm.social.companions.add(g.hero.id)
    const side=i%2?1:-1
    Object.assign(g.hero,{x:g.merchant.x,z:g.merchant.z,variant:i+2,color:i?'#a04835':'#44755a'})
    g.claimKit()
    if(i%2)g.setStyle('ranged')
    Object.assign(g.hero,{x:side*(2.5+Math.floor(i/2)*1.3),z:1.4,yaw:0})
    if(i>=3)Object.assign(g.hero,{x:side*3.6,z:81,yaw:Math.PI})
    return {g,side,index:i,reserves:new Set(g.bag),shopDelay:0,wait:16+i*6,route:0,food:0,respawn:0,trade:null}
  })
  const fighters=[]
  for(const [id,post] of sparringPosts){
    const g=realm.join(id,post.name)
    Object.assign(g.hero,{x:g.merchant.x,z:g.merchant.z})
    g.claimKit()
    g.setStyle(post.style)
    Object.assign(g.hero,post,{variant:fighters.length+7,title:'Practice fighter'})
    fighters.push(g)
  }
  let next=0,matchWait=45
  for(const g of [...bots.map(b=>b.g),...fighters])g.practiceActor=true
  return dt=>{
    for(const {g} of bots)g.events.length=0
    for(const g of fighters)g.events.length=0
    next-=dt
    if(next>0)return
    next=.5
    for(const bot of bots)think(realm,bot)
    if((matchWait-=.5)<=0){
      matchWait=realm.social.duels.matchPractice()?180:45
    }
  }
}

function recruitNearby(realm,g){
  const s=realm.social,h=g.hero
  // Reserve two of the five companions for human recruitment.
  let npcCount=0
  for(const owner of s.leaders.values())if(!owner.player)npcCount++
  if(npcCount>=s.companions.size-2)return
  const distance=a=>Math.hypot(a.x-h.x,a.z-h.z)
  const candidates=realm.sim.rivals.filter(a=>!a.species&&a.hp&&distance(a)<=4)
  for(const npc of candidates.sort((a,b)=>distance(a)-distance(b)))if(s.recruitNpc(npc,g))return
}

function regroup(bot,leader){
  const {g,index}=bot,h=g.hero
  g.target(null)
  if(g.combatTimer>0||h.root>0)return
  // Join on the leader's map, retaining the rift's actual return gate.
  const angle=index*Math.PI*2/5
  const point=clampPoint(leader.x+Math.sin(angle),leader.z+Math.cos(angle))
  Object.assign(h,point,{returnGate:leader.returnGate,route:null,foe:null,moving:false})
  g.request=null
  g.goal=leader
}

function think(realm,bot){
  const {g,side}=bot,h=g.hero,id=h.id,s=realm.social
  const act=(...args)=>s.command(g,args)
  if(!h.hp){
    if(++bot.respawn>=8){g.respawn();bot.respawn=0;bot.wait=10;bot.route=0}
    return
  }
  if(s.duels.active.has(id))return
  const invite=s.invites.get(id)
  if(invite){
    if(act('acceptParty',invite.id))act('chat','Ready. I’ll follow you.','party')
    return
  }
  if(s.trades.has(id)){
    const {trade}=s.snapshot(id)
    g.target(null)
    if(trade.status==='incoming'){
      act('acceptTrade',trade.id)
      const item=['food','arrow','rune'].find(k=>g.bag.includes(k))
      if(!item){act('cancelTrade',trade.id);return}
      const qty=item==='food'?1:Math.min(6,g.bag.filter(x=>x===item).length)
      bot.trade={price:ITEMS[item].price*qty,peer:trade.peer.id}
      act('offer',trade.id,{items:{[item]:qty},gold:0})
    }else if(trade.status==='open'&&trade.peerConfirmed&&bot.trade){
      const value=Object.entries(trade.theirs.items).reduce((n,[k,q])=>n+ITEMS[k].price*q,trade.theirs.gold)
      if(value>=bot.trade.price)act('confirmTrade',trade.id,trade.revision)
      else{
        realm.players.get(trade.peer.id)?.log(h.name+' wants at least '+bot.trade.price+' gold in coins or items.')
        act('cancelTrade',trade.id)
      }
    }
    return
  }
  if(g.recruitDelay>0)g.recruitDelay-=.5
  else if(!s.leaders.has(id)&&!g.inTown)recruitNearby(realm,g)
  const leader=s.leaders.get(id)
  if(!leader&&bot.index>=3&&g.area==='arena')return
  if(!leader&&g.area==='arena'&&g.lobbyWait>0){g.lobbyWait-=.5;return}
  bot.food-=.5
  if(h.hp<h.maxHp*.55&&bot.food<=0&&g.food){g.eat();bot.food=3}
  if(leader&&realm.players.get(leader.id)?.inDuel()){
    if(g.targetId||g.goal)g.target(null)
    return
  }
  if(leader&&instanceAt(h.x)!==instanceAt(leader.x))return regroup(bot,leader)
  if(!leader&&g.area!=='wild'&&!g.combatTimer&&!h.root){g.home();return}
  const enemy=g.rivals.find(r=>g.canFight(r)&&(r.id===h.foe||r.foe===id))
  const allyTarget=leader&&(realm.players.get(leader.id)?.targetId??leader.foe)
  const nearby=r=>Math.hypot(r.x-leader.x,r.z-leader.z)<=14
  const target=leader
    ?g.rivals.find(r=>r.id===allyTarget&&nearby(r)&&g.canFight(r))||
      g.rivals.find(r=>r.foe===leader.id&&nearby(r)&&g.canFight(r))||(enemy&&nearby(enemy)&&enemy)
    :enemy
  const destination=target||leader||g.goal||g.rivals.find(r=>r.id===g.targetId)
  const urgent=!!destination&&Math.hypot(h.x-destination.x,h.z-destination.z)>2.6
  g.running=urgent&&g.energy>(g.running?1:25)
  if(target){
    if(h.style==='ranged'&&!g.bag.includes('arrow'))g.setStyle('melee')
    g.target(target.id)
    return
  }
  const hunt=g.rivals.find(r=>r.species&&r.id===g.targetId&&r.hp>0&&g.canFight(r))
  if(!leader&&hunt&&h.hp>h.maxHp*.4)return
  if(g.targetId)g.target(null)
  if(manageGear(bot,leader))return
  spendPracticePoints(g)
  if(leader){
    if(g.inTown&&(g.area==='mine'?leader.z< -26:leader.z<0)&&Math.hypot(h.x-leader.x,h.z-leader.z)<=1.6){
      g.goal={x:leader.x,z:leader.z}
      h.route=null
      return
    }
    if(leader.hp>0&&g.goal!==leader){
      g.goal=leader
      h.route=null
    }
    return
  }
  if(g.goal?.player)g.target(null)
  if(!g.inTown&&!g.combatTimer&&h.hp>h.maxHp*.7&&h.armed&&g.food&&!g.goal){
    const prey=g.rivals.find(r=>r.species&&r.rank<=Math.max(2,h.rank)&&g.canFight(r)&&Math.hypot(r.x-h.x,r.z-h.z)<7)
    if(prey){g.target(prey.id);return}
  }
  if(g.goal)return
  if((bot.wait-=.5)>0)return
  const route=[[side*2,-4],[side*5,-8],[side*2,-3],[side*2.5,1.4]]
  g.walk(...route[bot.route])
  bot.route=(bot.route+1)%route.length
  bot.wait=bot.route?4:24
}

