import {offerName,transferable} from './gear-transfer.js'
import {PACK_SIZE} from './pack-size.js'
import './arena.css'
import {WAYPOINTS,nearWaypoint} from './waypoints.js'
import {ITEMS,SPELLS} from './game.js'
import {spellCost,spellAccess} from './spell-schools.js'
import {instanceAt} from './instances.js'
import {icon} from './icons.js'
import {paintedItem} from './painted-items.js'
import {emblem} from './field-emblems.js'

function node(parent,tag,text,cls=''){
  const el=document.createElement(tag)
  el.textContent=text
  el.className=cls
  parent.append(el)
  return el
}
function button(parent,text,fn){
  const b=node(parent,'button',text)
  b.type='button';b.onclick=fn
  return b
}
function walk(parent,game,label,p){
  button(parent,label,()=>{
    game.walk(p.x,p.z)
    parent.closest('dialog').close()
  })
}
import {isInsideInn} from './shop-sites.js'
export function renderTravel(body,game){
  const scroll=body.scrollTop
  body.replaceChildren()
  const root=node(body,'section','','journey')
  const h=game.hero,near=nearWaypoint(h)
  if(isInsideInn(h.x,h.z))node(root,'strong','Rowan · Innkeeper')
  node(root,'small','Log out inside Alderwatch Inn for +50% skill XP. Earn one level of bonus XP per day, up to two. Rested reserve: '+(game.rested||0).toFixed(2)+' / 2.')
  node(root,'strong','Home · '+(WAYPOINTS[h.boundHome]?.name||'Alderwatch'))
  node(root,'small','Press H for free recall outside combat. Visit a sign to change home. Runic teleports require Magic and award XP.')
  if(near)button(root,'Set home at '+WAYPOINTS[near].name,()=>game.bindHome()).disabled=h.boundHome===near
  for(const [id,site] of Object.entries(WAYPOINTS)){
    const card=node(root,'article','')
    node(card,'b',site.name+(near===id?' · Here':''))
    if(near!==id&&instanceAt(site.x)===instanceAt(h.x))walk(card,game,'Walk to sign',site)
    const [key,spell]=Object.entries(SPELLS).find(([,s])=>s.destination===id)
    const row=node(card,'div','','journey-cost')
    node(row,'small','Magic '+spell.level+' · +'+spell.xp+' XP · '+Object.entries(spellCost(spell,h,ITEMS)).map(([k,n])=>n+' '+ITEMS[k].name).join(', '))
    const cast=button(row,'Teleport',()=>{game.setSpell(key);body.closest('dialog').close()})
    cast.disabled=!spellAccess(game,spell)||Object.entries(spellCost(spell,h,ITEMS)).some(([k,n])=>game.bag.filter(v=>v===k).length+(game.testRunes?.[k]||0)<n)||typeof game.ownerMobility!=='boolean'&&!h.immortal&&(game.combatTimer>0||h.root>0||h.cd>0)||game.inDuel()
  }
  body.scrollTop=scroll
}
const styles={any:'All styles',melee:'Melee only',ranged:'Ranged only',magic:'Magic only'}
const defaults=()=>({styles:['melee','ranged','magic'],shields:true,specials:true,prayers:true,potions:false,swaps:true,obstacles:false,bonuses:true,practice:false,levelGap:98})
const optionsList={shields:'Shields',specials:'Specials',prayers:'Prayers',potions:'Potions',swaps:'Gear changes',obstacles:'Hard cover',bonuses:'PvP bonuses',practice:'Practice only'}
const drafts=new WeakMap()
const practice=id=>/^bot\d+$/.test(id)
const gold=n=>n.toLocaleString('en-US')+' gold'
const risk='Winner takes both stakes. Forfeiting or disconnecting loses the match. A draw returns both stakes.'
const rules='Two minutes per round · No deaths, drops or XP · Keep arrows and runes · Eating consumes food'
const owned=(game,items)=>Object.entries(items).every(([id,n])=>game.bag.filter(k=>k===id).length>=n)
function canReceive(game,items){
  let slots=game.usedSlots(game.bag)
  for(const [id,n] of Object.entries(items)){
    if(!ITEMS[id].stackable)slots+=n
    else{
      const count=game.bag.filter(k=>k===id).length
      if(count+n>1e6)return false
      if(!count)slots++
    }
  }
  return slots<=PACK_SIZE
}
function art(parent,glyph,name){
  parent.insertAdjacentHTML('afterbegin',paintedItem(name)||(glyph==='gold'?icon(glyph):emblem(glyph,icon)))
}
// The two fields share a gold mount, with a stag for the local side and
// a stooping hawk for the challenger. Only static artwork enters the SVG.
function crest(parent,side){
  const stag=`<path d="M25 29 16 24 7 13 10 4 12 13 18 16 17 6 21 11 22 20 27 24 25 13 30 21 31 29Z"/>
    <path d="M39 29 48 24 57 13 54 4 52 13 46 16 47 6 43 11 42 20 37 24 39 13 34 21 33 29Z"/>
    <path d="M32 58 26 53 24 43 15 32 11 26 24 30 32 27 40 30 53 26 49 32 40 43 38 53Z"/>
    <path fill="#ba742c" d="M32 29 41 32 35 43 37 51 32 55Z"/>
    <path fill="#1a304b" d="M22 35 29 38 28 41ZM42 35 35 38 36 41ZM27 50 37 50 32 54Z"/>`
  const hawk=`<path d="M29 22 18 17 4 3 7 18 18 25 6 21 11 30 22 34 12 33 17 39 27 39 24 46 14 55 30 50 32 61 35 50 50 55 40 46 37 39 47 39 52 33 42 34 53 30 58 21 46 25 57 18 60 3 46 17 36 22Z"/>
    <path fill="#ba742c" d="M28 26 21 24 26 34 32 47 39 33 43 24 36 26 32 38Z"/>
    <path d="M24 16 34 11 41 15 38 23 32 31 27 22 19 24 21 19 27 18Z"/>
    <path fill="#61221b" d="M25 19 33 17 30 21Z"/>`
  const tournament=`<g stroke="#382013" stroke-width="1.6" stroke-linejoin="round">
    <path fill="#dfe7dc" d="M4 4 13 7 52 46 47 51 7 12ZM60 4 51 7 12 46 17 51 57 12Z"/>
    <path fill="#9eaaa9" d="M4 4 47 47 46 49 8 12ZM60 4 17 47 18 49 56 12Z" stroke="none"/>
    <path fill="#754127" d="m8 55 9-10 4 4-10 10Zm48 0-9-10-4 4 10 10Z"/>
    <path d="m7 40 4-3 16 16-3 4ZM57 40l-4-3-16 16 3 4ZM6 53l7 6-5 3-5-5ZM58 53l-7 6 5 3 5-5Z"/>
    <path d="M32 8 51 15 48 36Q45 46 32 55 19 46 16 36L13 15Z"/>
    <path fill="#224871" d="m32 13 15 5-3 17Q42 42 32 49 22 42 20 35L17 18Z"/>
    <path fill="#a93328" stroke="none" d="m32 14 14 5-3 16Q41 42 32 48Z"/>
    <path d="m32 18 5 9 6-5-4 14H25L21 22l6 5Z"/>
    <path fill="#fff3b4" stroke="none" d="m32 37 3 3-3 4-3-4Z"/></g>`
  parent.insertAdjacentHTML('afterbegin','<svg class="arena-crest" viewBox="0 0 64 64" fill="currentColor" aria-hidden="true">'+
    (side==='blue'?stag:side==='red'?hawk:tournament)+'</svg>')
}
function heading(parent,text){
  const title=node(parent,'strong',text,'arena-title')
  crest(title)
  return title
}
function terms(root){
  const main=node(root,'div','','arena-match')
  const kit=node(main,'section','','arena-kit')
  const notes=node(kit,'div','','arena-notes')
  return {main,kit,notes}
}
// Gold is transferred only once, from the loser to the winner. Show
// the net change to this player and keep the itemized lists visible above.
function outcome(kit,match,free){
  const panel=node(kit,'section','','arena-return')
  const title=node(panel,'b',match.ranked?'Ranked series':free?'Practice duel':'Your stakes','arena-caption')
  art(title,'crown')
  if(match.ranked||free){
    node(panel,'span',match.ranked?'Rating counts. No stakes.':'No stakes or rating changes.')
    if(match.ranked){
      const loan=node(kit,'div','','arena-loan')
      node(loan,'b','Loan kit for each round','arena-caption')
      const items=node(loan,'div','')
      for(const id of ['sword1','armor1','shield1','bow1','staff1','rune','arrow']){
        const item=ITEMS[id],cell=node(items,'span',item.name)
        art(cell,item.icon,item.name)
      }
      node(loan,'small','Spark is available. Your own equipment returns after the series.')
    }
    return
  }
  const amount=items=>{
    const count=Object.values(items||{}).reduce((n,q)=>n+q,0)
    return [match.stake?gold(match.stake):'',count?count.toLocaleString('en-US')+(count===1?' item':' items'):''].filter(Boolean).join(' + ')||'Nothing'
  }
  for(const [label,items] of [['You can win',match.theirs],['You risk',match.mine]]){
    const line=node(panel,'div','')
    node(line,'span',label)
    node(line,'strong',amount(items))
  }
}
function gear(parent,game){
  const center=node(parent,'div','','arena-equipment')
  node(center,'b','Your gear')
  const grid=node(center,'div','','arena-gear')
  const slots=[['cape','Cape'],['helm','Head'],['weapon','Main hand','sword'],['armor','Body'],['shield','Off hand'],
    ['gloves','Hands'],['legs','Legs'],['ammo','Ammo','arrow'],['boots','Feet']]
  for(const [slot,name,glyph] of slots){
    const key=slot==='ammo'?game.hero.quiver?.id:game.equipped[slot]
    const item=ITEMS[key],cell=node(grid,'span','',item?'equipped':'empty')
    art(cell,item?.icon||glyph||slot,item?.name)
    cell.title=name+' · '+(item?.name||'Empty')
    cell.setAttribute('role','img')
    cell.setAttribute('aria-label',cell.title)
  }
}
function stakeList(parent,title,items,stake,free,remove){
  const side=node(parent,'div','','arena-stakes')
  const standard=node(side,'b',title)
  crest(standard,parent.childElementCount===1?'blue':'red')
  const list=node(side,'div','','arena-offer')
  for(const [id,n] of Object.entries(items)){
    const item=ITEMS[id]
    const row=remove?button(list,'',()=>remove(id)):node(list,'span','')
    row.className='arena-item'
    art(row,item.icon,item.name)
    node(row,'span',offerName(id)+' ×'+n)
    if(remove){
      node(row,'i','−')
      row.title='Remove '+item.name+' from stake'
      row.setAttribute('aria-label',row.title)
    }
  }
  if(!list.childElementCount){
    const empty=node(list,'small',free?'No stakes':'No items','arena-empty')
    art(empty,free?'shield':'bag')
  }
  const value=node(side,'div','','arena-coins')
  art(value,'gold')
  return node(value,'span',gold(stake))
}
function stakeBoard(root,game,peer,offer,free,draft,refresh){
  const board=node(root,'div','','arena-board')
  const mine=draft?.items||offer.mine||{}
  const remove=id=>{
    mine[id]-=Math.min(mine[id],ITEMS[id].stackable?draft.amount:1)
    if(!mine[id])delete mine[id]
    refresh()
  }
  const yours=stakeList(board,'Your stake',mine,Number(offer.stake),free,draft&&remove)
  gear(board,game)
  const theirs=stakeList(board,(peer?.name||'Opponent')+'’s stake',offer.theirs||{},Number(offer.stake),free)
  return amount=>{yours.textContent=theirs.textContent=amount}
}
function stakePicker(root,game,draft,refresh){
  const pack=node(root,'div','','arena-pack')
  const quantity=node(pack,'div','','arena-quantity')
  art(node(quantity,'b','Backpack'),'bag')
  node(quantity,'small','Tap to stake · Tap your offer to remove')
  for(const n of [1,10,Infinity]){
    const pick=button(quantity,n===Infinity?'All':'×'+n,()=>{draft.amount=n;refresh()})
    pick.setAttribute('aria-pressed',String(draft.amount===n))
  }
  const grid=node(pack,'div','','arena-grid')
  const reserved={...draft.items},stacks=new Map(),slots=[]
  for(const id of game.bag){
    if(ITEMS[id].stackable&&stacks.has(id)){stacks.get(id).n++;continue}
    const slot={id,n:1}
    slots.push(slot)
    if(ITEMS[id].stackable)stacks.set(id,slot)
  }
  for(const {id,n} of slots){
    const item=ITEMS[id],held=Math.min(n,reserved[id]||0)
    reserved[id]=(reserved[id]||0)-held
    const add=button(grid,'',()=>{
      draft.items[id]=(draft.items[id]||0)+Math.min(n-held,draft.amount)
      refresh()
    })
    add.dataset.item=id
    add.disabled=held===n||!transferable(id)
    add.title=!transferable(id)?'Cannot stake this item':add.disabled?item.name+' · Staked':'Add '+offerName(id)+' to stake'
    add.setAttribute('aria-label',add.title)
    art(add,item.icon,item.name)
    node(add,'span',!transferable(id)?'Locked':add.disabled?'Staked':item.name)
    if(item.stackable)node(add,'b','×'+(n-held))
  }
  if(!slots.length)node(pack,'small','Your backpack is empty. Equipped gear stays with you.')
}
function ruleControls(root,offer,edit,peer,refresh){
  const panel=node(root,'div','','arena-rules')
  panel.classList.add(edit?'arena-edit':'arena-read')
  node(panel,'b','Match rules','arena-caption')
  const group=node(panel,'div','','arena-styles')
  const flags=node(panel,'div','','arena-flags')
  const types={any:'attack',melee:'sword',ranged:'bow',magic:'staff'}
  for(const [key,label] of Object.entries(styles)){
    if(offer.version===2){
      if(key==='any'||!edit&&!offer.styles.includes(key))continue
      const text=label.replace(' only','')
      const control=edit?button(group,text,()=>{
        offer.styles=offer.styles.includes(key)?offer.styles.filter(s=>s!==key):[...offer.styles,key]
        offer.style=offer.styles.length===1?offer.styles[0]:'any'
        refresh()
      }):node(group,'span',text)
      art(control,types[key])
      if(edit){
        control.disabled=offer.ranked||offer.styles.length===1&&offer.styles[0]===key
        control.setAttribute('aria-pressed',String(offer.styles.includes(key)))
      }
      continue
    }
    if(!edit&&key!==offer.style)continue
    const el=edit?button(group,label,()=>{offer.style=key;refresh()}):node(group,'span',label)
    art(el,types[key])
    if(edit){
      el.disabled=practice(peer?.id)&&key!=='any'&&key!==peer.style
      el.setAttribute('aria-pressed',String(offer.style===key))
    }
  }
  for(const [key,label] of [['fixed','No movement'],['unarmored','No armor bonuses'],['food','Allow food']]){
    if(edit){
      const toggle=button(flags,label,()=>{offer[key]=!offer[key];if(offer.fixed)offer.obstacles=false;refresh()})
      toggle.setAttribute('aria-pressed',String(offer[key]))
    }else node(flags,'span',offer[key]?label:({fixed:'Movement allowed',unarmored:'Armor bonuses on',food:'No food'})[key])
  }
  if(edit||offer.version===2){
    const advanced=node(panel,'div','','arena-flags arena-options')
    for(const [key,label] of Object.entries(optionsList)){
      if(!edit){
        const value=(key==='practice'?'Practice':label)+(offer[key]?' on':' off')
        const state=node(advanced,'span',value)
        state.dataset.on=String(offer[key])
        continue
      }
      const toggle=button(advanced,label,()=>{
        offer[key]=!offer[key]
        if(!offer.bonuses)offer.masteries=false
        if(offer.obstacles)offer.fixed=false
        if(offer.practice){offer.items={};offer.stake='0'}
        refresh()
      })
      toggle.disabled=offer.ranked||key==='practice'&&practice(peer?.id)
      toggle.setAttribute('aria-pressed',String(offer[key]))
    }
    const range=node(panel,'label','Maximum combat level gap ')
    if(edit){
      const select=node(range,'select','')
      for(const n of [0,5,10,20,98])select.add(new Option(n===98?'Any':String(n),String(n)))
      select.value=String(offer.levelGap)
      select.disabled=offer.ranked
      select.onchange=()=>{offer.levelGap=Number(select.value);refresh()}
    }else node(range,'span',offer.levelGap===98?'Any':String(offer.levelGap))
    const series=node(panel,'div','','arena-flags arena-series')
    if(edit){
      for(const n of [1,3,5]){
        const b=button(series,'Best of '+n,()=>{offer.bestOf=n;refresh()})
        b.disabled=offer.ranked
        b.setAttribute('aria-pressed',String(offer.bestOf===n))
      }
      const magic=button(series,'Masteries',()=>{offer.masteries=!offer.masteries;refresh()})
      magic.disabled=offer.ranked||!offer.bonuses
      magic.setAttribute('aria-pressed',String(offer.masteries))
      if(!practice(peer?.id)){
        const ranked=button(series,'Ranked',()=>{
          offer.ranked=!offer.ranked
          if(offer.ranked)Object.assign(offer,{...defaults(),bestOf:3,masteries:true,style:'any',fixed:false,food:false,unarmored:false,stake:'0',items:{}})
          refresh()
        })
        ranked.setAttribute('aria-pressed',String(offer.ranked))
      }
      if(offer.ranked)for(const b of [...group.children,...flags.children])b.disabled=true
    }else node(series,'span',(offer.ranked?'Ranked':'Unranked')+' · Best of '+offer.bestOf+(offer.status==='active'?' · '+offer.wins+'–'+offer.losses:''))
    node(panel,'small',offer.masteries?'100 mana per round · A01, S01, R01, M01, A03, A09, S09 and R09 only':'Masteries off')
  }
  if(!edit&&offer.version!==2)panel.classList.add('locked')
}
function warnings(root,game,stake,items,theirs){
  const error=node(root,'small','','arena-error')
  error.setAttribute('role','alert')
  if(stake>game.gold)error.textContent='You need '+gold(stake-game.gold)+' more.'
  else if(!owned(game,items))error.textContent='Your backpack changed. Remove unavailable items from your offer.'
  else if(!canReceive(game,theirs))error.textContent='Make room in your backpack for the winnings.'
  return error
}
function duelStatus(root,game,duel,draft,refresh){
  const active=duel.status==='active',incoming=duel.status==='incoming'
  const who=duel.peer.name,free=practice(duel.peer.id)
  const editing=incoming&&draft.editing,review=incoming&&draft.review
  const header=node(root,'div','','arena-header')
  heading(header,(active?'Dueling ':review?'Review · ':incoming?'Challenge from ':'Waiting for ')+who)
  const clock=node(header,'div','','arena-clock')
  const shown=review==='counter'?{...duel,mine:draft.items}:duel
  const {main,kit,notes}=terms(root)
  stakeBoard(kit,game,duel.peer,shown,free||duel.practice||duel.ranked,editing?draft:null,refresh)
  ruleControls(main,duel,false)
  if(editing)stakePicker(kit,game,draft,refresh)
  else outcome(kit,shown,free||duel.practice)
  node(notes,'small',rules)
  if(!free&&!duel.practice&&!duel.ranked)node(notes,'small',risk,'arena-risk')
  const error=incoming&&warnings(root,game,duel.stake,editing?draft.items:shown.mine,duel.theirs)
  const actions=node(root,'div','','arena-actions')
  const current=()=>game.social?.duel?.id===duel.id&&game.social.duel.status===duel.status
  const act=(...args)=>{if(root.isConnected&&current()&&Date.now()<duel.until)game.socialAction(...args)}
  let accept
  if(active){
    if(draft.forfeit){
      node(root,'p','Forfeit to '+who+'? You lose this match and everything you staked.','arena-error').after(actions)
      button(actions,'Keep fighting',()=>{draft.forfeit=false;refresh()}).focus()
      button(actions,'Confirm forfeit',()=>act('forfeitDuel')).className='arena-danger'
    }else{
      button(actions,'Forfeit duel',()=>{draft.forfeit=true;refresh()}).className='arena-danger'
      button(actions,'Return to duel',()=>root.closest('dialog').close()).className='arena-primary'
    }
  }else if(editing){
    button(actions,'Discard edits',()=>{draft.editing=false;refresh()})
    const changed=Object.keys({...duel.mine,...draft.items}).some(k=>duel.mine[k]!==draft.items[k])
    const counter=button(actions,'Review counteroffer',()=>{draft.editing=false;draft.review='counter';refresh()})
    counter.className='arena-primary'
    counter.disabled=!changed||!!error.textContent
  }else if(review){
    const counter=review==='counter'
    button(actions,'Back',()=>{draft.review=false;draft.editing=counter;refresh()})
    accept=counter?button(actions,'Send counteroffer',()=>act('duelCounter',duel.peer.id,duel.id,{items:{...draft.items}})):
      button(actions,duel.stake?'Accept · '+gold(duel.stake):'Accept terms',()=>act('acceptDuel',duel.peer.id,duel.id))
    accept.className='arena-primary'
  }else{
    button(actions,incoming?'Decline':'Cancel challenge',()=>act('declineDuel',duel.peer.id)).className='arena-danger'
    if(incoming){
      if(!duel.ranked&&!duel.practice)button(actions,'Edit item stake',()=>{draft.items={...duel.mine};draft.editing=true;refresh()})
      accept=button(actions,'Review terms',()=>{draft.review=true;refresh()})
      accept.className='arena-primary'
    }
  }
  function update(){
    if(!root.isConnected||!root.closest('dialog')?.open||!current())return
    const now=Date.now(),starting=active&&duel.startsAt>now
    const left=Math.max(0,Math.ceil(((starting?duel.startsAt:duel.until)-now)/1000))
    clock.textContent=(starting?'Starts in ':active?'Time remaining ':'Offer expires in ')+left+'s'
    if(accept)accept.disabled=!!error.textContent||!left
    if(left)setTimeout(update,Math.min(1000,(starting?duel.startsAt:duel.until)-now+10))
  }
  update()
}

