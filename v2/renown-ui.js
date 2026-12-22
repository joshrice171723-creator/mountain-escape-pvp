import './renown.css'
import {arenaRanks,earnedRank} from './arena-ranks.js'

const views=new WeakMap()
export function renderRenown(container,game){
  const data=game.renown
  if(!data){container.textContent='Connect to the realm to see rankings.';return}
  const state=views.get(container)||{tab:'High scores'}
  views.set(container,state)
  const signature=state.tab+JSON.stringify(data)
  if(signature===state.signature&&container.querySelector('.renown'))return
  state.signature=signature
  const scroll=container.scrollTop
  container.replaceChildren()
  container.style.overflowY='auto'
  function add(parent,tag,text='',cls=''){
    const el=document.createElement(tag)
    el.className=cls
    el.textContent=text
    parent.append(el)
    return el
  }
  const root=add(container,'div','','renown')
  const tabs=add(root,'div','','rn-tabs')
  for(const label of ['High scores','Duels','Season','Prestige','Revenge']){
    const b=add(tabs,'button',label)
    b.type='button'
    b.setAttribute('aria-pressed',String(label===state.tab))
    b.onclick=()=>{state.tab=label;container.scrollTop=0;renderRenown(container,game)}
  }
  const heading=text=>add(root,'h3',text)
  const note=text=>add(root,'p',text)
  function row(a,b,self=false){
    const line=add(root,'div','',self?'rn-row rn-self':'rn-row')
    add(line,'span',a)
    add(line,'strong',b)
  }
  if(state.tab==='High scores'||state.tab==='Duels'){
    const duels=state.tab==='Duels'
    if(duels)root.classList.add('arena-ranks')
    const title=duels?'Duel standings':'PvP high scores'
    heading(title)
    if(duels&&data.arenaStanding){
      const {place,population,seats,eligible}=data.arenaStanding
      const tier=earnedRank({duelWins:data.victories})
      const ladder=add(root,'ol','','arena-ladder')
      ladder.setAttribute('aria-label','Gallery access by castle victories')
      arenaRanks.forEach((name,index)=>{
        const flag=add(ladder,'li',name,index<=tier?'earned':'')
        if(index===tier)flag.setAttribute('aria-current','step')
        add(flag,'span',['Open','5 wins','20 wins','50 wins'][index])
      })
      row('Castle victories',data.victories,true)
      row(eligible?'Skywatch · Access granted':'Skywatch',place?'#'+place+' of '+population+' · '+seats+(seats===1?' seat':' seats'):'Unranked')
      note('Each player kill or duel win counts as one castle victory. The top 5% can enter Skywatch above the upper roof. Fewer duel losses break ties.')
    }
    note(duels?'Most wins first. Fewer losses break ties. Practice duels do not count.':'Current PvP XP changes with wins and deaths. Ties are sorted by name.')
    const table=add(root,'table','','rn-scores')
    table.setAttribute('aria-label',title)
    const head=add(add(table,'thead'),'tr')
    const columns=duels?['Rank','Player','Wins','Losses']:['Rank','Player','PvP XP']
    for(const label of columns)add(head,'th',label).scope='col'
    const body=add(table,'tbody')
    const scores=duels?data.duelScores:data.highScores
    for(const score of scores||[]){
      const tr=add(body,'tr')
      add(tr,'td',String(score.rank))
      add(tr,'th',score.name).scope='row'
      for(const n of duels?[score.wins,score.losses]:[score.xp])add(tr,'td',n.toLocaleString('en-US'))
    }
    if(!body.rows.length)note(duels?'No player duels yet.':'No ranked players yet.')
  }else if(state.tab==='Season'){
    heading(data.season+' Cup · '+data.month)
    note('Player kills earn 3 points. Only registered travelers can place. The top three win a seasonal cloak and title at month end (UTC).')
    note('Ties are sorted by name.')
    if(!data.ranks.length)note('No kills yet. Claim first place.')
    for(const r of data.ranks)row('#'+r.place+'  '+r.name+(r.self?' (you)':''),r.score+' pts',r.self)
  }else if(state.tab==='Prestige'){
    heading('Wardrobe')
    for(const key of ['title','cape']){
      const label=add(root,'label',key==='title'?'Title':'Cape')
      const select=add(label,'select')
      for(const value of ['',...data[key+'s']]){
        const opt=add(select,'option',value||'None')
        opt.value=value
      }
      select.value=data[key]
      select.onchange=()=>game.socialAction('renown',key,select.value)
    }
    heading('Skill mastery')
    note('Reach level 99 to unlock a permanent mantle and title for each skill. Your levels stay intact.')
    for(const s of data.skills)row(s.name,s.unlocked?'Mastered':s.level+' / 99',s.unlocked)
  }else{
    heading(data.target?'Hunt '+data.target:'No score to settle')
    note('Defeat your last player killer for '+data.reward+' extra gold. Only another player can replace your target.')
    heading('Realm kills')
    if(!data.feed.length)note('The realm is quiet.')
    for(const f of data.feed)add(root,'div',f.killer+' defeated '+f.victim,'rn-row')
  }
  container.scrollTop=scroll
}

