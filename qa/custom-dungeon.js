'use strict'
// Form state lives only in this tab. Choosing a plan cannot start an agent.
const CustomDungeon=(()=>{
  const el=id=>document.getElementById(id)
  const field=el('customPane'),dungeon=el('customDungeon'),size=el('customSize')
  const shared=el('partyLevel'),mixed=el('mixedLevels'),attempts=el('attemptCount')
  const memberFields=[...field.querySelectorAll('[data-seat]')]
  const tactics=[...field.querySelectorAll('[name=approach]')]
  const roles=[[],['Sword'],['Sword','Bow'],['Sword','Bow','Staff'],
    ['Sword','Sword','Bow','Staff'],['Sword','Sword','Bow','Bow','Staff']]
  let catalog=[],lastMinimum,change
  function updateParty(){
    const d=catalog.find(x=>x.dungeon===Number(dungeon.value))
    const n=Number(size.value)
    if(n===1)mixed.checked=false
    el('mixedLabel').hidden=n===1
    el('partyLevelLabel').hidden=mixed.checked
    el('partyLevels').hidden=!mixed.checked
    el('dungeonHint').textContent='Entry level '+d.level+' · Recommended '+d.recommended
    for(const input of [shared,...memberFields]){
      input.min=String(d.level)
      if(!input.value||input.valueAsNumber<d.level||input.valueAsNumber===lastMinimum)input.value=d.level
    }
    memberFields.forEach((input,i)=>{
      input.parentElement.hidden=i>=n
      if(i<n)input.previousElementSibling.textContent='P'+(i+1)+' · '+roles[n][i]
    })
    lastMinimum=d.level
  }
  function init(list,notify){
    catalog=list;change=notify
    dungeon.replaceChildren(...list.map(d=>new Option(d.name+' · Lv '+d.level,d.dungeon)))
    dungeon.value='4'
    updateParty()
    field.addEventListener('input',e=>{
      if(e.target===mixed){
        if(mixed.checked)memberFields.forEach(x=>x.value=shared.value)
        else shared.value=memberFields[0].value
      }
      if([dungeon,size,mixed].includes(e.target))updateParty()
      change()
    })
  }
  function set(p){
    const valid=DungeonPlan.normalize(p,catalog)
    dungeon.value=String(valid.dungeon)
    size.value=String(valid.levels.length)
    mixed.checked=new Set(valid.levels).size>1
    updateParty()
    shared.value=valid.levels[0]
    memberFields.forEach((x,i)=>x.value=valid.levels[i]??shared.value)
    tactics.forEach(t=>t.checked=valid.tactics.includes(t.value))
    attempts.value=valid.attempts
  }
  function choose(id,count){
    const d=catalog.find(x=>x.dungeon===Number(id))
    if(d)set({dungeon:d.dungeon,levels:Array(Number(count)).fill(d.level),attempts:1,tactics:['dodge']})
  }
  function value(){
    const levels=Array.from({length:Number(size.value)},(_,i)=>(mixed.checked?memberFields[i]:shared).valueAsNumber)
    return DungeonPlan.normalize({dungeon:Number(dungeon.value),levels,attempts:attempts.valueAsNumber,
      tactics:tactics.filter(t=>t.checked).map(t=>t.value)},catalog)
  }
  function show(on,locked){
    field.hidden=!on
    field.disabled=!!locked||!on
    if(!on)return {}
    try{
      const p=value(),n=DungeonPlan.total(p)
      el('attemptTotal').textContent=n.toLocaleString('en-US')+(n===1?' attempt':' attempts')+' total'
      return {plan:p,description:DungeonPlan.describe(p,catalog)}
    }catch(e){
      el('attemptTotal').textContent='Check settings'
      return {error:e.message}
    }
  }
  return {init,set,choose,value,show}
})()
