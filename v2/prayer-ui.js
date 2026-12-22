import {emblem} from './field-emblems.js'
import {icon} from './icons.js'
import {prayers,availablePrayer,activePrayers} from './prayers.js'
import {soloKey,soloMode} from './play-mode.js'
const books=new WeakMap()
export function prayerBook(g){
 if(books.has(g))return books.get(g)
 const key='quick-prayer-v1-'+(soloMode?soloKey:'realm-'+(g.layoutOwner||g.hero.name))
 let quick=[null,null],edit='',note=''
 const find=id=>prayers.find(p=>p.id===id)
 try{
   const raw=JSON.parse(localStorage.getItem(key))
   if(raw?.quick?.length===2&&raw.quick.every((id,i)=>id===null||find(id)?.slot===i))quick=raw.quick
 }catch{}
 function save(){
   try{localStorage.setItem(key,JSON.stringify({quick}))}
   catch{note='Storage unavailable. Saved for this session.'}
 }
 function mode(id){edit=id==='quick'?id:'';note=''}
 function toggle(){
   if(g.social?.trade?.status==='open')return
   if(g.hero.ward||g.hero.blessing)return g.setWard([null,null])
   const active=quick.map(id=>availablePrayer(g,find(id))?id:null)
   if(active.some(Boolean))return g.setWard(active)
   g.log('Choose an unlocked quick prayer first.')
 }
 function action(id){
   if(['quick','live'].includes(id)){mode(id==='live'?'':id);return}
   const p=find(id)
   if(!p)return
   note=p.name+' · '+p.desc
   if(!availablePrayer(g,p)){note=(id==='divine'?'Members · ':'')+'Requires Prayer '+p.level;return}
   if(edit==='quick'){quick[p.slot]=quick[p.slot]===id?null:id;save()}
   else if(g.social?.trade?.status!=='open')g.setWard(id)
 }
 function render(){
   const order=prayers.slice().sort((a,b)=>a.slot-b.slot||a.level-b.level).map(p=>p.id)
   const active=edit==='quick'?quick:activePrayers(g.hero)
   const button=(id,label,on,extra='')=>'<button data-action="pray" data-value="'+id+'" aria-pressed="'+on+'" '+extra+'>'+label+'</button>'
   return '<div class="prayer-book"><div class="prayer-setup"><b>Prayer '+g.levels.prayer+'</b>'+(edit==='quick'?button('live','Done',true):'')+'</div><div class="prayer-grid">'+order.map(id=>{
     const p=find(id),locked=!availablePrayer(g,p)
     const title=p.name+' · Prayer '+p.level+' · '+p.desc
     return button(id,emblem(p.pic,icon)+'<span class="pray-label">'+p.name+'<br><b>Lv '+p.level+'</b></span>',(!locked&&active.includes(id)),'class="'+(locked?'sealed ':'')+p.group+'" aria-label="'+title+'" data-hint="'+title+'"')
   }).join('')+'</div><div class="prayer-note">'+(note||(edit==='quick'?'Select one protection and one bonus. Auto-saved.':'One protection and one bonus can be active.'))+'</div></div>'
 }
 const api={action,mode,render,toggle,stamp:()=>edit+g.levels.prayer+activePrayers(g.hero).join()+!!g.iceMember,quick:()=>quick.map(find).filter(Boolean).map(p=>p.name).join(' + ')}
 books.set(g,api);return api
}
export function mountPrayer(g,panels){
 const book=prayerBook(g),orb=document.createElement('button')
 orb.id='prayer-orb';orb.type='button';orb.innerHTML=emblem('prayer',icon)+'<b>100</b>'
 const setup=()=>{book.mode('quick');panels.open('prayer');panels.update()}
 orb.oncontextmenu=e=>{e.preventDefault();e.stopPropagation();setup()}
 orb.onclick=()=>book.quick()?book.toggle():setup()
 document.querySelector('#hud').append(orb)
 let last=''
 return ()=>{
   const charge=Math.ceil(g.hero.wardCharge??100),names=activePrayers(g.hero).filter(Boolean).join(' + '),quick=book.quick()
   const key=charge+'|'+names+'|'+quick
   if(key===last)return
   last=key
   orb.setAttribute('aria-pressed',String(!!names))
   orb.title='Prayer '+charge+'/100 · '+(names||'Off')+' · Click to toggle · Right-click to set up '+quick
   orb.setAttribute('aria-label',orb.title)
   orb.style.setProperty('--power',charge+'%')
   orb.lastElementChild.textContent=charge
   orb.classList.toggle('low',charge<15)
 }
}
