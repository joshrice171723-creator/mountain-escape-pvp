export function makeTierPicker(ITEMS,onChange){
  const element=document.createElement('div')
  element.id='tierPicker'
  element.hidden=true
  const picks={}
  let tier,equipped
  for(const slot of ['weapon','shield']){
    const label=document.createElement('label')
    const select=document.createElement('select')
    label.append(slot==='weapon'?'Weapon':'Shield',select)
    element.append(label)
    picks[slot]=select
    select.onchange=()=>{
      const next={...equipped}
      if(select.value)next[slot]=select.value
      else delete next[slot]
      const main=ITEMS[next.weapon]
      if(main?.twoHanded||(ITEMS[next.shield]?.offhand&&main?.style!=='melee'))delete next.shield
      sync(tier,next)
      onChange({...next})
    }
  }
  function sync(level,kit){
    tier=Number(level)
    element.hidden=!Number.isInteger(tier)||tier<1||tier>12
    if(element.hidden)return
    equipped={...kit}
    const main=ITEMS[equipped.weapon]
    for(const [slot,select] of Object.entries(picks)){
      select.disabled=slot==='shield'&&!!main?.twoHanded
      select.replaceChildren(new Option(select.disabled?'Both hands in use':'None',''))
      if(select.disabled)continue
      for(const [id,item] of Object.entries(ITEMS)){
        if(item.tier!==tier)continue
        const offhand=slot==='shield'&&item.offhand&&main?.style==='melee'
        if(item.slot===slot||offhand)select.add(new Option(item.name,id))
      }
      select.value=equipped[slot]||''
    }
  }
  return {element,sync}
}
