import './logs.css'
import {SKILLS} from './game.js'

const number=new Intl.NumberFormat('en-US',{maximumFractionDigits:3})
export function createLogs(game){
  const entries={Combat:[],XP:[]}
  let filter='Combat',serial=0
  function add(category,text,tone=''){
    const list=entries[category]
    list.unshift({id:++serial,time:new Date().toTimeString().slice(0,8),text,tone})
    if(list.length>80)list.pop()
  }
  function record(e){
    const me=game.hero.id
    const actor=id=>game.rivals.find(a=>a.id===id)
    const name=id=>actor(id)?.name||'Unknown opponent'
    const own=e.actorId===me
    const combat=(text,tone)=>add('Combat',text,tone)
    const xp=text=>add('XP',text,'gain')
    switch(e.type){
      case 'attack':{
        if(!own&&e.targetId!==me)return
        const style=e.spell||e.style
        combat((own?'You attack '+name(e.targetId):name(e.actorId)+' attacks you')+(style?' · '+style:''),'action')
        break
      }
      case 'damage':
        if(!own&&e.sourceId!==me)return
        if(!e.sourceId)combat('You take '+e.amount+' damage','loss')
        else if(!e.amount)combat(own?name(e.sourceId)+' missed you':'You missed '+name(e.actorId))
        else combat((own?name(e.sourceId)+' hit you':'You hit '+name(e.actorId))+' for '+e.amount,own?'loss':'')
        break
      case 'heal':
        if(own)combat('You recovered '+e.amount+' HP','gain')
        break
      case 'death':
        if(own){
          combat(e.text,'loss')
          if(e.penalty)add('XP',e.penalty,'loss')
        }
        break
      case 'kill':{
        // Kill events are private to the winner. actorId identifies the victim.
        combat(e.text,'gain')
        if(!e.xp&&!e.points)break
        const victim=actor(e.actorId)
        const label=victim?.name||e.text.split(' defeated.')[0]
        if(e.xp||e.points)xp((victim?.player?'PvP · ':'')+label+' · +'+number.format(e.xp)+' XP'+(e.points?' · +'+e.points+' skill point'+(e.points===1?'':'s'):''))
        break
      }
      case 'level':
        if(own||!e.actorId)xp(e.text)
        break
      case 'skillXP':{
        if(!own&&e.actorId)return
        const gains=Object.entries(e.gains).filter(([,n])=>n>0).map(([key,n])=>(SKILLS[key]||key)+' +'+number.format(n)+' XP')
        if(gains.length)xp([e.source,...gains].filter(Boolean).join(' · '))
        break
      }
    }
  }
  function render(body){
    const old=body.querySelector('.log-list')
    const anchor=old?.scrollTop>0&&Array.from(old.children).find(row=>row.offsetTop+row.offsetHeight>old.scrollTop)
    const offset=anchor?anchor.offsetTop-old.scrollTop:0
    const toolbar=document.createElement('div'),list=document.createElement('ol')
    toolbar.className='log-filters'
    list.className='log-list'
    list.setAttribute('aria-label',filter+' history')
    for(const key of Object.keys(entries)){
      const button=document.createElement('button')
      button.textContent=key
      button.setAttribute('aria-pressed',key===filter)
      button.onclick=()=>{if(key!==filter){filter=key;body.replaceChildren();render(body)}}
      toolbar.append(button)
    }
    const hint=document.createElement('small')
    hint.textContent='L · Logs'
    toolbar.append(hint)
    for(const entry of entries[filter]){
      const row=document.createElement('li'),time=document.createElement('time'),text=document.createElement('span')
      row.dataset.entry=entry.id
      row.className=entry.tone
      time.textContent=entry.time
      text.textContent=entry.text
      row.append(time,text)
      list.append(row)
    }
    if(!list.children.length)list.textContent=filter==='XP'?'Earn XP to see your progress here.':'Your next fight will appear here.'
    body.replaceChildren(toolbar,list)
    if(anchor){
      const row=list.querySelector('[data-entry="'+anchor.dataset.entry+'"]')
      list.scrollTop=row?row.offsetTop-offset:list.scrollHeight
    }
  }
  return {record,render,get version(){return entries[filter][0]?.id||0}}
}