export function renderArena(body,game,preferred){
  const duel=game.social?.duel,options=game.social?.duelCandidates||[]
  const previous=body.querySelector('.arena'),last=drafts.get(previous)
  // A server revision always invalidates approval, including counteroffers.
  const same=last&&last.match===duel?.id&&last.role===duel?.status
  const draft=same?last:{
    match:duel?.id,role:duel?.status,peer:preferred||options[0]?.id||'',
    ...defaults(),version:2,ranked:false,bestOf:1,masteries:false,style:'any',food:false,fixed:false,unarmored:false,stake:'0',items:{},amount:1
  }
  const scroll=same?body.scrollTop:0
  const focused=same&&previous.contains(document.activeElement)?document.activeElement:null
  const focusIndex=focused?[...previous.querySelectorAll('button,input,select')].indexOf(focused):-1
  const packScroll=same?previous.querySelector('.arena-grid')?.scrollTop:0
  body.replaceChildren()
  const root=node(body,'section','','arena')
  const refresh=()=>renderArena(body,game,preferred)
  drafts.set(root,draft)
  if(duel)duelStatus(root,game,duel,draft,refresh)
  else if(game.area!=='arena'){
    root.classList.add('arena-guide')
    heading(root,'Dueling Grounds')
    node(root,'p','Meet on the brick concourse south of Alderwatch. Challenge a player for stakes or face a practice fighter for free.')
    node(root,'small',rules)
    node(root,'small','Find duel standings and spectator gallery ranks in Renown → Duels.')
    if(game.area==='wild')button(root,'Walk to duel arena',()=>{
      game.visitArena()
      body.closest('dialog').close()
    }).className='arena-primary'
    else button(root,'Travel options',()=>body.closest('dialog').querySelector('[data-tab=travel]').click()).className='arena-primary'
  }else proposal(root,game,options,draft,refresh)
  const pack=root.querySelector('.arena-grid')
  if(pack&&packScroll)pack.scrollTop=packScroll
  if(focusIndex>=0){
    const target=root.querySelectorAll('button,input,select')[focusIndex]
    if(target?.name===focused.name&&(target.name||target.textContent===focused.textContent))target.focus({preventScroll:true})
  }
  body.scrollTop=scroll
}
function proposal(root,game,options,draft,refresh){
  const peer=options.find(c=>c.id===draft.peer),free=practice(draft.peer)
  if(free)draft.practice=true
  const validStyle=!free||draft.styles.includes(peer?.style)
  const stake=free?0:Number(draft.stake)
  const review=draft.review
  const header=node(root,'div','','arena-header')
  heading(header,review?'Review · '+(peer?.name||draft.name||'Unavailable'):'Dueling Grounds')
  if(peer)draft.name=peer.name
  if(!review){
    const field=node(header,'label','Opponent')
    const opponent=node(field,'select','')
    opponent.name='peer'
    if(!peer){
      opponent.add(new Option(draft.name?draft.name+' · Unavailable':'Select opponent',draft.peer))
      opponent.options[0].disabled=true
    }
    for(const c of options)opponent.add(new Option(c.name+(practice(c.id)?' · Practice':''),c.id))
    opponent.value=draft.peer
    opponent.onchange=()=>{
      Object.assign(draft,{...defaults(),peer:opponent.value,ranked:false,stake:'0',items:{},name:'',style:'any'})
      refresh()
    }
  }
  if(!peer)node(root,'small',options.length?'Select another opponent. Your previous choice is unavailable.':'No opponents available. Wait for a player or practice fighter.','arena-error')
  else if(!validStyle)node(root,'small','Choose a style this practice fighter can use.','arena-error')
  const rating=node(header,'small','Duel rating '+(game.social?.duelRating??1000),'arena-rating')
  art(rating,'crown')
  const {main,kit,notes}=terms(root)
  const offer={...Object.fromEntries(Object.keys(defaults()).map(k=>[k,draft[k]])),version:2,ranked:draft.ranked,bestOf:draft.bestOf,masteries:draft.masteries,stake,style:draft.style,food:draft.food,fixed:draft.fixed,unarmored:draft.unarmored,items:free?{}:{...draft.items}}
  const coins=stakeBoard(kit,game,peer,{...offer,mine:offer.items},free||draft.practice||draft.ranked,!review&&!free&&!draft.ranked&&!draft.practice?draft:null,refresh)
  ruleControls(main,draft,!review,peer,refresh)
  let input
  if(!review&&!free&&!draft.ranked&&!draft.practice){
    const row=node(kit,'div','','arena-gold')
    const label=node(row,'label','Gold per player')
    art(label,'gold')
    input=node(label,'input','')
    Object.assign(input,{name:'stake',type:'number',min:'0',max:String(game.gold),step:'1',inputMode:'numeric',required:true,value:draft.stake})
    input.onfocus=()=>input.select()
    node(row,'small','You carry '+gold(game.gold))
    stakePicker(kit,game,draft,refresh)
  }
  if(!input)outcome(kit,{...offer,mine:offer.items},free||draft.practice)
  if(draft.ranked||draft.practice||free||review)node(notes,'small',rules)
  if(!draft.ranked&&!free&&!draft.practice)node(notes,'small',risk,'arena-risk')
  const error=warnings(root,game,0,offer.items,{})
  const actions=node(root,'div','','arena-actions')
  const change=value=>{
    draft.review=value
    const body=root.parentElement
    refresh()
    body.scrollTop=0
  }
  if(review)button(actions,'Edit terms',()=>change(false))
  else button(actions,'Cancel',()=>root.closest('dialog').close()).className='arena-danger'
  const send=button(actions,review?(free?'Confirm practice':'Confirm challenge'):'Review terms',()=>{
    if(!root.isConnected||game.social?.duel||!game.social?.duelCandidates?.some(c=>c.id===draft.peer))return
    if(!review)return change(true)
    if(game.gold>=stake&&owned(game,offer.items))game.socialAction('duel',draft.peer,offer)
  })
  send.className='arena-primary'
  function validate(){
    if(input)draft.stake=input.value
    const value=Number(draft.stake)
    const valid=free||/^\d+$/.test(draft.stake)&&Number.isSafeInteger(game.gold+value)&&value<=game.gold
    coins(valid?gold(free?0:value):'Invalid amount')
    error.textContent=!valid?'Enter a whole amount from 0 to '+gold(game.gold)+'.':
      !owned(game,offer.items)?'Your backpack changed. Review your items.':''
    send.disabled=!peer||!validStyle||!!error.textContent
  }
  if(input)input.oninput=validate
  validate()
}
