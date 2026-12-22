import {itemArt} from './item-art.js'
import {sparringPosts} from './duel-venue.js'
import './party.css'
import {ITEMS} from './game.js'
import {icon} from './icons.js'

function clockText(value){
  const seconds=Math.ceil(value)
  return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
}

export function siegeStatus(t){
  const clock=Math.min(t.duration,Math.floor(t.seconds))+' / '+t.duration+' s'
  if(t.contested)return 'Contested · Paused at '+clock
  if(t.challenger)return t.challenger+' · '+clock
  return t.ours?'Held · +5% wilderness damage':t.owner?'Held by '+t.owner:'Unclaimed'
}

export function renderParty(container,game,territoriesOnly=false){
  const state=game.party
  const act=(...args)=>game.socialAction(...args)
  function add(parent,tag,text='',cls=''){
    const node=document.createElement(tag)
    node.className=cls
    node.textContent=text
    parent.append(node)
    return node
  }
  function action(parent,label,...args){
    const button=add(parent,'button',label)
    button.type='button'
    button.onclick=()=>act(...args)
  }
  const scroll=container.scrollTop
  container.replaceChildren()
  const root=add(container,'div','','party-board')
  if(!state){add(root,'p','Connect to the realm to join a party.');return}
  if(territoriesOnly){
  add(root,'strong','Wilderness territories')
  const siege=state.territories.some(t=>t.duration>0)
  if(siege){
    add(root,'small','Hold a banner alone or with your party. Contested captures pause. Leaving the circle empty resets the timer.')
    add(root,'span','Your wilderness damage bonus · +'+state.bonus+'%')
  }else add(root,'small','Hold a circle for 12 seconds. Rival parties pause capture.')
  for(const t of state.territories){
    const card=add(root,'div','','party-land'+(t.ours?' claimed':''))
    add(card,'b',t.name+' · '+(t.owner??'Unclaimed'))
    add(card,'small','X '+t.x+'   Z '+t.z+' · Radius '+t.radius)
    if(t.duration>0){
      add(card,'small','Capture · '+t.duration+' s'+(t.guards?' · Guards alive '+t.guardsAlive+' / '+t.guards:''))
      add(card,'span',siegeStatus(t))
      if(t.ours&&(t.challenger||t.contested))add(card,'small','Held · +5% wilderness damage')
    }else if(t.contested)add(card,'span','Contested')
    if(t.challenger||t.duration>0&&t.contested){
      if(!t.duration)add(card,'span',t.challenger+' · '+t.progress+'%')
      const meter=add(card,'progress')
      meter.max=100
      meter.value=t.progress
      meter.setAttribute('aria-label',t.name+' capture')
    }
  }
    container.scrollTop=scroll
    return
  }
  const row=add(root,'div','','party-row')
  add(row,'strong','Party · '+(state.members.length||1)+' / 5')
  if(state.members.length){
    action(row,'Leave','leaveParty')
    for(const [i,member] of state.members.entries())add(root,'div',member.name+(i===0?' · Leader':''))
    if(state.territories.some(t=>t.duration>0))add(root,'small','Forts held · '+state.territories.filter(t=>t.ours).length+' / '+state.territories.length)
    else if(state.bonus)add(root,'small','+'+state.bonus+'% wilderness damage')
  }else if(state.invite){
    add(root,'strong',state.invite.name+' invited you')
    const reply=add(root,'div','','party-row')
    action(reply,'Accept','acceptParty',state.invite.id)
    action(reply,'Decline','declineParty')
  }else add(root,'small','Invite another player to form a party.')
  const packs=game.social?.packs||[]
  if(packs.length){
    add(root,'strong','Companion packs')
    add(root,'small','One slot each. Packed items follow your death rules.')
    for(const slot of packs){
      const card=add(root,'div','','party-land')
      const line=add(card,'div','','party-row')
      add(line,'b',slot.name+(slot.active?'':' · Returned'))
      if(slot.id)add(card,'span',ITEMS[slot.id].name+' × '+slot.n)
      if(slot.active&&!slot.near)add(card,'small','Move closer to transfer items.')
      else if(slot.id)action(line,'Take','pack',slot.bot,'take')
      else if(!game.bag.length)add(card,'small','No items in your inventory.')
      else{
        const grid=add(card,'div','','pack-grid')
        const seen=new Set()
        game.bag.forEach((id,index)=>{
          if(seen.has(id))return
          seen.add(id)
          const item=ITEMS[id],n=item.stackable?game.bag.filter(k=>k===id).length:1
          const b=add(grid,'button')
          b.type='button'
          b.innerHTML=itemArt(item)+(n>1?'<span>'+n+'</span>':'')
          b.title='Store '+item.name+' × '+n+' with '+slot.name
          b.setAttribute('aria-label',b.title)
          b.onclick=()=>act('pack',slot.bot,{index,id})
        })
      }
    }
  }
  const candidates=state.candidates.filter(p=>!sparringPosts.has(p.id))
  if(candidates.length){
    add(root,'strong','Invite players')
    for(const player of candidates){
      const line=add(root,'div','','party-row')
      add(line,'span',player.name)
      action(line,/^bot[0-4]$/.test(player.id)?'Recruit':'Invite','invite',player.id)
    }
  }
  container.scrollTop=scroll
}
