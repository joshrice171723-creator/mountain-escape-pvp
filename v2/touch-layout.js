import './touch-layout.css'
import {compactHUD} from './phone-controls.js'
import {controlArt} from './painted-items.js'
import {emblem} from './field-emblems.js'
import {icon} from './icons.js'

export function mountTouchLayout(game,panels,execute,items,maxMana){
 const root=document.documentElement,find=s=>document.querySelector(s)
 const host=document.createElement('aside')
 host.id='touch-layout'
 host.setAttribute('aria-label','Field controls')
 document.body.append(host)
 function group(name,label){
   const el=document.createElement('nav')
   el.className='tl-'+name
   el.setAttribute('aria-label',label)
   host.append(el)
   return el
 }
 const left=group('left','Combat'),right=group('right','Panels'),quick=group('quick','Quick actions')
 const vitals=group('vitals','Vitals'),more=group('more','More actions')
 more.hidden=true
 more.id='touch-options'
 const press=(el,on)=>el.setAttribute('aria-pressed',String(!!on))
 const click=s=>()=>find(s)?.click()
 const openChat=()=>find('.realmChat .chatTabs button:last-child')?.click()
 function button(parent,label,art,fn){
   const el=document.createElement('button')
   el.type='button'
   el.title=label
   el.setAttribute('aria-label',label)
   el.innerHTML=(art?controlArt(art)||emblem(art,icon):label)+'<span></span>'
   el.onclick=()=>{if(!more.hidden)setMenu(false);fn()}
   parent.append(el)
   return el
 }
 const portrait=matchMedia('(orientation:portrait)')
 const resetStick=()=>find('#walkStick')?.dispatchEvent(new Event('stickreset'))
 const tabs={},styles={}
 function tab(id){
   if(find('.realmChat:not(.collapsed)'))openChat()
   if(!panels.folded&&panels.tab===id)panels.fold()
   else execute(id)
 }
 for(const id of ['melee','ranged','magic'])styles[id]=button(left,id,id,()=>execute(id))
 tabs.prayer=button(left,'Prayer','prayer',()=>tab('prayer'))
 button(left,'Masteries','xp',()=>panels.openMasteries())
 for(const id of ['inventory','equipment','skills','spells'])tabs[id]=button(right,id,id,()=>tab(id))
 button(right,'Friends and party','friends',click('[data-utility="friends"]'))
 const map=button(right,'World map','map',()=>execute('map'))
 const menu=button(right,'More','',()=>{})
 menu.setAttribute('aria-controls',more.id)
 menu.onclick=()=>setMenu(more.hidden)
 function setMenu(open){
   more.hidden=!open
   menu.setAttribute('aria-expanded',String(open))
   if(open){
     resetStick()
     if(find('.realmChat:not(.collapsed)'))openChat()
     more.scrollTop=0
     for(const [el,selector] of links){
       const target=find(selector)
       el.hidden=!target||target.hidden
       el.disabled=!!target?.disabled
       const status=target?.getAttribute('aria-pressed')
       if(status!=null)el.setAttribute('aria-pressed',status)
     }
     press(bar,root.classList.contains('tl-full'))
     press(stick,root.classList.contains('tl-stick'))
   }
 }
 document.addEventListener('pointerdown',e=>{
   if(!more.hidden&&!more.contains(e.target)&&!menu.contains(e.target))setMenu(false)
 },true)
 document.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&!more.hidden){setMenu(false);menu.focus()}
 })
 const chat=button(quick,game.online?'Chat':'Log','',openChat)
 const spec=button(quick,'Special','combat',click('#special'))
 const pot=button(quick,'Potion','potion',()=>{
   const list=[...new Set(game.bag.filter(id=>items[id]?.slot==='potion'))]
   if(list.length===1&&game.social?.trade?.status!=='open')game.use(game.bag.indexOf(list[0]))
   else execute('inventory')
 })
 const eat=button(quick,'Eat','food',()=>execute('eat'))
 button(quick,'Home','home',()=>execute('home'))
 const hp=button(vitals,'Health','heart',()=>tab('skills'))
 const mp=button(vitals,'Mana','rune',()=>tab('spells'))
 const prayer=button(vitals,'Quick prayer','prayer',click('#prayer-orb'))
 const run=button(vitals,'Run','boots',()=>execute('run'))
 const links=new Map()
 for(const [label,sel] of Object.entries({
   Bank:'#visitBank',
   Auto:'#retaliate',Double:'#special + button','Edit bar':'#edit-belt',Face:'#portrait',
   Sound:'#sound',Music:'#music',Controls:'#guide',Save:'#saveStatus',
   Realm:'[data-utility="realm"]',Logout:'[data-utility="logout"]','Test shop':'#test-shop-open',Settings:'#graphics'
 }))links.set(button(more,label,'',click(sel)),sel)
 button(more,game.online?'Open chat':'Open log','',openChat)
 const bar=button(more,'Full bar','',()=>root.classList.toggle('tl-full'))
 const stick=button(more,'Stick','',()=>{
   resetStick()
   if(root.classList.toggle('tl-stick')&&portrait.matches)panels.fold()
 })
 button(more,'Close','',()=>menu.focus())
 let last='',restoreChat=false
 function layout(){
   setMenu(false)
   last=''
   if(compactHUD.matches){
     restoreChat=!!find('.realmChat:not(.collapsed)')
     if(restoreChat)openChat()
   }else{
     root.classList.remove('tl-full','tl-stick')
     if(panels.folded)panels.open(panels.tab)
     if(restoreChat&&find('.realmChat.collapsed'))openChat()
   }
 }
 // Wilderness detail may wrap. Place the opponent and event cards below its actual height.
 const banner=find('#zone')
 const observer=new ResizeObserver(()=>{
   if(compactHUD.matches)root.style.setProperty('--tl-banner-h',banner.offsetHeight+'px')
 })
 observer.observe(banner)
 compactHUD.addEventListener('change',layout)
 if(compactHUD.matches)panels.fold()
 layout()
 function update(b,value,level){
   if(b.lastChild.textContent!==value)b.lastChild.textContent=value
   if(level!=null)b.style.setProperty('--fill',Math.max(0,Math.min(100,level))+'%')
 }
 const weapon=find('#special'),orb=find('#prayer-orb'),messages=find('.realmChat')
 return ()=>{
   if(!compactHUD.matches)return
   const h=game.hero,energy=Math.floor(h.specialEnergy??100),mana=Math.floor(game.mana??maxMana),ward=Math.ceil(h.wardCharge??100)
   const praying=orb?.getAttribute('aria-pressed')==='true',expanded=!!messages&&!messages.classList.contains('collapsed')
   const state=[h.hp,h.maxHp,mana,ward,praying,expanded,game.running,Math.floor(game.energy),game.testImmortal,h.style,panels.tab,panels.folded,panels.current,energy,weapon.hidden,weapon.disabled,weapon.title,h.specialQueued,h.doubleStrike,game.food,game.bag.length].join('|')
   if(state===last)return
   last=state
   if((expanded||!panels.folded&&portrait.matches)&&root.classList.contains('tl-stick'))resetStick()
   update(hp,String(Math.ceil(h.hp)),100*h.hp/h.maxHp)
   update(mp,String(mana),100*mana/maxMana)
   update(prayer,String(ward),ward)
   update(run,game.testImmortal?'∞':Math.floor(game.energy)+'%',game.testImmortal?100:game.energy)
   for(const [b,title] of [[hp,'Health '+Math.ceil(h.hp)+' / '+h.maxHp],[mp,'Mana '+mana+' / '+maxMana],[prayer,orb?.title||'Quick prayer '+ward+' / 100'],[run,(game.running?'Run on':'Run off')+' · '+run.lastChild.textContent]]){
     b.title=title
     b.setAttribute('aria-label',title)
   }
   press(run,game.running)
   press(prayer,praying)
   press(chat,expanded)
   press(map,panels.current==='map')
   update(spec,energy+'%')
   spec.disabled=weapon.hidden||weapon.disabled
   spec.title=weapon.hidden?'Equip a weapon with a special attack':weapon.title
   spec.setAttribute('aria-label',spec.title+' · '+energy+'%')
   press(spec,h.specialQueued)
   update(eat,String(game.food))
   update(pot,String(game.bag.filter(id=>items[id]?.slot==='potion').length))
   for(const [id,b] of Object.entries(styles))press(b,h.style===id)
   for(const [id,b] of Object.entries(tabs))press(b,!panels.folded&&panels.tab===id)
 }
}
