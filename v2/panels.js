import {isMineX} from './mines.js'
import {controlArt} from './painted-items.js'
import {itemArt} from './item-art.js'
import {travelRisk} from './travel-risk.js'
import {modifierOptions,modifierDescription} from './gear-modifiers.js'
import {emblem} from './field-emblems.js'
import {spellLayout,runeStatus} from './spell-layout.js'
import {PACK_SIZE} from './pack-size.js'
import {royalCounter} from './royal-counter.js'
import {WILD_DEPTH} from './navigation.js'
import './panels.css'
import './forge-book.css'
import './equipment-inspect.css'
import {itemOrigin,itemUseHtml,saleValue,compareCard} from './item-information.js'
import {createForge} from './forge-book.js'
import './skill-book.css'
import './mastery-book.css'
import {TRAP_TYPES} from './field-traps.js'
import {createMasteryBook} from './mastery-book.js'
import {createSkillGuide,skillGrid,skillStamp,equipmentGate} from './skill-book.js'
import {combatSummary} from './journal.js'
import {tradePrice,shopBasis} from './market.js'
import { icon } from './icons.js'
import { ITEMS, SKILLS, SPELLS } from './game.js'
import { drawMap, mapPoint, travelPoint } from './map.js'
import {canAllocate,progress,MAX_LEVEL,earnedPoints,skillProgress,trainingText} from './progression.js'

import {boostPoints,tonicPoints} from './magic.js'
import {prayerBook} from './prayer-ui.js'
const titles={prayer:['prayer','Prayer'],loot:['loot','Fallen spoils'],spells:['spells','Spellbook'],bank:['bank','Alderwatch Bank'],inventory:['bag','Inventory'],skills:['skills','Skills'],shop:['shop','Outfitter'],guide:['scroll','Controls & saves'],death:['skull','You fell'],map:['map','World map']}
titles.equipment=['armor','Equipment']
titles.forge=['hammer','Forge']

const dockTabs=['inventory','equipment','skills','spells','prayer']
const effects={
  attack:'Melee weapons and accuracy',strength:'Melee damage and heavy weapons',defence:'Armor, shields and protection',
  hitpoints:'1 HP per level. Train to 99. Each PvP point adds 1 more.',ranged:'Bows, damage and accuracy',magic:'Staves, spells and accuracy',prayer:'Blessings and limited healing on kills'
}
const controls=`
<h3>Controls</h3>
<dl>${[['Click ground or map','Walk'],['W / A / S / D','Adjust camera'],['Q / E or right drag','Rotate'],['R','Run or walk'],['P','Spell tree'],['Mouse wheel','Zoom'],['1 / 2 / 3','Melee / Ranged / Magic'],['F / H','Eat / Recall'],['I / K','Inventory / Skills'],['B','Visit bank'],['M / ?','Map / Controls'],['Esc','Close panel']].map(([k,v])=>'<dt>'+k+'</dt><dd>'+v+'</dd>').join('')}</dl>
`
const stackLabel=n=>n>=1000000?Math.floor(n/100000)/10+'M':n>=10000?Math.floor(n/100)/10+'k':String(n)
const coin=n=>`<span class="fp-coin">${icon('gold')}${n}</span>`
const itemImage=i=>`<span class="fp-item fp-tier${i.tier}">${itemArt(i)}</span>`

export function createPanels(game,view){
  const updateRoyal=royalCounter(game)
  const overlay=createLayer(game,view,false)
  view.openForge=(site,page)=>overlay.open('forge',{site,page})
  const dock=createLayer(game,view,true,()=>fold(true),()=>overlay.saleQuantity)
  let initial='inventory'
  try{const tab=localStorage.getItem('rift-tab');if(dockTabs.includes(tab))initial=tab}catch{}
  dock.open(initial)
  let folded=false
  const framed=matchMedia('(min-width:740px) and (min-height:520px) and (pointer:fine), (min-width:1101px) and (min-height:520px)')
  framed.addEventListener('change',()=>{if(!document.documentElement.classList.contains('touch-play'))fold(!framed.matches)})
  fold(!framed.matches)
  function fold(value){
    if((value&&framed.matches&&!document.documentElement.classList.contains('touch-play'))||folded===value)return
    folded=value
    dock.dismiss()
    document.documentElement.classList.toggle('dock-folded',folded)
    if(!folded)dock.update()
  }
  return {
    openMasteries(){dock.openMasteries()},
    open(name,id){
      if(dockTabs.includes(name)){fold(false);dock.open(name);if(id==='hotbar')document.getElementById('dock-content').scrollTop=0}
      else {
        dock.dismiss()
        overlay.open(name,id)
        if(overlay.current==='shop'){fold(false);dock.open('inventory')}
        dock.update()
      }
    },
    close(){dock.dismiss();overlay.close()},
    dismiss(){dock.dismiss();overlay.dismiss()},
    fold(){fold(true)},
    get folded(){return folded},
    update(){if(!folded)dock.update();else dock.updateMasteries();overlay.update();updateRoyal(!overlay.current)},
    get current(){return overlay.current},
    get tab(){return dock.current}
  }
}

function trapControls(game){
  const dialog=document.createElement('dialog')
  dialog.className='mastery-book'
  dialog.setAttribute('aria-label','Field traps')
  dialog.innerHTML=`<header><h2>Field traps</h2><button>Close</button></header>
    <section style="display:block;padding:12px">
      <select aria-label="Trap type"></select>
      <select aria-label="Placement direction"><option value="0">Ahead</option><option value="1">Right</option><option value="2">Behind</option><option value="-1">Left</option></select>
      <p></p><button>Place 2 units away</button>
      <p role="status"></p><h3>Nearby traps</h3><div></div>
    </section>`
  document.body.append(dialog)
  const [type,direction]=dialog.querySelectorAll('select')
  const [close,place]=dialog.querySelectorAll('button')
  const [info,status]=dialog.querySelectorAll('p')
  const nearby=dialog.querySelector('section div')
  for(const trap of TRAP_TYPES)type.add(new Option(trap.name,trap.id))
  close.onclick=()=>dialog.close()
  function point(){
    const h=game.hero,yaw=h.yaw+Number(direction.value)*Math.PI/2
    return [h.x+2*Math.sin(yaw),h.z+2*Math.cos(yaw)]
  }
  function send(...args){
    status.textContent=game.fieldTrap(...args)===false?'Action unavailable.':'Request sent. Check the field for the result.'
  }
  place.onclick=()=>send(type.value,...point())
  let stamp=''
  function update(){
    if(!dialog.open)return
    const h=game.hero,action=game.trapAction
    if(h.hp<=0){dialog.close();return}
    const trap=TRAP_TYPES.find(t=>t.id===type.value)
    const traps=(game.fieldTraps||[]).map(t=>({...t,distance:Math.hypot(t.x-h.x,t.z-h.z)}))
      .filter(t=>t.distance<=16).sort((a,b)=>a.distance-b.distance)
    const xy=point().map(n=>n.toFixed(1)).join(', ')
    const key=JSON.stringify([game.agilityLevel,type.value,xy,game.bag,action?.kind,Math.ceil(action?.remaining),
      traps.map(t=>[t.id,t.state,t.distance.toFixed(1),t.distance<=2,Math.ceil(t.remaining)])])
    if(key===stamp)return
    stamp=key
    const materials=trap.materials.map(id=>ITEMS[id]?.name||id).join(', ')
    info.textContent='Agility '+trap.level+' · Radius '+trap.radius+' · '+materials+' · '+trap.effect+' · Destination '+xy
    const missing=trap.materials.filter((id,i)=>game.bag.filter(v=>v===id).length<trap.materials.slice(0,i+1).filter(v=>v===id).length)
    place.textContent=trap.disabled?'Needs a surveyed lane':game.agilityLevel<trap.level?'Needs Agility '+trap.level:missing.length?'Missing '+missing.map(id=>ITEMS[id]?.name||id).join(', '):'Place 2 units away'
    place.disabled=!!action||!game.fieldTrap||trap.disabled||game.agilityLevel<trap.level||!!missing.length
    if(action)status.textContent=action.kind+' · '+Math.ceil(action.remaining)+'s remaining'
    else if(status.textContent.endsWith('s remaining'))status.textContent='Action ended. Check the field.'
    nearby.replaceChildren()
    if(!traps.length)nearby.textContent='No visible traps within 16 units.'
    for(const t of traps){
      const row=document.createElement('p'),button=document.createElement('button')
      const name=TRAP_TYPES.find(x=>x.id===t.type)?.name||t.type
      row.textContent=name+' · '+t.state+' · '+t.distance.toFixed(1)+' units · '+Math.ceil(t.remaining)+'s '
      button.textContent=t.distance<=2?'Disarm':'Move within 2 units'
      const requirement=TRAP_TYPES.find(x=>x.id===t.type)?.level
      const active=['armed','arming'].includes(t.state)
      if(!active)button.textContent='Cannot disarm'
      else if(game.agilityLevel<requirement)button.textContent='Needs Agility '+requirement
      button.disabled=!active||game.agilityLevel<requirement||t.distance>2||!!action||!game.fieldTrap
      button.onclick=()=>send('disarm',t.id)
      row.append(button)
      nearby.append(row)
    }
  }
  dialog.onchange=update
  return {update,open(){stamp='';status.textContent='';dialog.showModal();update()}}
}

