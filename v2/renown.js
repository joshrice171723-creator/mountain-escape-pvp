import {regalia,atAtelier,earnedRank,victories,royalGearLock} from './arena-ranks.js'
import {region} from './navigation.js'
import {SKILLS,ITEMS} from './game.js'
import {endgameStock} from './endgame.js'

const colors=['#d95542','#ef9936','#668ac9','#cc497a','#519e5a','#9666df','#ead697']
const seasons=[['Frost','#87d9f2'],['Bloom','#83ce79'],['Sun','#ffb840'],['Ember','#eb6344']]
const monthKey=()=>new Date().toISOString().slice(0,7)
const season=m=>seasons[Math.floor((Number(m.slice(5))+0)%12/3)]
const reward=30
const isBot=id=>/^bot[0-9]+$/.test(id)
// Only IDs assigned by the players table qualify for the persistent XP board.
const isPlayer=id=>/^p[1-9]\d*$/.test(id)
const byName=(a,b)=>a.name.localeCompare(b.name,'en',{numeric:true})
const skillKeys=Object.keys(SKILLS)
const capeColors=new WeakMap()
function cosmetics(p){
  const list=Object.entries(SKILLS).flatMap(([key,label],i)=>p.mastery.includes(key)?
    [{title:label+' master',cape:label+' mantle',color:colors[i]}]:[])
  for(const m of p.wins){
    const [name,color]=season(m)
    list.push({title:name+' champion '+m,cape:name+' cloak '+m,color})
  }
  return list.concat(regalia.filter(r=>p.regalia?.includes(r.id)))
}

