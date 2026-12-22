import {combatDistance,shotClear} from './combat-grid.js'
import {emblem} from './field-emblems.js'
import {icon} from './icons.js'
import {effectTiming,specialistPagePreview,specialistReadiness} from './specialist-pages.js'
import {ITEMS,SKILLS} from './game.js'
import {defaultMasteryLoadout} from './mastery-passives.js'
import {MASTERIES,masteryEligible,masteryScale} from './mastery.js'
import {healingIds,reachable} from './mastery-healing.js'
import {supportIds} from './mastery-support.js'
import {MAX_MANA} from './mana.js'

// Prior abilities can require points in a different branch. Count each point once.
const byId=new Map(MASTERIES.map(row=>[row.id,row]))
function missingPoints(row,spent){
  const goals=new Map()
  for(let step=row;step;step=byId.get(step.prior)){
    for(const [key,min] of step.requirements)goals.set(key,Math.max(min,goals.get(key)||0))
  }
  const gaps=[]
  for(const [key,min] of goals){
    const gap=min-(spent[key]||0)
    if(gap>0)gaps.push('+'+gap+' '+(SKILLS[key]||key))
  }
  return gaps.length?'Allocate '+gaps.join(', '):'Check PvP build'
}

const styles={hit:'melee',shot:'ranged',spell:'magic'}
const limits={active:6,passive:3,ultimate:1}
const alternate={Vanish:'AS03',AS03:'Vanish',DP01:'DP01M',DP01M:'DP01',DP03:'DP03M',DP03M:'DP03'}
const targetedAid=new Set('P03 P07 SP03 HP03 THMP PM01 PM03 PM04 P01 DH03 HP01 HP04 TAHP TDRP DP01M DP03M'.split(' '))
const selfAid=new Set(['P03','P07','SP03','HP03','DP01M','DP03M','PM01','PM04'])

const groupAid=new Set('P10 PM06 P06 P13 DH04 DH06 HP06 TSDP TDHP'.split(' '))
const autoAid=new Set(['THRP','RP03'])

function attackReason(game,target){
  if(!target)return 'Select an opponent'
  if(target===game.hero||game.sameParty(game.hero.id,target.id))return 'Friendly fire blocked. Select an opponent.'
  if(target.hp<=0||!game.canFight(target))return 'Choose a valid opponent'
  return ''
}

function createRegistrar(game,onReset){
  const dialog=document.createElement('dialog')
  dialog.className='mastery-book registrar'
  dialog.setAttribute('aria-label','Castle registrar')
  dialog.innerHTML=`<header><h2>Castle registrar</h2><button>Cancel</button></header>
    <section><p role="status"></p><div></div>
    <label hidden><input type="checkbox"> I understand this reset is permanent.</label>
    <button hidden></button></section>`
  document.body.append(dialog)
  const [close,next]=dialog.querySelectorAll('button')
  const status=dialog.querySelector('p'),details=dialog.querySelector('div')
  const consent=dialog.querySelector('label'),check=dialog.querySelector('input')
  let session=0
  close.onclick=()=>dialog.close()
  check.onchange=()=>{next.disabled=!check.checked}
  function line(title,value){
    const p=document.createElement('p'),b=document.createElement('b')
    b.textContent=title+' · '
    p.append(b,String(value))
    details.append(p)
  }
  async function request(step,token){
    const current=++session
    next.hidden=consent.hidden=true
    next.disabled=true
    check.checked=false
    close.textContent=step===2?'Close':'Cancel'
    status.textContent='Waiting for the castle registrar…'
    details.replaceChildren()
    close.focus()
    const reply=await (step?game.performReset(token):game.resetPreview())
    if(reply.reset)onReset()
    if(current!==session||!dialog.open){
      if(step===2)game.log(reply.reset?'PvP reset complete.':reply.reason||'Check your PvP record.')
      return
    }
    if(!reply.ok||reply.reset||!reply.token||reply.confirm!==(step===1)){
      status.textContent=reply.reset?'PvP reset complete. Your trained skills remain.':reply.reason||'Request a new preview.'
      close.textContent='Close'
      return
    }
    status.textContent=step?'Final confirmation · This reset is permanent.':'Review the changes. Your trained skills and items remain.'
    line('PvP experience',reply.xp.toLocaleString()+' → 0')
    line('Current rank',reply.rank)
    line('Points removed',reply.allocated+' allocated and '+reply.points+' unspent')
    line('Health after reset',reply.hp+' / '+reply.maxHp)
    line('Skills',reply.levels.map(r=>r.skill+' '+r.before+' → '+r.after).join(' · '))
    line('Items that will lock',reply.items.map(r=>r.count+' × '+r.name).join(', ')||'None')
    line('Spells that will lock',reply.pages.map(r=>r.name).join(', ')||'None')
    line('Masteries removed',reply.loadout.map(id=>MASTERIES.find(r=>r.id===id)?.working_name||id).join(', ')||'None')
    line('Review expires',new Date(reply.expiresAt).toLocaleTimeString())
    consent.hidden=!step
    next.hidden=false
    next.disabled=!!step
    next.textContent=step?'Reset PvP to zero':'Confirm changes and continue'
    next.onclick=()=>{if(!next.disabled)request(step+1,reply.token)}
    dialog.querySelector('section').scrollTop=0
  }
  return ()=>{
    if(dialog.open)return
    dialog.showModal()
    if(!game.resetPreview){
      status.textContent='Connect to the realm to visit the registrar.'
      return
    }
    request(0)
  }
}

