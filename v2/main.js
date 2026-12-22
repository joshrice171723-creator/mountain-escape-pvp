import {projectileFor} from './ammunition.js'
import {mountLobby,mountWorldControls,mountAdventureLoad} from './adventure-lobby.js'
import {awardUI} from './underground-ui.js'
import {mountGridInspector} from './grid-inspector.js'
import {runeStatus,runeCounts} from './spell-layout.js'
import {mountBelt} from './action-belt.js'
import {mountPrayer} from './prayer-ui.js'
import {spellArt} from './spell-art.js'
import {spellAccess,membersOnly,spellCost} from './spell-schools.js'
import './solo-choice.css'
import {chooseProfile,devSlot,soloMode} from './solo-profiles.js'
import {framePacer} from './frame-pacing.js'
import {prepareTerrain} from './pilot-ground.js'
import {prepareWorld} from './world.js'
import {mountTouchLayout} from './touch-layout.js'
import {mountStick} from './phone-controls.js'
import {sampleFrame,showRunReport} from './performance-log.js'
import {mountAppearance} from './appearance.js'
import '@fontsource/cinzel/latin-700.css';
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import './hud.css';
import './training-cues.css'
import './expedition-loot.css'
import {watchTraining} from './training-cues.js'
import {mountTestShop} from './test-shop-ui.js';
import {region} from './navigation.js';
import {mineComponent} from './mines.js'
import {mineZones} from './mine-cards.js'
import {dungeonAt} from './dungeons.js'
import {huntingArea,HABITATS} from './habitats.js';
import {instanceAt} from './instances.js';
import {multiAt} from './combat-areas.js'
import { ITEMS, SPELLS } from './game.js';
import {connect} from './online.js';

import {createMusic} from './music.js';
import {createEffects} from './field-sounds.js';
import {Market} from './market.js';
import {mountGraphics} from './graphics-ui.js';
import { View } from './view.js';
import { createPanels } from './panels.js';
import {createJournal} from './journal.js';
import {conditions,forecast} from './weather.js';
import {createSocialUI} from './social-ui.js';
import {createTradeUI} from './trade-ui.js';
import { createMap } from './map.js';
import { icon } from './icons.js';
import './hud-finish.css';
import './equipment-polish.css';
import './enamel.css';
import './social-polish.css';
import './world-hud.css';
import './energy.css';
import {MAX_MANA} from './mana.js'
import './bag.css';
import './field-frame.css'
import './hud-paint.css'
import './paint-chat.css'
import './paint-map.css'
import './paint-market.css'
import './paint-arena.css'
import './paint-windows.css'
import './compass-vitals.css'
import {mountCompassVitals,compassMeter} from './compass-vitals.js'
import {mountPackArt,mountControlArt,controlArt} from './painted-items.js'
import controlImage from './hud-art/nav.webp'
import kitImage from './hud-art/kit.webp'
import {mountEnamel,emblem} from './field-emblems.js'
import {mountShortcuts} from './pilot-shortcuts.js'
import {mountStairs} from './district-stair-ui.js'
import {mountOwnerReview} from './owner-review.js';