export function renderBounties(container,game){
  const players=game.renown?.bountyPlayers
  if(!players){container.textContent='Connect to the realm to see bounties.';return}
  let root=container.querySelector('.rn-bounties')
  if(!root){
    root=document.createElement('div')
    root.className='renown rn-bounties'
    root.innerHTML=`<h3>Post a bounty</h3>
      <p>Search online or offline players. Each contribution adds to the reward.</p>
      <form>
        <label>Search <input type="search" placeholder="Player name" autocomplete="off"></label>
        <label>Target <select required></select></label>
        <label>Gold <input type="number" min="1" step="1" required></label>
        <button type="submit">Add gold</button>
        <output role="status"></output>
      </form>
      <h3>Wanted</h3>
      <p>The killer and living party members within 12 units of the fallen player share the reward. Duels do not count.</p>
      <p>Track a player for 3 minutes. Their character stays in the realm even if they disconnect. Pay 25% of the bounty, rounded up. Half the fee goes to the bounty, rounded down.</p>
      <div class="rn-wanted"></div><section class="rn-remote" hidden></section>`
    container.replaceChildren(root)
    container.style.overflowY='auto'
  }
  const form=root.querySelector('form')
  const [search,target,amount,button,status]=form.elements
  const signature=JSON.stringify([players,game.gold,game.renown.otherBounties])
  if(root.signature===signature)return
  root.signature=signature
  const pingText=(ping,world)=>world+' · Last spotted '+new Date(ping.at).toLocaleTimeString()+' · '+ping.region+' · X '+ping.x+' Z '+ping.z+' · Until '+new Date(ping.until).toLocaleTimeString()
  if(game.renown.hostedWorld){
    root.querySelector('p').textContent='Fund a target in this world. A paid ping shares their location with all open worlds for three minutes.'
  }
  const sorted=players.slice().sort((a,b)=>b.gold-a.gold||a.name.localeCompare(b.name,'en',{numeric:true}))
  function filter(){
    const previous=target.value
    const query=search.value.trim().toLowerCase()
    const remote=root.querySelector('.rn-remote')
    const other=(game.renown.otherBounties||[]).filter(p=>[p.name,p.host,p.world].some(s=>s&&s.toLowerCase().includes(query)))
    remote.replaceChildren()
    remote.hidden=!other.length
    if(other.length){
      const title=document.createElement('h3'),note=document.createElement('p')
      title.textContent='Wanted in other worlds'
      note.textContent='Public sightings refresh every 30 seconds. The reward follows the player.'
      remote.append(title,note)
      for(const p of other){
        const line=document.createElement('div')
        line.className='rn-row'
        line.textContent=p.name+' · '+p.gold+' gold · '+(p.ping?pingText(p.ping,p.world+' ('+p.host+')'):'No active ping')
        remote.append(line)
      }
    }
    const matches=sorted.filter(p=>!p.self&&p.name.toLowerCase().includes(query))
    target.replaceChildren(new Option(matches.length?'Choose a player':'No matches',''))
    for(const p of matches)target.add(new Option(p.name+(p.online?' · Online':' · Offline')+' · '+p.gold+' gold',p.id))
    if(matches.some(p=>p.id===previous))target.value=previous
    else if(matches.length===1&&query)target.value=matches[0].id
  }
  search.oninput=filter
  filter()
  amount.max=game.gold
  button.disabled=game.gold<1
  button.textContent='Add gold · '+game.gold+' available'
  form.onsubmit=e=>{
    e.preventDefault()
    if(!target.value||!form.checkValidity())return
    if(game.socialAction('renown','bounty',target.value,amount.valueAsNumber)===false){
      status.textContent='Could not send. Check your connection.'
      return
    }
    amount.value=''
    status.textContent='Request sent. Check the total below. Party targets are excluded.'
  }
  const board=root.querySelector('.rn-wanted')
  board.replaceChildren()
  for(const p of sorted){
    if(!p.gold&&!p.tip)continue
    const line=document.createElement('div')
    line.className='rn-row'
    line.textContent=p.name+(p.self?' (you)':'')+(p.online?' · Online':' · Offline')
    const gold=document.createElement('strong')
    gold.textContent=p.gold+' gold'
    line.append(gold)
    board.append(line)
    if(p.ping){
      const spot=document.createElement('p')
      spot.textContent=pingText(p.ping,p.ping.world)
      board.append(spot)
    }else if(p.tip){
      const info=document.createElement('p')
      info.textContent=p.tip.region+' · X '+p.tip.x+' · Z '+p.tip.z+' · Until '+new Date(p.tip.until).toLocaleTimeString()
      board.append(info)
    }else if(p.fee){
      const track=document.createElement('button')
      track.type='button'
      track.textContent='Track '+p.name+' · '+p.fee+' gold'
      track.disabled=game.gold<p.fee
      track.onclick=()=>{
        const sent=game.socialAction('renown','tip',p.id,p.fee)
        status.textContent=sent===false?'Could not send. Check your connection.':'Tracking requested. Check the location below.'
      }
      board.append(track)
    }
  }
  if(!board.childElementCount)board.textContent='No active bounties.'
}
