// Player-only readings. The combat simulation owns all timers and modifiers.
// Never tick down locally while a Realm snapshot is delayed.
import {boostPoints} from './magic.js'
const stat={attack:'Attack',strength:'Strength',defence:'Defence',magic:'Magic',ranged:'Ranged'}
export function conditions(g){
  const h=g.hero
  if(!h?.hp||h.dead)return []
  const rows=[]
  const add=(kind,label,time,assist=false)=>{
    if(!Number.isFinite(time)||time<=1e-8)return
    const seconds=Math.ceil(time-1e-8)
    const clock=seconds>=60?Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'):seconds+'s'
    rows.push({kind,label,clock,assist})
  }
  if(h.root>0)add('root','Rooted',h.root)
  else add('immunity','Snare guard',h.immunity,true)
  if(h.slow>0)add('slow','Slowed',h.slow)
  else add('slow','Slowed',h.masterySlow)
  add('poison',g.inTown?'Poison · safe':'Poison',h.poison)
  add('weaken','Power −25%',h.weaken)
  add('fragile','Exposed',h.fragile)
  if(h.shieldSource&&h.shieldSource===h.equipped?.shield&&!h.inactive?.includes('shield')){
    add('guard','Shield',h.shieldTime,true)
  }
  for(const k of Object.keys(h.boosts||{}))if(stat[k]&&Object.hasOwn(stat,k))
    add('boost',stat[k]+' +'+boostPoints(h,k),h.boosts[k],true)
  rows.sort((a,b)=>a.assist-b.assist)
  return rows
}
export function paintNotice(notice,respond){
  const row=document.createElement('div'),line=document.createElement('span')
  row.className='active-conditions'
  let prior
  return (g,message,invitation)=>{
    const list=conditions(g)
    if(!invitation&&!list.length&&!message){
      if(prior!==undefined){
        notice.replaceChildren()
        notice.style.removeProperty('top')
        notice.classList.remove('has-conditions')
        prior=undefined
      }
      return
    }
    const stamp=[invitation,message,innerHeight,innerWidth,...list.map(x=>x.label+x.clock)].join('|')
    if(stamp===prior)return
    prior=stamp
    const children=[]
    if(invitation){respond.textContent=invitation;children.push(respond)}
    if(message){line.textContent=message;children.push(line)}
    if(list.length){
      row.replaceChildren(...list.map(item=>{
        const el=document.createElement('span'),timer=document.createElement('b')
        el.className='condition '+item.kind+(item.assist?' aid':'')
        timer.textContent=item.clock
        el.append(item.label+' ',timer)
        return el
      }))
      children.push(row)
    }
    notice.classList.toggle('has-conditions',!!list.length)
    notice.replaceChildren(...children)
  }
}