const $=s=>document.querySelector(s);
const adventureGame=location.pathname==='/adventure/play'
if(adventureGame)mountAdventureLoad()
if(location.pathname==='/arena'&&!location.hash)history.replaceState(null,'','/arena#review');
if(location.pathname==='/adventure')mountLobby()
else if(!adventureGame&&(location.hash.startsWith('#set-')||['#basebody','#review','#suits','#chest','#basalt','#armorfit','#celestial','#dragonsteel'].includes(location.hash)))import('./review.js').then(m=>m.review());
else if(!adventureGame&&location.hash==='#performance')showRunReport();
else if(soloMode&&!['normal','dev'].includes(new URLSearchParams(location.search).get('profile')))chooseProfile()
else {
  const terrainReady=location.protocol!=='file:'?prepareTerrain():null
  connect().then(async game=>{
    if(!game)return

    window.realmStartStage?.("Loading terrain…")
    await terrainReady
    if(game.staleTab){window.realmStartStage?.();return}
    window.realmStartStage?.("Drawing the world…")
    const prepared=await prepareWorld(game)
    if(!prepared||game.staleTab){window.realmStartStage?.();return}
    start(game,prepared)
  })
}
import {ITEMS as clockItems} from './game.js'
import {serviceRoutes} from './navigation.js'
import {soloInputs,TICK_MS} from './gameplay-clock.js'
function start(game,prepared){
if(!game.online)soloInputs(game,clockItems)
let offlineMarket;
if(!game.online){
  game.marketService=offlineMarket=new Market();
  game.sell=(id,n)=>offlineMarket.sell(game,id,n);
  game.buyResale=(id,n)=>offlineMarket.buy(game,id,n);
}
if(game.testShop)mountTestShop(game);
if(game.testImmortal){
  $('.life').classList.add('immortal');
  $('.life').title='Immortal · Your test character takes no damage';
}
const biomeNames={pine:'Iron Pines',frost:'Frostfields',scrub:'Amber Scrub',clay:'Red Cliffs',moor:'Ashen Moor'};
const view=new View($('#world'),game,prepared);
window.realmStartStage?.('Preparing controls…')
if(game.online)mountOwnerReview(game,view)
function applyStyleLink(){
  if(!['#ultra','#v2','#classic'].includes(location.hash))return;
  view.setQuality(location.hash==='#classic'?'high':'ultra');
  history.replaceState(null,'',location.pathname+location.search);
}
applyStyleLink();
window.addEventListener('hashchange',applyStyleLink);
mountGraphics(view);
mountPackArt(kitImage)
mountControlArt(controlImage)
const panels=createPanels(game,view);
game.aimSkyOrb=()=>{
  if(!game.skywatchAccess||game.hero.galleryY!==114)return
  if(Math.hypot(game.hero.x,game.hero.z-141)>2.5){game.walk(0,141);log('Approach the orb, then select it again.');return}
  panels.open('map')
  game.aimingOrb=true
}
const shortcutUI=mountShortcuts(game,view)
const map=createMap(game,view,()=>{if(game.hero.hp>0)panels.open('map')});
if(!adventureGame&&location.hash==='#test'){window.testGame={game,view,panels,map};mountGridInspector(game)}
const journal=createJournal(game,panels);
view.stairUI=mountStairs(game,view,()=>panels.current||journal.visible||game.social?.trade?.status==='open')
game.combatModifiers=a=>conditions(game.weather,a,game.party?.bonus||0);
const social=createSocialUI(game,actor=>journal.open('arena',actor.id));
const trade=game.online?createTradeUI(game,panels):null;
view.onPlayerMenu=(...args)=>social?.menu(...args);
view.onGateMenu=(gate,x,y)=>social.gateMenu(gate,x,y);
const stick=mountStick()
const keys=view.keys;
const labels={melee:'Melee',ranged:'Ranged',magic:'Magic'};
const actions=[
  ['1','sword','Melee','melee'],['2','bow','Ranged','ranged'],['3','staff','Magic','magic'],
  ['F','food','Eat · click again within 0.65s for grilled fish','eat'],['H','home','Teleport home','home'],
  ['I','bag','Bag','inventory'],['G','armor','Gear','equipment'],
  ['K','skills','Skills','skills'],['P','spells','Spells','spells'],['','prayer','Prayer','prayer']
];
mountEnamel()
document.querySelectorAll('#hud [data-art]').forEach(el=>el.innerHTML=controlArt(el.dataset.art)||emblem(el.dataset.art,icon));
mountAppearance(view,game);
$('#crossed').insertAdjacentHTML('beforeend',icon('sword'));
const buttons={};
const dockActions=['inventory','equipment','skills','spells','prayer'];
let lastTab='',lastTap=-Infinity;
for(const [key,image,label,id] of actions){
  const menu=dockActions.includes(id);
  const b=document.createElement('button');
  b.className=menu?'rim menuBtn':'hudSlot';
  b.setAttribute('aria-label',key?label+' ('+key+')':label);
  b.dataset.tip=label;
  b.innerHTML=(controlArt(menu?id:image)||emblem(menu?id:image,icon))+'<kbd>'+key+'</kbd>'+(menu?'<span>'+label+'</span>':'')+'<b></b>';
  if(!menu){
    const caption=document.createElement('span');
    caption.className='action-caption';
    caption.textContent=({home:'Home',eat:'Eat'})[id]||label;
    b.insertBefore(caption,b.lastChild);
  }
  if(menu){
    b.title=label;
    b.setAttribute('aria-controls','dock-content');
  }
  b.onclick=e=>{
    if(menu){
      const now=performance.now();
      const twice=e.detail!==0&&lastTab===id&&(e.detail===2||now-lastTap<(e.pointerType==='touch'?600:380));
      lastTab=twice?'':id;
      lastTap=now;
      if((twice||panels.tab===id)&&!panels.folded&&matchMedia('(max-width:739px),(max-height:519px),(pointer:coarse) and (max-width:1100px)').matches){panels.fold();hud();return}
    }
    execute(id);
  };
  if(['melee','ranged','magic','eat'].includes(id)){
    b.querySelector('kbd')?.remove()
    b.setAttribute('aria-label',label)
  }
  $(menu?'#menus':'#belt').append(b);
  buttons[id]=b;
}

const dockSection=$('#field-dock section')
const nav=$('#menus')
nav.replaceChildren(buttons.skills,buttons.equipment,buttons.inventory,buttons.prayer,buttons.spells)
dockSection.prepend(nav)
const foot=document.createElement('nav')
foot.className='pack-nav'
foot.setAttribute('aria-label','Field utilities')
dockSection.append(foot)
const runOrb=$('#run')
$('#hud').append(runOrb)
runOrb.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 32 32" aria-hidden="true" fill="currentColor"><circle cx="21" cy="5" r="3.5"/><path d="M10 8L17 7 23 13 29 12 30 15 22 17 18 14 16 19 21 22 21 31 17 31 17 24 11 21 8 26 1 27 1 23 6 22 13 11 10 12 6 17 3 15Z"/></svg>')
runOrb.onclick=()=>execute('run');
$('#retaliate').onclick=()=>game.toggleRetaliate();
let audio,music,effects,enabled=true,musicOn=true;
try{musicOn=localStorage.getItem('rift-music')!=='off'}catch{}
try{enabled=localStorage.getItem('rift-sound')!=='off'}catch{}
function unlock(){
  if(!enabled||!window.AudioContext)return;
  audio??=new AudioContext();
  effects??=createEffects(audio,game,ITEMS,volumes.effects);
  if(!music){music=createMusic(audio);music.volume(volumes.music)}
  if(audio.state==='suspended')audio.resume().catch(()=>{});
}
function tone(freq,end,duration){
  effects?.tone(freq,end,duration)
}
function soundIcon(){
  effects?.volume(enabled?volumes.effects:0)
  const b=$('#sound');
  b.title=enabled?'Mute sound':'Enable sound';
  b.setAttribute('aria-label',b.title);
  b.innerHTML='<svg viewBox="0 0 24 24" fill="currentColor"><path d="M2 9h4l6-5v16l-6-5H2Z"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="'+(enabled?'M15 8q4 4 0 8M18 5q7 7 0 14':'M16 9l6 6m0-6-6 6')+'"/></svg>';
}
soundIcon();
const musicBtn=$('#music');
function musicIcon(){
  musicBtn.textContent=musicOn?'♫':'♪';
  musicBtn.setAttribute('aria-pressed',String(musicOn));
  musicBtn.title=musicOn?'Mute music':'Enable music';
  musicBtn.setAttribute('aria-label',musicBtn.title);
  musicBtn.style.opacity=musicOn?'1':'.6'
}
musicIcon();
musicBtn.onclick=()=>{
  musicOn=!musicOn;
  if(musicOn&&!enabled){enabled=true;soundIcon()}
  musicIcon();unlock();
  try{localStorage.setItem('rift-music',musicOn?'on':'off');localStorage.setItem('rift-sound',enabled?'on':'off')}catch{}
}
$('#sound').onclick=()=>{
  enabled=!enabled;soundIcon();unlock();tone(490,740,.19);
  try{localStorage.setItem('rift-sound',enabled?'on':'off')}catch{}
};
const mixer=document.createElement('fieldset')
mixer.id='audio-mix'
mixer.innerHTML='<legend>Volume</legend>'
const volumes={effects:1,music:1}
for(const [channel,label,button] of [['effects','Sound effects',$('#sound')],['music','Music',musicBtn]]){
  const row=document.createElement('label'),slider=document.createElement('input'),out=document.createElement('output')
  slider.type='range';slider.min=0;slider.max=100;slider.value=100;slider.setAttribute('aria-label',label)
  const key='mep-volume-'+channel
  try{slider.value=localStorage.getItem(key)??'100'}catch{}
  const apply=()=>{
    volumes[channel]=Number(slider.value)/100
    out.textContent=slider.value+'%'
    if(channel==='music')music?.volume(volumes.music)
    else effects?.volume(enabled?volumes.effects:0)
  }
  slider.oninput=()=>{apply();try{localStorage.setItem(key,slider.value)}catch{}}
  slider.onchange=()=>{unlock();if(channel==='effects')tone(440,660,.16)}
  apply();row.append(label,slider,out);mixer.append(row)
}
const mute=document.createElement('div')
mute.append($('#sound'),musicBtn);mixer.append(mute)
$('#graphics-panel header').after(mixer)
$('#guide').onclick=()=>execute('guide');
addEventListener('pointerdown',unlock);
function log(text,special=false,type='game'){
  social.log(text,special,type);
}
const resumed=!!game.savedAt;
if(!game.saveIssue)game.save();
log(adventureGame?'Open Settings → World controls to invite or leave.':game.online?'Connected to Alderwatch. Your character lives here.':game.recovery||(resumed?'Progress restored.':'Welcome to Alderwatch.'),true);
if(game.legacy&&!game.kitClaimed&&!game.kills)log('Earlier character found. Open ? to restore it.',true);
if(game.saveIssue)log(game.saveIssue+' Open ? to back up your character.');
const saveStatus=$('#saveStatus');
$('#graphics').before(saveStatus)
$('#utilities').append($('#retaliate'))
const levelBadge=document.createElement('div')
levelBadge.id='wild-badge'
levelBadge.innerHTML=icon('skull')+'<b></b>'
$('#hud').append(levelBadge)
const shopButton=$('#test-shop-open')
if(shopButton)$('#hud').append(shopButton)
$('#graphics').title='Settings'
$('#graphics').setAttribute('aria-label','Settings')
$('#graphics-title').textContent='Settings'
const logout=document.createElement('button')
logout.id='leave-game';logout.className='rim';logout.type='button';logout.textContent='Log out'
logout.onclick=async()=>{
  if(!game.online){
    if(game.save())location.assign(soloMode?location.pathname:'/')
    else log('Save failed. You are still in the game.')
    return
  }
  logout.disabled=true
  try{
    const r=await fetch(adventureGame?'/adventure/leave':'/account/logout',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})
    if(!r.ok){
      logout.disabled=false
      log((await r.json()).error||'Could not log out. Check your connection.')
      return
    }
    location.replace(adventureGame?'/adventure':'/')
  }catch{logout.disabled=false;log('Could not log out. Check your connection.')}
}
logout.hidden=true;document.body.append(logout)
const profileName=devSlot?'Dev':'Normal'
saveStatus.title='Click to save and choose another character'
saveStatus.setAttribute('aria-label',profileName+' · Save and switch character')