export class Renown{
  constructor(state){
    this.players=new Map()
    this.isOnline=id=>this.players.has(id)
    this.month=state?.month||monthKey()
    this.people=new Map(state?.people)
    this.arenaPlaces=null
    for(const p of this.people.values()){
      p.arenaKills??=p.pvp||0
      p.score=p.pvp*3
      if(/^r[0-9]+$/.test(p.target?.id))p.target=null
    }
    this.feed=[]
    this.scoreRows=null
    this.duelRows=null
    this.seq=0
    this.changed=false
  }
  serialize(){
    return {month:this.month,people:[...this.people].filter(([id])=>!isBot(id))}
  }
  profile(g){
    const {id,name}=g.hero
    if(!this.people.has(id)){
      this.people.set(id,{name,score:0,kills:0,pvp:0,arenaKills:0,mastery:[],wins:[],title:'',cape:'',target:null})
      this.changed=true
    }
    return this.people.get(id)
  }
  loadScores(rows){
    // Saved character XP is authoritative, including characters offline at startup.
    for(const p of this.people.values())delete p.xp
    this.scoreRows=null
    for(const {id,name,xp} of rows)this.syncScore({hero:{id,name},xp})
  }
  syncScore(g){
    const {id,name}=g.hero
    if(!isPlayer(id)||!Number.isSafeInteger(g.xp)||g.xp<0)return
    const p=this.profile(g)
    if(p.xp===g.xp&&p.name===name)return
    if(p.name!==name)this.duelRows=null
    p.name=name
    p.xp=g.xp
    this.scoreRows=null
    this.changed=true
  }
  highScores(){
    if(!this.scoreRows){
      this.scoreRows=[...this.people].filter(([id,p])=>isPlayer(id)&&Number.isSafeInteger(p.xp)&&p.xp>=0)
        .map(([,p])=>p)
        .sort((a,b)=>b.xp-a.xp||byName(a,b))
        .map(({name,xp},i)=>({rank:i+1,name,xp}))
    }
    return this.scoreRows
  }
  duelResult(winner,loser){
    const a=winner?.hero?.id,b=loser?.hero?.id
    if(!isPlayer(a)||!isPlayer(b)||a===b)return false
    const won=this.profile(winner),lost=this.profile(loser)
    this.arenaPlaces=null
    won.duelWins=(won.duelWins||0)+1
    lost.duelLosses=(lost.duelLosses||0)+1
    this.duelRows=null
    this.changed=true
    return true
  }
  arenaStanding(id){
    if(!this.arenaPlaces){
      const ranked=[...this.people].filter(([key,p])=>isPlayer(key)&&victories(p)>0)
        .sort(([a,p],[b,q])=>victories(q)-victories(p)||(p.duelLosses||0)-(q.duelLosses||0)||Number(a.slice(1))-Number(b.slice(1)))
      this.arenaPlaces=new Map(ranked.map(([key],i)=>[key,i+1]))
    }
    const population=this.arenaPlaces.size,place=this.arenaPlaces.get(id)||0
    const seats=population?Math.max(1,Math.floor(population/20)):0
    return {population,place,seats,eligible:place>0&&place<=seats}
  }
  duelScores(){
    if(!this.duelRows){
      this.duelRows=[...this.people].filter(([id,p])=>isPlayer(id)&&(p.duelWins||p.duelLosses))
        .map(([,p])=>({name:p.name,wins:p.duelWins||0,losses:p.duelLosses||0}))
        .sort((a,b)=>b.wins-a.wins||a.losses-b.losses||byName(a,b))
        .map((row,i)=>({rank:i+1,...row}))
    }
    return this.duelRows
  }
  ranks(){
    return [...this.people].filter(([id,p])=>!isBot(id)&&p.pvp).map(([,p])=>p)
      .sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name))
  }
  rollover(){
    const next=monthKey()
    if(next===this.month)return
    for(const p of this.ranks().slice(0,3))p.wins.push(this.month)
    for(const p of this.people.values())p.score=p.kills=p.pvp=0
    this.month=next
    this.changed=true
  }
  equip(g,p){
    g.hero.title=p.title
    if(!p.cape){g.hero.capeColor='';return}
    let cached=capeColors.get(p)
    // Unlock lists only grow. Keep the derived color out of persisted profiles.
    const unlocks=p.mastery.length+p.wins.length+(p.regalia?.length??0)
    if(!cached||cached.cape!==p.cape||cached.unlocks!==unlocks){
      cached={cape:p.cape,unlocks,color:cosmetics(p).find(c=>c.cape===p.cape)?.color||''}
      capeColors.set(p,cached)
    }
    g.hero.capeColor=cached.color
  }
  tick(players,dt){
    this.players=players
    this.rollover()
    for(const g of players.values()){
      this.syncScore(g)
      const p=this.profile(g)
      for(const key of skillKeys){
        if(g.levels[key]>=99&&!p.mastery.includes(key)){
          p.mastery.push(key)
          this.changed=true
          g.log?.(SKILLS[key]+' mastery! Equip your title and mantle in Prestige.')
        }
      }
      this.equip(g,p)
    }
    const dirty=this.changed
    this.changed=false
    return dirty
  }
  lockUntil(id){
    const until=this.people.get(id)?.lockedUntil
    return until>Date.now()?until:0
  }
  buyTip(g,id,quote){
    const me=g.hero.id,target=this.people.get(id),now=Date.now()
    if(!isPlayer(me)||!isPlayer(id)||me===id||!target?.bounty||!this.players.has(id)||
       !this.isOnline(id)||g.sameParty?.(me,id)||g.hero.dead>0||g.inDuel?.()||
       g.social?.trade?.status==='open'||target.tips?.[me]>now)return false
    const fee=Math.ceil(target.bounty/4),total=target.bounty+Math.floor(fee/2)
    if(this.hostedWorld&&target.lockedUntil>now)return false
    if(quote!==fee||!(g.gold>=fee)||!Number.isSafeInteger(total))return false
    g.gold-=fee
    target.bounty=total
    target.tips??={}
    for(const [buyer,expiry] of Object.entries(target.tips))if(expiry<=now)delete target.tips[buyer]
    target.lockedUntil=target.tips[me]=now+180000
    this.changed=true
    g.log?.('Paid '+fee+' gold to track '+target.name+' for 3 minutes.')
    return true
  }
  fund(g,id,amount){
    const me=g.hero.id,target=this.people.get(id)
    if(!isPlayer(me)||!isPlayer(id)||me===id||!target||g.sameParty?.(me,id)||
       g.hero.dead>0||g.inDuel?.()||g.social?.trade?.status==='open'||
       !Number.isSafeInteger(amount)||amount<1||!(g.gold>=amount))return false
    if(this.hostedWorld&&!this.players.has(id))return false
    const total=(target.bounty||0)+amount
    if(!Number.isSafeInteger(total))return false
    g.gold-=amount
    target.bounty=total
    this.changed=true
    g.log?.('Posted '+amount+' gold on '+target.name+'. Total bounty: '+total+'.')
    return true
  }
  payBounty(winner,loser,players){
    const victim=loser.hero,killer=winner.hero
    const target=this.people.get(victim.id),total=target?.bounty
    if(!total||!isPlayer(killer.id)||!isPlayer(victim.id)||winner.inDuel?.()||
       winner.sameParty?.(killer.id,victim.id))return
    const recipients=[winner]
    for(const g of players.values()){
      const h=g.hero
      if(g===winner||g===loser||!isPlayer(h.id)||h.dead>0||h.hp<=0||g.inDuel?.())continue
      if(winner.sameParty?.(killer.id,h.id)&&Math.hypot(h.x-victim.x,h.z-victim.z)<=12)recipients.push(g)
    }
    delete target.bounty
    if(this.hostedWorld){delete target.tips;delete target.lockedUntil}
    const share=Math.floor(total/recipients.length)
    recipients.forEach((g,i)=>{
      const gold=share+Number(i<total%recipients.length)
      if(!gold)return
      if(g.grantGold){
        // Full packs create personal loot piles. Keep their IDs on the realm sequence.
        g.serial=winner.serial
        g.grantGold(gold)
        winner.serial=g.serial
      }else g.gold+=gold
      g.log?.('Bounty on '+victim.name+': +'+gold+' gold.')
    })
  }
  kill(victim,killer,pile,players){
    const loser=players.get(victim.id),winner=players.get(killer.id)
    if((!loser&&!winner)||killer.id===victim.id)return false
    this.rollover()
    if(loser&&winner)this.profile(loser).target={id:killer.id,name:killer.name}
    if(loser&&winner)this.payBounty(winner,loser,players)
    if(winner){
      const p=this.profile(winner)
      p.kills++
      if(loser&&isPlayer(victim.id)&&isPlayer(killer.id)){
        this.arenaPlaces=null
        p.arenaKills=(p.arenaKills??0)+1
      }
      if(loser)p.score=3*(++p.pvp)
      if(loser&&p.target?.id===victim.id){
        p.target=null
        if(winner.grantGold)winner.grantGold(reward,pile)
        else winner.gold+=reward
        winner.log?.('Avenged against '+victim.name+'! +'+reward+' gold.')
      }
    }
    const at=Date.now()
    this.feed.unshift({id:at+'-'+(++this.seq),at,killer:killer.name,victim:victim.name})
    this.feed.length=Math.min(this.feed.length,12)
    this.changed=true
    return true
  }
  command(g,[,key,value,amount]){
    if(key==='royalGear'){
      const offer=endgameStock.find(t=>t.id===value)
      if(!offer||atAtelier(g.hero)!==45||g.flightOfStairs||g.inDuel?.()||g.social?.trade?.status==='open')return false
      const lock=royalGearLock(g,offer,earnedRank(this.profile(g)))
      if(lock){g.log(lock);return false}
      g.gold-=offer.price
      g.bag.push(offer.id)
      g.save()
      g.log('Bought '+ITEMS[offer.id].name+' for '+offer.price+' gold.')
      return true
    }
    if(key==='regalia'){
      const r=regalia.find(t=>t.id===value)
      if(!r||atAtelier(g.hero)!==r.floor||g.flightOfStairs||g.inDuel?.()||g.social?.trade?.status==='open')return false
      const p=this.profile(g)
      if(earnedRank(p)<r.rank)return g.log('Earn the required rank before buying this set.'),false
      if(!p.regalia?.includes(r.id)){
        if(!(g.gold>=r.price))return g.log('You need more gold.'),false
        g.gold-=r.price
        ;(p.regalia??=[]).push(r.id)
      }
      p.title=r.title;p.cape=r.cape
      this.equip(g,p);this.changed=true
      g.log(r.title+' equipped. Change your title and cape in Prestige.')
      return true
    }
    if(key==='tip')return this.buyTip(g,value,amount)
    if(key==='bounty')return this.fund(g,value,amount)
    if(!['title','cape'].includes(key)||typeof value!=='string')return false
    const p=this.profile(g)
    if(p[key]===value||(value&&!cosmetics(p).some(c=>c[key]===value)))return false
    p[key]=value
    this.equip(g,p)
    return true
  }
  snapshot(g){
    this.syncScore(g)
    const p=this.profile(g),items=cosmetics(p),rows=this.ranks()
    const ranks=rows.flatMap((r,i)=>i<25||r===p?
      [{place:i+1,name:r.name,score:r.score,self:r===p}]:[])
    const bountyPlayers=[]
    for(const [id,r] of this.people)if(isPlayer(id)){
      if(this.hostedWorld&&!this.players.has(id))continue
      const online=this.isOnline(id),self=id===g.hero.id
      const row={id,name:r.name,gold:r.bounty||0,self,online}
      const until=r.tips?.[g.hero.id],hero=this.players.get(id)?.hero
      if(!self&&!g.sameParty?.(g.hero.id,id)){
        if(until>Date.now()&&hero){
          const {x,z}=hero
          row.tip={x:Math.round(x),z:Math.round(z),region:region(x,z),until}
        }else if(online&&r.bounty)row.fee=Math.ceil(r.bounty/4)
      }
      if(this.hostedWorld&&row.gold&&hero&&r.lockedUntil>Date.now()){
        const at=Math.floor(Date.now()/30000)*30000
        if(!r.sighting||r.sighting.at<at)r.sighting={at:Date.now(),x:Math.round(hero.x),z:Math.round(hero.z),region:region(hero.x,hero.z)}
        row.ping={...r.sighting,until:r.lockedUntil,world:this.hostedWorld}
        delete row.fee
      }else if(this.hostedWorld)delete r.sighting
      bountyPlayers.push(row)
    }
    return {hostedWorld:this.hostedWorld,arenaStanding:this.arenaStanding(g.hero.id),victories:victories(p),regalia:p.regalia??[],bountyPlayers,month:this.month,season:season(this.month)[0],highScores:this.highScores(),duelScores:this.duelScores(),ranks,feed:this.feed.slice(),
      skills:Object.entries(SKILLS).map(([key,name])=>({name,level:g.levels[key],unlocked:p.mastery.includes(key)})),
      target:p.target?.name||'',reward,titles:items.map(c=>c.title),capes:items.map(c=>c.cape),title:p.title,cape:p.cape}
  }
}
