import {controlArt} from './painted-items.js'
import {itemArt} from './item-art.js'
import {emblem} from './field-emblems.js'
import {SPELLS,ITEMS} from './game.js'
import {runeStatus} from './spell-layout.js'
import {spellArt} from './spell-art.js'
import {icon} from './icons.js'
import {soloMode,soloKey} from './play-mode.js'
export function mountBelt(game,buttons,execute,closePicker){
 const defaults=['melee','ranged','magic','eat','home'],belt=document.querySelector('#belt')
 const key='belt-v1-'+(soloMode?soloKey:'realm-'+(game.layoutOwner||game.hero.name))
 const actions={melee:'Melee',ranged:'Ranged',magic:'Magic',eat:'Eat',home:'Home',run:'Run',special:'Special',escape:'Escape',attack:'Attack'}
 const valid=v=>typeof v==='string'&&(v===''||Object.hasOwn(actions,v)||v.startsWith('item:')&&Object.hasOwn(ITEMS,v.slice(5))||v.startsWith('spell:')&&Object.hasOwn(SPELLS,v.slice(6)))
 const sets=[...Array(2)].map(()=>[...Array(9).fill(''),...defaults])
 const storage=key+'-sets'
 let baseSet=0,drag=null,block=0,locked=false
 const held=new Set()
 try{
   const saved=JSON.parse(localStorage.getItem(storage))
   if(Array.isArray(saved?.sets)&&saved.sets.length===2&&saved.sets.every(row=>Array.isArray(row)&&row.length===14&&row.every(valid))){
     locked=saved.locked===true;sets.splice(0,2,...saved.sets);baseSet=Number(saved.baseSet===1)
   }else{
     const old=JSON.parse(localStorage.getItem(key))
     if(Array.isArray(old)&&old.length===5&&old.every(valid))sets[0].splice(4,5,...old)
   }
 }catch{}
 let slots=sets[baseSet]
 const original=defaults.map(id=>buttons[id].innerHTML)
 defaults.forEach(id=>buttons[id].remove())
 const tiles=slots.map(()=>{const b=document.createElement('button');b.className='hudSlot';b.type='button';return b})
 const toggle=document.createElement('button')
 toggle.className='hudSlot set-switch';toggle.type='button'
 const keys=['','','','','6','7','8','9','0','1','2','3','4','5']
 belt.prepend(...tiles.slice(0,4),toggle,...tiles.slice(4))
 function switchSet(){
   const next=sets[baseSet ^ Number(held.size>0)]
   if(next===slots)return
   cancelDrag()
   slots=next;closePicker();draw()
 }
 toggle.onclick=()=>{baseSet=1-baseSet;switchSet();persist()}
 window.addEventListener('keyup',e=>{if(held.delete(e.code))switchSet()})
 window.addEventListener('blur',()=>{cancelDrag();held.clear();switchSet()})
 function persist(){
   try{localStorage.setItem(storage,JSON.stringify({sets,baseSet,locked}))}catch{game.log('Could not save the action bar on this device.')}
   closePicker()
   draw()
 }
 function assign(i,id){
   if(locked||!valid(id)||!Number.isInteger(i)||i<0||i>=slots.length)return
   const j=id?slots.indexOf(id):-1
   if(j>=0)slots[j]=slots[i]
   slots[i]=id;persist()
 }
 function fire(id){
   if(game.hero.hp<=0||game.social?.trade?.status==='open')return
   if(id!=='melee'&&id!=='magic')closePicker()
   if(id.startsWith('spell:'))return game.setSpell(id.slice(6))
   if(id==='item:toolBox'){
     execute('inventory')
     document.querySelector('#dock-content [data-item="toolBox"] [data-action="use"]')?.click()
     return
   }
   if(id.startsWith('item:')){
     const i=game.bag.indexOf(id.slice(5))
     if(i<0)return game.log('That item is not in your bag.')
     if(ITEMS[id.slice(5)]?.cookLevel){
       game.selectedFood=game.selectedFood===id.slice(5)?null:id.slice(5)
       if(game.selectedFood)game.log('Select a fire to cook your catch.')
       return
     }
     return game.use(i)
   }
   if(id==='attack'){
     const enemy=game.opponent
     if(enemy&&game.canFight(enemy))game.target(enemy.id)
     else game.log('Select an enemy to attack.')
   }else if(id==='special')game.toggleSpecial()
   else if(id==='escape')game.breakAway()
   else execute(id)
 }
 const dialog=document.createElement('dialog')
 dialog.id='belt-setup'
 dialog.innerHTML='<form method="dialog"><strong>Action bar</strong><button aria-label="Close">×</button></form><label>Slot<select></select></label><label>Action<select></select></label><button type="button">Assign</button><button type="button">Clear slot</button>'
 document.body.append(dialog)
 const [slot,choice]=dialog.querySelectorAll('select')
 const [ok,reset]=dialog.querySelectorAll('button[type=button]')
 ok.onclick=()=>{assign(+slot.value,choice.value);dialog.close()}
 reset.onclick=()=>{assign(+slot.value,'');dialog.close()}
 slot.onchange=()=>choice.value=slots[+slot.value]
 function setup(i){
   if(locked)return
   dialog.querySelector('strong').textContent='Action bar '+(sets.indexOf(slots)+1)
   slot.replaceChildren(...slots.map((id,n)=>new Option((keys[n]?'Key '+keys[n]:'Top '+(n+1))+' · '+label(id),n)))
   slot.value=i
   choice.replaceChildren(new Option('Empty',''))
   for(const [name,ids] of [['Actions',Object.keys(actions)],['Bag',[...new Set(game.bag.map(id=>'item:'+id).concat(slots.filter(v=>v.startsWith('item:'))))]],['Spells',Object.keys(SPELLS).sort((a,b)=>SPELLS[a].level-SPELLS[b].level).map(id=>'spell:'+id)]]){
     const group=document.createElement('optgroup');group.label=name
     for(const id of ids)group.append(new Option(label(id),id))
     choice.append(group)
   }
   choice.value=slots[i];dialog.showModal()
 }
 function label(id){if(!id)return "Assign action";return actions[id]||ITEMS[id.slice(5)]?.name||SPELLS[id.slice(6)]?.name||id}
 function actionIcon(id){
   if(controlArt(id))return controlArt(id)
   const art={
     attack:['#ff9879','M16 2v8m0 12v8M2 16h8m12 0h8M16 6a10 10 0 1 0 .01 0M13 16h6M16 13v6'],
     run:['#ffce6a','M20 3a2 2 0 1 0 .01 0M6 14l5-5 7 1 5 6h6M17 11l-5 9 8 3 1 7M12 20l-4 6H2'],
     escape:['#6ee3dc','M15 4H5v24h10M12 16h17M21 8l8 8-8 8'],
     special:['#ffcf52','M19 2 6 18h9l-2 12 13-17h-9z']
   }[id]
   return '<svg viewBox="0 0 32 32" fill="none" stroke="'+art[0]+'" stroke-linejoin="round" stroke-linecap="round" stroke-width="3" aria-hidden="true"><path d="'+art[1]+'"/></svg>'
 }
 function paintSpell(b,s){
   const state=runeStatus(game,s)
   b.classList.toggle('level-locked',state.locked)
   b.classList.toggle('spent',state.spent)
   if(b.dataset.hint!==state.hint){
     b.dataset.hint=state.hint
     b.setAttribute('aria-label',state.hint)
   }
   if(b.dataset.hintSpell!==s.name)b.dataset.hintSpell=s.name
   b.removeAttribute('title')
   return state.casts
 }
 const styles={accurate:['sword','Attack'],aggressive:['strength','Strength'],defensive:['shield','Defence'],balanced:['combat','Balanced']}
 function meleeIcon(b){
   const stance=game.hero.stance||'balanced'
   if(b.dataset.stance===stance)return
   const [glyph,label]=styles[stance]||styles.balanced
   b.dataset.stance=stance
   b.querySelector('svg').outerHTML=controlArt(glyph==='combat'?'combatPair':glyph)||emblem(glyph,icon)
   b.dataset.tip='Melee · '+label
   b.setAttribute('aria-label',b.dataset.tip)
   b.title=b.dataset.tip+(b===buttons.melee?' · Choose style':' · Right-click to assign')
 }
 function paintSpecial(b){
   const energy=Math.floor(game.hero.specialEnergy??100)+'%'
   const queued=!!game.hero.specialQueued
   const cost=game.hero.armed&&ITEMS[game.equipped.weapon]?.special?.cost
   const hint='Special attack · '+energy+(cost?' · Cost '+cost:' · Equip a special weapon')+(queued?(game.hero.doubleStrike?' · Queued ×2':' · Queued'):'')
   if(b.dataset.tip===hint)return
   b.dataset.tip=hint
   b.title=hint+' · Right-click to assign'
   b.setAttribute('aria-label',hint)
   b.setAttribute('aria-pressed',String(queued))
   b.classList.toggle('selected',queued)
   b.lastChild.textContent=energy
 }
 function draw(){
   const page=sets.indexOf(slots)+1
   toggle.innerHTML='<span><svg viewBox="0 0 32 20" aria-hidden="true"><path stroke="#281302" stroke-linejoin="round" fill="#ffe1a0" d="M3 4h18V0l9 6-9 5V8H3ZM29 16H11v4L2 14l9-5v3h18Z"/></svg></span><small>'+page+'/2</small>'
   toggle.title='Set '+page+' · Click to switch or hold Shift'
   toggle.setAttribute('aria-label',toggle.title)

   tiles.forEach((b,i)=>{
     const id=slots[i],item=ITEMS[id.slice(5)],s=SPELLS[id.slice(6)],base=defaults.indexOf(id)
     b.dataset.hotkey=keys[i]
     b.dataset.actionKind=id.startsWith('item:')?'item':id.startsWith('spell:')?'spell':id||'empty'
     b.classList.remove('level-locked','spent');delete b.dataset.hint;delete b.dataset.hintSpell
     delete b.dataset.stance
     b.dataset.beltSlot=i;b.dataset.tip=label(id);b.title=label(id)+' · Right-click to assign'
     b.setAttribute('aria-label',label(id));b.classList.remove('selected');b.removeAttribute('aria-pressed')
     if(!id)b.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 5 18 14 27 16 18 18 16 27 14 18 5 16 14 14Z" fill="currentColor"/><path d="m16 12 4 4-4 4-4-4Z" fill="#372015"/></svg><span class="action-caption"></span><b></b>'
     else if(base>=0)b.innerHTML=original[base]
     else b.innerHTML=(item?itemArt(item):s?spellArt(s):actionIcon(id))+'<span class="action-caption"></span><b></b>'
     b.querySelector('.action-caption').textContent=label(id);b.lastChild.textContent=''
     b.classList.toggle('special-energy-slot',id==='special')
     if(id==='special')paintSpecial(b)
     if(s)paintSpell(b,s)
     b.onclick=()=>{if(performance.now()>=block){if(id)fire(id);else setup(i)}}
     b.oncontextmenu=e=>{e.preventDefault();e.stopPropagation();setup(i)}
   })
 }
 const edit=document.createElement('button')
 edit.type='button';edit.id='edit-belt';edit.title='Edit bar';edit.setAttribute('aria-label','Edit bar');edit.innerHTML=controlArt('skills')||'Edit bar';edit.onclick=()=>setup(0)
 document.querySelector('#combatStrip').append(edit)
 const lock=document.createElement('button')
 lock.id='lock-belt';lock.type='button'
 edit.after(lock)
 function paintLock(){
   lock.title=locked?'Unlock action bar':'Lock action bar'
   lock.setAttribute('aria-label',lock.title)
   lock.setAttribute('aria-pressed',String(locked))
   edit.disabled=locked
   lock.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="#ffe1a0" stroke-width="3" d="'+(locked?'M7 11V7a5 5 0 0110 0v4':'M7 11V7a5 5 0 0110 0')+'"/><rect x="4" y="10" width="16" height="12" rx="2" fill="'+(locked?'#ffbb54':'#be9d69')+'"/><path stroke="#331b0f" stroke-width="3" d="M12 14v5"/></svg>'
 }
 lock.onclick=()=>{cancelDrag();locked=!locked;paintLock();persist()}
 paintLock()
 const drop=(x,y)=>document.elementFromPoint(x,y)?.closest('[data-belt-slot]')
 document.addEventListener('pointerdown',e=>{
   if(locked||e.button!==0||!e.isPrimary)return
   const b=e.target.closest('[data-belt-slot],.custom-book [data-spell]')
   if(!b)return
   const id=b.dataset.spell?'spell:'+b.dataset.spell:slots[+b.dataset.beltSlot]
   if(!id)return
   drag={b,id,x:e.clientX,y:e.clientY,p:e.pointerId}
 },true)
 document.addEventListener('pointermove',e=>{
   if(!drag||e.pointerId!==drag.p)return
   if(!drag.ghost){
     if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7)return
     if(!drag.b.isConnected){drag=null;return}
     drag.b.setPointerCapture(e.pointerId)
     drag.ghost=document.createElement('div');drag.ghost.className='pack-ghost'
     drag.ghost.append((drag.b.querySelector('svg,img')||drag.b).cloneNode(true));document.body.append(drag.ghost)
   }
   drag.ghost.style.transform='translate('+e.clientX+'px,'+e.clientY+'px)'
 },true)
 function stop(e){
   if(!drag||e.pointerId!==drag.p)return
   if(drag.ghost){
     drag.ghost.remove();block=performance.now()+250
     // Cancellation has no drop coordinates and must never change a slot.
     if(e.type!=='pointerup'){
       if(drag.b.hasPointerCapture(drag.p))drag.b.releasePointerCapture(drag.p)
       drag=null
       return
     }
     const b=drop(e.clientX,e.clientY)
     if(b)assign(+b.dataset.beltSlot,drag.id)
     else if(drag.b.dataset.beltSlot!=null){
       const target=document.elementFromPoint(e.clientX,e.clientY)
       if(target&&!belt.contains(target))assign(+drag.b.dataset.beltSlot,'')
     }
   }
   drag=null
 }
 function cancelDrag(){
   if(drag)stop({type:'pointercancel',pointerId:drag.p})
 }
 window.addEventListener('keydown',e=>{
   if(e.code!=='Escape'||!drag?.ghost)return
   e.preventDefault()
   cancelDrag()
 },true)
 document.addEventListener('pointercancel',stop,true)
 document.addEventListener('pointerup',stop,true)
 document.addEventListener('click',e=>{if(performance.now()<block&&e.target.closest('.custom-book,[data-belt-slot]')){e.stopPropagation();e.preventDefault()}},true)
 belt.addEventListener('bind-item',e=>assign(e.detail.i,'item:'+e.detail.id))
 draw()
 return {
  button:id=>tiles[slots.indexOf(id)]||buttons[id],
  press(code){
    if(dialog.open||document.querySelector('dialog[open],:popover-open')||document.activeElement?.isContentEditable)return false
    if(code==='ShiftLeft'||code==='ShiftRight'){held.add(code);switchSet();return true}
    if(!/^Digit[0-9]$/.test(code))return false
    const id=slots[keys.indexOf(code.slice(-1))]
    if(id)fire(id)
    return true
  },
  refresh(){
   if(!buttons.melee.dataset.stance)meleeIcon(buttons.melee)
   tiles.forEach((b,i)=>{
     const id=slots[i],item=ITEMS[id.slice(5)],s=SPELLS[id.slice(6)]
     if(!id)return
     if(id==='special'){paintSpecial(b);return}
     if(id==='melee')meleeIcon(b)
     if(!item&&!s){
       const fixed=buttons[id]
       if(fixed&&defaults.includes(id)){
         b.classList.toggle('selected',fixed.classList.contains('selected'))
         if(b.lastChild.textContent!==fixed.lastChild.textContent)b.lastChild.textContent=fixed.lastChild.textContent
       }
       return
     }
     if(id==='magic')paintSpell(b, SPELLS[game.spell])
     const count=k=>game.bag.reduce((n,v)=>n+(v===k),0)
     const n=item?count(id.slice(5)):paintSpell(b,s)
     if(b.lastChild.textContent!==String(n))b.lastChild.textContent=n
     b.classList.toggle('selected',!!s&&game.spell===id.slice(6)&&game.hero.autocast)
   })
  },
  find:id=>buttons[id]
 }
}