export function createMasteryBook(game,cast,castSpecialist){
  const book=document.createElement('dialog')
  book.className='mastery-book'
  book.setAttribute('aria-label','PvP masteries')
  book.classList.add('mastery-atlas')
  book.innerHTML=`<header><h2>PvP Masteries</h2><output></output><button aria-label="Close masteries">×</button>
    <div class="loadout"><strong></strong><button>Customize</button><button hidden>Cancel</button></div>
    <nav class="mastery-paths" aria-label="Filter by skill"></nav>
    <div class="mastery-tools"><input type="search" placeholder="Find an ability or path" aria-label="Search masteries"><button class="ready-only" aria-pressed="false">Unlocked</button><button class="registrar-open">Reset preview</button></div>
    </header><section></section>`
  document.body.append(book)
  const list=book.querySelector('section'), mana=book.querySelector('output')
  const paths=book.querySelector('nav'),search=book.querySelector('input'),ready=book.querySelector('.ready-only')
  let branch=''
  for(const key of ['','attack','strength','defence','hitpoints','ranged','magic','prayer']){
    const tab=document.createElement('button')
    const title=key?key[0].toUpperCase()+key.slice(1):'All'
    tab.innerHTML=emblem(key||'skills',icon)+'<span>'+title+'</span>'
    tab.title=title
    tab.setAttribute('aria-pressed',String(!key))
    tab.onclick=()=>{
      branch=key
      for(const el of paths.children)el.setAttribute('aria-pressed',String(el===tab))
      filter()
    }
    paths.append(tab)
  }
  book.querySelector('button').onclick=()=>book.close()
  const reset=createRegistrar(game,()=>{draft=null;refresh()})
  book.querySelector('.registrar-open').onclick=reset
  const [save,cancel]=book.querySelectorAll('.loadout button')
  const summary=book.querySelector('.loadout strong')
  let draft=null
  function refresh(){stamp='';update()}
  cancel.onclick=()=>{draft=null;refresh()}
  save.onclick=()=>{
    if(!draft)draft=new Set(game.masteryLoadout??defaultMasteryLoadout(game))
    else if(game.setMasteryLoadout([...draft])!==false)draft=null
    refresh()
  }
  const cards=MASTERIES.map(row=>{
    const card=document.createElement('article')
    card.innerHTML='<div><b></b><small></small><div></div><small></small></div><span></span><button>Cast</button>'
    const [gate,details]=card.querySelectorAll('small')
    card.querySelector('b').textContent=row.working_name+' · '+row.path
    gate.textContent='Allocated PvP points · '+row.pvp_minima+(row.prior==='-'?'':' · Prior '+row.prior)
    card.querySelector('div div').textContent=row.slot==='passive'?row.rule:effectTiming(row.rule)
    const button=card.querySelector('button'), reason=card.querySelector('span')
    button.setAttribute('aria-label','Cast '+row.working_name)
    const style=healingIds.has(row.id)||supportIds.has(row.id)?null:styles[row.effect_family]
    const ally=targetedAid.has(row.id)?document.createElement('select'):null
    if(ally){
      ally.setAttribute('aria-label','Ally for '+row.working_name)
      card.insertBefore(ally,button)
      ally.onchange=e=>{e.stopPropagation();stamp='';update()}
    }
    const equip=document.createElement('button')
    equip.onclick=()=>{
      if(!draft||equip.disabled)return
      if(draft.has(row.id))draft.delete(row.id)
      else draft.add(row.id)
      refresh()
    }
    card.append(equip)
    button.onclick=()=>{
      if(button.hidden)return
      const target=ally?(ally.value==='self'?null:ally.value):style?game.targetId:null
      book.close()
      cast(row.id,target)
    }
    const crest=document.createElement('i')
    crest.className='mastery-crest'
    crest.innerHTML=emblem(row.requirements[0]?.[0]||'skills',icon)
    card.prepend(crest)
    card.dataset.slot=row.slot
    list.append(card)
    return {row,card,details,button,reason,style,ally,equip}
  })
  let stamp='',preview,gearStamp=''
  function usePage(id,type){
    const check=specialistReadiness(game,ITEMS,id)
    const feedback=preview.querySelector('[role=status]')
    function explain(text){
      feedback.textContent=text
      feedback.scrollIntoView({block:'nearest'})
    }
    if(!check.castable)return explain(check.reasons.join(' '))
    const dispatch=target=>{
      if(!castSpecialist||castSpecialist(id,target)===false){
        explain('Specialist action unavailable. Check equipment, health, range and mana.')
        return
      }
      book.close()
    }
    if(type==='self'||type==='party')return dispatch(game.hero.id)
    if(type!=='ally'&&type!=='fallenAlly'){
      const target=game.actors.find(a=>a.id===game.targetId)
      const reason=attackReason(game,target)
      if(reason||(type==='monster'&&target.player)){
        return explain(reason||'Select a monster.')
      }
      if(combatDistance(game.hero,target)>check.command.range)
        return explain('Move within '+check.command.range+' units of your opponent.')
      if(!shotClear(game.hero,target))return explain('Move into sight of your opponent.')
      return dispatch(target.id)
    }
    const picker=document.createElement('dialog')
    picker.className='mastery-book'
    picker.setAttribute('aria-label','Select party member')
    picker.innerHTML='<header><h2>Select party member</h2><button>Cancel</button></header><section></section>'
    picker.querySelector('button').onclick=()=>picker.close()
    const options=picker.querySelector('section')
    for(const actor of new Set([game.hero,...game.actors])){
      const self=actor===game.hero,fallen=type==='fallenAlly'
      if(!self&&!game.sameParty(game.hero.id,actor.id))continue
      if(fallen){
        if(self||!actor.reviveConsent||actor.hp>0||Math.hypot(actor.x-game.hero.x,actor.z-game.hero.z)>check.command.range)continue
        if(game.canReviveConsentingAlly&&!game.canReviveConsentingAlly(game.hero,actor,check.command.range))continue
      }else if(!reachable(game,actor,check.command.range))continue
      const button=document.createElement('button')
      button.textContent=(self?'Self':actor.name)+(fallen?' · Revive':' · '+Math.ceil(actor.hp)+' / '+actor.maxHp+' HP')
      button.onclick=()=>{picker.close();dispatch(actor.id)}
      options.append(button)
    }
    if(!options.childElementCount)options.textContent=type==='fallenAlly'?'Revival needs a consenting fallen party member within 16 units in an eligible dungeon.':'No living party members nearby.'
    picker.onclose=()=>picker.remove()
    document.body.append(picker)
    picker.showModal()
  }
  function updateGear(){
    const key=JSON.stringify([game.hero.equipped,game.hero.inactive,game.levels,game.duelRules?.()?.unarmored])
    if(key===gearStamp)return
    gearStamp=key
    preview?.remove()
    preview=document.createElement('div')
    preview.className='mastery-gear'
    const feedback=document.createElement('div')
    feedback.setAttribute('role','status')
    preview.append(feedback,specialistPagePreview(game,ITEMS,usePage))
    preview.style.order='-2'
    list.prepend(preview)
    filterPages()
  }
  function update(){
    if(!book.open)return
    if(game.hero.hp<=0){book.close();return}
    updateGear()
    const h=game.hero,duel=game.inDuel()
    const allies=game.actors.filter(a=>a!==h&&game.sameParty(h.id,a.id)&&reachable(game,a))
    const injured=allies.filter(a=>a.hp<a.maxHp), roster=JSON.stringify(allies.map(a=>[a.id,a.name,a.hp<a.maxHp,a.hp<a.maxHp*.5,Math.hypot(a.x-h.x,a.z-h.z)<=8]))
    const target=game.actors.find(a=>a.id===game.targetId)
    const targetReason=attackReason(game,target)
    const partyInjured=injured.some(a=>Math.hypot(a.x-h.x,a.z-h.z)<=8)
    const next=JSON.stringify([targetReason,h.equipped?.shield,game.masteryLoadout,Math.floor(game.mana),game.allocations,game.targetId,target?.name,
      h.style,h.hp,h.maxHp,h.poison>0,duel,allies.length,roster,!!game.shortcut,!!h.specialQueued,Math.ceil(h.cd),
      Object.entries(game.masteryCooldowns||{}).map(([id,t])=>[id,Math.ceil(t)])])
    if(next===stamp)return
    stamp=next
    mana.textContent='Mana '+Math.floor(game.mana)+' / '+MAX_MANA
    const chosen=draft??new Set(game.masteryLoadout??defaultMasteryLoadout(game))
    const counts={active:0,passive:0,ultimate:0}
    const spent={}
    for(const key of game.allocations??[])spent[key]=(spent[key]||0)+1
    let valid=true
    for(const row of MASTERIES)if(chosen.has(row.id)){
      counts[row.slot]++
      if(!row.implemented||!masteryEligible(game,row)||chosen.has(alternate[row.id]))valid=false
    }
    summary.textContent=(draft?'Editing':game.masteryLoadout?'Equipped':'Automatic')+' · '+
      Object.keys(limits).map(k=>counts[k]+'/'+limits[k]+' '+k).join(' · ')
    save.textContent=draft?'Save':game.masteryLoadout?'Edit':'Customize'
    save.disabled=!!draft&&!valid
    cancel.hidden=!draft
    for(const {row,card,details,button,reason,style,ally,equip} of cards){
      if(card.hidden)continue
      const wait=Math.ceil(Math.max(game.masteryCooldowns?.shared||0,game.masteryCooldowns?.[row.id]||0))
      const eligible=masteryEligible(game,row)
      card.classList.toggle('unlocked',eligible&&row.implemented)
      const selected=chosen.has(row.id)
      card.style.order=selected?'-1':eligible&&row.implemented?'0':'1'
      card.classList.toggle('equipped',selected)
      equip.hidden=!draft||(!selected&&(!eligible||!row.implemented))
      const conflict=chosen.has(alternate[row.id])
      equip.disabled=!selected&&(counts[row.slot]>=limits[row.slot]||conflict)
      equip.textContent=selected?'Remove':conflict?'Variant equipped':equip.disabled?'Slots full':'Equip'
      equip.setAttribute('aria-label',equip.textContent+' · '+row.working_name)
      if(ally){
        const healing=healingIds.has(row.id)
        const options=healing?injured:allies
        const self=selfAid.has(row.id)&&(!healing||h.hp<h.maxHp)
        ally.hidden=!!draft||!selected||!eligible||!row.implemented||(!options.length&&!self)
        const key=roster+self
        if(ally.dataset.roster!==key){
          const previous=ally.value
          ally.replaceChildren(new Option('Select ally',''))
          if(self)ally.add(new Option('Self','self'))
          for(const a of options)ally.add(new Option(a.name,a.id))
          if(options.some(a=>a.id===previous)||(previous==='self'&&self))ally.value=previous
          ally.dataset.roster=key
        }
      }
      const label=style?'Attack '+(target?.name||'target'):ally?(ally.value==='self'?'Cast on self':'Aid ally'):
        groupAid.has(row.id)?'Cast on party':autoAid.has(row.id)?'Heal allies':'Cast on self'
      button.textContent=label
      button.setAttribute('aria-label',label+' · '+row.working_name)
      details.textContent=(style?style+' · ':'')+row.slot+(row.implemented&&row.slot!=='passive'?' · '+row.cost+' mana · '+row.cooldown_s+'s cooldown':'')+
        (eligible&&row.id!=='Vanish'?' · '+Number(masteryScale(game,row).toFixed(1))+'% power':'')
      const selfHeal=healingIds.has(row.id)&&!ally&&!autoAid.has(row.id)&&!groupAid.has(row.id)
      reason.textContent=!eligible?missingPoints(row,spent):!row.implemented?'Preview only':
        draft?(selected?'Selected':'Available'):!selected?'Not equipped':row.slot==='passive'?'Passive equipped':
        wait>0?wait+'s remaining':game.mana<row.cost?'Low mana':
        duel&&(!game.duelRules()?.masteries||!['A01','S01','R01','M01','A03','A09','S09','R09'].includes(row.id))?'Unavailable in duels':game.shortcut?'Finish travel':
        ['TDRP','DH04','DR01'].includes(row.id)&&!h.equipped?.shield?'Equip a shield':
        row.id==='THRP'&&!injured.some(a=>a.hp<a.maxHp*.5)?'Need an ally below half health within sight':
        row.id==='RP03'&&!injured.length?'Need an injured ally within sight':
        ['PM06','P10'].includes(row.id)&&!partyInjured&&h.hp>=h.maxHp?'No injuries within 8 units':
        ally&&!selfAid.has(row.id)&&!allies.length?'Need a party member in sight within 16 units':
        ally&&ally.hidden?'Need an injured recipient within sight':ally&&!ally.value?'Choose an ally in sight':
        row.id==='H04'&&h.hp>=h.maxHp*.35?'Requires health below 35%':
        selfHeal&&h.hp>=h.maxHp&&!(row.id==='DP01'&&h.poison>0)?'Full health':
        row.id==='HP03'&&h.hp<=Math.ceil(h.maxHp*.06)||row.id==='THMP'&&h.hp<=Math.ceil(h.maxHp*.08)?'Insufficient health':
        style&&targetReason?targetReason:style&&h.style!==style?'Switch to '+style:
        style&&h.specialQueued?'Special queued':style&&h.cd>0?'Recovering':''
      button.hidden=!!reason.textContent
    }
  }
  function filterPages(){
    const query=search.value.trim().toLowerCase()
    let matches=0
    for(const page of preview?.querySelectorAll('details')??[]){
      const title=page.querySelector('summary').textContent.toLowerCase()
      const blocked=(branch&&!page.dataset.skills.split(' ').includes(branch))||
        (ready.getAttribute('aria-pressed')==='true'&&page.dataset.eligible!=='true')
      let found=false
      for(const row of page.querySelectorAll('[data-ability]')){
        row.hidden=!!query&&!title.includes(query)&&!row.textContent.toLowerCase().includes(query)
        if(!row.hidden)found=true
      }
      page.hidden=!!blocked||!found
      if(!page.hidden){
        matches++
        if(query)page.open=true
      }
    }
    return matches
  }
  function filter(){
    updateGear()
    let count=filterPages()
    const query=search.value.trim().toLowerCase()
    for(const {row,card} of cards){
      card.hidden=!!((branch&&!row.requirements.some(([key])=>key===branch))||
        (ready.getAttribute('aria-pressed')==='true'&&!masteryEligible(game,row))||
        (query&&![row.path,row.working_name,row.slot,row.rule].join(' ').toLowerCase().includes(query)))
      if(!card.hidden)count++
    }
    list.querySelector(':scope > .mastery-empty')?.remove()
    if(!count){
      const empty=document.createElement('p')
      empty.className='mastery-empty'
      empty.textContent='No matching abilities. Try All or turn off Unlocked.'
      list.append(empty)
    }
    list.scrollTop=0
    stamp=''
    update()
  }
  search.oninput=filter
  ready.onclick=()=>{ready.setAttribute('aria-pressed',String(ready.getAttribute('aria-pressed')!=='true'));filter()}
  return {update,reset,open(){if(game.hero.hp>0){draft=null;gearStamp='';book.showModal();filter()}}}
}
