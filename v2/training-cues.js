import {skillNames} from './skill-book.js'
import {SKILLS} from './game.js'
import {xpForLevel,MAX_LEVEL,levelForXP} from './progression.js'
import {agilityThreshold,levelForAgility} from './district-agility.js'
import {skillEmblem} from './skill-emblems.js'

const keys=Object.keys(skillNames)
const amount=n=>String(+n.toFixed(2))
// Combat uses twelfths internally. Compare only trained XP, never effective
// levels, so a potion, a changed build or a different ring cannot cause a gain.
export function trainingDeltas(){
  const raw=new Float64Array(keys.length)
  let ready=false
  return g=>{
    if(g.online&&!g.connected){ready=false;return}
    let rows
    for(let i=0;i<keys.length;i++){
      const key=keys[i],combat=!!SKILLS[key]
      const value=combat?g.skillXP?.[key]:g[key+'XP']
      const old=raw[i]
      raw[i]=Number.isFinite(value)?value:NaN
      if(!ready||!(value>old)||!Number.isFinite(old))continue
      const unit=combat?12:1,levelAt=key==='agility'?levelForAgility:levelForXP
      const at=key==='agility'?agilityThreshold:xpForLevel
      const level=levelAt(value/unit),before=levelAt(old/unit)
      const start=at(level),next=level===MAX_LEVEL?start:at(level+1)
      ;(rows??=[]).push({key,name:skillNames[key],xp:(value-old)/unit,level,leveled:level>before,
        remaining:Math.max(0,next-value/unit),fill:next===start?1:Math.min(1,(value/unit-start)/(next-start))})
    }
    ready=true
    return rows
  }
}

export function watchTraining(g,write){
  const changes=trainingDeltas()
  const toast=document.createElement('div')
  toast.id='training-gain'
  toast.hidden=true
  toast.setAttribute('role','status')
  toast.setAttribute('aria-atomic','true')
  document.getElementById('hud').append(toast)
  let until=0,priorStatus='',hadMining=false
  return (now,panel)=>{
    const awards=changes(g)
    if(!toast.hidden&&(now>=until||panel||!g.hero.hp))toast.hidden=true
    const m=g.mining
    if(m?.status!==priorStatus){
      if(hadMining&&!m?.active&&m?.status&&!awards?.some(r=>r.key==='mine'))write(m.status)
      priorStatus=m?.status
    }
    hadMining=!!m?.active
    if(!awards||!g.hero.hp)return
    // The station already confirms the item and XP. A new level is also
    // retained in the chat history after the panel closes.
    for(const r of awards){
      if(SKILLS[r.key]||r.key==='agility')continue
      if(r.key==='mine'&&m?.status?.includes(' mined.'))write(m.status)
      if(r.leveled)write(r.name+' reached level '+r.level+'.',true)
    }
    if(panel)return
    const lead=awards.find(r=>r.leveled)??awards[0]
    const rest=awards.filter(r=>r!==lead)
    const progress=lead.level===MAX_LEVEL?'Max level':amount(lead.remaining)+' XP to level '+(lead.level+1)
    const row=r=>'<span>'+skillEmblem(r.key)+'<b>'+r.name+'</b><em>+'+amount(r.xp)+' XP</em></span>'
    toast.innerHTML=row(lead)+'<div><i style="width:'+(lead.fill*100).toFixed(2)+'%"></i></div>'+
      '<small>'+(lead.leveled?'Level '+lead.level+' reached':progress)+'</small>'+
      (rest.length?'<footer>'+rest.map(row).join('')+'</footer>':'')
    toast.classList.toggle('level-up',lead.leveled)
    until=now+(lead.leveled?3300:2200)
    toast.hidden=false
  }
}