if(game.online){
  saveStatus.title='Open Realm (J) · Exchange, party and rankings';
  saveStatus.setAttribute('aria-label','Open Realm (J)');
}
saveStatus.onclick=()=>{
  if(game.online)return journal.open();
  if(game.save()){if(soloMode)location.assign(location.pathname);else log('Character and bank saved.',true)}
  else {log(game.saveIssue);if(game.hero.hp>0)panels.open('guide')}
};
const friends=document.createElement('dialog')
friends.id='field-friends'
document.body.append(friends)
let friendPoll
friends.addEventListener('close',()=>clearInterval(friendPoll))
function openFriends(){
  if(friends.open)return
  friends.innerHTML='<form method="dialog"><button aria-label="Close">×</button></form><h2>'+emblem('friends',icon)+'Friends</h2>'+
    '<form class="add-friend"><input required maxlength="48" placeholder="Character name" aria-label="Character name" autocomplete="off"><button>Add friend</button></form>'+
    '<p role="status"></p><h3>Friends in this world</h3><section class="friend-list"></section>'
  const input=friends.querySelector('input'),status=friends.querySelector('p'),list=friends.querySelector('section')
  let stamp,token
  function draw(){
    if(token&&game.friendReply?.token===token){status.textContent=game.friendReply.text;token=null}
    const rows=(game.friends||[]).map(id=>{
      const info=game.friendRows?.find(r=>r.id===id)
      const a=game.rivals.find(a=>a.id===id)
      return info||{id,name:a?.name||'Adventurer',online:!!a,npc:!!a?.rosterId}
    })
    const party=game.social?.party?.map(p=>p.id)||[]
    const next=JSON.stringify([rows,party])
    if(stamp===next)return
    stamp=next
    list.replaceChildren()
    if(!rows.length)list.textContent='Your friends list is empty.'
    rows.sort((a,b)=>Number(b.online)-Number(a.online)||a.name.localeCompare(b.name))
    for(const {id,name,online,npc} of rows){
      const row=document.createElement('div'),label=document.createElement('span')
      label.textContent=name+(npc?' · NPC':'')
      const badge=document.createElement('small')
      badge.textContent=online?'Online':'Offline'
      badge.className=online?'present':''
      label.append(badge);row.append(label)
      if(online&&!party.includes(id)){
        const invite=document.createElement('button')
        invite.textContent='Invite'
        invite.onclick=()=>{game.socialAction('invite',id);friends.close()}
        row.append(invite)
      }
      const remove=document.createElement('button')
      remove.textContent='Remove'
      remove.onclick=()=>{token=null;status.textContent='';game.friend(id,false);draw()}
      row.append(remove);list.append(row)
    }
  }
  friends.querySelector('.add-friend').onsubmit=e=>{
    e.preventDefault()
    const name=input.value.trim()
    if(!name)return
    token=Date.now()
    const result=game.friendByName(name,token)
    status.textContent=game.online?(result===false?'Disconnected. Try again.':'Checking name…'):(result?'Friend added.':'Could not add that name.')
    if(!game.online)token=null
    draw()
  }
  draw()
  friends.showModal()
  clearInterval(friendPoll)
  friendPoll=setInterval(draw,500)
}
const exitPrompt=document.createElement('dialog')
exitPrompt.id='field-exit'
exitPrompt.innerHTML='<form method="dialog">'+emblem('logout',icon)+'<h2>Leave the realm?</h2><button value="stay" autofocus>Stay</button><button value="leave">Log out</button></form>'
if(adventureGame)exitPrompt.querySelector('h2').textContent='Leave this world? If you host, this ends the session for everyone.'
exitPrompt.onclose=()=>{if(exitPrompt.returnValue==='leave')logout.click()}
document.body.append(exitPrompt)
const utilities=[
 ['friends','Friends','party',openFriends],
 ['realm','Realm','map',()=>journal.open()],
 ['logout','Log out','',()=>{exitPrompt.returnValue='';exitPrompt.showModal()}],
 ['masteries','PvP Masteries','magic',()=>panels.openMasteries()],
 ['guide','Controls & saves','',()=>execute('guide')]
]
for(const [id,name,art,run] of utilities){
 const btn=document.createElement('button')
 btn.type='button';btn.dataset.utility=id;btn.title=name;btn.setAttribute('aria-label',name)
 btn.innerHTML=controlArt(id)||emblem(id==='masteries'?'magic':id,icon)
 btn.onclick=run;foot.append(btn)
}
const guideShortcut=document.createElement('button')
guideShortcut.textContent='Controls & saves'
guideShortcut.onclick=()=>{$('#graphics').click();execute('guide')}
mixer.after(guideShortcut)
if(!game.online)mixer.after(saveStatus)
$('#graphics').innerHTML=controlArt('settings')
$('#run > svg').outerHTML=controlArt('run')
$('#visitBank > svg').outerHTML=controlArt('bank')
const settings=$('#graphics-panel')
const advanced=document.createElement('details')
advanced.className='field-advanced'
advanced.innerHTML='<summary>Performance</summary>'
const perf=$('#perf-summary')
const diagnostic=document.createElement('label')
diagnostic.innerHTML='<input type="checkbox" id="diagnostic-hud"> Show frame rate and version'
const counters=diagnostic.firstElementChild
try{counters.checked=localStorage.getItem('mountain.counters')==='on'}catch{}
function setCounters(){
  document.documentElement.classList.toggle('show-counters',counters.checked)
}
counters.onchange=()=>{
  setCounters()
  try{localStorage.setItem('mountain.counters',counters.checked?'on':'off')}catch{}
}
setCounters()
advanced.append(diagnostic)
const captureHint=document.createElement('p')
captureHint.textContent='F10 hides or restores the interface. The game keeps running.'
advanced.append(captureHint)
perf.before(advanced)
while(advanced.nextElementSibling){
  const el=advanced.nextElementSibling
  advanced.append(el)
  if(el.id==='perf-export')break
}
settings.append(guideShortcut)
settings.querySelector('footer')?.remove()
const leaves=[document.createElement('div'),document.createElement('div')]
leaves.forEach((leaf,i)=>{leaf.className='folio';leaf.innerHTML='<h3>'+(i?'World & character':'Sound & display')+'</h3>'})
let right=false
for(const el of [...settings.children]){
 if(el.matches('header'))continue
 if(el.querySelector('#front-light'))right=true
 leaves[Number(right)].append(el)
}
const groundButton=document.createElement('button')
groundButton.type='button'
function showGroundGrid(on){
  view.showGroundGrid=on
  groundButton.textContent='Show ground grid · '+(on?'On':'Off')
  groundButton.setAttribute('aria-pressed',String(on))
}
showGroundGrid(false)
try{showGroundGrid(localStorage.getItem('rift-ground-grid')==='on')}catch{}
groundButton.onclick=()=>{
  showGroundGrid(!view.showGroundGrid)
  try{localStorage.setItem('rift-ground-grid',view.showGroundGrid?'on':'off')}catch{}
}
leaves[1].querySelector('h3').after(groundButton)
settings.append(...leaves)
if(adventureGame){
  // The private player package has no developer viewers or web-account service.
  settings.querySelectorAll('a[href="/atelier"],a[href="/welcome"],a[href="#performance"]').forEach(a=>a.remove())
  mountWorldControls(game,log)
}
const picker=document.createElement('div')
picker.className='quick-picker'
picker.setAttribute('role','group')
picker.hidden=true
for(const type of ['melee','magic']){
  buttons[type].setAttribute('aria-controls',type+'-picker')
  buttons[type].setAttribute('aria-expanded','false')
}
buttons.melee.dataset.tip='Choose attack style'
buttons.magic.dataset.tip='Quick spells'
$('#belt').append(picker)
const belt=mountBelt(game,buttons,execute,()=>showPicker(false))
function placePicker(){
  if(picker.hidden)return
  const b=belt.button(picker.dataset.type),box=b.getBoundingClientRect()
  const middle=box.left+box.width/2,half=picker.offsetWidth/2
  const shift=Math.max(half+5,Math.min(innerWidth-half-5,middle))-middle
  picker.style.left=(b.offsetLeft+b.offsetWidth/2+shift)+'px'
  picker.style.setProperty('--tip',(-shift)+'px')
  picker.style.maxHeight=Math.max(80,box.top-19)+'px'
}
addEventListener('resize',placePicker)
const quickSpells=Object.entries(SPELLS).sort((a,b)=>a[1].level-b[1].level)
let lastSpellInputs
function spellRows(){
  lastSpellInputs=null
  const counts=runeCounts(game)
  return game.hero.spellSlots.map((id,i)=>{
    const s=SPELLS[id],{locked,spent,hint}=runeStatus(game,s,counts)
    const selected=!s.instant&&game.hero.autocast&&game.spell===id
    const note=membersOnly(game,s)?'Members only':locked?'Magic '+s.level:spent?'Need runes':selected?'Auto on':s.instant?'Cast once':'Autocast'
    const choices=quickSpells.map(([key,v])=>'<option value="'+key+'" '+(id===key?'selected':'')+'>'+v.name+' · Lv '+v.level+'</option>').join('')
    return '<div class="quick-row"><button class="'+(spent?'spent':'')+'" data-hint="'+hint.replaceAll('"','&quot;')+'" data-cast="'+id+'" aria-pressed="'+selected+'" '+(locked?'disabled':'')+'>'+spellArt(s)+'<span>'+s.name+'<small>'+note+'</small></span></button><label title="Change spell" class="quick-edit">▾<select aria-label="Change spell '+(i+1)+'" data-bind="'+i+'">'+choices+'</select></label></div>'
  }).join('')
}
function showPicker(open,type){
  picker.hidden=!open
  for(const id of ['melee','magic'])belt.button(id)?.setAttribute('aria-expanded',String(open&&id===type))
  if(!open){picker.replaceChildren();return}
  picker.dataset.type=type
  picker.id=type+'-picker'
  picker.setAttribute('aria-label',type==='magic'?'Quick spells':'Melee attack style')
  const current=game.hero.stance||'balanced'
  picker.innerHTML=type==='magic'?spellRows():[
    ['accurate','Attack','attack'],['aggressive','Strength','strength'],
    ['defensive','Defence','shield'],['balanced','All three','xp']
  ].map(([id,skill,glyph])=>'<button data-style="'+id+'" aria-pressed="'+(id===current)+'">'+icon(glyph)+'<span>'+id+'<small>'+skill+' XP</small></span></button>').join('')
  placePicker()
}
picker.onchange=e=>{
  const select=e.target.closest('select[data-bind]')
  if(!select)return
  const slot=Number(select.dataset.bind),id=select.value
  if(!game.bindSpell(slot,id))return
  game.hero.spellSlots[slot]=id
  showPicker(true,'magic')
}
picker.onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  if(b.dataset.cast)game.setSpell(b.dataset.cast)
  else {game.setStyle('melee');game.setStance(b.dataset.style)}
  showPicker(false)
  tone(370,225,.095)
}
addEventListener('pointerdown',e=>{
  if(!picker.hidden&&!picker.contains(e.target)&&!belt.button('melee').contains(e.target)&&!belt.button('magic').contains(e.target))showPicker(false)
},true)
function execute(id){
  if(game.hero.hp<=0)return;
  if(id==='melee'||id==='magic'){game.setStyle(id);showPicker(picker.hidden||picker.dataset.type!==id,id);return}
  if(!picker.hidden)showPicker(false)
  if(dockActions.includes(id)){panels.open(id);tone(370,225,.095);return}
  if(panels.current===id){panels.close();return}
  if(['guide','map'].includes(id)){
    keys.clear();game.move(0,0);panels.open(id);
  }else{
    if(panels.current==='guide')return;
    if(id==='run')game.toggleRun();
    if(id==='ranged')game.setStyle(id);
    if(id==='eat'){
      if(game.hero.hp===game.hero.maxHp&&game.food)log('Already at full health.');
      else game.eat();
    }
    if(id==='home'){
      if(!game.combatTimer){panels.close();keys.clear();view.resetCamera()}
      game.home();
    }
  }
  tone(370,225,.095);
}
function travel(destination){
  if(game.hero.hp<=0)return;
  panels.close();
  keys.clear();
  game.move(0,0);
  if(game.area==='rift'){log('No services in Rift Isles. Use the exit gate or recall with H.');return}
  if(destination==='bank'){
    game.bank();
    log('Walking to the bank in '+(game.area==='arena'?'the duel arena':game.area==='mine'?'Emberpost':'Alderwatch')+'.',true);
  }else{
    game.shop();
    log(game.area==='arena'?'Walking to Garrick.':game.area==='mine'?'Walking to Sela in Emberpost.':game.kitClaimed?'Walking to Orin at Supplies.':'Walking to Orin. Choose Starter kit in the shop.',true);
  }
  tone(530,720,.15);
};