function createLayer(game,view,docked,onFold,saleQuantity=()=>''){
  const layer=document.createElement('div')
  layer.id=docked?'field-dock':'field-panels'
  const titleId=docked?'dock-title':'fp-title'
  const scrolls={}
  layer.hidden=true
  layer.innerHTML=`<section role="${docked?'region':'dialog'}" aria-labelledby="${titleId}"><header></header><div class="fp-body"></div></section>`
  if(docked)layer.querySelector('section').append(document.querySelector('#menus'))
  document.body.append(layer)
  const head=layer.querySelector('header'), body=layer.querySelector('.fp-body')
  const readout=docked?document.createElement('div'):null
  if(docked){
    body.id='dock-content'
    readout.className='pack-vitals'
    readout.innerHTML='<span title="Health"></span><span title="Run energy"></span><span title="Special attack"></span>'
    head.after(readout)
  }
  let lastReadout=''
  function refreshReadout(){
    const h=game.hero
    const values=[Math.ceil(h.hp),Math.round(game.energy),Math.floor(h.specialEnergy??0)]
    const stamp=values.join('/')+'/'+h.maxHp
    if(stamp===lastReadout)return
    lastReadout=stamp
    for(const [i,label] of ['HP','Run','Spec'].entries()){
      const meter=readout.children[i]
      meter.textContent=label+' '+values[i]+(i?'%':'')
      meter.style.setProperty('--fill',Math.max(0,Math.min(100,values[i]*100/(i?100:h.maxHp||1)))+'%')
    }
  }
  let bagTool=null
  let current=null, previous='', mapCanvas=null, lastDraw=0, purchase=''
  let banking='deposit',quantity='auto',receipt='',lootId=null, pinned=false
  let bankAmount=null
  body.addEventListener('input',e=>{
    if(e.target.id==='fp-amount')bankAmount=e.target.value
  })
  const forge=docked?null:createForge(game,ITEMS)
  function saveTools(){
    if(game.online)return `<h3>Character &amp; bank</h3><p>Saved automatically on the host.</p>`
    const status=game.saveIssue?'Unsaved. '+game.saveIssue:
      game.backupFailed?'Saved locally. Automatic backup unavailable.':'Saved on this browser. Progress saves automatically.'
    return `<h3>Character &amp; bank</h3>
      <p role="status" id="fp-save-note">${status}</p>
      <div class="fp-backups"><button class="fp-act" data-action="backup">Download backup</button>
      <button class="fp-act" data-action="restore">Load backup</button>
      <input type="file" accept=".json,application/json" id="fp-load" hidden></div>
      <small class="fp-note">Use a backup to move your character and bank to another browser. Rivals and ground loot reset when you load a backup.</small>
      ${game.legacy?`<button class="fp-act fp-wide" data-action="legacy">Restore V1 character · ${game.legacy.xp} XP</button>`:''}`
  }
  function restoreProfile(profile){
    const note=body.querySelector('#fp-save-note')
    if(!note)return
    if(!profile){note.textContent='Invalid character backup. Your progress is unchanged.';return}
    if(!confirm('Replace your current character and bank with this save ('+profile.xp+' XP, '+profile.kills+' kills)? Rivals and ground loot will reset.'))return
    if(!game.restoreCharacter(profile)){note.textContent='Could not load. Refresh to check for a newer save.';return}
    close()
    game.log(game.saveIssue?'Loaded for this session only. '+game.saveIssue:'Character and bank restored.')
  }
  body.addEventListener('change',async e=>{
    if(e.target.id==='fp-walk-shop'){
      const shop=game.townMerchants.find(a=>a.id===e.target.value)
      if(shop){close();game.target(shop.id);game.log('Walking to '+shop.name+' · '+shop.shopLabel+'.')}
      return
    }
    if(e.target.id!=='fp-load')return
    const file=e.target.files[0]
    if(!file)return
    e.target.value=''
    let profile=null
    try{
      if(file.size<=5000000){
        const data=JSON.parse(await file.text())
        if(data?.format==='riftmarch-character-1')profile=game.readCharacter(data)
      }
    }catch{}
    if(current==='guide'&&body.contains(e.target))restoreProfile(profile)
  })
  function open(name,id){
    bagTool=null;game.selectedFood=null
    if(!Object.hasOwn(titles,name))return
    if(docked){
      if(name==='skills'&&current==='skills'&&allocating)return showPoints(false)
      if(!dockTabs.includes(name)||current===name)return
      if(current)scrolls[current]=current==='skills'&&allocating?skillsOffset:body.scrollTop
      allocating=false
      try{localStorage.setItem('rift-tab',name)}catch{}
    }else if(game.hero.hp<=0)name='death'
    if(name==='bank'&&!game.atBank){close();return game.bank()}
    if(name==='forge'){
      if(!id?.site||!game.mining)return
      forge.enter(id.site,id.page)
      if(!forge.active())return
    }
    hideStats()
    lootId=id
    shopMode='buy'
    category='All'
    current=name
    banking=game.bag.length?'deposit':'withdraw'
    bankAmount=null
    quantity='auto'
    receipt=''
    purchase=''
    const [pic,label]=name==='shop'&&game.atTraveler?['shop','Wild trader']:titles[name]
    layer.hidden=false
    layer.dataset.panel=name
    layer.classList.toggle('fp-modal',['guide','map','death'].includes(name))
    head.innerHTML=`${icon(pic)}<h2 id="${titleId}">${label}</h2>${docked?'<span class="dock-count"></span>':name==='death'?'':'<button data-action="close" aria-label="Close panel">×</button>'}`
    if(docked)head.insertAdjacentHTML('beforeend','<button data-action="fold" aria-label="Collapse panel" title="Collapse panel">×</button>')
    previous=''
    if(name==='forge')head.querySelector('h2').textContent=id.site.name
    if(name==='shop'&&game.townShop)head.querySelector('h2').textContent=game.townShop.name+' · '+game.townShop.shopLabel
    if(name==='shop'&&game.area==='mine')head.querySelector('h2').textContent='Sela · Emberpost'
    if(name==='bank'&&game.area==='mine')head.querySelector('h2').textContent='Emberpost Bank'
    if(name==='bank'&&game.area==='arena')head.querySelector('h2').textContent='Arena Bank'
    if(name==='shop'&&game.atTraveler){
      const trader=game.travelers.find(a=>game.nearTraveler(a))
      if(trader)head.querySelector('h2').textContent=trader.name+' · Wild trader'
    }
    mapCanvas=null
    travelBar=null
    body.scrollTop=0
    update()
    if(docked)body.scrollTop=scrolls[name]||0
  }
  let ownerAtlas=null
  function dismissAtlas(){
    if(!ownerAtlas)return
    ownerAtlas.close()
    ownerAtlas.remove()
    ownerAtlas=null
  }
  function openAtlas(event){
    event.stopPropagation()
    if(!canTravel()||ownerAtlas||current!=='map')return
    const modal=ownerAtlas=document.createElement('dialog')
    modal.id='owner-atlas'
    modal.style.cssText='width:100vw;height:100dvh;max-width:100vw;max-height:100dvh;box-sizing:border-box;margin:0;padding:0;border:0;background:#0c1522;color:#ffe5af;display:flex;flex-direction:column'
    modal.innerHTML='<header style="display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:7px 12px;font:600 14px system-ui"><strong style="margin-right:auto">Mountain Escape PvP · Private atlas</strong><button>My position</button><button>Teleport here</button><button>Back to map</button></header><iframe sandbox="allow-scripts" title="Owner 3D Wilderness atlas" style="border:none;flex:1;width:100%;min-height:0"></iframe>'
    const frame=modal.querySelector('iframe'),[locate,travel,back]=modal.querySelectorAll('button')
    for(const b of [locate,travel,back])b.style.cssText='background:#21354a;color:#ffe2ab;border:1px solid #b69764;border-radius:6px;padding:6px 10px;cursor:pointer'
    const send=type=>frame.contentWindow?.postMessage({type,x:game.hero.x,z:game.hero.z},'*')
    locate.onclick=()=>send('center')
    let armed=false
    function arm(value){
      armed=value
      travel.textContent=value?'Click terrain · cancel':'Teleport here'
      travel.style.background=value?'#844421':'#21354a'
      send(value?'arm':'inspect')
    }
    travel.onclick=()=>arm(!armed)
    back.onclick=dismissAtlas
    modal.oncancel=e=>{e.preventDefault();dismissAtlas()}
    function receive(e){
      if(e.source!==frame.contentWindow||ownerAtlas!==modal)return
      if(e.data?.type==='atlasClose'){dismissAtlas();return}
      if(e.data?.type!=='atlasMove'||!armed||!canTravel()||current!=='map')return
      const {x,z,ground}=e.data
      if(!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>425||z>0||z< -WILD_DEPTH)return
      arm(false)
      if(game.socialAction('ownerMap',x,z,!ground&&!travelBar.querySelector('input').checked))close()
    }
    window.addEventListener('message',receive)
    const timer=setInterval(()=>{if(!canTravel()||current!=='map')dismissAtlas();else send('position')},1000)
    modal.onclose=()=>{clearInterval(timer);window.removeEventListener('message',receive)}
    frame.onload=()=>{send('center');if(armed)send('arm')}
    document.body.append(modal)
    modal.showModal()
    frame.src='/owner-atlas#owner'
  }
  function close(){
    bagTool=null;game.selectedFood=null
    dismissAtlas()
    if(docked)return hideStats()
    if(current==='death'&&game.hero.hp<=0)return
    hideStats()
    layer.hidden=true
    body.replaceChildren()
    if(current==='map')game.aimingOrb=false
    current=null
    mapCanvas=null
    travelBar=null
  }


  const tip=document.createElement('aside')
  tip.className='fp-stats'
  tip.hidden=true
  layer.append(tip)
  function hideStats(){pinned=false;tip.hidden=true}
  function skillLabel(id){
    const r=ITEMS[id].requirement
    if(!r)return ''
    const met=game.meetsRequirement(id)
    if(r.pvp)return `<span class="gear-req ${met?'met':'locked'}">${met?'✓':'Requires'} ${equipmentGate(game,r)} · Training + PvP only. Boosts do not count.</span>`
    if(r.strength)return `<span class="gear-req ${met?'met':'locked'}">${met?'✓':'Requires'} Attack ${r.level} + Strength ${r.strength}</span>`
    return `<span class="gear-req ${met?'met':'locked'}">${met?'✓':'Requires'} ${SKILLS[r.skill]} ${r.level}${met?'':' · You have '+game.levels[r.skill]}</span>`
  }
  function showStats(id,pin){
    const item=ITEMS[id]
    if((!item&&id!=='gold')||(!pin&&pinned))return
    pinned=pin
    tip.classList.toggle('fp-pinned',pin)
    tip.hidden=false
    if(id==='gold'){
      tip.innerHTML=`<div class="fp-strip">${icon('gold')}<strong>Gold</strong>
        ${pin?'<button data-action="dismiss" aria-label="Close stats">×</button>':''}</div>
        <p>Gold stacks in one slot. Carried gold drops on death. Banked gold stays safe.</p>
        <dl><dt>In pack</dt><dd>${game.gold}</dd><dt>In bank</dt><dd>${game.bankGold}</dd></dl>`
      return
    }
    const origin=itemOrigin(id)
    tip.scrollTop=0
    tip.innerHTML=`<div class="fp-strip">${itemImage(item)}<div><strong>${item.name}</strong>
      <small>${item.stackable?'Stackable':['food','potion'].includes(item.slot)?'Consumable':item.type||item.slot} · ${item.style||item.slot}</small></div>
      ${pin?'<button data-action="dismiss" aria-label="Close stats">×</button>':''}</div>
      ${skillLabel(id)}${origin?'<p class="rare-drop">'+origin+'</p>':''}${compareCard(game,id)}<p>${item.desc}</p>${item.slot==='food'?'<p>'+(item.quick?'Quick bite · Adds 1.2s to your attack. Can follow a meal.':'Meal · Adds 1.8s to your attack.')+'</p>':''}${item.tonicSkill?'<p>Fresh dose · +'+tonicPoints(item.tonicSkill,game.levels[item.tonicSkill],item.tonicSize)+' '+SKILLS[item.tonicSkill]+'</p>':''}${item.slot==='food'&&game.mealHealing?.(item.stats.Healing)>item.stats.Healing?'<p>With current gear and masteries · +'+game.mealHealing(item.stats.Healing)+' HP</p>':''}${item.slot==='weapon'?'<p>'+(item.twoHanded?'Two hands':'One hand')+' · XP per damage · '+trainingText(item.style,game.hero.stance)+'</p>':''}${item.special?`<p class="weapon-special"><b>${item.special.name} · ${item.special.cost} energy</b><br>${item.special.desc} Tap Spec or press X to queue or cancel your next main-hand special.</p>`:''}<dl>${Object.entries({...item.stats,...Object.fromEntries(Object.entries(item.aimByStyle||{}).filter(([,n])=>n).map(([k,n])=>[k+' aim',n])),...(item.weight?{'Weight (kg)':item.weight}:{}),...Object.fromEntries(Object.entries(item.resistances||{}).filter(([,v])=>v).map(([k,v])=>[k+' resist',v]))}).map(([name,n])=>`<dt>${name}</dt><dd>${n}</dd>`).join('')}
      <dt>Sell to shop</dt><dd>${saleValue(id)}</dd><dt>In pack</dt><dd>${count(game.bag,id)}</dd>
      <dt>In bank</dt><dd>${count(game.stash,id)}</dd></dl>`
  }
  body.addEventListener('pointerover',e=>{
    if(e.pointerType!=='mouse'||innerWidth<800||pinned)return
    const target=e.target.closest('[data-item]')
    if(target&&!target.contains(e.relatedTarget))showStats(target.dataset.item,false)
  })
  body.addEventListener('pointerout',e=>{
    const target=e.target.closest('[data-item]')
    if(!pinned&&target&&!target.contains(e.relatedTarget))hideStats()
  })
  body.addEventListener('scroll',()=>{if(!pinned)hideStats()},true)
  function count(list,id){return list.filter(v=>v===id).length}
  function groups(list,all=false){
    const rows=[],seen=new Map()
    list.forEach((id,n)=>{
      if((all||ITEMS[id].stackable)&&seen.has(id))seen.get(id).qty++
      else {const row={id,n,qty:1};rows.push(row);seen.set(id,row)}
    })
    return rows
  }
  function inspect(id,label){
    const i=ITEMS[id]
    return `<button class="fp-inspect" data-action="stats" data-value="${id}" aria-label="Inspect ${i.name}">
      ${itemImage(i)}<span><strong>${i.name}</strong><small>${label}</small></span></button>`
  }
  function saleTerms(id,mode){
    const bid=shopBasis(id),owned=Math.min(10000,count(game.bag,id))
    if(!bid)return {qty:0,price:0,label:'No shop offer'}
    const min=Math.ceil(4/bid)
    if(owned<min)return {qty:0,price:0,label:'Need ×'+min}
    const price=tradePrice('sell',id,mode==='all'?owned:min)
    // Keep any tail of a stack that would add no gold after rounding.
    const qty=Math.ceil(4*price/bid)
    return {qty,price,label:(qty>1?'×'+qty:'Sell')+' · '+price+'g'}
  }
  function itemGrid(list,capacity,action='use'){
    const slots=groups(list),transfer=action!=='use'
    const trading=!transfer&&game.social?.trade?.status==='open'
    const selling=!transfer&&!trading&&saleQuantity()
    const offered=trading?{...game.social.trade.mine.items}:{}
    const gold=list===game.stash?game.bankGold:game.gold
    const available=gold-(trading?game.social.trade.mine.gold:0)
    const verb=trading?(available?'Offer':'Offered'):transfer?(action==='deposit'?'Deposit':'Withdraw')+(quantity==='one'?' one':' all'):'Inspect'
    const coins=gold>0?`<div class="fp-cell" data-item="gold">
      <button class="fp-slot" data-action="${trading?'offer':transfer?'goldStack':'stats'}" data-value="${trading?'':'gold'}"
        ${available?'':'disabled'} aria-label="${verb} Gold" title="${verb} Gold · ${gold}">
        <b title="${available} gold">${transfer?"×"+available:stackLabel(available)}</b>${itemImage({icon:'gold',tier:0})}<strong>Gold</strong>${transfer?'<small>'+verb+'</small>':''}</button></div>`:''
    const used=slots.length+Number(gold>0)
    return `${used>capacity?'<p class="fp-note">Over capacity. Free a slot to make room.</p>':''}<div class="fp-grid">${slots.map(({id,n,qty})=>{
      const i=ITEMS[id]
      if(selling){
        const sale=saleTerms(id,selling)
        const title=sale.qty?'Sell '+sale.qty+' '+i.name+' for '+sale.price+' gold':i.name+' · '+sale.label
        return `<div class="fp-cell fp-sale" data-item="${id}">
          <button class="fp-slot" data-action="sell" data-value="${id}" data-qty="${sale.qty}" ${sale.qty?'':'disabled'} title="${title}" aria-label="${title}">
            ${i.stackable?'<b>×'+qty+'</b>':''}${itemImage(i)}<strong>${i.name}</strong><small>${sale.label}</small></button>
          <button class="fp-info" data-action="stats" data-value="${id}" aria-label="Inspect ${i.name}">i</button></div>`
      }
      const transferAll=quantity==='all'||(quantity==='auto'&&(i.stackable||id==='food'))
      const reserved=Math.min(qty,offered[id]||0)
      if(reserved)offered[id]-=reserved
      const verb=trading?(reserved===qty?'Offered':'Offer'):transfer?(action==='deposit'?'Deposit':'Withdraw')+(transferAll?' all':''):id==='toolBox'?'Open':i.slot==='bones'?'Bury':i.slot==='potion'?'Drink':i.slot==='food'?'Eat · +'+i.stats.Healing+' HP':i.slot==='raw'?(i.cookLevel?'Use on fire':'Inspect'):i.slot==='ammo'&&i.style==='ranged'?'Equip':i.stackable?'Select':'Equip'
      return `<div class="fp-cell${!transfer&&game.selectedFood===id?' food-selected':''}" data-item="${id}">
        <button class="fp-slot" data-action="${trading?'offer':action}" ${reserved===qty?'disabled':''} data-value="${trading||transfer?id:n}" ${transfer&&transferAll?'data-all="1"':''} aria-label="${verb} ${i.name}" title="${verb} ${i.name}">
        ${i.stackable?'<b title="'+(qty-reserved)+'">'+(transfer?'×'+(qty-reserved):stackLabel(qty-reserved))+'</b>':''}${itemImage(i)}<strong>${i.name}</strong>${transfer?'<small>'+verb+'</small>':''}</button>
        ${!trading&&!transfer&&i.offhand?'<button class="offhand" data-action="offhand" data-value="'+n+'" title="Equip in the off hand" aria-label="Equip '+i.name+' in off-hand">L</button>':''}
        <button class="fp-info" data-action="stats" data-value="${id}" aria-label="Inspect ${i.name}">i</button></div>`
    }).join('')}${coins}${'<span class="fp-vacant"></span>'.repeat(Math.max(0,capacity-used))}</div>`
  }
  function openToolBox(e){
    if(game.inDuel()||!game.bag.includes('toolBox'))return
    dropMenu.replaceChildren('Tool Box')
    for(const [key,label] of [['tinder','Tinderbox · Light logs'],['knife','Knife · Fletch logs']]){
      const option=document.createElement('button')
      option.textContent=label
      option.style.cssText='display:block;color:#ffe4aa;padding:8px;background:#372719;border:1px solid #947345;width:100%;text-align:left'
      option.onclick=()=>{
        dropMenu.hidePopover()
        if(!game.bag.includes('toolBox'))return
        bagTool=key;game.selectedFood=null;previous='';update()
      }
      dropMenu.append(option)
    }
    dropMenu.showPopover()
    const r=e.target.closest('button').getBoundingClientRect()
    dropMenu.style.left=Math.max(0,Math.min(r.left,innerWidth-dropMenu.offsetWidth-5))+'px'
    dropMenu.style.top=Math.max(0,Math.min(r.bottom,innerHeight-dropMenu.offsetHeight-5))+'px'
  }
  function fletchMenu(e,selectedLogId){
    dropMenu.replaceChildren('Fletch '+ITEMS[selectedLogId].name)
    for(const r of game.woodland.recipes){
      if(r.log&&r.log!==selectedLogId)continue
      const option=document.createElement('button')
      option.textContent=r.name+' · '+r.needs
      option.disabled=game.woodland.fletch<r.level
      option.style.cssText='display:block;padding:6px 8px;color:'+(option.disabled?'#ff8984':'#ffecbf')+';background:none;border:0'
      option.onclick=()=>{dropMenu.hidePopover();game.woodcraft('fletch',r.id,selectedLogId);update()}
      dropMenu.append(option)
    }
    dropMenu.showPopover()
    dropMenu.style.left=Math.max(0,Math.min(e.clientX,innerWidth-dropMenu.offsetWidth-5))+'px'
    dropMenu.style.top=Math.max(0,Math.min(e.clientY,innerHeight-dropMenu.offsetHeight-5))+'px'
  }
  // Layout only. Each button keeps its authoritative bag index for use and trade.
  let layout=[],drag=null,packKey=''
  function restorePack(){
    const owner=game.packOwner||(game.online?'':'offline')
    const key=owner?'riftmarch.pack.v1.'+owner:''
    if(key===packKey)return
    packKey=key
    layout=[]
    try{
      const stored=key&&JSON.parse(localStorage.getItem(key))
      if(Array.isArray(stored)&&stored.length<=100&&stored.every(k=>k===null||typeof k==='string')){
        const seen=new Set()
        layout=stored.map(k=>k&&!seen.has(k)&&seen.add(k)?k:null)
      }
    }catch{}
  }
  function arrangeBag(){
    if(!docked||current!=='inventory'||saleQuantity()||game.social?.trade?.status==='open')return
    const grid=body.querySelector('.fp-grid')
    if(!grid)return
    restorePack()
    grid.classList.add('field-pack')
    const seen=new Map(),cells=new Map(),empty=[]
    for(const cell of grid.children){
      const id=cell.dataset.item
      if(!id){empty.push(cell);continue}
      const n=seen.get(id)||0
      seen.set(id,n+1)
      const key=id+':'+n
      cell.dataset.packKey=key
      cells.set(key,cell)
    }
    const ordered=Array.from(grid.children,(_,i)=>cells.get(layout[i]))
    for(const cell of ordered)if(cell)cells.delete(cell.dataset.packKey)
    const spare=[...cells.values(),...empty]
    for(let i=0;i<ordered.length;i++)ordered[i]??=spare.shift()
    layout=ordered.map(cell=>cell.dataset.packKey)
    grid.append(...ordered)
  }
  if(docked){
    let suppressUntil=0
    const cancelDrag=()=>{
      if(!drag)return
      if(drag.ghost)suppressUntil=performance.now()+250
      if(drag.frame)cancelAnimationFrame(drag.frame)
      drag.ghost?.remove()
      drag.target?.classList.remove('pack-target')
      drag.source.classList.remove('pack-source')
      drag=null
    }
    layer.addEventListener('pointerdown',e=>{
      const source=e.target.closest('.field-pack .fp-slot')?.closest('.fp-cell')
      if(!source||drag||e.button!==0||!e.isPrimary)return
      drag={source,id:e.pointerId,x:e.clientX,y:e.clientY,grid:source.parentElement}
    })
    window.addEventListener('pointermove',e=>{
      if(!drag||e.pointerId!==drag.id)return
      if(!drag.source.isConnected)return cancelDrag()
      if(!drag.ghost){
        if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7)return
        const art=drag.source.querySelector('svg')
        if(!art)return cancelDrag()
        drag.ghost=document.createElement('div')
        drag.ghost.className='pack-ghost'
        drag.ghost.append(art.cloneNode(true))
        document.body.append(drag.ghost)
        drag.source.classList.add('pack-source')
        layer.setPointerCapture(e.pointerId)
        hideStats()
      }
      drag.clientX=e.clientX
      drag.clientY=e.clientY
      if(drag.frame)return
      drag.frame=requestAnimationFrame(()=>{
        drag.frame=0
        if(!drag.source.isConnected)return cancelDrag()
        const {clientX:x,clientY:y}=drag
        const cell=document.elementFromPoint(x,y)?.closest('.fp-cell,.fp-vacant')
        const target=cell?.parentElement===drag.grid?cell:null
        drag.ghost.style.transform='translate('+x+'px,'+y+'px)'
        if(target===drag.target)return
        drag.target?.classList.remove('pack-target')
        drag.target=target
        target?.classList.add('pack-target')
      })
    })
    window.addEventListener('pointerup',e=>{
      if(!drag||e.pointerId!==drag.id)return
      const {grid,source,ghost}=drag
      if(ghost){
        suppressUntil=performance.now()+250
        const tile=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-belt-slot]')
        if(tile&&source.dataset.item!=='gold')tile.dispatchEvent(new CustomEvent('bind-item',{bubbles:true,detail:{i:Number(tile.dataset.beltSlot),id:source.dataset.item}}))
        const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('.fp-cell,.fp-vacant')
        if(source.isConnected&&target&&target!==source&&target.parentElement===grid){
          const cells=Array.from(grid.children),a=cells.indexOf(source),b=cells.indexOf(target)
          ;[cells[a],cells[b]]=[cells[b],cells[a]]
          layout=cells.map(c=>c.dataset.packKey)
          grid.append(...cells)
          try{if(packKey)localStorage.setItem(packKey,JSON.stringify(layout))}catch{}
        }
      }
      cancelDrag()
    },true)
    layer.addEventListener('click',e=>{
      if(e.detail&&performance.now()<suppressUntil){e.preventDefault();e.stopImmediatePropagation();suppressUntil=0}
    },true)
    layer.addEventListener('pointerdown',()=>{suppressUntil=0},true)
    layer.addEventListener('dragstart',e=>{if(e.target.closest('.field-pack'))e.preventDefault()})
    window.addEventListener('blur',cancelDrag)
    window.addEventListener('pointercancel',e=>{if(e.pointerId===drag?.id)cancelDrag()})
    layer.addEventListener('lostpointercapture',e=>{if(e.target===layer&&e.pointerId===drag?.id)cancelDrag()})
    window.addEventListener('keydown',e=>{if(e.key==='Escape')cancelDrag()})
  }
  function inventory(){
    const tools=game.woodland&&!saleQuantity()&&game.social?.trade?.status!=='open'&&!game.inDuel()
    if(!tools)bagTool=null
    if(!tools||!game.bag.includes(game.selectedFood))game.selectedFood=null
    if(!game.bag.includes('toolBox'))bagTool=null
    const kit=tools?'<div class="kit-actions">'+
      (bagTool?'<button data-action="'+bagTool+'">'+(bagTool==='knife'?'Knife':'Tinderbox')+' · Select a log ×</button>':'')+
      (game.fishing?.active||game.mining?.active?'<button data-action="stopSkill">Stop</button>':'')+
      (game.woodland.active?'<button data-action="stopCut">Stop</button>':'')+'</div>':''
    return kit+(game.selectedFood?'<button class="fp-act" data-action="cancelCook">Use '+ITEMS[game.selectedFood].name+' on fire · ×</button>':'')+itemGrid(game.bag,PACK_SIZE)+(game.fireKey?'<div class="fp-receipt" title="Permanent · Cannot be traded, dropped or lost on death">⚿ Fire Gate Key · Bound to you</div>':'')
  }
  const gearSymbol=path=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="${path}"/></svg>`
  const sockets={
    necklace:'M3 3q1 10 9 12 8-2 9-12M12 14l4 4-4 4-4-4Z',
    ring:'M8 7a8 8 0 1 0 8 0M7 5l3-3h4l3 3-5 5Z',
    helm:'M4 17V10a8 8 0 0 1 16 0v7l-6 4v-7l4-3H6l4 3v7Z',
    cape:'M9 3h6l3 4 3 13-6-2-4 3-8-2L7 6Z M9 3l3 4 3-4',
    ammo:'M4 19 18 5m-3 0h4v4M7 21 21 7M3 16l5 5m2-10 4 4',
    weapon:'M4 20 19 5m-6 3 5-5h3v3l-5 5-6 5-2-2ZM4 13l7 7',
    armor:'M8 3 2 6l2 6 3-1-1 10h12l-1-10 3 1 2-6-6-3q-4 6-8 0Z',
    shield:'M12 2 3 6q0 12 9 16 9-4 9-16Z M12 6v11M7 10h10',
    legs:'M5 3h14l1 18h-6l-2-11-2 11H4Z M5 7h14',
    gloves:'M7 21 2 11q0-3 4 0V5q1-3 3 0v5-7q2-3 3 0v7-6q2-3 3 0v6-4q2-2 3 0v9l-2 6Z',
    boots:'M4 3h7v12l3 3v3H3l1-7ZM14 3h6v11l3 4v3h-6'
  }
  let riskDialog,riskRefreshAt=0
  function refreshRisk(){
    if(!riskDialog?.open||performance.now()<riskRefreshAt)return
    riskRefreshAt=performance.now()+250
    const risk=travelRisk(game,ITEMS)
    const section=riskDialog.querySelector('section')
    const stamp=JSON.stringify(risk)
    if(section.dataset.stamp===stamp)return
    section.dataset.stamp=stamp
    section.replaceChildren()
    function line(tag,text){
      const el=document.createElement(tag)
      el.textContent=text
      section.append(el)
    }
    line('h3',risk.skulled?'Skulled · No ordinary items protected':'No skull · Up to three ordinary items protected')
    line('p',risk.skulled?'You drop all ordinary items on death.':'You keep the three ordinary items with the highest base prices. A skull removes this protection.')
    line('strong','You would drop')
    line('p',[risk.gold.toLocaleString()+' carried gold',...risk.dropped].join(' · '))
    line('strong','Ordinary items you would keep')
    line('p',risk.kept.join(' · ')||'None')
    line('strong','Modified gear you would keep')
    line('p','Modified gear stays with you, even with a skull. The owner has paused modified gear loss pending a decision on bound items.')
    line('p',risk.modified.join(' · ')||'No modified gear carried.')
    line('p','This preview covers ordinary death outside duels. Banked items and banked gold stay safe.')
  }
  function openRisk(){
    if(riskDialog?.open)return
    const dialog=riskDialog=document.createElement('dialog')
    dialog.className='mastery-book'
    dialog.setAttribute('aria-label','Travel risk')
    dialog.innerHTML='<header><h2>Travel risk</h2><button>Close</button></header><section style="padding:12px 18px;display:block" aria-live="polite"></section>'
    dialog.querySelector('button').onclick=()=>dialog.close()
    dialog.onclose=()=>{dialog.remove();if(riskDialog===dialog)riskDialog=null}
    document.body.append(dialog)
    dialog.showModal()
    riskRefreshAt=0
    refreshRisk()
  }
  function openModifiers(){
    const dialog=document.createElement('dialog')
    dialog.className='mastery-book'
    dialog.setAttribute('aria-label','Equipment modifications')
    dialog.innerHTML=`<header><h2>Modify gear</h2><button>Close</button></header>
      <section style="display:block;padding:12px">
        <p role="status">Installing a modification consumes one ingredient. Removing a core destroys it.</p>
        <div></div>
      </section>`
    const status=dialog.querySelector('[role=status]'),list=dialog.querySelector('section div')
    const add=(tag,text)=>{
      const node=document.createElement(tag)
      node.textContent=text
      list.append(node)
      return node
    }
    function render(){
      list.replaceChildren()
      const reason=!game.bag.includes('toolBox')?'Bring a Tool Box.':game.inDuel()||game.social?.trade?.status==='open'?'Finish your duel or trade.':
        game.combatTimer>0||game.hero.foe?'Leave combat first.':''
      if(reason)add('p',reason)
      for(const slot of ['weapon','shield','armor']){
        const expected=game.hero.equipped[slot],item=ITEMS[expected]
        if(!item)continue
        add('h3',item.name)
        const installed=modifierDescription(item.modifierSuffix)
        if(installed)add('p','Installed · '+installed)
        const options=modifierOptions(game,ITEMS,slot)
        if(!options.length)add('p','No compatible ingredients in your pack.')
        for(const option of options){
          add('p',option.description)
          const button=add('button',option.id==='removeCore'?option.name:'Apply '+option.name)
          button.disabled=!!reason||option.layer!=='coating'&&!game.jewelry?.atBench
          if(!reason&&button.disabled)button.textContent+=' · Move to a forge'
          button.onclick=()=>{
            if(installed&&button.dataset.confirm!=='yes'){
              button.dataset.confirm='yes'
              button.textContent='Confirm '+option.name+' on '+item.name+' · '+option.description
              return
            }
            const result=game.modifyGear(slot,expected,item.revision??0,option.id)
            if(!game.online||result===false){
              status.textContent=result===false?'Cannot apply this modification.':'Check the installed modification.'
              render()
            }else{
              status.textContent='Waiting for the realm…'
              for(const b of list.querySelectorAll('button'))b.disabled=true
            }
          }
        }
      }
      if(!list.querySelector('h3'))add('p','Equip a weapon, shield or body armour.')
    }
    game.onGearReply=(slot,expected)=>{
      const item=ITEMS[game.hero.equipped[slot]]
      status.textContent=game.hero.equipped[slot]===expected?'No change. Check the item and requirements.':
        'Current equipment · '+(item?.name||'Empty')+modifierDescription(item?.modifierSuffix)
      render()
    }
    dialog.querySelector('button').onclick=()=>dialog.close()
    dialog.onclose=()=>{delete game.onGearReply;dialog.remove()}
    document.body.append(dialog)
    render()
    dialog.showModal()
  }
  function equipment(){
    const weapon=game.hero.armed&&ITEMS[game.equipped.weapon]
    const stats=game.combatStats(game.opponent)
    const slots=[['necklace','Necklace','necklace'],['ring','Ring','ring'],['ring2','Second ring','ring'],['gloves','Hands','gloves'],['helm','Head','helm'],['boots','Feet','boots'],
      ['weapon','Main hand','sword'],['armor','Body','armor'],['shield',weapon?.twoHanded?'Two-handed':'Off-hand','shield'],['cape','Cape','cape'],['legs','Legs','legs'],['ammo','Ammo','arrow']]
    return `<div class="gear-layout worn-body"><svg class="gear-guide" viewBox="0 0 300 300" preserveAspectRatio="none" aria-hidden="true"><path d="M150 30V270M68 90H232M50 150H250M50 150V270H250V150" stroke="#231c13" stroke-width="5" fill="none"/></svg>${slots.map(([slot,label,glyph])=>{
      const id=slot==='ammo'?game.hero.quiver?.id:game.equipped[slot],item=ITEMS[id]
      if(!item)return `<div class="gear-piece empty" data-slot="${slot}" role="img" tabindex="0" aria-label="${label}" title="${label}">${gearSymbol(sockets[slot==='ring2'?'ring':slot])}</div>`
      const inactive=game.hero.inactive?.includes(slot)||!game.meetsRequirement(id)
      return `<div class="gear-piece ${inactive?'gear-disabled':''}" data-item="${id}" data-slot="${slot}">
        <button data-action="unequip" data-value="${slot}" aria-label="Remove ${item.name} (${label})">
          ${itemImage(item)}${slot==='ammo'?'<small>'+game.hero.quiver.n+'</small>':''}
        </button>
        <button class="fp-info" data-action="stats" data-value="${id}" aria-label="Inspect ${item.name}">i</button>
      </div>`
    }).join('')}</div>
    ${ITEMS[game.equipped.shield]?.shieldSpecial?'<button data-action="shieldAction">Use '+ITEMS[game.equipped.shield].shieldSpecial.name+'</button>':''}
    <button class="fp-act fp-wide" data-action="gearModifiers">Modify gear</button>
    <div class="gear-report"  aria-label="Equipment stats">${combatSummary(stats,game.opponent?.name)}</div>
    
    `
  }
  function bank(){
    const into=banking==='deposit',list=into?game.bag:game.stash
    const verb=into?'Deposit':'Withdraw', balance=into?game.gold:game.bankGold
    return `<div class="fp-secure">${icon('shield')}Banked gear and gold stay safe on death.</div>
    <div class="fp-tabs">${[['deposit','Deposit',game.bag,PACK_SIZE],['withdraw','Withdraw',game.stash,50]].map(([value,label,items,cap])=>`<button data-action="banktab" data-value="${value}" aria-pressed="${banking===value}">${label} · ${game.usedSlots(items)}/${cap}</button>`).join('')}</div>
    <div class="fp-strip"><span>Carried</span>${coin(game.gold)}<span>Banked</span>${coin(game.bankGold)}</div>
    <div class="fp-money"><input type="number" id="fp-amount" aria-label="Gold amount" inputmode="numeric" min="1" max="${balance}" value="${balance?1:0}">
      <button class="fp-act" data-action="${banking}Gold" ${balance?'':'disabled'}>${verb} gold</button>
      <button class="fp-act" data-action="goldAll" ${balance?'':'disabled'}>All</button></div>
    <div class="fp-receipt fp-quantity"><span role="status">${receipt||(list.length||balance?verb+' by clicking an item.':into?'Your inventory is empty.':'Your bank is empty.')}</span>
      <div class="fp-tabs" role="group" aria-label="Quantity per item">
        <button data-action="quantity" data-value="auto" aria-pressed="${quantity==='auto'}">Auto</button>
        <button data-action="quantity" data-value="one" aria-pressed="${quantity==='one'}">1</button>
        <button data-action="quantity" data-value="all" aria-pressed="${quantity==='all'}">All</button>
      </div>
    </div>
    ${masteryBook&&game.atBank?'<button class="fp-act fp-wide" data-action="pvpRegistrar">PvP registrar</button>':''}
    ${itemGrid(list,into?PACK_SIZE:50,banking)}
    ${into&&list.length?`<button class="fp-act fp-wide" data-action="depositAll">Deposit all except gold · ${groups(list).length} slots</button><small class="fp-note">Worn gear and gold stay with you.</small>`:''}`
  }

  function skillBar(key){
    const p=skillProgress(game.skillXP?.[key]),max=p.level>=MAX_LEVEL
    const pct=max?100:100*p.into/p.needed
    const value=Number(p.into.toFixed(2)).toLocaleString()
    return `<div class="fp-bar skill-xp" role="progressbar" aria-label="${SKILLS[key]} XP" aria-valuenow="${Math.floor(pct)}"><i style="width:${pct}%"></i></div><small>${max?'Training complete':value+' / '+p.needed.toLocaleString()+' XP'}${boostPoints(game.hero,key)?' · Tonic +'+boostPoints(game.hero,key):''}</small>`
  }
  let castNumber=0
  const masteryBook=docked?createMasteryBook(game,(id,targetId)=>{
    const result=game.useMastery(id,targetId,Date.now()+'-'+(++castNumber))
    if(result===false&&!game.online)game.log('Mastery unavailable. Check target, style, range and recovery.')
  },(id,targetId)=>game.useSpecialist(id,targetId,Date.now()+'-'+(++castNumber))):null
  const traps=docked?trapControls(game):null
  const guideBook=docked?createSkillGuide(game,effects):null
  let allocating=false,skillsOffset=0
  function showPoints(open){
    if(open)skillsOffset=body.scrollTop
    allocating=open
    previous=''
    update()
    body.scrollTop=open?0:skillsOffset
    body.querySelector(open?'[data-action=allSkills]':'[data-action=pvpPoints]')?.focus({preventScroll:true})
  }
  function skills(){
    const xp=progress(game.xp),grant=earnedPoints(xp.next,game.pvpResetVersion)-earnedPoints(game.xp,game.pvpResetVersion)
    if(!allocating){
      const tools=`<button class="skill-tool" data-action="pvpPoints" title="Allocate PvP points" aria-label="Allocate PvP points, ${game.points} available">
        ${controlArt('masteries')||emblem('xp',icon)}<b>${game.points}</b><span>PvP points</span></button>
        <button class="skill-tool" data-action="fieldTraps" title="Place or disarm traps" aria-label="Field traps">
          <svg viewBox="0 0 48 48" aria-hidden="true" stroke="#281a17" stroke-width="2" stroke-linejoin="round">
            <path fill="#91552d" d="M3 31 21 22 45 28 44 35 25 43 3 37Z"/>
            <path fill="#e6a64e" d="M3 31 22 20 45 28 25 37Z"/>
            <ellipse cx="24" cy="28" rx="8" ry="5" fill="#bc7041"/>
            <path fill="#9cb1c6" d="M7 29Q1 18 9 10L8 16 15 13 13 20 19 20 15 25 20 28 14 32Z"/>
            <path fill="#c8d6de" d="M34 30Q45 24 40 6L37 14 31 10 33 17 26 16 30 22 25 25Z"/>
            <path stroke="#fff3b4" fill="none" d="m8 18 5-2m20 3-4 0m-14 12 10 3 10-4"/>
          </svg><span>Field traps</span>
        </button>`
      return `<div class="rankline"><span>Combat <b>${game.hero.level}</b></span>
          <span>PvP rank <b>${xp.level}</b></span>${game.rested>0?'<span title="Rested · '+game.rested.toFixed(2)+' levels left">+50% XP</span>':''}</div>${skillGrid(game,tools)}`
    }
    return `<div class="rank-head"><button class="fp-act" data-action="allSkills">‹ Skills</button><strong>Allocate PvP points</strong></div>
    <div class="fp-strip"><span>Combat ${game.hero.level} · PvP rank ${xp.level} · ${game.xp.toLocaleString()} XP</span><span>${game.points} skill point${game.points===1?'':'s'}</span></div>
    <div class="fp-bar"><i style="width:${100*xp.into/xp.needed}%"></i></div>
    <p class="fp-note">${xp.maxed?'Maximum PvP rank reached':xp.remaining.toLocaleString()+' PvP XP to rank '+(xp.level+1)+' · +'+grant+' skill point'+(grant===1?'':'s')}</p>
    ${game.rested>0?'<p class="fp-note">Rested · +50% skill XP · '+game.rested.toFixed(2)+' levels left</p>':''}
    <div class="growth point-spend">
    <p class="fp-note">XP per damage · ${trainingText(game.hero.style,game.hero.stance)}<br>Trained level + PvP bonus. Only trained levels count toward combat level. PvP points count in full for combat, equipment and masteries.</p>
    ${Object.entries(SKILLS).map(([key,name])=>`<div class="fp-row">${emblem(key,icon)}<div><strong>${name} <em>${game.skillLabel(key)}</em></strong><small>${effects[key]}</small>${skillBar(key)}</div>
    <button class="fp-act" aria-label="Train ${name} for one point" title="Add +1 PvP bonus without raising combat level" data-action="train" data-value="${key}" ${canAllocate(game,key)?'':'disabled'}>${canAllocate(game,key)?'+1':'—'}</button></div>`).join('')}</div>
    <button class="fp-act fp-wide mastery-open" data-action="masteryBook">Masteries &amp; loadout</button>`
  }


  let shopMode='buy',category='All'
  function tickMarket(){
    for(const timer of body.querySelectorAll('[data-restock]')){
      const time=Math.max(0,Math.ceil((Number(timer.dataset.restock)-Date.now())/1000))+'s'
      if(timer.textContent!==time)timer.textContent=time
    }
  }
  function shop(){
    const resale=shopMode==='buyResale'
    const modes={buy:'Browse',buyResale:'Resale'}
    const town=game.townShop
    const walk=town?`<select id="fp-walk-shop" class="fp-act" aria-label="Walk to another shop"><option value="">Walk to…</option>${game.townMerchants.filter(a=>a!==town).map(a=>`<option value="${a.id}">${a.shopLabel}</option>`).join('')}</select>`:''
    const groups={tool:'Tools',raw:'Materials',ammo:'Ammo',weapon:'Weapons',helm:'Helms',armor:'Body',shield:'Shields',boots:'Other',legs:'Legs',gloves:'Other',cape:'Capes',necklace:'Jewelry',ring:'Jewelry',food:'Food',potion:'Potions'}
    if(town?.shopLabel==='Magic'){groups.ammo='Runes';groups.weapon='Staves'}
    if(town?.shopLabel==='Ranged')groups.weapon='Bows'
    const filter=id=>town?(ITEMS[id].trapMaterial?'Traps':
      (town.shopLabel==='Weapons'?ITEMS[id].type:groups[ITEMS[id].slot])||'Other'):
      ITEMS[id].slot==='weapon'?ITEMS[id].style:
      ITEMS[id].trapMaterial||['ammo','food','potion','tool'].includes(ITEMS[id].slot)?'Supplies':'Armor'
    const categories=town?['All',...new Set(game.shopItems.map(filter))]:['All','melee','ranged','magic','Armor','Supplies']
    const ids=game.shopItems.filter(id=>(category==='All'||filter(id)===category)&&(!resale||game.market?.[id]?.qty))
    const hint=resale?'Shared stock · Pay 75%, rounded up. Each item loses one unit per minute.':
      'Click an inventory item to sell it for 25% of list price.'
    const canEquip=purchase&&game.meetsRequirement(purchase)&&ITEMS[purchase].requirement&&!ITEMS[purchase].stackable&&game.bag.includes(purchase)
    return `<div class="fp-shop-top"><div class="fp-strip"><span>Sell at 25%</span>
    <div class="fp-tabs fp-sale-qty" role="group" aria-label="Sale quantity">
      <button data-action="saleQty" data-value="auto" aria-pressed="${quantity==='auto'}" title="Smallest amount worth at least one gold">Min</button>
      <button data-action="saleQty" data-value="all" aria-pressed="${quantity==='all'}" title="Sell all matching items and keep any unpaid remainder">All</button>
    </div>${coin(game.gold)}</div>
    ${game.kitClaimed===false&&game.area==='wild'&&game.inTown?`<button class="fp-act fp-kit" data-action="kit">${icon('bag')}<span>Starter kit<small>Weapons, armor, shield, ${game.starterAxe?'':'hatchet, '}food, 20 arrows and 16 runes · Once per character</small></span></button>`:''}
    <div class="fp-shop-nav">
      <div class="fp-tabs">${Object.entries(modes).map(([id,name])=>`<button data-action="shopMode" data-value="${id}" aria-pressed="${shopMode===id}">${name}</button>`).join('')}${walk}</div>
      <div class="fp-tabs fp-categories" style="grid-template-columns:repeat(${categories.length},minmax(0,1fr))">${categories.map(c=>`<button data-action="category" data-value="${c}" aria-pressed="${category===c}">${c}</button>`).join('')}</div>
    </div>
    <div class="fp-receipt" aria-live="polite">${receipt||hint}
      ${canEquip?'<button class="fp-act" data-action="equip">Equip</button>':''}</div></div>
    <div class="fp-stock" role="region" tabindex="0" aria-label="Shop items">
    ${ids.map(id=>{
      const i=ITEMS[id],owned=count(game.bag,id),row=game.market?.[id]
      const max=resale?Math.min(row.qty,10):10
      const label=resale?`×${row.qty} left · −1 in <b data-restock="${row.nextAt}"></b>`:
        (!i.requirement?i.desc:(i.type||i.slot)+(i.weight?' · '+i.weight+' kg':''))+(owned?' · ×'+owned:'')
      const full=game.usedSlots(game.bag)>=PACK_SIZE&&!(owned&&i.stackable)
      const amounts=i.stackable&&max>1?[1,max]:[1]
      return `<div class="fp-row fp-transfer" data-item="${id}">${inspect(id,skillLabel(id)+label)}
        ${amounts.map(q=>{
          const price=tradePrice(shopMode,id,q),verb='Buy'
          const blocked=game.gold<price||(full&&(game.gold!==price||game.usedSlots(game.bag)>PACK_SIZE))
          return `<button class="fp-act" data-action="${shopMode}" data-value="${id}" data-qty="${q}" aria-label="${verb} ${q} ${i.name} for ${price} gold" ${blocked?'disabled':''}>${i.stackable||amounts.length>1?'×'+q:verb} ${coin(price)}</button>`
        }).join('')}</div>`
    }).join('')||'<p>No items in this selection.</p>'}</div>`
  }
  const hint=document.createElement('aside')
  hint.className='field-hint'
  hint.hidden=true
  hint.setAttribute('role','tooltip')
  document.body.append(hint)
  function showHint(e){
    const btn=e.target.closest('[data-hint]')
    if(!btn||e.pointerType==='touch')return
    const r=btn.getBoundingClientRect()
    hint.replaceChildren()
    for(const part of btn.dataset.hint.split(' · ').filter(Boolean)){
      const line=document.createElement('div')
      line.textContent=part
      if(part==='Have / Need'){
        hint.append(line)
        const s=SPELLS[btn.dataset.spell||btn.dataset.cast]||Object.values(SPELLS).find(v=>v.name===btn.dataset.hintSpell)
        if(!s)continue
        for(const {id,name,have,need} of runeStatus(game,s).rows){
          const row=document.createElement('div')
          row.className='rune-count'+(have<need?' rune-short':'')
          row.setAttribute('aria-label',name+' '+have+' of '+need)
          row.innerHTML=itemImage(ITEMS[id])
          row.append(have+' / '+need+(have<need?'  (short '+(need-have)+')':''))
          hint.append(row)
        }
        break
      }
      hint.append(line)
    }
    hint.hidden=false
    const x=r.left-hint.offsetWidth-9
    hint.style.left=Math.max(5,x>=5?x:Math.min(innerWidth-hint.offsetWidth-5,r.right+9))+'px'
    hint.style.top=Math.max(5,Math.min(innerHeight-hint.offsetHeight-5,r.top+(x<5?-hint.offsetHeight-5:0)))+'px'
  }
  for(const event of ['pointerover','focusin'])body.addEventListener(event,showHint)
  for(const event of ['pointerout','focusout','pointerdown'])body.addEventListener(event,()=>{hint.hidden=true})
  if(docked){
    const bar=document.getElementById('belt')
    for(const event of ['pointerover','focusin'])bar.addEventListener(event,showHint)
    for(const event of ['pointerout','focusout','pointerdown'])bar.addEventListener(event,()=>{hint.hidden=true})
  }
  new MutationObserver(()=>{hint.hidden=true}).observe(body,{childList:true})
  let grimoire
  function spells(){grimoire??=spellLayout(game);return grimoire.render()}
  function loot(pile){
    if(pile?.fireKeyDrop)return '<h3>Fire Gate Key</h3><p>Only one key dropped. The first eligible player to reach it and pick it up keeps it permanently.</p><span class="fp-timer"></span><button class="fp-act fp-wide" data-action="takeAll">Pick up and bind</button>'
    if(!pile||(!pile.gold&&!pile.items.length))return '<p>No spoils remain. This pack was emptied or expired.</p>'
    return `<div class="fp-strip"><span class="fp-timer"></span><span>Pack · ${game.usedSlots(game.bag)}/35</span></div>
    <button class="fp-act fp-wide" data-action="takeAll">Take all that fits</button>
    <p class="fp-note">Right-click for all. Extra items stay on the ground.</p>
    ${pile.gold?`<div class="fp-row">${icon('gold')}<div>Gold <em>×${pile.gold}</em><small>Collected automatically when nearby.</small></div></div>`:''}
    ${groups(pile.items,true).map(({id,n,qty})=>`<div class="fp-row fp-transfer" data-item="${id}">
      ${inspect(id,(id===pile.gear?'<em class="rare-drop">'+pile.rarity+'</em> · ':'')+`×${qty} · ${itemUseHtml(id)}`)}
      <button class="fp-act" data-action="take" data-value="${n}" data-qty="${ITEMS[id].stackable||id==='food'?qty:1}">${ITEMS[id].stackable||id==='food'?'Take ×'+qty:'Take 1'}</button></div>`).join('')}`
  }

  const canTravel=()=>(game.privateMap===true||typeof game.ownerMobility==='boolean')&&!game.ownerReview?.active
  let travelBar=null
  function updateTravel(){
    if(game.aimingOrb){
      if(!travelBar?.classList.contains('orb-target')){
        travelBar?.remove()
        travelBar=document.createElement('div')
        travelBar.className='fp-travel orb-target'
        travelBar.innerHTML='<strong>Skywatch</strong><select aria-label="Strike mode"><option value="aid">Aid · monsters only</option><option value="pvp">PvP · hostile strike</option></select><label>X <input type="number" step="0.1" min="-425" max="425" style="width:6em"></label><label>Z <input type="number" step="0.1" min="-1520" max="-0.1" style="width:6em"></label><button type="button">Fire</button><small role="status">Select a Wilderness target</small>'
        const [x,z]=travelBar.querySelectorAll('input')
        if(game.skyMark){x.value=game.skyMark.x.toFixed(1);z.value=game.skyMark.z.toFixed(1)}
        travelBar.querySelector('button').onclick=e=>{
          e.stopPropagation()
          const a=x.valueAsNumber,b=z.valueAsNumber
          if(!Number.isFinite(a)||!Number.isFinite(b)||Math.abs(a)>425||b>=0||b< -1520){
            travelBar.querySelector('small').textContent='Check Wilderness coordinates.';return
          }
          if(game.skyCooldown>0)return
          game.waitSkyShot=performance.now()+3000
          game.fireSkyOrb(a,b,travelBar.querySelector('select').value==='aid')
          close()
        }
        body.querySelector('.map-tools').append(travelBar)
      }
      const status=travelBar.querySelector('small')
      if(game.skyCooldown>0)status.textContent='Ready in '+Math.ceil(game.skyCooldown)+' s'
      else if(status.textContent.startsWith('Ready in'))status.textContent='Select a Wilderness target'
      return
    }
    if(!canTravel()){
      travelBar?.remove()
      travelBar=null
      return
    }
    if(travelBar)return
    travelBar=document.createElement('div')
    travelBar.className='fp-travel'
    travelBar.innerHTML='<button type="button" aria-pressed="true">Private teleport</button><label><input type="checkbox"> Ground only</label><small role="status"></small>'
    const toggle=travelBar.querySelector('button'),ground=travelBar.querySelector('input')
    const status=travelBar.querySelector('small')
    function describe(){
      status.textContent=ground.disabled?'Click the map to walk.':isMineX(game.hero.x)?'Click open ground in any of the four mines.':game.run?'Click open ground on this dungeon floor.':ground.checked?'Click to teleport at ground level.':'Click to teleport. Hold Shift for ground under bridges.'
    }
    toggle.onclick=event=>{
      event.stopPropagation()
      ground.disabled=!ground.disabled
      toggle.setAttribute('aria-pressed',String(!ground.disabled))
      describe()
    }
    const atlasButton=document.createElement('button')
    atlasButton.type='button';atlasButton.textContent='3D atlas';atlasButton.onclick=openAtlas
    if(typeof game.ownerMobility==='boolean')travelBar.insertBefore(atlasButton,status)
    ground.onchange=describe
    describe()
    if(game.mapTravelMessage)status.textContent=game.mapTravelMessage
    body.querySelector('.map-tools').append(travelBar)
  }

  function update(){
    refreshRisk()
    if(!current)return
    if(docked)refreshReadout()
    if(current==='bank'&&!game.atBank||current==='shop'&&!game.atShop||current==='forge'&&!forge.active())return close()
    if(current==='map'){
      if(!mapCanvas){
        body.innerHTML='<canvas width="1080" height="1080" aria-label="World map. Drag to pan. Scroll or pinch to zoom."></canvas><div class="map-tools"><div class="fp-map-tip"></div><small class="map-help">Drag to pan · Scroll or pinch to zoom<span>Click the map to walk</span></small></div>'
        mapCanvas=body.querySelector('canvas')
        lastDraw=-1000
      }
      const now=performance.now()
      updateTravel()
      if(now-lastDraw>80){drawMap(mapCanvas,game,view,true);lastDraw=now}
      return
    }
    const pile=current==='loot'?game.visibleLoot.find(p=>p.id===lootId):null
    const foe=current==='equipment'?game.opponent:null
    const report=current==='equipment'?[foe?.id,foe?.name,game.combatStats(foe)]:null
    const stamp=current+!!game.fireKey+!!game.testUnlock+Object.keys(game.hero.boosts||{}).map(k=>k+boostPoints(game.hero,k)).join()+JSON.stringify(docked?[!!game.hero.skull,game.hero.quiver,game.hero.autocast,report,game.social?.trade?.status==='open'?game.social.trade.mine:null,game.gold,game.xp,current==='skills'&&game.points,game.levels,current==='skills'&&game.skillXP,game.hero.stance,game.hero.style,game.bag,game.equipped,game.spell]:[report,game.gold,game.xp,game.levels,game.bag,game.equipped,!!game.hero.skull,current==='bank'&&[game.stash,banking,game.bankGold],game.kitClaimed,receipt,game.spell,pile?.items,pile?.gold,pile?.rarity,current==='shop'&&[shopMode,category,game.market]])
    guideBook?.update()
    masteryBook?.update()
    traps?.update()
    const state=stamp+(current==='forge'?forge.stamp():'')+(current==='death'?JSON.stringify([game.canRequestRevival,game.hero.reviveConsent]):'')+(current==='prayer'?prayerBook(game).stamp():'')+(current==='spells'?JSON.stringify([game.iceMember,game.testRunes]):'')+(current==='skills'?skillStamp(game):'')+(current==='inventory'?[game.packOwner,saleQuantity(),bagTool,game.selectedFood,game.fishing?.active,game.mining?.active,game.woodland?.axe,!!game.woodland?.active,game.starterAxe].join():current==='shop'?quantity:'')
    if(previous===state){if(pile)tickLoot(pile);if(current==='shop'&&shopMode==='buyResale')tickMarket();return}
    hideStats()
    previous=state
    const scroll=(body.querySelector('.fp-stock,.prayer-grid')||body).scrollTop
    const editingGold=current==='bank'&&document.activeElement?.id==='fp-amount'
    if(docked)head.querySelector('.dock-count').textContent=({
      inventory:(saleQuantity()?'Sell · ':'')+game.usedSlots(game.bag)+' / 35',equipment:(Object.keys(game.equipped).length+Number(!!game.hero.quiver))+' / 9',spells:'Magic '+game.levels.magic,prayer:'Lv '+game.levels.prayer,skills:game.points+(game.points===1?' pt':' pts')
    })[current]
    const expanded=body.querySelector('.growth[open]')?.className
    body.innerHTML=(current==='forge'?forge.render():current==='loot'?loot(pile):current==='prayer'?prayerBook(game).render():current==='spells'?spells():current==='bank'?bank():current==='inventory'?inventory():current==='equipment'?equipment():current==='skills'?skills():current==='shop'?shop():current==='guide'?saveTools()+controls:
      game.underground?.mode?`<p>Your inventory, equipment and gold are in a private tombstone. Allow a party revival to restore all original slots. Releasing sends you to town.</p><p>After 10 minutes, your original teammates can recover transferable items for one minute. Remaining items expire at 11 minutes.</p>
      <button class="fp-act" data-action="requestRevival">${game.hero.reviveConsent?'Cancel party revival':'Allow party revival'}</button>
      <button class="fp-act" data-action="respawn">Release to town</button>`:
      `<p>You kept your modified gear. ${game.hero.skull?'Your skull put all other gear at risk.':'You kept up to three of your most valuable ordinary items.'} All carried gold dropped. Your bank and trained skills are safe.</p><p>${game.hero.deathPenalty?'Lost '+game.hero.deathPenalty.loss+' PvP XP ('+game.hero.deathPenalty.multiplier+'×) · '+game.hero.deathPenalty.lostPoints+' points lost.':''}</p><p>After 30 seconds, surviving drops become public. They disappear one minute after death.</p>
      ${game.canRequestRevival?`<button class="fp-act" data-action="requestRevival" aria-pressed="${!!game.hero.reviveConsent}">${game.hero.reviveConsent?'Cancel party revival':'Allow party revival'}</button>`:''}
      <button class="fp-act" data-action="respawn">Respawn in town</button>`)
    if(expanded){const drawer=body.querySelector('.'+expanded);if(drawer)drawer.open=true}
    if(current==='inventory')arrangeBag()
    if(current==='bank'&&bankAmount!==null){
      const input=body.querySelector('#fp-amount')
      input.value=bankAmount
      if(editingGold)input.focus({preventScroll:true})
    }
    const scrollArea=body.querySelector('.fp-stock,.prayer-grid')||body
    scrollArea.scrollTop=scroll
    if(pile)tickLoot(pile)
    if(current==='shop')tickMarket()
  }
  function tickLoot(pile){
    const timer=body.querySelector('.fp-timer')
    if(!timer)return
    const message=Math.ceil(pile.ttl)+'s left · '+(pile.fireKeyDrop?'Icefall party only':pile.ttl>30?'Private':'Public')
    if(timer.textContent!==message)timer.textContent=message
  }
  const dropMenu=document.createElement('div')
  dropMenu.popover='auto'
  dropMenu.style.cssText='position:fixed;inset:auto;margin:0;padding:8px;background:#19212e;color:#ffdda2;border:1px solid #a68a59;border-radius:7px;font:14px system-ui'
  document.body.append(dropMenu)
  function showDropMenu(id,x,y){
    const count=id==='gold'?game.gold:game.bag.filter(item=>item===id).length
    if(!count||game.social?.trade?.status==='open'||game.inDuel()||game.hero.hp<=0)return
    hideStats()
    dropMenu.replaceChildren(id==='gold'?'Gold':ITEMS[id].name)
    for(const n of count>1?[1,count]:[1]){
      const button=document.createElement('button')
      button.type='button'
      button.textContent=n===1?'Drop':'Drop all ('+n+')'
      button.style.cssText='display:block;width:100%;margin-top:5px;padding:8px;background:#344056;color:white;border:0;border-radius:4px;cursor:pointer'
      button.onclick=()=>{
        dropMenu.hidePopover()
        if(current==='inventory')game.drop(id,n)
      }
      dropMenu.append(button)
    }
    dropMenu.showPopover()
    dropMenu.style.left=Math.max(0,Math.min(x,innerWidth-dropMenu.offsetWidth-5))+'px'
    dropMenu.style.top=Math.max(0,Math.min(y,innerHeight-dropMenu.offsetHeight-5))+'px'
    dropMenu.querySelector('button').focus()
  }
  layer.addEventListener('contextmenu',e=>{
    const worn=e.target.closest('.gear-piece[data-item]')
    if(worn&&current==='equipment'){e.preventDefault();e.stopPropagation();return showStats(worn.dataset.item,true)}
    const cell=e.target.closest('.fp-cell[data-item]')
    if(current==='inventory'&&cell&&body.contains(cell)){
      e.preventDefault()
      e.stopPropagation()
      return showDropMenu(cell.dataset.item,e.clientX,e.clientY)
    }
    if(current!=='loot')return
    e.preventDefault();e.stopPropagation()
    if(body.contains(e.target))game.takeAll(lootId)
  })
  for(const event of ['pointerdown','pointerup','mousedown','mouseup']){
    layer.addEventListener(event,e=>{if(current==='loot')e.stopPropagation()})
  }
  layer.addEventListener('click',e=>{
    if(current==='loot')e.stopPropagation()
    if(pinned&&innerWidth<800&&!tip.contains(e.target))return hideStats()
    if(e.target===layer)return close()
    if(mapCanvas&&e.target===mapCanvas){
      if(game.aimingOrb){
        const point=travelPoint(mapCanvas,e.clientX,e.clientY)
        if(!point||point.z>=0){travelBar.querySelector('small').textContent='Choose open Wilderness.';return}
        if(game.skyCooldown>0)return
        game.waitSkyShot=performance.now()+3000
        game.fireSkyOrb(point.x,point.z,travelBar.querySelector('select').value==='aid')
        close();return
      }
      if(canTravel()&&travelBar?.querySelector('button').getAttribute('aria-pressed')==='true'){
        const point=travelPoint(mapCanvas,e.clientX,e.clientY)
        const status=travelBar.querySelector('small')
        if(!point){status.textContent='Choose a point inside the map boundary.';return}
        const upper=!e.shiftKey&&!travelBar.querySelector('input').checked
        if(game.socialAction('ownerMap',point.x,point.z,upper))close()
        else status.textContent=game.mapTravelMessage||'Could not send the travel request. Try again.'
        return
      }
      const point=mapPoint(mapCanvas,e.clientX,e.clientY,game,view,true)
      if(point){close();game.walk(point.x,point.z)}
      return
    }
    const button=e.target.closest('button')
    if(!button)return hideStats()
    const {action,value}=button.dataset
    switch(action){
      case 'backup':{
        const link=document.createElement('a')
        link.download='Riftmarch-'+new Date().toISOString().slice(0,10)+'.json'
        link.href=URL.createObjectURL(new Blob([JSON.stringify(game.character())],{type:'application/json'}))
        link.click()
        setTimeout(()=>URL.revokeObjectURL(link.href),30000)
        return
      }
      case 'restore':return body.querySelector('#fp-load').click()
      case 'legacy':return restoreProfile(game.legacy)
      case 'forge-tab':case 'forge-metal':case 'forge-make':{
        if(current!=='forge'||button.disabled)return
        const reset=forge.act(action,value)
        previous=''
        update()
        if(reset)body.scrollTop=0
        return
      }
      case 'close':return close()
      case 'fold':return onFold()
      case 'dismiss':return hideStats()
      case 'takeAll':game.takeAll(lootId);break
      case 'stats':return showStats(value,true)
      case 'take':game.take(lootId,Number(value),Number(button.dataset.qty||1));break
      case 'spell':game.setSpell(value);break
      case 'pray':prayerBook(game).action(value);previous='';update();return
      case 'book':grimoire.action(button.dataset.op,value);previous='';update();return

      case 'inventory':case 'spells':case 'skills':return open(action)
      case 'use':{
        if(saleQuantity())break
        if(game.bag[Number(value)]==='toolBox'){openToolBox(e);return}
        if(bagTool){
          const tool=bagTool
          const id=button.closest('[data-item]')?.dataset.item
          bagTool=null;game.selectedFood=null
          if(!/^logs(?:5|15|30|50|75)?$/.test(id)||game.bag[Number(value)]!==id)game.log('Use the '+(tool==='knife'?'knife':'tinderbox')+' on a log in your bag.')
          else if(tool==='knife')fletchMenu(e,id)
          else game.woodcraft('light',id)
        }else{
          const id=button.closest('[data-item]')?.dataset.item
          if(game.bag[Number(value)]!==id)break
          if(ITEMS[id]?.cookLevel)game.selectedFood=game.selectedFood===id?null:id
          else {game.selectedFood=null;game.use(Number(value))}
        }
        break
      }
      case 'offhand':if(!saleQuantity())game.equipOffhand(Number(value));break
      case 'unequip':game.unequip(value);break
      case 'stance':game.setStance(value);break
      case 'travelRisk':return openRisk()
      case 'gearModifiers':return openModifiers()
      case 'shieldAction':game.shieldAction();break
      case 'pvpRegistrar':return masteryBook?.reset()
      case 'pvpPoints':return showPoints(true)
      case 'allSkills':return showPoints(false)
      case 'fieldTraps':return traps?.open()
      case 'masteryBook':return masteryBook?.open()
      case 'skillBook':return guideBook?.open(value)
      case 'train':game.train(value);break
      case 'kit':{
        const claimed=game.claimKit()
        receipt=game.online?'':claimed?'Starter kit claimed. Blade, armor and shield equipped.':'Make room in your pack first.'
        break
      }
      case 'goldStack':case 'depositGold':case 'withdrawGold':case 'goldAll':{
        if(!game.atBank)return close()
        const into=banking==='deposit', max=into?game.gold:game.bankGold
        const amount=action==='goldStack'?(quantity==='one'?1:max):action==='goldAll'?max:body.querySelector('#fp-amount').valueAsNumber
        if(!Number.isSafeInteger(amount)||amount<1||amount>max){receipt='Enter a whole amount from 1 to '+max+'.';break}
        if(game[banking+'Gold'](amount)===false){receipt='Make room for gold first.';break}
        bankAmount=null
        receipt=(into?'Deposited ':'Withdrew ')+amount+' gold.'
        break
      }
      case 'cancelCook':game.selectedFood=null;break
      case 'tinder':case 'knife':game.selectedFood=null;bagTool=bagTool===action?null:action;break
      case 'stopSkill':if(game.fishing?.active)game.fish('stop');else game.mine('stop','');break
      case 'stopCut':game.woodcraft('stop','');break
      case 'quantity':quantity=value;receipt=value==='auto'?'All food and stacks, one gear piece.':value==='all'?'Move all of the selected item.':'Move one item at a time.';previous='';break
      case 'banktab':banking=value;bankAmount=null;quantity='auto';receipt='';body.scrollTop=0;break
      case 'depositAll':{
        const count=game.bag.length
        if(game.atBank&&game.depositAll())receipt='Deposited '+count+' items.'
        break
      }
      case 'deposit':case 'withdraw':{
        if(!game.atBank)return close()
        const into=action==='deposit',list=into?game.bag:game.stash
        let count=button.dataset.all?list.filter(id=>id===value).length:1
        if(button.dataset.all&&!ITEMS[value].stackable){
          count=Math.min(count,(into?50:PACK_SIZE)-game.usedSlots(into?game.stash:game.bag))
          if(!count){receipt=into?'Bank full.':'Inventory full.';break}
        }
        if(game[action](value,count))receipt=(into?'Deposited ':'Withdrew ')+count+' × '+ITEMS[value].name+'.'
        else receipt=into?'Not enough bank space.':'Not enough inventory space.'
        break
      }
      case 'saleQty':quantity=value;receipt='';break
      case 'shopMode':
      case 'category':
        if(action==='shopMode'){shopMode=value;category='All'}
        else category=value
        receipt=purchase=''
        body.querySelector('.fp-stock').scrollTop=0
        break
      case 'sell':{
        const mode=saleQuantity()
        if(!mode||current!=='inventory')return
        const {qty}=saleTerms(value,mode)
        if(qty&&qty===Number(button.dataset.qty))game.sell(value,qty)
        break
      }
      case 'buyResale':
      case 'buy':{
        const before=game.gold
        const qty=Number(button.dataset.qty)
        game[action](value,qty)
        if(game.online){purchase=value;receipt='';break}
        if(game.gold<before){purchase=value;receipt='Bought '+qty+' × '+ITEMS[value].name+' · '+count(game.bag,value)+' owned'}
        break
      }
      case 'equip':game.use(game.bag.indexOf(purchase));break
      case 'requestRevival':
        if(game.canRequestRevival&&game.requestRevival()!==false){
          button.disabled=true
          setTimeout(()=>{button.disabled=false},1500)
        }
        return
      case 'respawn':game.respawn();if(!game.online)close();return
      case 'reset':if(window.confirm('Erase your saved items, gold, skills and kills?')){game.reset();close()}break
    }
    update()
  })
  return {open,close,update,openMasteries:()=>masteryBook?.open(),updateMasteries:()=>masteryBook?.update(),dismiss:hideStats,get current(){return current},
    get saleQuantity(){return current==='shop'&&game.atShop&&game.social?.trade?.status!=='open'?quantity:''}}
}



