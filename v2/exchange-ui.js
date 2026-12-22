import {itemArt} from './item-art.js'
import {offerName,transferable} from './gear-transfer.js'
import './exchange.css'
import {itemUse} from './item-information.js'
import {ITEMS} from './game.js'

const drafts=new WeakMap()
function el(tag,text,cls){
  const e=document.createElement(tag)
  if(text!=null)e.textContent=text
  if(cls)e.className=cls
  return e
}
function orderLabel(key){
  const label=el('strong',offerName(key),'ex-order')
  label.append(el('small',itemUse(key)))
  return label
}
function button(label,click){
  const b=el('button',label)
  b.type='button'
  b.onclick=click
  return b
}
function select(label,pairs,value,change){
  const s=el('select')
  s.setAttribute('aria-label',label)
  for(const [key,title] of pairs)s.add(new Option(title,key))
  if(pairs.some(([key])=>key===value))s.value=value
  s.onchange=()=>change(s.value)
  return s
}
function number(label,max,value,change){
  const e=el('input')
  Object.assign(e,{type:'number',min:1,max,value,required:true,inputMode:'numeric'})
  e.setAttribute('aria-label',label)
  e.oninput=()=>change(e.value)
  return e
}
import {icon} from './icons.js'

const favoriteKey='riftmarch.exchange.favorites'
function favorites(){
  try{return new Set(JSON.parse(localStorage.getItem(favoriteKey)||'[]'))}
  catch{return new Set()}
}
function picture(key){
  const img=el('span',null,'ex-icon')
  img.innerHTML=itemArt(ITEMS[key])
  img.title=offerName(key)
  return img
}
function choice(name,active,click){
  const b=button(name,click)
  b.setAttribute('aria-pressed',String(active))
  return b
}
function action(name,click){
  const b=button(name,click)
  b.className='ex-action'
  return b
}
function category(key){
  const {slot}=ITEMS[key]
  if(slot==='weapon')return 'Weapons'
  if(slot==='ammo')return 'Ammo & runes'
  if(['shield','helm','armor','legs','boots','gloves','cape'].includes(slot))return 'Armour'
  if(slot==='food'||/potion/i.test(key))return 'Consumables'
  return 'Other goods'
}
function catalogEntry(key){
  const name=ITEMS[key].name
  return {name,search:name.toLowerCase(),group:category(key)}
}
let catalogData
function staticCatalog(){
  if(catalogData)return catalogData
  const items=new Map(),representatives=new Map()
  for(const key of Object.keys(ITEMS)){
    const item=catalogEntry(key),group=item.group
    items.set(key,item)
    if(!representatives.has(group))representatives.set(group,key)
  }
  const compare=(a,b)=>items.get(a).name.localeCompare(items.get(b).name)
  let sortedKeys
  catalogData={items,representatives,orderedKeys:()=>sortedKeys??=Array.from(items.keys()).sort(compare)}
  return catalogData
}
const gold=n=>n.toLocaleString()+' gold'
// Keep native scrolling and wrapping. Offscreen groups retain their measured
// height, but never pay for hundreds of hidden item illustrations on open.
function catalog(list,rows,makeRow,scroll,heights){
  const size=10,pages=[]
  for(let i=0;i<rows.length;i+=size){
    const page=el('div',null,'ex-page')
    page.style.height=heights[pages.length]||'calc(var(--ex-row-height) * '+Math.min(size,rows.length-i)+')'
    list.append(page)
    pages.push(page)
  }
  function refresh(){
    if(!list.isConnected)return resize.disconnect()
    const viewport=list.clientHeight
    if(!viewport)return
    const position=list.scrollTop
    const top=position-160,bottom=position+viewport+160
    const changes=[]
    for(const [i,page] of pages.entries()){
      const y=page.offsetTop,height=page.offsetHeight
      const visible=y<bottom&&y+height>top
      if(visible!==page.hasChildNodes()&&!page.contains(document.activeElement))changes.push({page,i,visible,height})
    }
    for(const {page,i,visible,height} of changes){
      if(visible){
        page.style.height=''
        page.append(...rows.slice(i*size,(i+1)*size).map(makeRow))
      }else{
        page.style.height=height+'px'
        page.replaceChildren()
      }
    }
  }
  const resize=new ResizeObserver(refresh)
  if(scroll)list.scrollTop=scroll
  refresh()
  list.onscroll=refresh
  resize.observe(list)
}