$('#visitBank').onclick=()=>travel('bank');
const movement=['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'];
addEventListener('keydown',e=>{
  if(document.getElementById('face-editor')?.open)return;
  const page=document.documentElement
  if(page.classList.contains('hide-game-ui')&&(e.code==='Escape'||e.code==='F10')){
    if(!e.repeat)page.classList.remove('hide-game-ui')
    e.preventDefault()
    return
  }
  if(e.code==='F10'&&!e.repeat&&!e.defaultPrevented&&!e.altKey&&!e.metaKey&&!e.ctrlKey&&!panels.current&&settings.hidden&&
      !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)){
    page.classList.add('hide-game-ui')
    e.preventDefault()
    return
  }
  if(e.defaultPrevented||e.ctrlKey||e.altKey||e.metaKey||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
  unlock();
  if(journal.visible)return;
  if(e.code==='Escape'){
    if(e.repeat||game.hero.hp<=0)return;
    if(view.outfitCamera){view.previewOutfit();return}
    if(!picker.hidden){showPicker(false);return}
    if(social?.dismiss()||trade?.dismiss())return;
    if(panels.current)panels.close();
    else {panels.dismiss();game.goal=null;game.target(null);keys.clear()}
    return;
  }
  if(game.social?.trade?.status==='open')return;
  if(movement.includes(e.code)){
    if(!panels.current||e.code.startsWith('Key')){e.preventDefault();keys.add(e.code)}
    return;
  }
  if(e.repeat)return;
  if(belt.press(e.code)){e.preventDefault();return}
  const action=actions.find(([key])=>e.code===(isNaN(+key)?'Key':'Digit')+key);
  if(action&&!['melee','ranged','magic','eat'].includes(action[3]))execute(action[3]);
  else if(e.key==='?')execute('guide');

  else if(e.code==='KeyR')execute('run');
  else if(e.code==='KeyM')execute('map');
  else if(e.code==='KeyB')travel('bank');
  else if(e.code==='KeyL')journal.open('logs');
  else if(e.code==='KeyJ'&&game.online)journal.open();
});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',()=>{keys.clear();game.move(0,0);game.save()});
addEventListener('pagehide',()=>game.save());
document.addEventListener('visibilitychange',()=>{if(document.hidden)game.save()});
addEventListener('storage',event=>{
  if(!game.online&&event.key==='wilds-save-v2'&&event.newValue!==game.lastRaw){
    game.saveIssue='Newer save in another tab.';
    log('Another tab has saved. Refresh here to resume it.');
  }
});
addEventListener('resize',()=>view.resize());
function handle(e){
  journal.record(e);
  if(e.text)log(e.text,['kill','loot','level'].includes(e.type),e.channel||e.type);
  if(e.type==='lootMenu'){keys.clear();panels.open('loot',e.id)}
  if(e.type==='innOpen')journal.open('travel');
  if(e.type==='shop'||e.type==='bank')panels.open(e.type);
  if(e.type==='exchangeOpen'||e.type==='arenaOpen')journal.open(e.type==='exchangeOpen'?'exchange':'arena');
  if(e.type==='attack'&&(e.actorId==='hero'||e.targetId==='hero')){
    if(panels.current&&panels.current!=='loot')panels.close();
  }
  if(e.type==='death'){keys.clear();panels.close()}
}
let lastZoneKind;
function text(el,value){if(el.textContent!==String(value))el.textContent=value}
// The HUD shell persists for the lifetime of this game.
const hudNodes=new Map()
function hudNode(selector){
  let node=hudNodes.get(selector)
  if(!node){node=$(selector);hudNodes.set(selector,node)}
  return node
}
let lastGold,lastEnergy,lastBiome,lastCombatMode
const meterValues=new WeakMap()
function meter(selector,value,max,prefix=null){
  const m=hudNode(selector),previous=meterValues.get(m)
  if(previous&&previous.value===value&&previous.max===max&&previous.prefix===prefix)return
  meterValues.set(m,{value,max,prefix})
  compassMeter(m,value,max)
  if(prefix!==null)text(m.lastElementChild,prefix+value+' / '+max);
  const fill=m.firstElementChild,scale='scaleX('+(value/max)+')';
  if(fill.style.transform!==scale)fill.style.transform=scale;
}
const updatePrayer=mountPrayer(game,panels)
const recoveryLabel=document.createElement('output')
recoveryLabel.setAttribute('aria-label','Weapon recovery')
recoveryLabel.id='weapon-ready'
recoveryLabel.title='Weapon recovery'
$('#combatStrip').prepend(recoveryLabel)
const specialButton=hudNode('#special')
specialButton.innerHTML='<span class="charge"></span><strong></strong>'
specialButton.onclick=()=>{
  if(specialButton.hidden||game.social?.trade?.status==='open')return
  unlock()
  showPicker(false)
  game.toggleSpecial()
  updateSpecial()
}
const doubleButton=document.createElement('button')
doubleButton.textContent='×2'
doubleButton.title='Queue two specials at normal weapon speed'
doubleButton.setAttribute('aria-label',doubleButton.title)
doubleButton.className='rim'
doubleButton.style.cssText='padding:3px 8px;min-height:30px'
doubleButton.onclick=()=>{if(game.social?.trade?.status!=='open')game.chainSpecial()}
specialButton.after(doubleButton)
function weaponMeter(){
  let remaining=0,stamp=0,duration=0,attackTick
  return ()=>{
    const cd=game.hero.cd||0
    // Repeated Realm snapshots within one tick must not restart interpolation.
    const newAttack=game.hero.attackTick!==attackTick
    if(cd!==remaining||newAttack){
      attackTick=game.hero.attackTick
      if(cd>remaining||newAttack||!cd)duration=Math.max(cd,game.hero.recovery||0,.01)
      remaining=cd
      stamp=(game.recoveryStamp??performance.now())-1000*(game.transitEstimate||0)
    }
    // Solo debt stops during pauses. Never predict past one unconfirmed tick.
    const elapsed=game.online?(performance.now()-stamp)/1000:(game.debtMs||0)/1000
    const cooldown=cd>0?Math.max(.01,cd-Math.min(.6,Math.max(0,elapsed))):0
    const fill=cd>0?Math.min(99,Math.floor(100*(1-cooldown/duration))):100
    return {cooldown,fill}
  }
}
const readWeaponMeter=weaponMeter()
function updateSpecial(){
  const {cooldown,fill}=readWeaponMeter()
  if(recoveryLabel.dataset.fill!==String(fill)){
    recoveryLabel.dataset.fill=String(fill)
    recoveryLabel.style.setProperty('--charged',fill+'%')
  }
  const label=cooldown>0?(Math.ceil(cooldown*10)/10).toFixed(1)+' s':'Ready'
  if(label!==recoveryLabel.textContent)recoveryLabel.textContent=label


  updatePrayer()
  const h=game.hero
  const spec=h.armed&&ITEMS[game.equipped.weapon]?.special
  const hidden=!spec||h.hp<=0
  const chainTip=spec?.instant?'Spend 100 energy for two instant blows. Time with a ready swing for three hits.':'Queue two specials at normal weapon speed'
  if(doubleButton.title!==chainTip){doubleButton.title=chainTip;doubleButton.setAttribute('aria-label',chainTip)}
  doubleButton.hidden=hidden||spec.cost>50
  doubleButton.disabled=hidden||h.specialEnergy<spec.cost*2
  if(specialButton.hidden!==hidden)specialButton.hidden=hidden
  if(hidden)return
  const energy=Math.floor(h.specialEnergy??100)
  const ready=energy>=spec.cost
  const state=energy+'% · '+(h.specialQueued?(h.doubleStrike?'Queued ×2':'Queued'):'Cost '+spec.cost)
  if(specialButton.dataset.energy===String(energy)&&specialButton.dataset.state===state&&specialButton.dataset.skill===spec.name)return
  specialButton.dataset.energy=String(energy)
  specialButton.style.setProperty('--charge',energy+'%')
  specialButton.dataset.state=state
  specialButton.dataset.skill=spec.name
  specialButton.disabled=!ready
  specialButton.setAttribute('aria-pressed',String(!!h.specialQueued))
  specialButton.title=spec.name+' · '+spec.desc+' ('+spec.cost+' energy, +10 every 30s) · Click to queue or cancel'
  specialButton.setAttribute('aria-label','Special attack · '+spec.name+' · '+energy+' of 100 energy · costs '+spec.cost+' · '+state)
  text(specialButton.querySelector('strong'),state)
}
const refreshTouch=mountTouchLayout(game,panels,execute,ITEMS,MAX_MANA)
mountCompassVitals(execute)
const training=watchTraining(game,log)
function hud(){
  training(performance.now(),panels.current||journal.visible)
  const h=game.hero;
  if(!picker.hidden&&h.hp<=0)showPicker(false)
  if(!picker.hidden&&picker.dataset.type==='magic'){
    const inputs=JSON.stringify([game.bag,game.testRunes,game.testUnlock,game.iceMember,game.levels.magic])
    if(inputs!==lastSpellInputs){
      lastSpellInputs=inputs
      const counts=runeCounts(game)
      for(const btn of picker.querySelectorAll('[data-cast]')){
        const s=SPELLS[btn.dataset.cast],state=runeStatus(game,s,counts)
        if(btn.dataset.hint===state.hint&&btn.disabled===state.locked)continue
        btn.dataset.hint=state.hint
        btn.disabled=state.locked
        btn.classList.toggle('spent',state.spent)
        btn.querySelector('small').textContent=membersOnly(game,s)?'Members only':state.locked?'Magic '+s.level:state.spent?'Need runes':s.instant?'Cast once':'Autocast'
      }
    }
  }
  const issue=String(!!game.saveIssue);
  if(saveStatus.dataset.issue!==issue)saveStatus.dataset.issue=issue;
  text(saveStatus,game.online?(game.connected?'Realm':'Offline'):game.saveIssue?'Unsaved':soloMode?profileName+' ✓':'Saved')
  if(soloMode&&saveStatus.dataset.saved!==String(game.savedAt)){
    saveStatus.dataset.saved=String(game.savedAt)
    saveStatus.title=profileName+' · Saved '+new Date(game.savedAt).toLocaleTimeString()+' · Click to save and switch'
  }
  updateSpecial()
  refreshTouch()
  meter('.life',h.hp,h.maxHp,'');
  const manaNow=Math.floor(game.mana??MAX_MANA)
  meter('.mana',manaNow,MAX_MANA,'Mana  ')
  const manaBar=hudNode('.mana')
  if(manaBar.ariaValueNow!==String(manaNow))manaBar.ariaValueNow=String(manaNow)
  const life=hudNode('.life'),health='Health '+h.hp+' of '+h.maxHp+(game.testImmortal?', immortal':'')
  if(life.getAttribute('aria-label')!==health)life.setAttribute('aria-label',health)
  text(hudNode('#combatLvl b'),h.level);
  if(lastGold!==game.gold)text(hudNode('#wallet em'),(lastGold=game.gold).toLocaleString('en-US'));
  text(hudNode('#wallet strong'),game.kills);
  const auto=hudNode('#retaliate')
  text(auto,h.autoRetaliate?'Auto on':'Auto off')
  if(auto.ariaPressed!==String(!!h.autoRetaliate))auto.setAttribute('aria-pressed',String(!!h.autoRetaliate))
  const run=hudNode('#run'),energy=Math.floor(game.energy);
  run.classList.toggle('selected',game.running);
  if(run.getAttribute('aria-pressed')!==String(game.running))run.setAttribute('aria-pressed',game.running);
  const runName=(game.running?'Run on':'Run off')+' · '+(game.testImmortal?'Unlimited':energy+'% energy')
  if(run.title!==runName){run.title=runName;run.setAttribute('aria-label',runName)}
  text(hudNode('.energy b'),game.testImmortal?'∞':energy+'%');
  if(lastEnergy!==game.energy){
    run.style.setProperty('--power',game.energy+'%')
    hudNode('.energy div').style.transform='scaleX('+(lastEnergy=game.energy)/100+')'
  }
  const risk=hudNode('#risk');if(risk.hidden!==!h.skull)risk.hidden=!h.skull;
  if(h.skull){
    const seconds=Math.ceil(h.skull)
    if(!risk.firstElementChild.innerHTML)risk.firstElementChild.innerHTML=icon('skull')
    text(risk.lastElementChild,Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'))
  }
  const area=game.area,lastTown=game.inTown
  const dungeon=area==='rift'&&dungeonAt(h.x)
  const mine=area==='mine'&&mineZones[mineComponent(h.x,h.z)]
  const zoneKind=lastTown?'SAFE ZONE':dungeon?'PRIVATE':mine?'SHARED':area==='mine'?'MINE':'WILDERNESS'
  if(lastZoneKind!==zoneKind){
    lastZoneKind=zoneKind
    hudNode('#zone').classList.toggle('wild',zoneKind==='WILDERNESS')
    text(hudNode('#zone small b'),zoneKind)
    hudNode('#zone small span').innerHTML=icon(zoneKind==='WILDERNESS'?'skull':'shield')
  }
  // The expedition badge already gives the name, floor and party claims.
  text(hudNode('#zone h1'),dungeon?'Dungeon':mine?mine.name:area==='arena'?'Duel Arena':
    area==='mine'?(lastTown?'Emberpost':'Old Mine'):area==='rift'?'Rift Isles':lastTown?'Alderwatch':huntingArea(h.x,h.z).name);
  const bank=hudNode('#visitBank');if(bank.hidden!==(area==='rift'))bank.hidden=area==='rift';
  const danger=game.wildLevel;
  const biome=area==='wild'&&danger?region(h.x,h.z):null
  const combat=hudNode('#combatArea')
  const mode=danger?(multiAt(h)?'⚔ MULTI COMBAT':'SINGLE COMBAT'):area==='rift'||area==='mine'?'MULTI · PvE':''
  text(combat,mode)
  if(levelBadge.hidden!==!danger)levelBadge.hidden=!danger
  if(danger){
    text(levelBadge.lastElementChild,'Lv '+danger)
    if(levelBadge.title!==mode)levelBadge.title=mode
    levelBadge.classList.toggle('multi',mode.includes('MULTI'))
  }
  if(lastCombatMode!==mode){
    lastCombatMode=mode
    combat.style.color=mode.includes('MULTI')?'#ff966b':'#ffe2ad'
  }
  const local=HABITATS[biome]
  if(lastBiome!==biome){
    lastBiome=biome
    const zoneTitle=hudNode('#zone h1')
    zoneTitle.style.color=local?'#'+local.tint.toString(16).padStart(6,'0'):''
    zoneTitle.title=local?biomeNames[biome]+' · '+local.element:''
  }
  if(danger)text(hudNode('#zone small b'),(area==='rift'?'BRUTAL · LV ':'WILD LEVEL ')+game.wildLevel+(game.weather&&game.weather!=='Clear'?' · '+game.weather:''));
  text(hudNode('#range'),danger?(local?local.element+' · ':'')+'Fight Lv '+Math.max(1,h.level-danger)+' to '+Math.min(99,h.level+danger):'');
  for(const id in labels){
    const b=belt.find(id),active=h.style===id;if(!b)continue;
    if(b.classList.toggle('selected',active)!==(b.getAttribute('aria-pressed')==='true'))b.setAttribute('aria-pressed',active);
  }
  const spell=SPELLS[game.spell];
  const ammo=id=>game.bag.reduce((n,item)=>n+(item===id),0);
  const casts=!spellAccess(game,spell)?0:Math.min(...Object.entries(spellCost(spell,h,ITEMS)).map(([id,n])=>Math.floor((ammo(id)+(game.testRunes?.[id]||0))/n)));
  const shot=h.style==='ranged'?projectileFor(h,ITEMS[game.equipped.weapon]?.ammo||'arrow'):h.quiver?.id||'arrow';
  const remaining=ammo(shot)+(h.quiver?.id===shot?h.quiver.n:0);
  if(belt.find('ranged'))text(belt.find('ranged').lastChild,remaining);
  if(belt.find('magic'))text(belt.find('magic').lastChild,casts);

  if(belt.find('eat'))text(belt.find('eat').lastChild,game.food);
  belt.refresh()
  text(buttons.skills.lastChild,game.points||'');
  if(belt.find('home'))text(belt.find('home').lastChild,game.combatTimer?Math.ceil(game.combatTimer)+'s':'');
  for(const id of dockActions){
    const active=!panels.folded&&panels.tab===id;
    buttons[id].classList.toggle('selected',active);
    if(buttons[id].ariaPressed!==String(active))buttons[id].ariaPressed=String(active);
    if(buttons[id].ariaExpanded!==String(active))buttons[id].ariaExpanded=String(active);
  }
}
// A slow draw must not strand clicks behind minutes of unserved Solo ticks.
// Drain only time already accrued, in bounded batches. Yield between batches.
let catchingUp=false
function catchUpSolo(){
  catchingUp=false
  if(document.hidden||game.online||game.staleTab||panels.current==='guide'||panels.current==='death'||game.hero.hp<=0||game.debtMs<TICK_MS)return
  serviceRoutes(2)
  game.update(0)
  scheduleCatchUp()
}
function scheduleCatchUp(){
  if(!catchingUp&&!game.online&&game.debtMs>=TICK_MS){
    catchingUp=true
    setTimeout(catchUpSolo,0)
  }
}
const pacing=framePacer();
let last=performance.now(),lastHud=-Infinity;
function frame(now){
  // This session cannot regain control without a refresh.
  if(game.staleTab){window.realmStartStage?.();view.renderer.dispose();return}
  const start=performance.now()
  if(document.hidden){pacing.reset();last=now;requestAnimationFrame(frame);return}
  if(!pacing.draw(now)){requestAnimationFrame(frame);return}
  view.paced=pacing.limited
  // The first animation timestamp can predate a long synchronous world build.
  const elapsed=Math.max(0,(now-last)/1000),dt=Math.min(.1,elapsed);last=now;
  if(journal.visible||game.social?.trade?.status==='open'||document.activeElement?.tagName==='INPUT')keys.clear();
  const held=k=>Number(keys.has('Arrow'+k));
  if(panels.current||!game.hero.hp||journal.visible||game.social?.trade?.status==='open'||document.activeElement?.matches('input,textarea'))stick.reset()
  const x=stick.x||held('Right')-held('Left'),z=stick.z||held('Down')-held('Up');
  if(x||z||panels.current||journal.visible||game.social?.trade?.status==='open')shortcutUI?.cancel()
  const c=Math.cos(view.yaw),s=Math.sin(view.yaw);
  if(panels.current||!game.hero.hp)game.move(0,0);
  else game.move(x*c+z*s,z*c-x*s);
  if(panels.current==='death'&&game.hero.hp>0){
    panels.close();keys.clear();view.resetCamera();log('Back in Alderwatch.',true)
  }
  const paused=!game.online&&(panels.current==='guide'||panels.current==='death');
  if(!game.online)game.weather=forecast();
  if(!paused&&!game.online)serviceRoutes(2)
  if(!paused||game.online)game.update(game.online?dt:elapsed);
  if(!paused)scheduleCatchUp()
  music?.update(game.inTown,enabled&&musicOn,
    game.area==='wild' && !game.inTown ? region(game.hero.x,game.hero.z) : undefined);
  if(offlineMarket&&panels.current==='shop'){offlineMarket.expire();game.market=offlineMarket.snapshot()}
  const events=game.events.splice(0);
  effects?.frame(events);
  events.forEach(handle);
  if(game.hero.hp<=0||panels.current||!settings.hidden)
    if(document.documentElement.classList.contains('hide-game-ui'))document.documentElement.classList.remove('hide-game-ui')
  if(game.hero.hp<=0&&panels.current!=='death')panels.open('death');
  const updated=performance.now()
  view.update(paused?0:dt,events);
  shortcutUI?.update(now)
  view.stairUI.update()
  const drawn=performance.now()
  if(now-lastHud>=(view.underLoad?95:48)||events.length&&now-lastHud>32){hud();panels.update();awardUI(game,command=>game.undergroundAction(command),effects?.warn);journal.update();social?.update();trade?.update();lastHud=now}
  map.update(view.underLoad);
  window.realmStartStage?.()
  sampleFrame(now,start,updated,drawn,view,game)
  pacing.finish(now,performance.now()-start)
  requestAnimationFrame(frame);
}
window.realmStartStage?.('Waiting for first frame…')
requestAnimationFrame(frame);
}




// Only the opt-in loopback realm reports a build. Solo keeps its browser state.
if(typeof __PRIVATE_BUILD__!=='undefined'&&location.hostname==='127.0.0.1'&&
    document.documentElement.dataset.mode!=='solo'){
  const checkBuild=async()=>{
    try{
      const r=await fetch('/private-build',{cache:'no-store'})
      if(!r.ok)return
      const {revision}=await r.json()
      if(revision&&revision!==__PRIVATE_BUILD__){location.reload();return}
    }catch{}
    setTimeout(checkBuild,4000)
  }
  setTimeout(checkBuild,4000)
}
