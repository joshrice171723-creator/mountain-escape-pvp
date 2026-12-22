import {atAtelier,regalia,arenaRanks,earnedRank,royalGearLock} from './arena-ranks.js'
import {ITEMS,SKILLS} from './game.js'
import {endgameStock} from './endgame.js'
import {icon} from './icons.js'
import {emblem} from './field-emblems.js'

function line(parent,tag,text){
  const el=document.createElement(tag)
  el.textContent=text
  parent.append(el)
  return el
}
export function royalCounter(game){
  const box=document.createElement('aside')
  box.id='arena-counter'
  box.hidden=true
  document.body.append(box)
  let last='',expanded=false
  return visible=>{
    const h=game.hero
    const king=h?.galleryY===114&&Math.hypot(h.x,h.z-181)<5
    const floor=atAtelier(h)
    if(!visible||(!floor&&!king)){
      if(!box.hidden){last='';expanded=false;box.hidden=true}
      return
    }
    const owned=game.renown?.regalia||[]
    const gear=expanded&&floor===45?endgameStock:[]
    const rank=earnedRank({duelWins:game.arenaWins})
    const locks=gear.map(o=>royalGearLock(game,o,rank))
    const signature=[floor,king,expanded,game.gold,game.arenaWins,...owned,...locks].join('/')
    if(signature===last)return
    last=signature;box.hidden=false;box.replaceChildren()
    const button=(text,act)=>{
      const b=line(box,'button',text)
      b.type='button'
      b.onclick=act;return b
    }
    const title=king?'Speak with the King':floor===37?'Vanguard outfitter':'Royal outfitter'
    box.setAttribute('aria-label',title)
    box.classList.toggle('open',expanded)
    if(!expanded){
      const open=button(title,()=>{expanded=true})
      open.insertAdjacentHTML('afterbegin',emblem('crown',icon))
      return
    }
    const heading=line(box,'strong',king?'King of Alderwatch':title)
    heading.insertAdjacentHTML('afterbegin',emblem('crown',icon))
    if(king){
      line(box,'blockquote','“Look down at the sand. Every champion you see began there. Keep your place among the finest and this hall will always welcome you.”')
    }else{
      line(box,'p',game.arenaWins+' victories · '+game.gold.toLocaleString('en-US')+' gold')
      for(const r of regalia.filter(t=>t.floor===floor)){
        const have=owned.includes(r.id),need=[0,5,20,50][r.rank]
        const b=button(r.title+' + '+r.cape+' · '+(have?'Equip':game.arenaWins<need?arenaRanks[r.rank]+' ('+need+')':r.price+' gold'),()=>game.socialAction('renown','regalia',r.id))
        b.style.borderLeft='5px solid '+r.color
        b.className='regalia'
        b.disabled=game.arenaWins<need||(!have&&game.gold<r.price)
      }
      gear.forEach((offer,i)=>{
        const {name,desc,requirement:{skill,level}}=ITEMS[offer.id]
        const lock=locks[i]
        const b=button('',()=>game.socialAction('renown','royalGear',offer.id))
        b.className='royal-gear'
        const head=line(b,'b',name)
        head.insertAdjacentHTML('afterbegin',emblem(ITEMS[offer.id].icon,icon))
        line(head,'span',offer.price.toLocaleString('en-US')+' gold')
        line(b,'span',offer.role+' · Champion · '+SKILLS[skill]+' '+level)
        if(desc)line(b,'small',desc)
        if(lock)line(b,'em',lock)
        b.disabled=!!lock
      })
    }
    button('Close',()=>{expanded=false}).className='counter-close'
  }
}
