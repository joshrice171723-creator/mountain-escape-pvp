import {transferReady} from './gear-transfer.js'
import {PACK_SIZE} from './pack-size.js'
import {ITEMS} from './game.js'

const minute=60000
// A vendor bid must not set a Grand Exchange asking price, reorder items
// protected on death or determine whether a reward is worth pursuing.
export const shopBasis=id=>ITEMS[id].shopPrice??ITEMS[id].price
export function tradePrice(action,id,n){
  const list=shopBasis(id)*n
  return action==='sell'?Math.floor(list/4):action==='buyResale'?Math.ceil(list*3/4):list
}
function valid(g,id,n,selling=false){
  return g.atShop && typeof id==='string' && Object.hasOwn(ITEMS,id) &&
    (selling||g.shopItems.includes(id)) && Number.isSafeInteger(n) && n>0 && n<=10000
}
export class Market {
  constructor(saved=null){
    this.stock=new Map()
    this.revision=0
    this.nextExpiry=0
    for(const [id,row] of Object.entries(saved??{})){
      if(Object.hasOwn(ITEMS,id)&&!ITEMS[id].instanceId&&Number.isSafeInteger(row?.qty)&&row.qty>0&&Number.isSafeInteger(row.nextAt))
        this.stock.set(id,{qty:row.qty,nextAt:row.nextAt})
    }
    this.expire()
  }
  snapshot(){
    if(this.cachedStock&&this.cachedRevision===this.revision)return this.cachedStock
    const rows={}
    for(const [id,row] of this.stock)rows[id]=Object.freeze({...row})
    this.cachedRevision=this.revision
    return this.cachedStock=Object.freeze(rows)
  }
  expire(now=Date.now()){
    if(now<this.nextExpiry)return false
    this.nextExpiry=Infinity
    let changed=false
    for(const [id,row] of this.stock){
      if(now<row.nextAt){this.nextExpiry=Math.min(this.nextExpiry,row.nextAt);continue}
      const lost=1+Math.floor((now-row.nextAt)/minute)
      changed=true
      if(lost>=row.qty)this.stock.delete(id)
      else {row.qty-=lost;row.nextAt+=lost*minute;this.nextExpiry=Math.min(this.nextExpiry,row.nextAt)}
    }
    if(changed)this.revision++
    return changed
  }
  sell(g,id,n=1){
    if(!valid(g,id,n,true)||!transferReady(g,{[id]:n}))return false
    const now=Date.now()
    this.expire(now)
    const row=this.stock.get(id)??{qty:0,nextAt:now+minute}
    const price=tradePrice('sell',id,n)
    if(!price||!Number.isSafeInteger(g.gold+price)||!Number.isSafeInteger(row.qty+n))return false
    let left=n
    const kept=g.bag.filter(item=>{
      if(item!==id||!left)return true
      left--
      return false
    })
    if(left)return false
    if(!g.gold&&g.usedSlots(kept)>=PACK_SIZE){g.log('Make room for gold.');return false}
    g.hero.bag=kept
    row.qty+=n
    if(!ITEMS[id].monsterOnly&&!ITEMS[id].instanceId){
      this.stock.set(id,row)
      this.nextExpiry=Math.min(this.nextExpiry,row.nextAt)
    }
    if(this.stock.has(id))this.revision++
    g.gold+=price
    g.log('Sold '+ITEMS[id].name+' ×'+n+' for '+price+' gold.')
    g.save()
    return true
  }
  buy(g,id,n=1){
    if(!valid(g,id,n)||ITEMS[id].instanceId)return false
    this.expire()
    const row=this.stock.get(id)
    if(!row||row.qty<n){g.log('Resale stock changed.');return false}
    const price=tradePrice('buyResale',id,n)
    if(!Number.isSafeInteger(g.gold)||!Number.isSafeInteger(price))return false
    if(g.gold<price){g.log('Not enough gold.');return false}
    const extra=ITEMS[id].stackable?Number(!g.bag.includes(id)):n
    if(g.usedSlots(g.bag)+extra-Number(g.gold===price)>PACK_SIZE){g.log('Inventory full.');return false}
    g.bag.push(...Array(n).fill(id))
    row.qty-=n
    this.revision++
    if(!row.qty)this.stock.delete(id)
    g.gold-=price
    g.log('Bought '+ITEMS[id].name+' ×'+n+' on resale for '+price+' gold.')
    g.save()
    return true
  }
}
