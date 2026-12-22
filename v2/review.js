import {physicalStrike} from './attack-physical.js'
import {sunspireKit} from './sunspire-kit.js'
import {itemArt} from './item-art.js'
import {strikeDuration} from './strike-pose.js'
import {rubyStage} from './ruby-stage.js'
import {makeTierPicker} from './review-tier.js'
import {liveAlder} from './live-alder.js'
import {fullSet,setDescriptions,signatureWeapons} from './sets.js'
import {MATERIALS} from './equipment.js'
import * as T from 'three'
import {Game,ITEMS,SPELLS,contactTime} from './game.js'
import {finishGear,lightActors} from './actors.js'
import {creatureArt} from './dungeon-creatures.js'
import {makeMoonclaw} from './moonclaw-art.js'
import {makeVesper} from './vesper-motion.js'
import {attachSculpt} from './beast-rig.js'
import {makeReviewMotion} from './review-motion.js'
import {stridePhase} from './motion-phase.js'
import {reviewLane} from './review-lanes.js'
import {gridSize} from './creature-size.js'
import {playerScale} from './v2-gait.js'
import {frameReview} from './review-scale.js'
import {View,monsterScale} from './view.js'
import {icon} from './icons.js'
import './review.css'

export async function review(){
  const game=new Game({server:true})
  const $=id=>document.getElementById(id)
  $('hud').hidden=true
  document.body.insertAdjacentHTML('beforeend',`<main id="review">
    <header><div><small>Mountain Escape PvP</small><h1>Review arena</h1></div><nav></nav><a href="/">Return to game</a></header>
    <aside><input type="search" id="filter" placeholder="Find a model…" aria-label="Filter lineup"><select id="queue" aria-label="Review status"><option value="all">All models</option><option value="redo">Discuss · 1–7</option><option value="good">References · 9–10</option><option value="unrated">Not rated</option></select><div id="roster"></div></aside>
    <section id="stage"><details open id="combatCard"><summary>Combat stats</summary><dl></dl><strong></strong><p></p></details><div id="stageTitle"><small id="counter"></small><h2></h2><p></p><div id="mobStats" hidden></div>
      <div id="attackTiming" hidden>
        <label for="targetRange" id="rangeLabel"></label>
        <input id="targetRange" type="range" min="2" max="10" value="7" aria-label="Target distance">
        <output id="impactTime"></output>
        <select id="attackSpeed" aria-label="Playback speed"><option value="1">1× speed</option><option value=".5">½ speed</option><option value=".25">¼ speed</option></select>
        <div id="flightMeter"></div>
      </div>
    </div>
    <div id="voting"><div id="scores" aria-label="Rate this design"></div><div id="scoreNote"><input id="comment" maxlength="240" placeholder="Optional note · Enter to save" aria-label="Design feedback"><small id="decision" role="status">Rate 1–10</small></div><a id="reviewLogin" href="/welcome" hidden>Sign in to rate art and save notes</a></div>
    <div id="fitSlots" hidden></div><button id="pose" title="Change movement">Idle</button><div id="stageControl"><button id="prev" title="Previous · Left arrow">‹</button><button id="cycle">Auto · Off</button><button id="spin">Pause turn</button><button id="flip">Back</button><button id="swing">Attack</button><button id="next" title="Next · Right arrow">›</button></div></section>
  </main>`)
  const ui=$('review'),stage=$('stage'),roster=$('roster')
  const hero=await fetch('/review-character',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}).then(r=>r.ok?r.json():null).catch(()=>null)
  const mine=hero?.equipped?hero:{...game.hero,equipped:{armor:'plate1',helm:'helm1',weapon:'sword1'},armed:true,armored:true}
  const distinct=new Map(),legacy=new Map()
  const shape=a=>[a.species,a.form,a.biome,a.dragonType,a.boss].join('/')
  const identity=a=>[shape(a),a.name,a.eliteTier].join('/')
  const original=game.rivals.filter(a=>a.species)
  for(const a of original)if(!legacy.has(shape(a)))legacy.set(shape(a),identity(a))
  const live=typeof __REVIEW_MOBS__==='undefined'?[]:__REVIEW_MOBS__
  for(const a of [...live,...original]){
    const id=identity(a)
    if(distinct.has(id))continue
    const key=legacy.get(shape(a))===id?shape(a):id
    const group=a.mineZone?'Mines':a.court!=null?'Dungeons':a.boss?'Bosses':a.eliteTier?'Elites':a.biome==='water'?'Fishing':a.form==='binder'||a.form==='iceMage'?'Prison':'Wildlife and guards'
    const note=[a.eliteTier,group,a.biome,a.form||a.species].filter(Boolean).join(' · ')
    distinct.set(id,{key,name:a.name,note,a,group})
  }
  const gear=Object.entries(ITEMS).filter(([,a])=>['weapon','armor','helm','shield','legs','boots','gloves','cape'].includes(a.slot))
  const sets=['Dragonsteel','Abyssal','Infernal','Celestial','Ancient'].map((name,i)=>{
    const tier=i+8,weapon=signatureWeapons[i]
    return {name,fit:true,note:'Level '+[60,70,80,90,99][i]+' · Full set · '+setDescriptions[i],icon:ITEMS[weapon].icon,equipped:{weapon,...Object.fromEntries(['legs','boots','gloves','cape','helm','armor'].map(k=>[k,(k==='armor'?'plate':k)+tier]))}}
  })
  sets.forEach((set,i)=>set.tier=i+8)
  sets.unshift(...MATERIALS.slice(0,7).map(({name,level,tier})=>({
    name,tier,fit:true,note:'Level '+level+' · Full set',icon:ITEMS['sword'+tier].icon,
    equipped:Object.fromEntries(['legs','boots','gloves','cape','helm','armor','weapon','shield'].map(k=>[k,({armor:'plate',weapon:'sword'}[k]||k)+tier]))
  })))
  const pieces=test=>gear.filter(([,a])=>test(a)).map(([id,a])=>({key:id,name:a.name,icon:a.icon,note:a.slot+' · '+(a.requirement?.skill||'')+' '+(a.requirement?.level||1),equipped:{[a.slot]:id}}))
  const suit={key:'basalt-suits-1',name:'Custom suit',note:'Match each slot to a material',
    equipped:{helm:'basalthelm',armor:'basaltarmor',shield:'basaltshield',weapon:'sword1',legs:'legs1',gloves:'gloves1',boots:'boots1',cape:'cape1'}}
  const slotNames={helm:'Helm',armor:'Chest',gloves:'Hands',legs:'Legs',boots:'Boots',cape:'Cape',weapon:'Bow'}
  const slots=$('fitSlots')
  for(const [slot,label] of Object.entries(slotNames)){
    const b=document.createElement('button')
    b.textContent=label;b.setAttribute('aria-pressed','true')
    b.onclick=()=>{
      if(!entry.fit)return
      if(state.equipped[slot])delete state.equipped[slot]
      else state.equipped[slot]=entry.equipped[slot]
      if(sets.includes(entry))state.equipped[slot]?omitted.delete(slot):omitted.add(slot)
      b.setAttribute('aria-pressed',String(!!state.equipped[slot]))
      state.armed=!!state.equipped.weapon;state.armored=!!state.equipped.armor
      if(entry.tier>=8)info.textContent=fullSet(state.equipped)?entry.note:'Set inactive · Equip all seven pieces'
      state.style=ITEMS[state.equipped.weapon]?.style||'melee'
      source.textContent=fitSource()
    }
    slots.append(b)
  }
  function fitSource(){
    if(rubyMode)return 'Human · Dragonsteel'
    if(entry.tier)return 'Human'
    return 'In-game equipment'
  }
  const baseBody={name:'Human',key:'alderwatch-base',baseBody:true,equipped:{},note:'Base character · Unarmored'}
  const all={
    Enemies:[...distinct.values()].sort((a,b)=>a.a.level-b.a.level||a.name.localeCompare(b.name)),
    Armor:sets,
    Weapons:pieces(a=>a.slot==='weapon'),Capes:pieces(a=>a.slot==='cape').sort((a,b)=>ITEMS[a.key].requirement.level-ITEMS[b.key].requirement.level),
    Abilities:[
      ...Object.entries({bow3:'Arrow',crossbow3:'Bolt',sword3:'Sword slash',dagger3:'Dagger thrust',shortSword3:'Short sword',hatchet3:'Hatchet',greataxe3:'Battle axe',greatSword3:'Two-handed sword',warhammer10:'Warhammer'}).map(([id,name])=>({
        key:'regular-'+id,name,physical:true,note:ITEMS[id].name+' · Standard attack',icon:ITEMS[id].icon,equipped:{weapon:id}
      })),
      ...gear.filter(([,a])=>a.special).map(([id,a])=>({key:id,name:a.special.name,note:a.name+' · '+a.special.desc,special:a.special,icon:a.icon,equipped:{weapon:id}})),
      ...Object.values(SPELLS).map(spell=>({name:spell.name,note:'Magic '+spell.level+' · '+spell.desc,spell,equipped:{weapon:'staff3'}}))],
    Movement:['Idle','Walk','Run','Accurate','Aggressive','Defensive','Balanced','Shoot','Cast'].map(name=>({name,motion:name,equipped:{...mine.equipped,...(['Idle','Walk','Run'].includes(name)||ITEMS[mine.equipped?.weapon]?.style===(name==='Shoot'?'ranged':name==='Cast'?'magic':'melee')?{}:{weapon:name==='Shoot'?'bow3':name==='Cast'?'staff3':'sword3'})}}))
  }
  for(const [room,entries] of Object.entries(all))for(const a of entries){
    a.asset=(a===baseBody?'Characters':room)+'/'+(a.key||a.name)
    a.room=room
  }
  const ratings=Object.create(null),pending=new Map()
  let writes=Promise.resolve(),loadFailed=false
  const postRating=async data=>{
    const r=await fetch('/review-ratings',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
    if(r.status===403){
      $('reviewLogin').hidden=false
      $('comment').disabled=true
      for(const b of $('scores').children)b.disabled=true
    }
    if(!r.ok)throw new Error('Review unavailable')
    return r.json()
  }
  try{for(const r of await postRating({}))ratings[r.asset]=r}catch{loadFailed=true}
  const group=n=>!n?'unrated':n<8?'redo':n>8?'good':'neutral'
  function mark(){
    const score=ratings[entry.asset]?.score
    for(const b of $('scores').children)b.setAttribute('aria-pressed',String(+b.textContent===score))
    $('decision').textContent=score?score+' · '+({redo:'Discuss',neutral:'Reviewed',good:'Reference'})[group(score)]:'Rate 1–10'
    $('decision').dataset.status=group(score)
    if(pending.has(entry.asset))$('decision').textContent=pending.get(entry.asset)
    else if(loadFailed&&!score)$('decision').textContent='Reviews unavailable'
  }
  async function vote(score){
    if(!list.length||!$('reviewLogin').hidden)return
    const row={asset:entry.asset,name:entry.name,score,note:$('comment').value.trim(),paint:source.textContent,updated:Date.now()}
    ratings[row.asset]=row
    pending.set(row.asset,'Saving…')
    mark()
    const b=roster.children[index]
    if(b)b.dataset.score=score
    writes=writes.then(async()=>{
      if(ratings[row.asset]!==row)return
      try{
        if(!$('reviewLogin').hidden)return
        await postRating(row)
        if(ratings[row.asset]===row)pending.delete(row.asset)
      }catch{
        if(ratings[row.asset]===row)pending.set(row.asset,'Unsaved · tap score to retry')
      }
      if(entry.asset===row.asset)mark()
    })
    return writes
  }
  for(let i=1;i<=10;i++){
    const button=document.createElement('button')
    button.textContent=i;button.title='Save score and note';button.disabled=!$('reviewLogin').hidden
    button.onclick=()=>vote(i)
    $('scores').append(button)
  }
  $('comment').onchange=()=>{const score=ratings[entry.asset]?.score;if(score)vote(score)}
  $('comment').onkeydown=e=>{
    if(e.key!=='Enter'||e.isComposing)return
    if(ratings[entry.asset]?.score)e.target.blur()
    else $('decision').textContent='Choose a score to save'
  }
  $('queue').onchange=filter
  const render=new T.WebGLRenderer({antialias:true,alpha:false})
  const reviewBudget=3400000
  const canvas=render.domElement
  stage.prepend(canvas)
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.05,200)
  const hall=new T.Group();scene.add(hall)
  ui.querySelector("header a").onclick=e=>{e.preventDefault();history.replaceState(null,"","/");location.reload()}
  if(document.querySelector('meta[name="arena-only"]')){
    ui.querySelector('header a').hidden=true
    $('reviewLogin').removeAttribute('href')
    $('reviewLogin').textContent='Local preview · Ratings offline'
  }
  scene.background=new T.Color(0x151f30)
  const sky=new T.HemisphereLight(0xfff9ed,0xc3b1a7,1.64),key=new T.DirectionalLight(0xffebc7,2.25),rim=new T.DirectionalLight(0x92caff,1.34)
  key.position.set(-5,8,4);rim.position.set(4,6,-5);scene.add(sky,key,rim)
  lightActors(true);finishGear(true)
  const materials=new Map()
  function prop(geometry,color,x,y,z){
    if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.79}))
    const m=new T.Mesh(geometry,materials.get(color));m.position.set(x,y,z);hall.add(m);return m
  }
  function disk(r,y,c,x=0,z=0){return prop(new T.CylinderGeometry(r,r,.09,64),c,x,y-.045,z)}
  disk(17,-.15,0x353640)
  for(const [r,y,c] of [[5,-.1,0xb28c50],[4.92,-.09,0x292f40],[4.68,-.075,0x77736c],[3.13,-.056,0xe0bc72],[3.04,-.05,0x344158],[2.83,-.035,0x1c2737],[2.75,-.023,0x536074]])disk(r,y,c)
  const block=new T.BoxGeometry()
  function box(c,x,y,z,w,h,d,a=0){const m=prop(block,c,x,y,z);m.scale.set(w,h,d);m.rotation.y=a;return m}
  for(let i=0;i<32;i++){
    const a=i*Math.PI/16
    box(i%4?0xd9ba78:0xffe3a3,Math.sin(a)*2.92,-.023,Math.cos(a)*2.92,.055,.046,i%4?.086:.28,a)
  }
  const wallStart=hall.children.length
  for(let i=-6;i<=6;i++){
    const a=i*.247,x=Math.sin(a)*9,z=-Math.cos(a)*9
    box(0x394255,x,1.6,z,2.25,4,.45,-a)
    box(0x4f5663,x,3.72,z,2.28,.25,.64,-a)
    box(0x242c3d,x,2.45,z,.65,5,.78,-a)
    box(0xb6995a,x,4.85,z,.81,.22,.93,-a)
    if(i%2===0){
      const u=Math.sin(a)*8.45,v=-Math.cos(a)*8.45
      box(0x722738,u,2.77,v,1.02,3.13,.09,-a)
      box(0xf1bd64,u,2.74,v+.065,.49,.49,.1,-a).rotation.z=.785
    }
  }
  const player=liveAlder(mine)
  scene.add(player.root);player.root.position.set(-2.1,0,1.96);player.root.rotation.y=2.38
  const contactGrid=new T.GridHelper(16,16,0xdcb065,0x867459)
  scene.add(contactGrid)
  contactGrid.visible=false
  const rail=new T.Group(),pillar=new T.Group()
  for(const side of [-.42,.42])rail.add(box(0xb78242,0,.36,side,.13,.72,.13))
  for(const y of [.25,.57])rail.add(box(0x724833,0,y,0,.1,.13,1))
  pillar.add(box(0x767789,0,1,0,.8,2,.8))
  for(const y of [.1,1.95])pillar.add(box(0xd6ab61,0,y,0,1,.2,1))
  scene.add(rail,pillar)
  rail.visible=pillar.visible=false
  const inspections=['','Human','Rail','Pillar']
  let inspection=0,lane
  const foot=disk(.64,-.004,0x393445,-2.1,1.96);scene.add(foot)
  const fx=Object.assign(Object.create(View.prototype),{scene,gem:new T.OctahedronGeometry(1),effects:[],mats:new Map()})
  let tab='Enemies',list=[],index=0,model,state,entry,turn=true,auto=false,angle=0,clock=0,cycleAt=0,attack=0,poseDuration=.4,zoom=1,scale=1
  const source=document.createElement('small')
  source.id='paintSource'
  stage.append(source)
  const title=ui.querySelector('h2'),info=ui.querySelector('p')
  const chooser=document.createElement('div')
  chooser.id='suitMaterial'
  chooser.innerHTML='<button aria-label="Previous material">‹</button><select aria-label="Armor material"></select><button aria-label="Next material">›</button>'
  stage.append(chooser)
  const material=chooser.querySelector('select')
  material.add(new Option('Basalt · 24',''))
  for(const {name,level,tier:id} of MATERIALS)if(level<=50)material.add(new Option(name+' · '+level,id))
  const options=document.createElement('div')
  options.id='suitOptions'
  stage.append(options)
  const picks={}
  for(const [slot,label] of Object.entries({armor:'Chest',helm:'Helmet',shield:'Shield',weapon:'Weapon'})){
    const select=document.createElement('select')
    select.setAttribute('aria-label',label)
    for(const [key,item] of Object.entries(ITEMS)){
      if(item.slot===slot&&/^[a-zA-Z]+1$/.test(key))select.add(new Option(item.name.replace(/^Iron /,''),key.slice(0,-1)))
    }
    select.onchange=()=>show(index)
    const field=document.createElement('label')
    field.append(label,select);options.append(field);picks[slot]=select
  }
  function changeMaterial(){
    if(entry!==suit)return
    const id=material.value
    state.equipped=id?Object.fromEntries(['helm','armor','shield','weapon','legs','gloves','boots','cape'].map(k=>[k,(k==='weapon'?'sword':k)+id])):{...suit.equipped}
    for(const [slot,pick] of Object.entries(picks)){
      if(id||pick.selectedIndex>0)state.equipped[slot]=pick.value+(id||1)
    }
    const weapon=ITEMS[state.equipped.weapon]
    state.style=weapon.style
    picks.shield.disabled=!!weapon.twoHanded
    if(weapon.twoHanded)delete state.equipped.shield
    title.textContent=id?material.selectedOptions[0].text.split(' · ')[0]+' · full suits':suit.name
    info.textContent=id?'Defence '+ITEMS[state.equipped.armor].requirement.level+' · synchronized movement':suit.note
    if(weapon.twoHanded)info.textContent='Two-handed weapon · shield stowed'
    else if(!id)info.textContent='Basalt · Iron alternatives'
    try{sessionStorage.setItem('suitSelections',JSON.stringify([material,...Object.values(picks)].map(el=>el.value)))}catch{}
    cycleAt=clock+4
  }
  try{
    const saved=JSON.parse(sessionStorage.getItem('suitSelections')||'[]')
    ;[material,...Object.values(picks)].forEach((el,i)=>{
      if([...el.options].some(o=>o.value===saved[i]))el.value=saved[i]
    })
  }catch{}
  material.onchange=()=>show(index)
  for(const [i,b] of Array.from(chooser.querySelectorAll('button')).entries())b.onclick=()=>{
    material.selectedIndex=(material.selectedIndex+(i?1:-1)+material.length)%material.length
    show(index)
  }
  const studio=rubyStage(T,render,scene,hall,sky,key,rim)
  let rubyMode=false
  let track
  const floorGrid=new T.GridHelper(32,32,0xb3a277,0xb3a277)
  const floorPlane=prop(new T.PlaneGeometry(34,34),0x39475b,0,-.005,0)
  floorPlane.rotation.x=-Math.PI/2
  floorPlane.material.polygonOffset=true
  floorPlane.material.polygonOffsetFactor=1
  floorPlane.material.polygonOffsetUnits=3
  scene.add(floorPlane,floorGrid)
  floorGrid.visible=floorPlane.visible=false
  let reviewPace=0,reviewGait=0
  const fittingControls=document.createElement('div')
  fittingControls.id='characterFit'
  const picker=makeTierPicker(ITEMS,next=>{
    entry.equipped=next
    omitted.delete('weapon')
    show(index)
  })
  roster.before(picker.element)
  
  const lighting=document.createElement('button')
  lighting.onclick=()=>{
    rubyMode=!rubyMode
    show(index)
  }
  const flames=document.createElement('button')
  flames.textContent='Aura · On'
  flames.onclick=()=>{
    studio.flames=!studio.flames
    flames.textContent=studio.flames?'Aura · On':'Aura · Off'
  }
  const speed=document.createElement('select')
  speed.setAttribute('aria-label','Movement speed')
  for(const [label,value] of [['Normal speed',1],['Half speed',.5],['Quarter speed',.25],['Pause pose',0]])speed.add(new Option(label,value))
  fittingControls.append(lighting,flames,speed)
  stage.append(fittingControls)
  const omitted=new Set()
  const distanceInput=$('targetRange'),meter=$('flightMeter')
  let training=false,contact=0,capeView=false,turnBeforeCape
  function clearStrikes(){
    for(const f of fx.effects){f.obj?.removeFromParent();f.dispose?.()}
    fx.effects.length=0
  }
  function lineUp(){
    const close=state.style==='melee',self=entry.spell?.instant
    if(!close&&!self)distanceInput.max=state.style==='magic'?10:Math.min(10,(ITEMS[state.equipped.weapon]?.stats.Range??7)+(state.stance==='defensive'?2:0))
    const d=close?1:self?3:Number(distanceInput.value)
    distanceInput.hidden=close||!!self
    $('rangeLabel').textContent=self?'Self cast':(close?'Melee · ':'Target · ')+d+(d===1?' tile':' tiles')
    player.root.position.set(d,0,0)
    player.root.rotation.y=-Math.PI/2
    hall.position.x=d/2
    const k=Math.max(1,(d+2)/5.5)
    hall.scale.set(k,1,k)
    strike()
  }
  distanceInput.oninput=()=>{if(training&&list.length)lineUp()}
  function show(n){
    if(!list.length)return
    clearStrikes()
    training=tab==='Abilities'
    if(capeView&&tab!=='Capes'){
      turn=turnBeforeCape
      $('spin').textContent=turn?'Pause turn':'Rotate'
    }
    if(!capeView&&tab==='Capes'){
      turnBeforeCape=turn
      turn=false;$('spin').textContent='Rotate'
    }
    capeView=tab==='Capes'
    $('attackTiming').hidden=!training
    $('spin').hidden=$('flip').hidden=training
    $('swing').textContent=training?'Replay':'Attack'
    if(!training){
      player.root.position.set(-2.1,0,1.96);player.root.rotation.y=2.38
      hall.position.x=0;hall.scale.setScalar(1)
    }
    const lastTier=entry?.tier
    index=(n+list.length)%list.length;entry=list[index];cycleAt=clock+4;attack=0
    const human=!entry.a?.species
    fittingControls.hidden=entry.tier!==8
    if(entry.tier!==8)rubyMode=false
    speed.hidden=flames.hidden=!rubyMode
    lighting.textContent=rubyMode?'Exit studio':'Studio lighting'
    lighting.setAttribute('aria-pressed',String(rubyMode))
    picker.sync(rubyMode?null:entry.tier,entry.equipped)
    options.hidden=chooser.hidden=entry!==suit
    stage.classList.toggle('baseBody',human)
    for(const wall of hall.children.slice(wallStart))wall.visible=!human
    scene.background.setHex(human?0x293449:0x151f30)
    player.root.visible=foot.visible=training||!human
    slots.hidden=!entry.fit
    slots.lastElementChild.textContent='Weapon'
    slots.lastElementChild.disabled=!!entry.tier&&!entry.equipped.weapon
    if(entry.fit)for(const button of slots.children)button.setAttribute('aria-pressed','true')
    $('pose').hidden=!!entry.motion||training
    if(!entry.a?.species)inspection=0
    if(tab==='Movement'){
      track??=makeReviewMotion()
      if(turn)$('spin').click()
      angle=Math.PI/2
      reviewGait=reviewPace=0
    }
    movement.textContent='Idle'
    refreshInspection()
    player.root.scale.setScalar(playerScale(true))
    if(model){model.root.removeFromParent();model.dispose?.()}
    const equipped=entry.a?.form==='knight'?sunspireKit(entry.a):entry.equipped||entry.a?.equipped||{}
    state={...(entry.a??{appearance:mine.appearance}),equipped:entry.fit?{...equipped}:equipped,style:entry.a?.species?entry.a.style:ITEMS[equipped.weapon]?.style||entry.a?.style||'melee',stance:entry.motion?.toLowerCase()||'balanced',armed:!!equipped.weapon,armored:!!equipped.armor,hp:100,dead:0,hurt:0}
    if(entry===suit){changeMaterial();state.armed=!!state.equipped.weapon;state.armored=!!state.equipped.armor}
    if(state.boss==='dragon')model=makeVesper()
    else if(['nyra','kaia','selene'].includes(state.boss))model=makeMoonclaw(state.boss)
    else if(human||state.form==='knight')model=liveAlder(state)
    else model=creatureArt(state,state.court)
    if(state.boss!=='dragon'&&(state.boss||state.dragonType||['skeleton','giant'].includes(state.form)))model=attachSculpt(state,model)
    scene.add(model.root)
    studio.set(rubyMode,model)
    if(!lastTier||!entry.tier){
      angle=!entry.tier&&entry.equipped?.cape&&!entry.equipped.weapon?Math.PI:0
      zoom=1
    }
    scale=human?playerScale(true):monsterScale(state)
    source.hidden=human&&!entry.tier
    source.textContent=entry.fit?fitSource():'In-game model'
    if(human&&!training){turn=false;$('spin').textContent='Rotate'}
    $('comment').value=ratings[entry.asset]?.note||''
    mark()
    if(entry!==suit){title.textContent=entry.name;info.textContent=tab==='Movement'?({Walk:'1 tile per tick · 600 ms',Run:'2 tiles per tick · 600 ms'}[entry.motion]||'1 square = 1 game tile'):entry.note||state.style}
    if(entry.tier>=8&&!fullSet(equipped))info.textContent='Bonus inactive · Requires '+ITEMS[signatureWeapons[entry.tier-8]].name
    if(rubyMode)info.textContent='Level 60 · Human'
    const stats=$('mobStats')
    const card=$('combatCard')
    card.hidden=stats.hidden=tab!=='Enemies'
    if(!card.hidden){
      const a=entry.a,dl=card.querySelector('dl')
      dl.replaceChildren()
      for(const [key,value] of Object.entries({'Tiles':gridSize(a)+' × '+gridSize(a),...a.stats})){
        const label=document.createElement('dt'),number=document.createElement('dd')
        label.textContent=({maxHp:'Health',defence:'Armour',level:'Level'})[key]||key
        number.textContent=value;dl.append(label,number)
      }
      card.querySelector('p').textContent=a.boss||a.dragonType?'Dodge marked areas. Damage assumes no armour. Enrage starts at half HP.':'Hit rolls vs 50 Defence, no armour, balanced stance, matching style. Ranges cover spawn variants.'
    }
    if(!stats.hidden){
      const a=entry.a
      stats.textContent=['Level '+(a.stats?.level??a.level),'HP '+(a.stats?.maxHp??a.maxHp),'Defence '+(a.stats?.defence??a.defence??0),a.style].filter(Boolean).join('   ·   ')
    }
    $('counter').textContent=tab+'   /   '+(index+1)+' of '+list.length
    for(const [j,b] of [...roster.children].entries())b.setAttribute('aria-pressed',String(j===index))
    if(tab==='Armor')armorSelect.selectedIndex=index
    roster.children[index]?.scrollIntoView({block:'nearest',inline:'nearest'})
    lastStrike=clock
    if(entry.tier&&!entry.equipped.weapon)slots.lastElementChild.setAttribute('aria-pressed','false')
    if(sets.includes(entry))for(const [i,slot] of Object.keys(slotNames).entries())if(omitted.has(slot)&&entry.equipped[slot])slots.children[i].click()
    if(training)lineUp()
  }
  function strike(){
    if(training){clearStrikes();lastStrike=clock}
    attack=1
    const held=ITEMS[state.equipped?.weapon]
    const flight=state.style==='melee'?0:entry.spell?.instant?0:.6
    poseDuration=strikeDuration(held,state.style,flight,!!state.species)
    if(!training&&!state.species)return
    const a={x:0,z:0,...state},b={x:player.root.position.x,z:player.root.position.z}
    a.x=a.z=0
    const e={x:0,z:0,style:state.style,weapon:state.equipped.weapon,spell:entry.spell?.name,type:entry.spell?.instant?'cast':'hit',special:entry.special}
    if(e.type!=='cast'){
      e.flight=contactTime(e.style,e.weapon,Math.hypot(b.x,b.z),state.stance)
      e.preview=true
    }
    if(training){
      contact=e.flight||0
      $('impactTime').textContent=contact?'Impact · '+contact.toFixed(2)+' s':'Instant'
    }
    if(entry.special&&e.style==='melee')fx.specialStrike(e,b)
    else if(!physicalStrike(fx,{...e,actorId:a.id,targetX:b.x,targetZ:b.z},[a,b]))fx.regularStrike(e,a,b)
  }
  const category=document.createElement('select')
  category.setAttribute('aria-label','Armor category')
  category.id='armorCategory'
  const categories={sets:'Full sets',helm:'Helmets',armor:'Chest armor',shield:'Shields',gloves:'Gloves',legs:'Leg armor',boots:'Boots',studio:'Custom suit'}
  for(const [key,label] of Object.entries(categories))category.add(new Option(label,key))
  $('queue').before(category)
  const kind=document.createElement('select')
  kind.id='attackKind';kind.setAttribute('aria-label','Attack type')
  for(const [key,label] of Object.entries({all:'All attacks',regular:'Standard attacks',ranged:'Ranged',melee:'Melee',special:'Special attacks · '+all.Abilities.filter(a=>a.special).length,magic:'Magic'}))kind.add(new Option(label,key))
  $('queue').before(kind)
  kind.onchange=()=>{$('filter').value='';$('queue').value='all';filter()}
  category.onchange=()=>{$('filter').value='';$('queue').value='all';filter()}
  function section(item){
    if(item===baseBody||sets.includes(item))return 'sets'
    if(item===suit)return 'studio'
    return ITEMS[item.key]?.slot
  }
  const family=document.createElement('select')
  family.setAttribute('aria-label','Enemy group')
  family.add(new Option('All enemies · '+all.Enemies.length,''))
  for(const group of [...new Set(all.Enemies.map(a=>a.group))].sort())
    family.add(new Option(group+' · '+all.Enemies.filter(a=>a.group===group).length,group))
  $('queue').before(family)
  family.onchange=filter
  // Native touch picker stays outside the 3D canvas and follows the filtered lineup.
  const armorSelect=document.createElement('select')
  armorSelect.id='armorSetSelect'
  armorSelect.setAttribute('aria-label','Choose full armor set')
  armorSelect.onchange=()=>show(armorSelect.selectedIndex)
  ui.querySelector('header').after(armorSelect)
  function filter(){
    ui.classList.toggle('armorLineup',tab==='Armor')
    armorSelect.replaceChildren()
    family.hidden=tab!=='Enemies'

    const mode=$('queue').value
    category.hidden=true
    kind.hidden=tab!=='Abilities'
    let entries=tab==='Armor'?all.Armor.filter(a=>section(a)===category.value):all[tab]
    if(tab==='Enemies'&&family.value)entries=entries.filter(a=>a.group===family.value)
    if(tab==='Abilities'&&kind.value!=='all')entries=entries.filter(a=>kind.value==='special'?a.special:kind.value==='regular'?a.physical:ITEMS[a.equipped.weapon].style===kind.value)
    list=entries.filter(a=>mode==='all'||mode===group(ratings[a.asset]?.score)).filter(a=>(a.name+' '+(a.note||'')).toLowerCase().includes($('filter').value.toLowerCase()))
    if(tab==='Armor'){
      list.forEach((a,i)=>armorSelect.add(new Option('Armor '+(i+1)+' / '+list.length+'  ·  '+a.name,i)))
      armorSelect.disabled=!list.length
      if(!list.length)armorSelect.add(new Option('No matching sets'))
    }
    roster.replaceChildren()
    list.forEach((a,i)=>{
      const b=document.createElement('button')
      if(ratings[a.asset])b.dataset.score=ratings[a.asset].score
      if(a.icon)b.innerHTML=ITEMS[a.key]?itemArt(ITEMS[a.key]):icon(a.icon)
      else {const small=document.createElement('small');small.textContent=String(i+1).padStart(2,'0');b.append(small)}
      b.append(document.createTextNode((a.tier?MATERIALS.find(m=>m.tier===a.tier).level+' · ':'')+a.name+(a.a?.species?' · Lv '+(a.a.stats?.level??a.a.level):'')+(a.a?.eliteTier?' · '+a.a.eliteTier:'')+(a.a?.biome?' · '+a.a.biome:'')));b.onclick=()=>show(i);roster.append(b)
    })
    for(const id of ['prev','next','flip','swing','cycle','spin'])$(id).disabled=!list.length
    canvas.style.visibility=list.length?'visible':'hidden'
    source.hidden=!list.length
    if(list.length)show(0)
    else {
      picker.element.hidden=true
      $('combatCard').hidden=$('mobStats').hidden=true;roster.textContent='No matches'
      title.textContent='No matching models'
      info.textContent='Change the search or review status.'
      $('counter').textContent=''
    }
    $('voting').hidden=!list.length
    if(!list.length){movement.hidden=$('attackTiming').hidden=$('pose').hidden=true;slots.hidden=true;fittingControls.hidden=options.hidden=chooser.hidden=true}
  }
  for(const name of Object.keys(all)){
    const b=document.createElement('button');b.textContent=name
    b.onclick=()=>{tab=name;$('queue').value='all';$('filter').value='';for(const k of ui.querySelectorAll('nav button'))k.setAttribute('aria-pressed',String(k===b));filter()}
    ui.querySelector('nav').append(b)
  }
  $('filter').oninput=filter
  $('prev').onclick=()=>show(index-1);$('next').onclick=()=>show(index+1)
  $('cycle').onclick=()=>{auto=!auto;cycleAt=clock+4;$('cycle').textContent=auto?'Auto · On':'Auto · Off'}
  $('spin').onclick=()=>{turn=!turn;$('spin').textContent=turn?'Pause turn':'Rotate'}
  $('flip').onclick=()=>{if(turn)$('spin').click();angle+=Math.PI}
  $('swing').onclick=strike
  const movement=document.createElement('button')
  movement.title='Change enemy movement'
  $('swing').before(movement)
  function refreshInspection(){
    const a=entry.a
    // The shared lane checks use 2 for contact, 3 for rail and 4 for pillar.
    lane=inspection?reviewLane(a,inspection+1):null
    movement.hidden=!a?.species||!!inspection
    $('spin').hidden=$('flip').hidden=training||!!inspection
    $('swing').hidden=!!inspection
    $('pose').title=a?.species?'Check scale · Human, Rail, Pillar, then exit':'Change movement'
    $('pose').textContent=inspection?inspections[inspection]+' · '+gridSize(a)+'×'+gridSize(a):a?.species?'Check scale':'Idle'
    if(tab==='Enemies'){
      const card=$('combatCard')
      card.querySelector('strong').textContent=lane?
        'Melee '+(lane.melee?'open':'blocked')+' · Shot '+(lane.shot?'open':'blocked')+' · Step '+(lane.step?'open':'blocked'):'Abilities · '+a.abilities
    }
  }
  function cycleMovement(button){
    button.textContent=({Idle:'Walk',Walk:'Run',Run:'Idle'})[button.textContent]
  }
  movement.onclick=()=>cycleMovement(movement)
  $('pose').onclick=()=>{
    if(!state.species)return cycleMovement($('pose'))
    inspection=(inspection+1)%inspections.length
    if(inspection&&turn)$('spin').click()
    clearStrikes()
    attack=0
    angle=0
    zoom=1
    hall.scale.setScalar(1)
    if(!inspection){
      player.root.position.set(-2.1,0,1.96)
      player.root.rotation.y=2.38
      player.root.visible=foot.visible=true
    }
    refreshInspection()
  }
  window.onkeydown=e=>{if(['INPUT','SELECT'].includes(e.target.tagName))return;if(/^\d$/.test(e.key)&&list.length){vote(+e.key||10);return}if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();show(index+(e.key==='ArrowLeft'?-1:1))}}
  let tilt=0,panX=0,panY=0
  const reset=document.createElement('button')
  reset.textContent='Reset view'
  reset.title='Drag to rotate and tilt · Shift-drag to pan · Scroll to zoom'
  reset.onclick=()=>{tilt=angle=panX=panY=0;zoom=1}
  $('stageControl').append(reset)
  canvas.style.touchAction='none'
  canvas.oncontextmenu=e=>e.preventDefault()
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);if(turn)$('spin').click()}
  canvas.onpointermove=e=>{if(!canvas.hasPointerCapture(e.pointerId))return
    if(e.shiftKey||e.buttons===2){panX-=e.movementX/stage.clientWidth;panY+=e.movementY/stage.clientHeight}
    else{angle+=e.movementX*.015;tilt=T.MathUtils.clamp(tilt+e.movementY*.007,-.42,1.28)}}
  canvas.onwheel=e=>{e.preventDefault();zoom=T.MathUtils.clamp(zoom*Math.exp(-e.deltaY*.001),.45,4)}
  const size=()=>{
    const w=Math.max(1,stage.clientWidth),h=Math.max(1,stage.clientHeight)
    render.setPixelRatio(Math.min(2,Math.sqrt(reviewBudget/(w*h))))
    render.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()
  }
  new ResizeObserver(size).observe(stage);size()
  let last=performance.now(),lastStrike=0
  window.addEventListener('hashchange',()=>location.reload())
  const aliases={'#set-attacks':all.Abilities[0],'#basebody':sets[0],'#suits':sets[0],'#chest':sets[0],
    '#basalt':sets[0],'#armorfit':sets.find(a=>a.tier===11),
    '#celestial':sets.find(a=>a.tier===11),'#dragonsteel':sets.find(a=>a.tier===8),'#set-dragonsteel-compare':sets.find(a=>a.tier===8)}
  const direct=aliases[location.hash]??sets.find(set=>location.hash==='#set-'+set.name.toLowerCase())
  if(direct){
    if(direct.room==='Armor')category.value=section(direct)
    Array.from(ui.querySelectorAll('nav button')).find(b=>b.textContent===direct.room).click()
    if(entry!==direct)show(list.indexOf(direct))
    if(location.hash==='#set-dragonsteel-compare')lighting.click()
  }else ui.querySelector('nav button').click()
  function frame(now){
    if(document.hidden){last=now;requestAnimationFrame(frame);return}
    const elapsed=now-last
    // Limit static previews to 30 Hz. Keep direct manipulation responsive.
    if(!turn&&!attack&&$('pose').textContent==='Idle'&&!entry?.motion&&!training&&elapsed<31){
      requestAnimationFrame(frame);return
    }
    const realDt=Math.min(.08,elapsed*.001)
    const dt=realDt*(training?Number($('attackSpeed').value):rubyMode?Number(speed.value):1);last=now;clock+=dt
    if(!list.length){requestAnimationFrame(frame);return}
    if(auto&&clock>=cycleAt&&document.activeElement!==$('comment'))show(index+1)
    const motion=entry.motion||(inspection?'Idle':state.species?movement.textContent:!$('pose').hidden?$('pose').textContent:'Idle')
    if(!inspection&&clock-lastStrike>2.1&&(training||motion&&!['Idle','Walk','Run'].includes(motion))){strike();lastStrike=clock}
    if(training){
      angle=Math.PI/2
      meter.style.transform='scaleX('+Math.min(1,(clock-lastStrike)/(contact||.01))+')'
    }else if(turn)angle+=realDt*.58
    attack=Math.max(0,attack-dt/poseDuration)
    rail.visible=inspection===2
    pillar.visible=inspection===3
    contactGrid.visible=!!inspection
    if(inspection){
      const offset=gridSize(state)%2*.5
      player.root.position.set(lane.dx,0,lane.dz)
      for(const item of [rail,pillar])item.position.set(lane.propX,0,lane.propZ)
      player.root.rotation.y=Math.atan2(-lane.dx,-lane.dz)
      contactGrid.position.set(offset,.015,offset)
      foot.visible=false
      angle=Math.atan2(lane.dx,lane.dz)
      attack=inspection===1?.5:0
    }
    model.root.rotation.y=angle;model.root.scale.setScalar(scale)
    const pose={...state,time:clock,dt,attack,specialAttack:!!entry.special&&attack>0,moving:['Walk','Run'].includes(motion),running:motion==='Run'}
    const field=tab==='Movement'||(!state.species&&pose.moving&&!training)
    if(field)track??=makeReviewMotion()
    floorGrid.visible=floorPlane.visible=field
    hall.visible=!field&&!rubyMode
    if(field){
      const sample=track(motion,Math.min(.25,elapsed*.001))
      pose.moving=sample.moving
      pose.running=sample.running
      reviewGait+=stridePhase(sample.step,true,sample.running)
      floorGrid.rotation.y=angle
      floorGrid.position.set(.5,.002,.5-sample.distance%1).applyAxisAngle(floorPlane.up,angle)
    }
    reviewPace+=((pose.moving?1:0)-reviewPace)*(1-Math.exp(-16*dt))
    if(!field&&state.species)reviewGait+=dt*((pose.running?10.75:6.25)+.65*reviewPace)
    pose.reviewPace=reviewPace;pose.reviewGait=reviewGait;pose.reviewEquipment=state.equipped
    model.update(pose)
    if(rubyMode)studio.frame(clock,model.root)
    if(player.root.visible){
      const since=clock-lastStrike-contact
      player.update({...mine,hp:100,time:clock,dt,attack:0,moving:false,hurt:training&&contact&&since>=0?Math.max(0,.22-since):0,dead:0})
    }
    fx.sigils?.update(dt);
    fx.effects=fx.effects.filter(f=>{f.age+=dt;if(f.age>=f.life){f.obj?.removeFromParent();f.dispose?.();return false}f.step(f.age/f.life);return true})
    if(training){
      const w=stage.clientWidth,h=stage.clientHeight,d=player.root.position.x
      const top=$('attackTiming').getBoundingClientRect().bottom-stage.getBoundingClientRect().top+6
      const bottom=h-$('voting').offsetTop+6
      const units=Math.max((d+2.4)/Math.max(1,w),2.3/Math.max(h*.32,h-top-bottom))/zoom
      const y=.82+(top-bottom)*units*.5
      camera.left=-w*units/2;camera.right=-camera.left
      camera.top=h*units/2;camera.bottom=-camera.top;camera.far=150
      camera.position.set(d/2,y+3,19);camera.lookAt(d/2,y,0);camera.updateProjectionMatrix()
    }else if(inspection){
      const w=stage.clientWidth,h=stage.clientHeight,n=gridSize(state)
      const u=Math.max((n+(inspection>=2?5:3))/Math.max(1,w),(n+2)/Math.max(1,h-180))/zoom
      camera.left=-w*u/2;camera.right=-camera.left;camera.top=h*u/2;camera.bottom=-camera.top
      camera.position.set(.5,8,10);camera.lookAt(.5,1,0);camera.updateProjectionMatrix()
    }else if(field){
      const w=stage.clientWidth,h=stage.clientHeight
      const units=Math.max(2.6/Math.max(1,w),2.3/Math.max(1,h-214))/zoom
      model.root.position.set(0,.032,0)
      camera.left=-w*units/2;camera.right=-camera.left
      camera.top=h*units/2;camera.bottom=-camera.top;camera.far=100
      camera.position.set(0,2,19);camera.lookAt(0,.82,0);camera.updateProjectionMatrix()
    }else if(!state.species){
      // Keep the entire turntable clear of the rating panel and title.
      model.root.position.set(0,0,0)
      const w=stage.clientWidth,h=stage.clientHeight
      const top=$('stageTitle').offsetHeight-16,bottom=h-$('voting').offsetTop+8
      const units=Math.max(1.64/Math.max(1,w),(entry.baseBody?1.75:2.06)/Math.max(h*.36,h-top-bottom))/zoom
      const y=.81+(top-bottom)*units*.5
      camera.left=-w*units*.5;camera.right=-camera.left
      camera.top=h*units*.5;camera.bottom=-camera.top;camera.far=100
      camera.position.set(0,y+.9,19);camera.lookAt(0,y,0);camera.updateProjectionMatrix()
      hall.scale.setScalar(1)
    }else hall.scale.setScalar(frameReview(camera,model.root,player.root,stage.clientWidth,stage.clientHeight,zoom))
    foot.position.set(player.root.position.x,-.049,player.root.position.z)
    const distance=camera.position.z/Math.max(.01,-camera.getWorldDirection(new T.Vector3()).z)
    camera.translateZ(-distance)
    camera.rotateX(-tilt)
    camera.translateZ(distance)
    camera.translateX(panX*(camera.right-camera.left))
    camera.translateY(panY*(camera.top-camera.bottom))
    render.render(scene,camera);requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}

