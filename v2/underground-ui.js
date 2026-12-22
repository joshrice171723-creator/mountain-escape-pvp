import {dungeonFloor,dungeonAt} from './dungeons.js'
import {awardView} from './underground-awards.js'
import {ITEMS} from './game.js'
import {itemArt} from './item-art.js'
import {icon} from './icons.js'

let pane,last=0,stamp='',state,request=0,collapsed=true,lastRun
const clock=seconds=>Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
const time=at=>clock(Math.max(0,Math.ceil((at-Date.now())/1000)))
function create(parent,tag,text){
  const child=document.createElement(tag)
  child.textContent=text
  parent.append(child)
  return child
}
const alerts=new Map()
function alertFor(b,warn){
  const elapsed=Math.floor((Date.now()-b.opens)/1000)
  const current=[30,0,-30,-60,-300].find(n=>elapsed>=n)
  if(alerts.has(b.id)&&alerts.get(b.id)!==current)warn?.()
  alerts.set(b.id,current)
}
export function awardUI(game,send,warn){
  const now=performance.now()
  if(now-last<220)return
  last=now
  state=game.online?game.underground:awardView(game)
  if(game.hero.hp>0||!state?.allies?.includes(game.spectatorId))game.spectatorId=null
  if(!state){pane?.remove();pane=null;stamp='';lastRun=null;return}
  if(!pane){
    pane=create(document.body,'section','')
    pane.setAttribute('aria-label','Party loot and recovery')
    pane.id='expedition-loot'
    for(const event of ['pointerdown','click','wheel'])pane.addEventListener(event,e=>e.stopPropagation())
  }
  const {graves,claims=[],modes=[],cache,allies=[],seals=[]}=state
  const d=dungeonAt(game.hero.x),floor=d&&dungeonFloor(game.hero.x,game.hero.z)
  const runId=state.instanceKey
  if(lastRun!==runId){lastRun=runId;collapsed=true;stamp=''}
  const urgent=claims.some(c=>c.deadline)||graves.some(b=>b.rows.length)||!!cache||allies.length>0
  const actionable=!!(claims.length||graves.length||cache||allies.length||seals.length||game.online&&modes.length)
  const expanded=actionable&&(!collapsed||urgent)
  for(const b of graves)alertFor(b,warn)
  // Do not rebuild controls every time a hall vent or party member moves.
  const tick=expanded&&(graves.length||claims.some(c=>c.deadline))?Math.floor(Date.now()/1000):0
  const next=JSON.stringify([d?.index,floor,state.mode,claims,graves,modes,cache,seals,allies,tick,expanded,game.spectatorId,expanded&&game.hero.equipped])
  if(next===stamp)return
  stamp=next
  const scroll=pane.scrollTop
  pane.replaceChildren()
  pane.classList.toggle('expanded',expanded)
  pane.classList.toggle('urgent',urgent)
  pane.classList.toggle('read-only',!actionable)
  const art=(parent,image)=>{
    const mark=create(parent,'span','')
    mark.className='reward-art'
    mark.innerHTML=image
    mark.setAttribute('aria-hidden','true')
  }
  const line=text=>create(pane,'div',text)
  function button(label,command){
    const node=create(pane,'button',label)
    node.type='button'
    node.onclick=()=>{
      if(typeof command==='function')command()
      else send({...command,request:Date.now()+'-'+(++request)})
      stamp=''
    }
  }
  const head=create(pane,actionable?'button':'div','')
  head.className='expedition-title'
  art(head,icon(graves.length?'skull':claims.length?'loot':'shield'))
  create(head,'span',d?d.name+(floor?' · F'+floor:''):'Grave recovery')
  if(claims.length)create(head,'strong',String(claims.length))
  if(actionable){
    head.type='button'
    head.setAttribute('aria-expanded',String(expanded))
    if(!urgent){
      create(head,'small',expanded?'▲':'▼')
      head.onclick=()=>{collapsed=!expanded;stamp=''}
    }else head.disabled=true
  }
  if(!expanded)return
  if(cache){
    line(cache.text)
    for(const choice of ['Open now','Keep exploring'])button(choice,{action:'cache',choice,id:cache.id})
  }
  if(game.online&&modes.length){
    line('Loot · '+state.mode).className='claim-kind'
    for(const choice of modes)if(choice!==state.mode)button(choice,{action:'mode',choice})
  }
  for(const text of state.seals??[])line(text)
  for(const id of state.allies??[]){
    const ally=game.actors.find(a=>a.id===id)
    if(ally)button((game.spectatorId===id?'Stop watching ':'Watch ')+ally.name,()=>{game.spectatorId=game.spectatorId===id?null:id})
  }
  for(const c of claims){
    const item=ITEMS[c.item]
    const award=line('')
    award.className='claim-item'
    art(award,item?itemArt(item):icon('gold'))
    create(award,'b',(item?.name??'Gold')+(c.count===1?'':' × '+c.count))
    if(c.deadline)create(award,'time',time(c.deadline))
    if(!c.deadline){button('Claim',{action:'claim',id:c.id});continue}
    const req=item?.requirement,worn=ITEMS[game.hero.equipped[item?.slot]]
    line((item?.bound?'Bound':'Tradeable')+(req?' · '+req.skill+' '+req.level+(req.strength?' + Strength '+req.strength:''):''))
    const stats=i=>Object.entries(i?.stats??{}).filter(([,v])=>v).map(([k,v])=>k+' '+(v>0?'+':'')+v).join(' · ')
    if(stats(item))line(stats(item))
    if(worn)line('Wearing '+worn.name+' · '+stats(worn))
    for(const choice of c.need?['Need','Greed','Pass']:['Greed','Pass'])button(choice,{action:'vote',id:c.id,choice})
  }
  for(const b of graves){
    line(b.name+' · '+b.dungeon+' · Floor '+b.floor)
    line('Portal '+b.portal.join(', ')+' · Grave '+b.x+', '+b.z)
    line((Date.now()<b.opens?'Team in '+time(b.opens):'Team recovery')+' · Expires '+time(b.expires))
    if(!b.rows.length)continue
    button('Take all',{action:'grave',id:b.id,index:-1})
    for(const row of b.rows){
      const command={action:'grave',id:b.id,index:row.index,count:row.n}
      button((ITEMS[row.item]?.name??'Gold')+' × '+row.n,command)
      if(row.n>1)button('Take 1',{...command,count:1})
    }
  }
  pane.scrollTop=scroll
}
const markers=[]
export function drawRecovery(view,game){
  let i=0
  function place(point,label){
    if(Math.hypot(point.x-game.hero.x,point.z-game.hero.z)>50)return
    const p=view.project(point,1.3)
    if(!p.visible)return
    let marker=markers[i]
    if(!marker){
      marker=markers[i]=create(document.body,'span','')
      marker.style.cssText='position:fixed;z-index:14;pointer-events:none;color:#ffe3ad;background:#141727e0;padding:4px;border-radius:4px;font:600 12px system-ui'
    }
    marker.textContent=label
    marker.style.transform='translate(-50%,-100%) translate('+Math.round(p.x)+'px,'+Math.round(p.y)+'px)'
    marker.style.left=marker.style.top='0'
    marker.hidden=false
    i++
  }
  for(const b of state?.graves??[]){
    if(b.local&&dungeonAt(game.hero.x)===dungeonAt(b.x)&&dungeonFloor(game.hero.x,game.hero.z)===b.floor)place(b,'† '+b.name+' · '+time(b.expires))
    if(b.owner)place({x:b.portal[0],z:b.portal[1]},'† Return to '+b.dungeon)
  }
  for(const p of state?.guards??[])place(p,'⚠ Guard arrival')
  for(;i<markers.length;i++)markers[i].hidden=true
}
