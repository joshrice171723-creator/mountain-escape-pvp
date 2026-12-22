import {transferReady} from './gear-transfer.js'
import {PACK_SIZE} from './pack-size.js'
import {ITEMS} from './game.js'

const rent=25, day=86400000
const positive=(n,max)=>Number.isSafeInteger(n)&&n>0&&n<=max
const allowed=g=>g.atExchange&&g.hero.hp>0
export class Exchange {
  constructor(state){
    this.serial=state?.serial??0
    this.rows=new Map((state?.rows??[]).map(row=>[row.id,{...row}]))
    this.stalls=new Map(state?.stalls)
    this.credit=new Map(state?.credit)
  }
  serialize(){
    return {serial:this.serial,rows:Array.from(this.rows.values(),r=>({...r})),stalls:Array.from(this.stalls,([id,s])=>[id,{...s}]),credit:[...this.credit]}
  }
  snapshot(g){
    if(!allowed(g))return null
    const now=Date.now(),who=g.hero.id
    const stalls=Array.from(this.stalls,([owner,s])=>({owner,...s})).filter(s=>s.until>now&&(!this.online||this.online(s.owner)))
    const rows=[]
    for(const r of this.rows.values()){
      const mine=r.owner===who,expired=r.stall&&!(this.stalls.get(r.owner)?.until>now)
      if(mine||!expired&&(!this.online||this.online(r.owner)))rows.push({...r,mine,expired})
    }
    return {rows,stalls,rent,until:stalls.find(s=>s.owner===who)?.until??0,credit:this.credit.get(who)??0}
  }
  command(g,entry){
    if(!allowed(g)||!Array.isArray(entry)||entry[0]!=='exchange')return false
    const [,op,key,n,price,stall]=entry
    const {id:owner,name}=g.hero,now=Date.now()
    const fail=message=>{g.log(message);return false}
    const active=id=>this.stalls.get(id)?.until>now
    if(op==='rent'){
      if(active(owner))return fail('You already rent a stall.')
      if(g.gold<rent)return fail('You need '+rent+' gold to rent a stall.')
      for(const id of this.stalls.keys())if(!active(id))this.stalls.delete(id)
      if(this.stalls.size>=32)return fail('All 32 stalls are occupied.')
      g.gold-=rent
      this.stalls.set(owner,{name,until:now+day})
      g.log('Stall rented for 24 hours. Remaining stock is on sale.')
    }else if(op==='claim'){
      const due=this.credit.get(owner)
      if(!due||!Number.isSafeInteger(g.gold+due))return fail('No gold available to collect.')
      if(!g.gold&&g.usedSlots(g.bag)>=PACK_SIZE)return fail('Free one slot for gold.')
      this.credit.delete(owner)
      g.gold+=due
      g.log('Collected '+due+' gold.')
    }else if(op==='list'){
      if(typeof key!=='string'||!Object.hasOwn(ITEMS,key)||!positive(n,10000)||!positive(price,1000000)||typeof stall!=='boolean')return false
      if(!transferReady(g,{[key]:n},{exchange:this}))return fail('Item ownership or revision changed.')
      if(stall&&!active(owner))return fail('Rent a stall first.')
      if(this.rows.size>=192||[...this.rows.values()].filter(r=>r.owner===owner).length>=12)return fail('No listing space available.')
      let left=n
      const bag=g.bag.filter(item=>{
        if(item!==key||!left)return true
        left--
        return false
      })
      if(left)return fail('Your bag no longer holds that quantity.')
      const id=++this.serial
      this.rows.set(id,{id,owner,name,key,n,price,stall})
      g.hero.bag=bag
      g.log('Listed '+n+' × '+ITEMS[key].name+' at '+price+' gold each.')
    }else if(op==='buy'||op==='cancel'){
      const r=this.rows.get(key),buy=op==='buy'
      if(!r||!positive(n,r.n))return fail('Stock changed. Check the available quantity.')
      if(buy===(owner===r.owner))return false
      if(buy&&this.online&&!this.online(r.owner))return fail('Seller offline. Refresh the listings.')
      if(!transferReady(g,{[r.key]:n},{exchange:this,row:r}))return fail('Check the listing and item ownership.')
      const total=n*r.price,due=(this.credit.get(r.owner)??0)+total
      if(buy){
        if(r.stall&&!active(r.owner))return fail('This stall has closed.')
        if(total>g.gold)return fail('Not enough gold.')
        if(!Number.isSafeInteger(due)||(!this.credit.has(r.owner)&&this.credit.size>=4096))return fail('Seller must collect proceeds first.')
      }
      const extra=ITEMS[r.key].stackable?Number(!g.bag.includes(r.key)):n
      if(g.usedSlots(g.bag)+extra-Number(buy&&g.gold===total)>PACK_SIZE)return fail('Make space in your bag first.')
      if(buy){
        g.gold-=total
        this.credit.set(r.owner,due)
      }
      g.bag.push(...Array(n).fill(r.key))
      r.n-=n
      if(!r.n)this.rows.delete(key)
      g.log((buy?'Bought ':'Withdrew ')+n+' × '+ITEMS[r.key].name+(buy?' for '+total+' gold.':'.'))
    }else return false
    return true
  }
}

