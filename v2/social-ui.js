import {clientVersion,clientStamp} from './client-version.js'
import {phoneQuery} from './phone-controls.js'
import {FLIGHTS} from './glider.js'
import {sparringPosts} from './duel-venue.js'
import './social-ui.css';

function element(parent,tag,cls='',text=''){
  const el=document.createElement(tag);
  el.className=cls;
  el.textContent=text;
  parent.append(el);
  return el;
}
function button(parent,label,click){
  const el=element(parent,'button','',label);
  el.type='button';
  el.onclick=()=>{el.blur();click()};
  return el;
}

export function createSocialUI(game,arena){
  const hud=document.querySelector('#hud');
  const root=element(hud,'div','social');
  const party=element(root,'section','companions');
  const chat=element(root,'section','realmChat');
  element(chat,'span','clientVersion','V'+clientVersion+' · '+clientStamp+' · '+(location.pathname==='/adventure/play'?'Adventure':document.documentElement.dataset.mode==='solo'?'Solo':'Realm'))
  party.hidden=true;
  document.querySelector('#battleLog')?.remove();
  chat.setAttribute('aria-label','Realm messages');
  const bar=element(chat,'div','chatTabs');
  const log=element(chat,'div','messages');
  log.setAttribute('role','log');
  log.setAttribute('aria-label','Message history');
  log.tabIndex=0;
  const form=element(chat,'form');
  form.hidden=!game.online;
  const tabs=game.online?['All','Chat','Game','Kills']:['All','Game','Kills'];
  const history=[];
  const preference='riftmarch.messages.'+(game.online?'online':'offline');
  let active='All',collapsed=false,following=true;
  const atEnd=()=>log.scrollHeight-log.scrollTop-log.clientHeight<12;
  // Keep new messages visible across window and soft-keyboard changes.
  // A player reading earlier lines keeps their own scroll position.
  log.addEventListener('scroll',()=>{if(!collapsed)following=atEnd()},{passive:true});
  new ResizeObserver(()=>{
    if(!collapsed&&following)log.scrollTop=log.scrollHeight;
  }).observe(log);
  try{
    const saved=JSON.parse(localStorage.getItem(preference));
    if(tabs.includes(saved?.active))active=saved.active;
    collapsed=innerWidth<=739||matchMedia(phoneQuery).matches||saved?.collapsed===true;
  }catch{}
  const filters=tabs.map(name=>button(bar,name,()=>{
    close();
    active=name;
    refresh();
    log.focus({preventScroll:true});
  }));
  const toggle=button(bar,'Hide',()=>{
    close();
    collapsed=!collapsed;
    refresh();
  });
  function refresh(){
    chat.classList.toggle('collapsed',collapsed);
    toggle.textContent=collapsed?'Show chat':'Hide';
    if(!game.online&&collapsed)toggle.textContent='Show log';
    toggle.setAttribute('aria-expanded',String(!collapsed));
    filters.forEach(el=>el.setAttribute('aria-pressed',String(el.textContent===active)));
    try{localStorage.setItem(preference,JSON.stringify({active,collapsed}))}catch{}
    render(true);
  }
  function render(force=false){
    if(collapsed)return;
    following=force||atEnd();
    const rows=history.filter(row=>active==='All'||active===row.kind);
    log.replaceChildren(...rows.map(row=>row.line));
    if(!rows.length)element(log,'div','quiet',active==='Kills'?'No kills yet.':'No messages yet.');
    if(following)log.scrollTop=log.scrollHeight;
  }
  function record(kind,line){
    line.title=line.textContent;history.push({kind,line});
    if(history.length>150)history.shift();
  }
  function gameMessage(text,special,type){
    const line=document.createElement('div');
    line.textContent=text;
    const kill=type==='kill';
    line.className=kill?'kill':special?'reward':'';
    record(kill?'Kills':'Game',line);
    render();
  }
  refresh();
  // A roster change must never redirect a pending Party draft.
  let lostParty=false;
  const channel=button(form,'World',()=>{
    lostParty=false;
    input.setCustomValidity('');
    channel.removeAttribute('title');
    channel.textContent=channel.textContent==='World'?'Party':'World';
    open();
  });
  const input=element(form,'input');
  input.placeholder=matchMedia('(pointer:coarse)').matches?'Tap to chat':'Enter to chat';
  input.setAttribute('aria-label','Chat message');
  input.autocomplete='off';
  input.title='Up to 93 characters';
  input.addEventListener('input',()=>{
    if(!input.value){
      lostParty=false;
      input.setCustomValidity('');
      channel.removeAttribute('title');
      channel.disabled=!game.social?.party?.length;
      if(channel.disabled)channel.textContent='World';
    }
    if(input.value.length>93)input.value=Array.from(input.value).slice(0,93).join('');
  });
  const send=element(form,'button','send','Send');
  send.type='submit';
  const viewport=window.visualViewport;
  const keyboardSpace=()=>{
    if(viewport&&chat.classList.contains('writing')){
      chat.style.setProperty('--keyboard',Math.max(0,innerHeight-viewport.height-viewport.offsetTop)+'px');
    }
  };
  viewport?.addEventListener('resize',keyboardSpace);
  viewport?.addEventListener('scroll',keyboardSpace);
  const popup=element(root,'section','playerMenu rim');
  popup.hidden=true;
  const act=(...args)=>game.socialAction(...args);
  function open(){
    popup.hidden=true;
    if(active!=='All'&&active!=='Chat'){active='Chat';refresh()}
    chat.classList.add('writing');
    keyboardSpace();
    input.focus();
    log.scrollTop=log.scrollHeight;
  }
  function close(){
    chat.classList.remove('writing');
    input.blur();
    log.scrollTop=log.scrollHeight;
  }
  input.onfocus=()=>{if(!chat.classList.contains('writing'))open()};
  form.onsubmit=e=>{
    e.preventDefault();
    const text=input.value.trim();
    if(text&&channel.textContent==='Party'&&(lostParty||!game.social?.party?.length)){
      input.setCustomValidity('Party ended. Switch to World or clear this draft.');
      input.reportValidity();
      return;
    }
    if(text&&act('chat',text,channel.textContent.toLowerCase())===false){
      const line=document.createElement('div');
      line.textContent='Message not sent. Your draft is saved here. Try again.';
      record('Chat',line);
      render(true);
      open();
      return;
    }
    input.value='';
    close();
  };
  function dismiss(){
    if(!popup.hidden){popup.hidden=true;return true}
    if(chat.classList.contains('writing')){close();return true}
    return false;
  }
  document.addEventListener('pointerdown',e=>{
    if(!popup.contains(e.target))popup.hidden=true;
    if(!chat.contains(e.target)&&chat.classList.contains('writing'))close();
  },true);
  document.addEventListener('keydown',e=>{
    if(e.isComposing||e.defaultPrevented||document.querySelector('#journal[open]'))return;
    if(e.key==='Escape'&&chat.classList.contains('writing')){
      e.preventDefault();close();return;
    }
    if(e.key==='Enter'&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&
       !e.target.closest('button,input,textarea,select,[contenteditable]')&&
       input.getClientRects().length&&!document.querySelector('#player-trade[data-status=open], #field-panels:not([hidden])')){
      e.preventDefault();open();
    }
  });
  function gateMenu(gate,x,y){
    dismiss()
    popup.replaceChildren()
    element(popup,'strong','',gate.name)
    if(gate.toX===700)element(popup,'small','','Brutal PvP · No safe zone')
    if(gate.kind==='glider'){
      element(popup,'small','','One-way flights into the wilderness')
      for(const route of FLIGHTS)button(popup,route.name,()=>{popup.hidden=true;game.glide(route.id)})
    }else button(popup,'Enter',()=>{popup.hidden=true;game.enterGate(gate.id)})
    button(popup,'Cancel',()=>{popup.hidden=true})
    popup.hidden=false
    popup.style.left=Math.max(6,Math.min(x,innerWidth-popup.offsetWidth-6))+'px'
    popup.style.top=Math.max(6,Math.min(y,innerHeight-popup.offsetHeight-6))+'px'
  }
  function menu(actor,x,y,others=[],options={right:true}){
    dismiss();
    if(actor.id===game.social?.selfId)return;
    popup.replaceChildren();
    const label=a=>a.name+' · Lv '+a.level+(a.id===game.targetId?' · Target':'')
    element(popup,'strong','',label(actor));
    let first
    const action=(label,fn)=>{
      const run=()=>{options.cancelPending?.();fn()}
      first??=run
      return button(popup,label,()=>{popup.hidden=true;run()})
    }
    if(game.canFight(actor))action('Attack',()=>{if(game.canFight(actor))game.target(actor.id)}).className='attack'
    if(options.climb)action(...options.climb)
    if(options.tomato)action('Throw tomato',options.tomato)
    const ally=()=>(actor.player||actor.rosterId)&&game.social.party.some(p=>p.id===actor.id);
    if(sparringPosts.has(actor.id)){
      element(popup,'small','','Practice fighter · '+actor.style);
      if(!game.inDuel())action('Practice duel',()=>arena(actor));
    }else if(actor.rosterId){
      element(popup,'small','','NPC - '+actor.interest)
      const friend=game.friends.includes(actor.id)
      action(friend?'Remove Friend':'Friend request',()=>game.friend(actor.id,!friend))
      if(!ally()&&game.social.party.length<5)action('Invite to party',()=>act('invite',actor.id))
    }else if(actor.player){
      action('Duel',()=>arena(actor));
      const friend=game.friends.includes(actor.id);
      action(friend?'Remove Friend':'Add Friend',()=>game.friend(actor.id,!friend));
      const companion=/^bot[0-4]$/.test(actor.id),leader=game.social.leaders?.[actor.id];
      if(!ally()&&game.social.party.length<5&&!leader&&(!companion||!game.social.party.length||game.social.party[0].id===game.social.selfId))
        action(companion?'Recruit companion':'Invite to Group',()=>act('invite',actor.id));
      if(companion&&leader)element(popup,'small','',leader===game.social.selfId?'Your companion':'Already following a leader');
      const following=game.following===actor.id;
      action(following?'Stop Following':'Follow',()=>following?game.target(null):game.follow(actor.id));
      action('Trade',()=>act('trade',actor.id));
    }
    if(options.right)for(const other of others)action('Select '+label(other),()=>{
      const live=game.rivals.find(a=>a.id===other.id&&a.hp>0&&!a.dormant)
      if(!live)return
      const ids=new Set([actor,...others].map(a=>a.id))
      menu(live,x,y,game.rivals.filter(a=>ids.has(a.id)&&a.id!==live.id&&a.hp>0&&!a.dormant),{...options,right:true,tomato:null})
    })
    if(options.walk)action('Walk here',options.walk)
    if(!options.right)return first?.()
    popup.hidden=false;
    const dock=document.querySelector('#field-dock section').getBoundingClientRect();
    const safeRight=dock.width>=innerWidth*.85?innerWidth:dock.left-6;
    const safeBottom=dock.width>=innerWidth*.85?dock.top-6:innerHeight;
    popup.style.maxHeight=Math.max(96,safeBottom-12)+'px'
    popup.style.overflowY='auto'
    popup.scrollTop=0
    popup.style.left=Math.max(6,Math.min(x,safeRight-popup.offsetWidth-6))+'px';
    popup.style.top=Math.max(6,Math.min(y,safeBottom-popup.offsetHeight-6))+'px';
  }
  let lastRoster,lastChat;
  function update(){
    if(!game.social)return;
    const {party:members,invite,chat:messages}=game.social;
    const roster=JSON.stringify([members,invite]);
    if(roster!==lastRoster){
      lastRoster=roster;
      party.replaceChildren();
      party.hidden=!members.length&&!invite;
      if(!members.length&&channel.textContent==='Party'&&input.value.trim()){
        lostParty=true;
        channel.title='Party ended. Click to switch to World.';
      }
      channel.disabled=!members.length&&!lostParty;
      if(!members.length&&!lostParty)channel.textContent='World';
      if(invite){
        element(party,'div','',invite.name+' invites you');
        const row=element(party,'div','invite');
        button(row,'Accept',()=>act('acceptParty',invite.id));
        button(row,'Decline',()=>act('declineParty'));
      }
      if(members.length){
        const head=element(party,'header','','Party '+members.length+'/5');
        button(head,'Leave',()=>act('leaveParty'));
        for(const p of members.slice(0,5)){
          const row=element(party,'div','member');
          element(row,'span','',p.name);
          element(row,'small','','Lv '+p.level);
          const hp=element(row,'div','health');
          hp.setAttribute('aria-label',p.name+' health');
          hp.style.setProperty('--hp',Math.min(100,Math.max(0,100*p.hp/(p.maxHp||1)))+'%');
        }
      }
    }
    const recent=messages;
    const key=recent.at(-1)?.id??0;
    if(key===lastChat)return;
    const previous=recent.findIndex(m=>m.id===lastChat);
    lastChat=key;
    const now=performance.now();
    game.speech??=new Map();
    for(const [id,m] of game.speech)if(m.until<=now)game.speech.delete(id);
    for(const m of recent.slice(previous+1)){
      if(m.remaining>0&&m.speaker)game.speech.set(m.speaker===game.social.selfId?'hero':m.speaker,
        {text:m.text,party:m.channel==='party',until:now+m.remaining});
      const line=document.createElement('div');
      const group=m.channel==='party';
      element(line,'b',group?'group':'',(group?'[Party] ':'')+m.name+': ');
      line.append(m.text);
      record('Chat',line);
    }
    render();
  }
  update();
  return {update,menu,gateMenu,dismiss,log:gameMessage};
}