export function renderExchange(container,game){
  const x=game.exchange,root=el('div',null,'town-exchange')
  const active=document.activeElement
  const focus=container.contains(active)?active.dataset.exFocus:null
  const caret=focus==='query'?active.selectionStart:null
  const previous=container.querySelector('.ex-scroll')
  const scroll=previous?.scrollTop||0
  const heights=scroll?[...previous.querySelectorAll('.ex-page')].map(page=>page.getBoundingClientRect().height+'px'):[]
  const oldSide=container.querySelector('.ex-side')
  const indexOffset=[oldSide?.scrollLeft||0,oldSide?.scrollTop||0]
  container.replaceChildren(root)
  const heading=el('div',null,'ex-heading')
  const purse=el('strong',gold(game.gold),'ex-purse')
  purse.insertAdjacentHTML('afterbegin',icon('gold'))
  heading.append(purse)
  root.append(heading)
  if(!game.atExchange){
    const guide=el('div',null,'ex-guide')
    guide.append(el('strong','West market square'),
      el('p','Visit a booth to buy goods, list items or rent a stall. Listings pause when you leave. Reclaim items here when you return.'),
      action('Walk to Grand Exchange',()=>{
        container.closest('dialog')?.close()
        game.visitExchange()
      }))
    root.append(guide)
    return
  }
  if(!game.online&&!x){
    const guide=el('div',null,'ex-guide')
    guide.append(el('strong','Solo play'),
      el('p','Join a hosted world to trade with other players. In Solo, buy and sell items at town shops.'))
    root.append(guide)
    return
  }
  if(!x){root.append(el('p','Waiting for market listings…'));return}
  root.classList.add('ex-live')
  const d=drafts.get(game)??{tab:'Browse',qty:'1',price:'1',query:'',group:'All items',stars:favorites(),amount:'1'}
  drafts.set(game,d)
  const draw=()=>renderExchange(container,game)
  const reset=()=>{
    d.id=null
    container.querySelector('.ex-scroll')?.scrollTo(0,0)
    draw()
  }
  const send=(...args)=>game.socialAction('exchange',...args)
  heading.append(el('span',gold(x.credit)+' earned','ex-earned'))
  if(x.credit)heading.append(action('Collect gold',()=>send('claim')))
  const mine=d.tab==='My listings',shops=d.tab==='Stalls'
  const tools=el('div',null,'ex-tools')
  root.append(tools)
  if(shops||mine){
    if(x.until)tools.append(el('span','Stall closes '+new Date(x.until).toLocaleString()))
    else tools.append(action('Rent stall · '+gold(x.rent)+' / 24h',()=>send('rent')))
  }
  const tabs=el('div',null,'ex-tabs')
  for(const tab of ['Browse','Sell','My listings','Stalls']){
    tabs.append(choice(tab,d.tab===tab,()=>{d.tab=tab;d.query='';d.group='All items';reset()}))
  }
  heading.prepend(tabs)
  if(d.tab==='Sell'){
    const counts=new Map()
    for(const key of game.bag)if(transferable(key))counts.set(key,(counts.get(key)||0)+1)
    tools.append(el('strong','Backpack'),el('span','Choose an item to list for sale.'))
    const pack=el('div',null,'ex-scroll ex-pack')
    root.append(pack)
    if(!counts.has(d.item)){d.item=counts.keys().next().value;d.qty='1'}
    for(const [key,n] of counts){
      const b=choice('',key===d.item,()=>{d.item=key;d.qty='1';draw()})
      b.append(picture(key),el('span',ITEMS[key].name),el('strong','×'+n))
      pack.append(b)
    }
    const form=el('form',null,'ex-footer')
    if(!counts.size)form.append('Bring items in your backpack to list them.')
    else{
      const venue=select('Sell through',[['board','Grand Exchange'],...(x.until?[['stall','My stall']]:[])],d.venue,v=>d.venue=v)
      d.venue=venue.value
      const max=Math.min(10000,counts.get(d.item))
      const qty=number('Listing quantity',max,Math.min(max,d.qty||1),v=>d.qty=v)
      const price=number('Gold each',1000000,d.price,v=>d.price=v)
      const submit=el('button','List for sale','ex-action')
      ;[venue,qty,price].forEach((e,i)=>e.dataset.exFocus='list'+i)
      const total=el('strong',null,'ex-total')
      const quote=()=>{
        const valid=qty.validity.valid&&price.validity.valid
        total.textContent=valid?'Total · '+gold(+qty.value * +price.value):'Check quantity and price'
        submit.disabled=!valid
      }
      form.addEventListener('input',quote)
      form.append(orderLabel(d.item),venue,'Qty',qty,'Gold each',price,total,submit)
      quote()
      form.onsubmit=e=>{e.preventDefault();send('list',d.item,+qty.value,+price.value,venue.value==='stall')}
    }
    root.append(form)
    if(scroll)pack.scrollTop=scroll
  }else{
    const search=el('input')
    Object.assign(search,{type:'search',placeholder:'Search items…',value:d.query})
    search.dataset.exFocus='query'
    search.setAttribute('aria-label','Search items')
    search.oninput=()=>{d.query=search.value;reset()}
    tools.append(search)
    if(shops){
      const picker=select('Browse stalls',[['','All stalls · '+x.stalls.length],...x.stalls.map(s=>[String(s.owner),s.name])],d.shop,v=>{d.shop=v;reset()})
      d.shop=picker.value
      tools.append(picker)
    }
    const stock=x.rows.filter(r=>mine?r.mine:shops?r.stall&&!r.expired&&(!d.shop||String(r.owner)===d.shop):!r.stall)
    tools.append(el('span',mine?stock.length+' / 12 listings':stock.length+(stock.length===1?' active listing':' active listings')))
    const body=el('div',null,'ex-body'),side=el('div',null,'ex-side'),table=el('div',null,'ex-table')
    body.append(side,table)
    root.append(body)
    const {items,representatives,orderedKeys}=staticCatalog()
    // Enchanted instances are virtual keys. Keep them only for this listing snapshot.
    const instances=new Map()
    const entryFor=key=>items.get(key)??instances.get(key)
    for(const group of ['All items','Favorites','Weapons','Armour','Ammo & runes','Consumables','Other goods']){
      const b=choice(group,group===d.group,()=>{d.group=group;reset()})
      const key=representatives.get(group)
      b.setAttribute('aria-label',group)
      b.prepend(key?picture(key):el('span',group==='Favorites'?'★':'◆','ex-icon'))
      side.append(b)
    }
    const header=el('div',null,'ex-columns')
    for(const name of ['Item','Qty','Seller','Gold each'])header.append(el('span',name))
    const list=el('div',null,'ex-scroll')
    table.append(header,list)
    const query=d.query.trim().toLowerCase()
    const accepts=key=>{
      const item=entryFor(key)
      return (!query||item.search.includes(query))&&
        (d.group==='All items'||(d.group==='Favorites'?d.stars.has(key):item.group===d.group))
    }
    const browse=!mine&&!shops
    const listed=browse?new Set():null
    const matches=[]
    for(const r of stock){
      if(!entryFor(r.key)){
        if(!ITEMS[r.key]?.instanceId)continue
        instances.set(r.key,catalogEntry(r.key))
      }
      if(browse)listed.add(r.key)
      if(accepts(r.key))matches.push(r)
    }
    matches.sort((a,b)=>entryFor(a.key).name.localeCompare(entryFor(b.key).name)||(a.price||0)-(b.price||0))
    if(browse){
      for(const key of orderedKeys())if(!listed.has(key)&&accepts(key))matches.push({key,empty:true})
    }
    const selected=matches.find(r=>!r.empty&&r.id===d.id)
    function makeRow(r){
      const name=entryFor(r.key).name
      const line=el('div',null,'ex-row')
      const starred=d.stars.has(r.key)
      const star=choice(starred?'★':'☆',starred,()=>{
        if(starred)d.stars.delete(r.key)
        else d.stars.add(r.key)
        try{localStorage.setItem(favoriteKey,JSON.stringify([...d.stars]))}catch{}
        draw()
      })
      star.setAttribute('aria-label','Favorite '+name)
      const current=!r.empty&&d.id===r.id
      const entry=choice('',current,()=>{d.id=r.id;d.amount='1';draw()})
      entry.title=offerName(r.key)+' · '+itemUse(r.key)
      entry.className='ex-columns'
      entry.disabled=!!r.empty
      const title=el('span',name)
      title.prepend(picture(r.key))
      entry.append(title,el('span',r.empty?'0':String(r.n)),el('span',r.empty?'No stock':r.expired?'Closed stall':r.mine?r.stall?'You · stall':'You':r.name),el('strong',r.empty?'—':r.price.toLocaleString()))
      line.append(star,entry)
      return line
    }
    if(!matches.length)list.append(el('p',stock.length||(browse&&items.size)?'No matching items.':mine?'You have no listings. Choose Sell to list an item.':'No goods in these stalls.'))
    const footer=el('div',null,'ex-footer')
    root.append(footer)
    if(selected){
      const r=selected,total=el('strong',null,'ex-total')
      const buy=action(r.mine?'Withdraw':'Buy',()=>{if(q.reportValidity())send(r.mine?'cancel':'buy',r.id,+q.value)})
      const update=v=>{
        d.amount=v
        total.textContent=q.validity.valid?'Total · '+gold(+v*r.price):'Check quantity'
        total.classList.toggle('ex-short',!r.mine&&+v*r.price>game.gold)
        buy.disabled=!q.validity.valid||(!r.mine&&+v*r.price>game.gold)
      }
      const q=number('Quantity of '+ITEMS[r.key].name,r.n,Math.min(r.n,d.amount||1),update)
      q.dataset.exFocus='amount'
      update(q.value)
      footer.append(orderLabel(r.key),'Qty',q,total,buy)
    }else footer.append(el('span',mine?'Select a listing to withdraw goods.':stock.length?'Select an item to see the total.':'No stock for sale. Star items to save them to Favorites.'))
    if(indexOffset[0]||indexOffset[1])side.scrollTo(...indexOffset)
    if(matches.length)catalog(list,matches,makeRow,scroll,heights)
  }
  if(focus){
    const field=root.querySelector('[data-ex-focus="'+focus+'"]')
    field?.focus({preventScroll:true})
    if(caret!=null)field?.setSelectionRange(caret,caret)
  }
}
