import {itemArt} from './item-art.js'
import {offerName,transferable} from './gear-transfer.js'
import './trade-ui.css'
import { ITEMS } from './game.js'
import { icon } from './icons.js'

function node(tag, text, cls) {
  const el=document.createElement(tag)
  if(text!=null) el.textContent=text
  if(cls) el.className=cls
  return el
}

export function createTradeUI(game,panels) {
  const root=node('div')
  root.id='player-trade'
  root.hidden=true
  document.body.append(root)
  for(const type of ['pointerdown','click','wheel','dblclick','contextmenu'])
    root.addEventListener(type,e=>e.stopPropagation())
  root.addEventListener('keydown',e=>{if(e.key!=='Escape') e.stopPropagation()})
  let stamp='', pending, previous, savedDock, amount='1', notice=''
  const dock=document.querySelector('#field-dock')
  function change(id,sign){
    const t=current()
    if(!t||t.status!=='open'||pending||id&&!transferable(id))return
    const qty=Number(amount)
    if(!Number.isSafeInteger(qty)||qty<1)return
    const offer={items:{...t.mine.items},gold:t.mine.gold}
    const held=id?offer.items[id]||0:offer.gold
    const total=id?game.bag.filter(key=>key===id).length:game.gold
    const step=id&&!ITEMS[id].stackable?1:qty
    const n=Math.min(total,Math.max(0,held+sign*step))
    if(n===held)return
    if(!id)offer.gold=n
    else if(n)offer.items[id]=n
    else delete offer.items[id]
    send(t,'offer',offer)
  }
  dock.addEventListener('click',event=>{
    const slot=event.target.closest('[data-action=offer]')
    if(slot)change(slot.dataset.value,1)
  })
  const current=()=>game.social?.trade
  const version=t=>JSON.stringify([t.id,t.status,t.revision])
  function send(t,op,...args) {
    const active=current()
    if(!active || version(t)!==version(active)) return update()
    if(pending && (op!=='cancelTrade'||pending.op===op)) return
    pending={op,key:version(t),until:Date.now()+5000}
    if(game.socialAction(op,t.id,...args)===false) pending=null
    update()
  }
  function update(){
    const t=current()
    if(!t){
      if(!stamp && root.hidden)return
      if(savedDock){
        panels.open(savedDock.tab)
        if(savedDock.folded)panels.fold()
        savedDock=null
      }
      delete root.dataset.status
      root.hidden=true
      if(stamp) root.replaceChildren()
      stamp=notice=''
      previous=pending=null
      amount='1'
      return
    }
    if(t.status==='open'&&!savedDock){
      savedDock={tab:panels.tab,folded:panels.folded}
      panels.close()
      panels.open('inventory')
    }
    if(previous?.id!==t.id){
      notice=''
      amount='1'
      pending=null
    } else if(t.status==='open' && previous.status==='open' && previous.revision!==t.revision){
      notice='Offer changed. Review both sides before confirming.'
    }
    previous={id:t.id,status:t.status,revision:t.revision}
    if(pending && (pending.key!==version(t)||Date.now()>pending.until||
      (pending.op==='confirmTrade' && t.confirmed))) pending=null
    const next=JSON.stringify([t,pending,game.bag,game.gold])
    if(stamp===next) return
    stamp=next
    const scroll=root.querySelector('article')?.scrollTop||0
    const offsets=Array.from(root.querySelectorAll('.trade-entries'),el=>el.scrollTop)
    const focus=root.contains(document.activeElement)?document.activeElement.dataset.field:null
    root.hidden=false
    root.dataset.status=t.status
    const panel=node('section'), body=node('article'), footer=node('footer')
    panel.setAttribute('role','dialog')
    panel.setAttribute('aria-labelledby','trade-heading')
    const title=node('h2',t.status==='open'?'Trade with '+t.peer.name:'Trade request')
    title.id='trade-heading'
    panel.append(title,body,footer)
    root.replaceChildren(panel)
    function button(label,op,fn){
      const b=node('button',label)
      b.type='button'
      b.dataset.trade=op
      b.disabled=!!pending && (op!=='cancelTrade'||pending.op===op)
      b.onclick=fn
      return b
    }
    if(t.status==='open'){
      const sides=node('div',null,'trade-sides')
      for(const [label,offer,ready] of [['You give',t.mine,t.confirmed],['You receive',t.theirs,t.peerConfirmed]]){
        const side=node('div')
        const lines=[['',offer.gold],...Object.entries(offer.items)]
        const count=lines.filter(([,n])=>n>0).length
        side.append(node('h3',label+' ('+count+')'),node('strong',ready?'Confirmed':'Awaiting confirmation',ready?'ready':''))
        const entries=node('div',null,'trade-entries')
        entries.setAttribute('role','group')
        entries.setAttribute('aria-label',label)
        side.append(entries)
        for(const [id,n] of lines){
          const mine=offer===t.mine&&n>0
          const row=mine?button('','remove',()=>change(id,-1)):node('div')
          row.className='trade-row'
          if(mine){
            row.setAttribute('aria-label','Remove '+(id?ITEMS[id].name:'Gold')+' from offer')
            row.dataset.item=id||'gold'
          }
          const pic=node('span')
          pic.innerHTML=id?itemArt(ITEMS[id]):icon('gold')
          const itemName=id?offerName(id):'Gold'
          row.title=itemName
          row.append(pic,node('span',n.toLocaleString()+' × '+itemName))
          entries.append(row)
        }
        sides.append(side)
      }
      body.append(node('p','Select an item in your pack to offer it. Select it here to remove it.'),sides)
      const controls=node('div',null,'trade-controls')
      const qty=node('input')
      qty.dataset.field='quantity'
      qty.setAttribute('aria-label','Stack or gold quantity')
      qty.type='number'
      qty.min='1'
      qty.value=amount
      const add=button('Offer gold','add',()=>change('',1))
      const validate=()=>{add.disabled=!!pending||game.gold<=t.mine.gold||!Number.isSafeInteger(Number(amount))||Number(amount)<1}
      qty.oninput=()=>{amount=qty.value;validate()}
      validate()
      controls.append(node('span','Stack / gold quantity'),qty,add)
      const warning=node('p',notice||'Both players must confirm the final offer.',notice?'trade-change':'')
      warning.setAttribute('role','status')
      footer.append(controls,warning)
      const confirm=button(t.confirmed?'Confirmed':'Confirm trade','confirmTrade',()=>send(t,'confirmTrade',t.revision))
      if(t.confirmed) confirm.disabled=true
      footer.append(confirm)
    } else if(t.status==='incoming'){
      body.append(node('p',t.peer.name+' wants to trade with you.'))
      footer.append(button('Accept','acceptTrade',()=>send(t,'acceptTrade')))
    } else body.append(node('p','Waiting for '+t.peer.name+' to accept…'))
    footer.append(button(t.status==='incoming'?'Decline':'Cancel','cancelTrade',()=>send(t,'cancelTrade')))
    if(pending) footer.append(node('p','Waiting for the realm…','trade-pending'))
    body.scrollTop=scroll
    body.querySelectorAll('.trade-entries').forEach((el,i)=>el.scrollTop=offsets[i]||0)
    if(focus) body.querySelector('[data-field="'+focus+'"]')?.focus({preventScroll:true})
  }
  return {update,dismiss(){
    const t=current()
    if(!t) return false
    send(t,'cancelTrade')
    return true
  }}
}
