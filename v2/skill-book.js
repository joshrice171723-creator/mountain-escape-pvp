import {fieldTiers} from './field-courses.js'
import {circuits,arenaTiers} from './circuits.js'
import {itemArt} from './item-art.js'
import {glyphOptions} from './glyphs.js'
import {professionRecipes} from './professions.js'
import {HERB_SITES,availableHerbs} from './profession-sources.js'
import {PACK_SIZE} from './pack-size.js'
import {enchantingRecipes,equippedEnchant,socketInfo,gemFamilies,salvageOptions} from './enchanting.js'
import {jewelryRecipes} from './jewelry.js'
import {skillEmblem as picture} from './skill-emblems.js'
import {canAllocate,levelForXP as pvpRank,pvpBuildLevel} from './progression.js'
import {logGrades,regrowMinutes,treeCounts,publicRecipes} from './woodland.js'
import {bones,prayerLimit} from './burial.js'
import {prayers,availablePrayer} from './prayers.js'
import {icon} from './icons.js'
import {boostPoints} from './magic.js'
import {spellAccess,spellCost} from './spell-schools.js'
import {spellArt} from './spell-art.js'
import {ITEMS,SKILLS,SPELLS} from './game.js'
import {START_HP,xpForLevel,levelForXP,skillProgress} from './progression.js'
import {agilityThreshold} from './district-agility.js'
import {shortcuts,ascents,mountainRoutes} from './pilot-ground.js'
import {cloudCrossings} from './district-cloud.js'
import {fishingSpots,rods,baits,fishAwards,fishTier,catchId,meals} from './fishing.js'
import {miningNodes,veinTypes,forgeRecipes,smithingAward} from './mining.js'

const professions={herb:'Herblore',alchemy:'Alchemy',inscription:'Inscription',leather:'Leatherworking',tailor:'Tailoring'}
const fieldSkills=new Set(['smith','jewel','enchant',...Object.keys(professions)])
export const skillNames={...SKILLS,agility:'Agility',fish:'Fishing',cook:'Cooking',wood:'Woodcutting',
  fire:'Firemaking',fletch:'Fletching',mine:'Mining',smith:'Smithing',jewel:'Jewelcrafting',enchant:'Enchanting',...professions}
const fmt=n=>Number(n.toFixed(2)).toLocaleString()
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const xpAt=(k,l)=>k==='agility'?agilityThreshold(l):xpForLevel(l)
export function skillState(g,k){
  if(SKILLS[k]){
    const xp=skillProgress(g.skillXP?.[k]).xp
    const level=g.levels[k],base=g.trainedLevel(k)
    return {xp,base,current:level+boostPoints(g.hero,k),level}
  }
  const xp=g[k+'XP']||0
  const server={agility:g.agilityLevel,fish:g.fishing?.level,cook:g.fishing?.cooking,wood:g.woodland?.wood,
    fire:g.woodland?.fire,fletch:g.woodland?.fletch,mine:g.mining?.mining,smith:g.mining?.smithing}
  const level=server[k]??(k!=='agility'?levelForXP(xp):Math.min(99,1+Math.floor(Math.sqrt(xp/xpAt(k,2)))))
  return {xp,base:level,current:level,level}
}
export function skillStamp(g){
  return Object.keys(skillNames).filter(k=>!SKILLS[k]).map(k=>g[k+'XP']||0).join('/')+'/'+
    [g.fishing?.rod,g.fishing?.bait,g.woodland?.recipes?.length,g.mining?.recipes?.length].join('/')
}
export function skillGrid(g,tools=""){
  return '<div class="skill-matrix">'+Object.entries(skillNames).map(([k,name])=>{
    const {current,base}=skillState(g,k)
    return `<button data-action="skillBook" data-value="${k}" title="${name}" aria-label="${name}, current ${current}, trained ${base}. Open skill book">${picture(k)}<b>${current}<i>/</i>${base}</b><span${k==='leather'?' style="font-size:clamp(11px,4cqw,14px);overflow-wrap:anywhere"':''}>${name}</span></button>`
  }).join('')+tools+'</div><div class="skill-legend">Current / trained level</div>'
}
let bookItems
function bookArt(row){
  bookItems??=new Map(Object.values(ITEMS).map(i=>[i.name,i]))
  const item=ITEMS[row.itemId??row.recipe?.id]??bookItems.get(row.name)
  return item?itemArt(item):icon(row.pic)
}
const itemName=id=>ITEMS[id]?.name||id
const forgeById=new Map(forgeRecipes.map(r=>[r.id,r]))
const fletchById=new Map(publicRecipes.map(r=>[r.id,r]))
function equipText(r){
  if(!r)return ''
  const gates=r.gates??{[r.skill]:r.level,...(r.strength?{strength:r.strength}:{})}
  return Object.entries(gates).map(([key,n])=>skillNames[key]+' '+n).join(' + ')
}
function itemDetail(item){
  const fields=['Power','Accuracy','Defence','Healing','Magic','Ranged','Strength','Spell damage %','Ranged strength','Ammo recovery %','Ranged aim','Magic aim']
  const stats=Object.entries(item.stats||{}).filter(([name,n])=>n&&fields.includes(name))
  const detail=stats.map(([name,n])=>name+' '+(n>0?'+':'')+n)
  if(item.slot==='weapon')detail.push(item.stats['Seconds per hit']+'s',item.twoHanded?'Two hands':'One hand')
  if(item.ammo)detail.push('Uses '+item.ammo+'s up to +'+item.ammoCap)
  return detail.join(' · ')
}
function equipmentSource(id){
  const smith=forgeById.get(id),bow=fletchById.get(id)
  if(smith)return 'Forge · Smithing '+smith.level+' · '+smith.needs
  if(bow)return 'Fletching '+bow.level+' · Tool Box + '+bow.needs
  return ''
}
export function equipmentGate(g,requirement){
  const gates=requirement.gates??{[requirement.skill]:requirement.level}
  return Object.entries(gates).map(([key,min])=>
    SKILLS[key]+' '+pvpBuildLevel(g,key)+'/'+min).join(' + ')
}
export function skillRows(g,k){
  const rows=[]
  const add=(level,name,needs='',pic='',extra={})=>rows.push({level,name,needs,pic,...extra})
  if(SKILLS[k]){
    for(const [id,item] of Object.entries(ITEMS)){
      const r=item.requirement
      if(!r)continue
      const gate=r.gates?.[k]??(k===r.skill?r.level:k==='strength'?r.strength:0)
      if(!gate)continue
      const detail=[itemDetail(item),equipmentSource(id),r.pvp||item.supplies?item.desc:''].filter(Boolean).join(' · ')
      add(gate,item.name,detail,item.icon,{equipment:true,itemId:id,gate:r.pvp?equipmentGate(g,r):equipText(r),combined:!!r.pvp})
    }
    if(k==='magic')for(const s of Object.values(SPELLS))add(s.level,s.name,(s.members?'Members · ':'')+s.school+(s.damage?' · Base hit '+s.damage:'')+(s.castXP?' · Cast XP '+s.castXP:'')+' · '+Object.entries(spellCost(s,g.hero,ITEMS)).map(([id,n])=>n+' × '+itemName(id)).join(' + '),'spells',{spell:s})
    if(k==='prayer'){
      for(const [id,name,xp,source] of bones)add(1,'Bury '+name.toLowerCase(),source+' · '+xp+' XP',id)
      for(const p of prayers)add(p.level,p.name,p.group+' · '+p.desc,p.pic,{prayer:p})
    }
  }
  if(k==='agility'){
    for(const c of [...fieldTiers,...circuits.filter(c=>!c.field&&c.id!=='yard'),...arenaTiers])add(c.level,c.name,c.steps.length+' obstacles · '+(c.xp*c.steps.length+c.bonus)+' XP per lap · X '+c.points[0].x+' / Z '+c.points[0].z)
    for(const r of [...shortcuts,...ascents,...mountainRoutes,...cloudCrossings])add(r.level,r.name||r.id,r.district||'')
  }
  if(k==='fish'){
    for(const r of [...rods,...baits])add(r.level,r.name,r.cost?r.cost+(rods.includes(r)?' gold per outing':' gold per cast'):'Free')
    for(const p of fishingSpots){
      const tier=fishTier(p)
      add(p.level,p.name,itemName(catchId(p))+' · Rod + bait · '+fishAwards[tier]+' XP · X '+p.x+' / Z '+p.z,'rawFish',{itemId:catchId(p)})
    }
  }
  if(k==='cook')for(const r of meals){
    const result=ITEMS[r.cooked]
    add(r.level,result.name,'Campfire · 1 × '+itemName(r.raw)+' · Restores '+result.stats.Healing+' HP · '+r.xp+' XP',result.icon,{itemId:r.cooked})
  }
  if(k==='wood')for(const [l,depth] of [[1,0],[5,100],[15,200],[30,400],[50,650],[75,900]])
    add(l,logGrades.find(g=>g.level===l).name+' · '+treeCounts[l]+' trees','Equipped hatchet · '+(depth?'Beyond Z −'+depth+' · ':'')+(l<=5?'1–2':'3–8')+' logs · Regrows in '+regrowMinutes(l)+' min','wood')
  if(k==='fire')for(const fuel of logGrades)
    add(fuel.level,fuel.name,'Tool Box · 1 log · '+(fuel.seconds+skillState(g,k).level-1)+' s · '+fuel.xp+' XP','wood',{itemId:fuel.id})
  if(k==='fletch')for(const r of publicRecipes)
    add(r.level,r.name,'Tool Box · '+r.needs+' · '+(25+Math.round(1.1*r.level))+' XP',ITEMS[r.id]?.icon,{itemId:r.id,product:true})
  if(k==='mine'){
    for(const p of g.mining?.picks||[])add(p.level,p.name,(p.price?p.price+' gold':'Free')+' · '+p.seconds+' s per swing','ore')
    add(85,'Dragonsteel pickaxe','0.6 s per swing at Mining 85','ore')
    for(const n of veinTypes){
      const sites=miningNodes.filter(r=>r.ore===n.ore&&r.level===n.level)
      add(n.level,n.name,sites.length+(sites.length===1?' rock':' rocks')+' · '+n.yield+' per vein · '+n.xp+' XP'+(n.yield>1?' · Nightfall depths':''),'ore',{itemId:n.ore})
    }
  }
  if(k==='herb')for(const site of HERB_SITES){
    const distance=Math.hypot(g.hero.x-site.x,g.hero.z-site.z)
    const count=g.online?g.herbStock?.[site.id]:availableHerbs(g,site)
    add(site.level,site.name,'Sickle · ('+site.x+', '+site.z+') · '+(count==null?'Check stock nearby':count+' available')+' · '+site.award+' XP · Regrows in '+site.respawn+' s','knife',{site,count,distance})
  }
  if(k in professions||k==='smith')for(const r of professionRecipes(g)){
    if(r.key!==k)continue
    add(r.level,r.name,[r.station,'Tool Box',r.needs,r.desc].filter(Boolean).join(' · '),ITEMS[r.id]?.icon,{recipe:r,profession:true})
  }
  if(k==='enchant')for(const r of enchantingRecipes(g))add(r.level,r.name,(r.id==='focusRod'?'Tool Box':'Focus rod')+' · '+r.needs,ITEMS[r.id]?.icon,{recipe:r})
  if(k==='jewel')for(const r of jewelryRecipes(g,true)){
    const item=ITEMS[r.id]
    const effect=item&&item.slot!=='raw'?' · '+item.desc:''
    add(r.level,r.name,'Tool Box · '+r.needs+effect,item?.icon,{recipe:r})
  }
  if(k==='smith'){
    // Keep the book in sync with the actual forge, including bars and mining upgrades.
    const held=new Map()
    for(const id of g.bag||[])held.set(id,(held.get(id)||0)+1)
    for(const r of forgeRecipes){
      const inputs=Object.entries(r.inputs).map(([id,n])=>n+' × '+itemName(id)+' ('+(held.get(id)||0)+' in pack)')
      const needs='Forge · '+inputs.join(' + ')+' · '+smithingAward(r)+' XP'
      add(r.level,r.name,needs,ITEMS[r.id]?.icon||'ore',{itemId:r.id,product:true,mining:r.upgrade?r.level:0})
    }
  }
  return rows.sort((a,b)=>a.level-b.level)
}
function glyphPanel(g){
  const rows=glyphOptions(g).filter(r=>r.active||r.owned).sort((a,b)=>Number(b.active)-Number(a.active))
  const count=rows.filter(r=>r.active).length
  const blocked=g.inDuel()||g.combatTimer>0||g.shortcut||g.social?.trade?.status==='open'
  return `<h3>Glyphs · ${count} / 3 active</h3><p>Assign a glyph from your pack. Remove it to return it to your pack.</p>`+
    rows.map(r=>{
      const reason=blocked?'Finish combat, travel or trade':r.active?(g.usedSlots(g.bag)>=PACK_SIZE||g.bag.length>=10000?'Free a pack slot':''):
        count===3?'Remove a glyph first':''
      const action=r.active?'Remove':'Assign'
      return `<p><b>${esc(r.name)} · ${r.active?'Active':'In pack'}</b><br>${esc(r.description)}</p>
        <button class="skill-train" data-glyph="${r.id}" aria-label="${action} ${esc(r.name)}" ${reason?'disabled':''}>${reason||action}</button>`
    }).join('')
}

function trainingProgress(k,base,xp){
  if(base>=99)return '<div class="skill-progress">Training complete · Level 99</div>'
  const start=xpAt(k,base),goal=xpAt(k,base+1)
  const progress=Math.min(100,Math.max(0,(xp-start)*100/(goal-start)))
  return `<div class="skill-progress">${fmt(Math.max(0,goal-xp))} XP to trained level ${base+1}
    <progress aria-label="Training progress" max="100" value="${progress}"></progress></div>`
}

export function skillBook(g,k,effect=''){
  const {current,base,level,xp}=skillState(g,k),name=skillNames[k]
  const intro={
    agility:'Courses, shortcuts and summits',
    fish:'Rods, bait and fishing spots',
    cook:'Campfires · Fish and rare meat',
    fire:'Tool Box · Tinderbox and logs',
    wood:'Equipped hatchet · Timber grades',
    fletch:'Tool Box · Knife, logs and fittings',
    mine:'Pickaxes and ore deposits',
    enchant:'Forge altar · Focus rods, scrolls and dust',
    jewel:'Forge bench · Tool Box and gem sockets',
    herb:'Sickle · Two pack slots · Forge mortar',
    alchemy:'Forge still · Tool Box',
    inscription:'Forge desk · Tool Box and glyphs',
    leather:'Forge rack · Tool Box',
    tailor:'Forge loom · Tool Box',
    smith:'Forge · Bars, equipment and pickaxes'
  }
  const rows=skillRows(g,k)
  const isLocked=r=>r.spell?!spellAccess(g,r.spell):r.prayer?!availablePrayer(g,r.prayer):
    r.equipment?!g.meetsRequirement(r.itemId):level<r.level||!!r.mining&&skillState(g,'mine').level<r.mining
  // Count only new unlocks. Training this skill cannot satisfy another skill or membership.
  const nextLevel=rows.find(r=>r.level>base&&r.level<=99)?.level
  const targets=nextLevel?rows.filter(r=>r.level===nextLevel):[]
  function missingGate(r){
    if(r.spell?.members&&!g.iceMember)return 'Membership'
    if(r.mining&&skillState(g,'mine').level<r.mining)return 'Mining '+r.mining
    if(!r.equipment)return ''
    const req=ITEMS[r.itemId].requirement
    const gates=req.gates??{[req.skill]:req.level,...(req.strength?{strength:req.strength}:{})}
    return Object.entries(gates).filter(([key,n])=>key!==k&&(req.pvp?pvpBuildLevel(g,key):g.levels[key])<n)
      .map(([key,n])=>skillNames[key]+' '+n).join(' + ')
  }
  const lockedTargets=targets.filter(isLocked)
  const unlocks=lockedTargets.filter(r=>!missingGate(r))
  const upcoming=unlocks[0]??lockedTargets[0]??targets[0]
  const needs=[...new Set(lockedTargets.map(missingGate).filter(Boolean))]
  const nextHint=[
    unlocks.length?unlocks.length+' unlock'+(unlocks.length===1?'':'s'):'',
    needs.length?(unlocks.length?'Others need ':'Requires ')+needs.join(', '):'',
    targets.length>lockedTargets.length?(targets.length-lockedTargets.length)+' already available':''
  ].filter(Boolean).join(' · ')
  const remaining=upcoming?fmt(Math.max(0,xpAt(k,upcoming.level)-xp)):0
  const list=rows.map(r=>{
    const locked=isLocked(r)
    const gate=r.gate??(name+' '+r.level+(r.mining?' + Mining '+r.mining:''))
    const equip=(r.product||r.recipe)&&equipText(ITEMS[r.itemId??r.recipe.id]?.requirement)
    const art=r.spell?spellArt(r.spell):r.pic?bookArt(r):picture(k)
    let craft=''
    if(r.site){
      const reason=locked?'Level '+r.level+' required':!g.bag.includes('sickle')?'Bring a sickle':
        r.distance>3?'Move within 3 units':(g.hero.z>=0)!==(r.site.z>=0)?'Cross the boundary':
        r.count===0?'Regrowing':g.usedSlots(g.bag)+2>PACK_SIZE?'Free two pack slots':''
      craft=`<button class="skill-train" data-gather="${r.site.id}" ${reason?'disabled':''}>${reason||'Gather'}</button>`
    }
    if(r.recipe){
      const rod=k==='enchant'&&r.recipe.id!=='focusRod'
      const reason=locked?'Level '+r.level+' required':!g.jewelry?.atBench?'Move to a forge':!g.bag?.includes(rod?'focusRod':'toolBox')?(rod?'Bring a focus rod':'Bring a Tool Box'):!r.recipe.available?(r.profession?'Check materials and gold':'Missing materials'):g.hero.moving||g.combatTimer>0||g.hero.foe?'Stop and leave combat':''
      craft=`<span>${r.recipe.xp} XP &middot; <button type="button" class="skill-train" data-${r.profession?'profession':k}="${r.recipe.id}" aria-label="Make ${esc(r.name)}" ${reason?'disabled':''}>${reason||'Make'}</button></span>`
    }
    return `<li class="${locked?'locked':'available'}"><div class="skill-medal">${art}</div>
      <div class="skill-entry"><strong>${esc(r.name)}</strong>
      <b>${r.combined?'Training + PvP · ':r.equipment?'Equip · ':''}${esc(gate)}</b>
      ${r.needs?'<span>'+esc(r.needs)+'</span>':''}${equip?'<span class="skill-equip">Equip · '+esc(equip)+'</span>':''}${craft}</div>
      <i class="skill-state">${locked?'Locked':r.level>base?(r.level>level?'Boosted':'PvP bonus'):'Unlocked'}</i></li>`
  }).join('')
  const levels=Array.from({length:99},(_,i)=>{
    const l=i+1,benefit=k==='hitpoints'?' · '+l+' HP':k==='fire'?' · '+(59+l)+' s':''
    if(k==='hitpoints'&&l<START_HP)return ''
    return `<tr class="${l>base?'locked':'available'}"><td>${l}</td><td>${fmt(xpAt(k,l))}${benefit}</td></tr>`
  }).join('')
  const rates=g.rates?.[k]||[]
  const table=`<table><thead><tr><th>Level</th><th>Total XP</th></tr></thead><tbody>${levels}</tbody></table>`
  const options=Object.entries(skillNames).map(([id,label])=>`<option value="${id}" ${id===k?'selected':''}>${esc(label)} · ${skillState(g,id).current}</option>`).join('')
  const leftTab={jewel:'Sockets',enchant:'Enchant',inscription:'Glyphs'}[k]||(SKILLS[k]?'PvP':'Stats')
  const oddsList=rates.length?`<h3>Current odds</h3><dl class="skill-odds">${rates.map(r=>`<div class="${/locked/i.test(r.detail)?'locked':''}"><dt>${esc(r.name)}</dt><dd>${esc(r.detail)}</dd></div>`).join('')}</dl>`:''
  return `<div class="skill-binding">
    <div class="skill-toolbar">
      <button data-return aria-label="All skills">☷ <span>All skills</span></button>
      <div class="skill-jump">
        <button data-step="-1" aria-label="Previous skill">‹</button>
        <select aria-label="Choose a skill" data-chapter>${options}</select>
        <button data-step="1" aria-label="Next skill">›</button>
      </div>
      <button data-close aria-label="Close skill book">×</button>
    </div>
    <div class="skill-tabs">
      <button data-page="right" aria-pressed="true">Requirements</button>
      <button data-page="left" aria-pressed="false">${leftTab} &amp; XP</button>
    </div>
    <div class="skill-pages" data-page="right">
      <article class="skill-page skill-left" tabindex="0" aria-label="Skill details">
        <div class="skill-crest">${picture(k)}</div>
        <h2 id="skill-book-title">${name}</h2>
        <div class="skill-totals"><span><b>${current}</b> Current</span><span><b>${base}</b> Trained</span><span><b>${fmt(xp)}</b> XP</span></div>
        ${trainingProgress(k,base,xp)}
        <p class="skill-effect">${esc(intro[k]||effect)}</p>
        ${k==='hitpoints'?'<p class="skill-effect">Start with 10 HP. Train to 99. Each PvP Hitpoints point adds 1 HP, up to 198.</p>':''}
        ${k==='prayer'?'<p class="skill-effect">Kills restore 1 health per 35 enemy maximum health, up to '+prayerLimit(level)+' per kill. Bury bones for Prayer XP.</p>':
          ['attack','strength','defence','magic','ranged','hitpoints'].includes(k)?'<p class="skill-effect">Each point of direct damage gives 1⅓ Hitpoints XP. Your stance splits 4 melee or ranged XP. Spells give 2 Magic XP per damage, or 1⅓ Magic and 1 Defence on Defensive. Paid casts also give casting XP, even on a miss.</p>':''}
        ${SKILLS[k]?`<div class="skill-allocation"><strong>${base} trained + ${level-base} PvP = ${level} combined</strong>
        <button class="skill-train" data-action="train" data-value="${k}" ${canAllocate(g,k)?'':'disabled'}>+1 ${name} · 1 PvP point</button>
        <small>${g.points} available · PvP rank ${pvpRank(g.xp)}</small>
        <small>Training caps at 99. Combined levels reach 198. Equipment requires training or PvP points. Tonics can unlock spells through 99. Masteries count PvP points only.</small>
        <small>Rank loss uses unspent points first, then the latest allocation.</small></div>`:''}
        ${upcoming?`<div class="skill-next"><span>${remaining} XP to trained level ${upcoming.level} · ${esc(nextHint)}</span>
          <button data-next-entry>${upcoming.spell?spellArt(upcoming.spell):upcoming.pic?bookArt(upcoming):picture(k)}${esc(upcoming.name)} ›</button></div>`:''}
        ${k==='inscription'?glyphPanel(g):''}
        ${k==='jewel'?'<div data-socket-panel></div>':''}
        ${k==='enchant'?'<div data-apply-panel></div><div data-salvage-panel></div>':''}
        ${oddsList}
        ${rows.length?`<details><summary>Training XP · Levels 1–99</summary>${table}</details>`:''}
      </article>
      <article class="skill-page skill-right" tabindex="0" aria-label="Requirements">
        ${rows.length?`<header class="skill-tools">
          <input type="search" placeholder="Search items, materials or levels" aria-label="Search requirements" maxlength="80">
          <div class="skill-filters">
            <button data-show="all" aria-pressed="true">All</button>
            <button data-show="available" aria-pressed="false">Unlocked</button>
            <button data-show="locked" aria-pressed="false">Locked</button>
            <output aria-label="Matching requirements">${rows.length}</output>
          </div></header>
          <ol>${list}</ol><div class="skill-empty" hidden>No matches in ${name}.<button data-reset>Clear filters</button></div>`:table}
      </article>
    </div></div>`
}


function socketPanel(g,panel){
  panel.innerHTML='<h3>Gem sockets</h3><p>Choose a family for its effect. Only the four strongest gems in each family contribute.</p><select aria-label="Choose socket gear" style="width:100%;min-height:40px"><option value="">Choose equipped gear</option></select><div></div>'
  const gear=panel.querySelector('select'),actions=panel.querySelector('div')
  for(const [slot,id] of Object.entries(g.hero.equipped)){
    const info=socketInfo(g,slot)
    if(info?.cap)gear.add(new Option(slot+' · '+itemName(id)+' · '+info.gems.length+'/'+info.capacity,slot))
  }
  if(gear.length===1){gear.replaceWith('Equip gear that supports sockets.');return}
  gear.onchange=()=>{
    actions.replaceChildren()
    const slot=gear.value,item=g.hero.equipped[slot]
    if(!slot)return
    const info=socketInfo(g,slot)
    if(!info)return
    const {gems,capacity,cap,cost,level,revision}=info
    const note=document.createElement('p')
    actions.append(note)
    const blocked=!g.jewelry?.atBench?'Move to a forge.':!g.bag.includes('toolBox')?'Bring a Tool Box.':
      g.hero.moving||g.hero.foe||g.combatTimer>0?'Stand still and leave combat.':''
    note.textContent=gems.length+' filled · '+capacity+' sockets · '+cap+' maximum. '+blocked
    const family=document.createElement('select')
    family.setAttribute('aria-label','Gem family')
    family.style.cssText='width:100%;min-height:40px'
    const effects=['Melee power','Magic power','Ranged power','Defence','Healing','Accuracy','Critical damage','Health','Lower run drain','Armour penetration']
    gemFamilies.forEach((name,i)=>family.add(new Option(name+' · '+effects[i],String(i))))
    function action(name,op,id,reason=''){
      const button=document.createElement('button')
      button.className='skill-train'
      button.textContent=name+(reason?' · '+reason:'')
      button.disabled=!!(reason||blocked)
      button.onclick=()=>{
        const sent=g.enchant(op,op==='socket'?id+':'+family.value:id,slot,item,revision||0)
        if(sent!==false)for(const b of actions.querySelectorAll('button,select'))b.disabled=true
        note.textContent=sent===false?'Request failed. Check your equipment.':'Request sent. Check your equipment.'
      }
      actions.append(button)
    }
    if(capacity<cap&&!info.fitted)action('Fit socket · 1 iron bar','fit','ironBar',
      !g.bag.includes('ironBar')?'Bring an iron bar':skillState(g,'smith').level<level?'Needs Smithing '+level:'')
    if(gems.length<capacity){
      const available=[...new Set(g.bag.filter(id=>/^jewelGem[0-6]$/.test(id)))].sort()
      if(!available.length)note.append(' Bring a gem.')
      if(available.length)actions.append('Gem family',family)
      const worn=Object.keys(g.hero.equipped).flatMap(key=>{
        const info=socketInfo(g,key)
        return info?.gems.map((grade,index)=>[grade,info.families[index]])||[]
      })
      const inserts=available.map(id=>{
        action('Insert '+itemName(id),'socket',id)
        return [id,actions.lastElementChild]
      })
      family.onchange=()=>{
        for(const [id,button] of inserts){
          const duplicates=worn.filter(([n,name])=>n===Number(id.slice(-1))&&name===gemFamilies[family.value])
          const limit=worn.length>=18?'18 gems equipped':duplicates.length>=4?'Four matching gems equipped':''
          button.disabled=!!(blocked||limit)
          button.textContent='Insert '+itemName(id)+(limit?' · '+limit:'')
        }
      }
      family.onchange()
    }
    gems.forEach((grade,index)=>action('Extract '+info.families[index]+' · '+itemName('jewelGem'+grade)+' · '+cost+' gold','extract',String(index),
      g.gold<cost?'Not enough gold':g.usedSlots(g.bag)>=PACK_SIZE?'Free a pack slot':''))
  }
}

function salvageBlock(g){
  if(g.social?.trade||g.social?.duel||g.escrow||g.inDuel())return 'Finish trades and duels first.'
  if(g.combatTimer>0||g.hero.moving||g.hero.foe||g.shortcut||g.hero.hp<=0)return 'Stand still and leave combat.'
  if(!g.jewelry?.atBench)return 'Move to a forge.'
  if(!g.bag.includes('focusRod'))return 'Bring a focus rod.'
  return ''
}

function salvagePanel(g,panel){
  panel.innerHTML=`<h3>Salvage equipment</h3>
    <select aria-label="Choose an item to salvage" style="width:100%;min-height:40px"><option value="">Choose a pack item</option></select>
    <p role="status"></p>
    <label hidden><input type="checkbox"> I understand this item will be destroyed permanently.</label>
    <button class="skill-train" hidden disabled>Confirm destruction</button>`
  const select=panel.querySelector('select'),status=panel.querySelector('p')
  const consent=panel.querySelector('input'),confirm=panel.querySelector('button')
  const block=salvageBlock(g)
  const options=block?[]:salvageOptions(g)
  const bag=JSON.stringify(g.bag),revision=g.salvageRevision||0
  if(!options.length){
    select.hidden=true
    status.textContent=block||'No eligible equipment in your pack.'
    return
  }
  for(const entry of options)select.add(new Option('Slot '+(entry.index+1)+' · '+entry.name,String(entry.index)))
  select.onchange=()=>{
    const entry=options.find(row=>String(row.index)===select.value)
    consent.checked=false
    const full=entry&&g.usedSlots(g.bag)+entry.count-1>PACK_SIZE
    consent.parentElement.hidden=confirm.hidden=!entry||!!full
    confirm.disabled=true
    status.textContent=entry?'Destroy '+entry.name+' in pack slot '+(entry.index+1)+'. Receive '+entry.count+' × '+entry.outputName+'.':''
    if(full){status.append(' Free a pack slot first.');return}
    if(!entry)return
    consent.onchange=()=>{confirm.disabled=!consent.checked}
    confirm.onclick=()=>{
      if(!panel.isConnected||confirm.disabled||!consent.checked||select.value!==String(entry.index))return
      confirm.disabled=consent.disabled=select.disabled=true
      const current=salvageOptions(g).find(row=>row.index===entry.index)
      if(salvageBlock(g)||g.usedSlots(g.bag)+entry.count-1>PACK_SIZE||bag!==JSON.stringify(g.bag)||revision!==(g.salvageRevision||0)||
        g.bag[entry.index]!==entry.id||current?.id!==entry.id||current.output!==entry.output||current.count!==entry.count){
        status.textContent='The preview changed. Reopen Enchanting to review it again.'
        return
      }
      const sent=g.enchant('salvage',entry.id,entry.index,'destroy',revision)
      status.textContent=sent===false?'Salvage failed. Reopen the skill book to retry.':'Check the result in your pack.'
    }
  }
}

function enchantPanel(g,panel){
  const slots='weapon shield armor helm legs boots gloves cape ring ring2 necklace'.split(' ').filter(k=>g.hero.equipped[k]&&!ITEMS[g.hero.equipped[k]]?.stackable)
  const scrolls=[...new Set(g.bag.filter(id=>/^enchantScroll[1-6]$/.test(id)))].sort()
  const prompt=!scrolls.length?'Bring an enchantment scroll.':!slots.length?'Equip gear to enchant.':
    !g.jewelry?.atBench?'Move to a forge.':g.hero.moving||g.hero.foe||g.combatTimer>0?'Stand still and leave combat.':''
  panel.innerHTML='<h3>Apply a scroll</h3><p role="status"></p>'
  const status=panel.querySelector('p')
  if(prompt){status.textContent=prompt;return}
  function select(name){
    const el=document.createElement('select')
    el.style.cssText='width:100%;min-height:40px;margin:3px 0'
    el.setAttribute('aria-label',name)
    el.add(new Option(name,''))
    el.onchange=choose
    panel.insertBefore(el,status)
    return el
  }
  const scroll=select('Choose a scroll'),gear=select('Choose equipped gear')
  for(const id of scrolls)scroll.add(new Option(itemName(id)+' · Grade '+id.slice(-1),id))
  for(const slot of slots){
    const current=equippedEnchant(g,slot)
    gear.add(new Option(slot+' · '+itemName(g.hero.equipped[slot])+(current?' · Grade '+current.grade:''),slot))
  }
  panel.insertAdjacentHTML('beforeend','<label hidden><input type="checkbox"> Permanently replace the current enchantment.</label><button class="skill-train" disabled>Apply scroll</button>')
  const consent=panel.querySelector('input'),apply=panel.querySelector('button')
  function choose(){
    const slot=gear.value,id=scroll.value
    const item=g.hero.equipped[slot],current=slot&&equippedEnchant(g,slot)
    consent.checked=false
    const same=current&&current.grade===Number(id.slice(-1))
    consent.parentElement.hidden=!current||!id||same
    apply.disabled=!id||!item||!!current
    apply.textContent=current?'Replace enchantment':'Apply scroll'
    const stat=slot==='weapon'?'power':'defence'
    status.textContent=id&&item?'Consume one scroll. '+itemName(item)+' · '+stat+' +'+(current?.grade||0)+' → +'+id.slice(-1):''
    if(same)status.textContent='That grade is already active.'
    consent.onchange=()=>{apply.disabled=!consent.checked||!!same}
    apply.onclick=()=>{
      if(!id||!item||apply.disabled||current&&!consent.checked)return
      apply.disabled=true
      const sent=g.enchant(current?'replace':'apply',id,slot,item,current?.revision||socketInfo(g,slot)?.revision||0)
      status.textContent=sent===false?'Request failed. Check the forge and your equipment.':'Check your equipment for the result.'
      if(sent===false)apply.disabled=false
    }
  }
}

// The modal lives outside the dock. Preserve both pages while server values change.
export function createSkillGuide(game,effects){
  const dialog=document.createElement('dialog')
  dialog.className='skill-volume'
  dialog.setAttribute('aria-labelledby','skill-book-title')
  document.body.append(dialog)
  let key='',stamp=''
  const close=()=>dialog.close()
  const keys=Object.keys(skillNames)
  let needle='',status='all',page='right',entries=[]
  function showPage(value){
    page=value
    dialog.querySelector('.skill-pages').dataset.page=page
    for(const b of dialog.querySelectorAll('button[data-page]'))b.setAttribute('aria-pressed',String(b.dataset.page===page))
  }
  function filter(reset=true){
    const search=dialog.querySelector('[type="search"]')
    if(!search)return
    const parts=needle.trim().toLowerCase().split(/\s+/)
    let matches=0
    for(const entry of entries){
      const visible=(status==='all'||entry.el.classList.contains(status))&&parts.every(word=>entry.text.includes(word))
      if(entry.el.hidden===visible)entry.el.hidden=!visible
      if(visible)matches++
    }
    for(const b of dialog.querySelectorAll('[data-show]'))b.setAttribute('aria-pressed',String(b.dataset.show===status))
    const count=dialog.querySelector('output')
    count.textContent=matches===entries.length?String(matches):matches+' / '+entries.length
    dialog.querySelector('.skill-empty').hidden=matches>0
    if(reset)dialog.querySelector('.skill-right').scrollTop=0
  }
  function chapter(k,focus){
    if(!Object.hasOwn(skillNames,k))return
    key=k;stamp=needle='';status='all';page='right'
    dialog.replaceChildren()
    update()
    if(game.hero.hp<=0)return
    if(!dialog.open)dialog.showModal()
    if(focus&&dialog.open)dialog.querySelector(focus)?.focus({preventScroll:true})
  }
  function update(){
    if(!key)return
    if(game.hero.hp<=0){close();return}
    const next=JSON.stringify([skillStamp(game),skillState(game,key),game.levels,game.points,
      Object.entries(game.hero.boosts||{}).filter(([,v])=>v>0).map(([k])=>[k,boostPoints(game.hero,k)]),game.hero.equipped?.weapon,game.xp,!!game.iceMember,!!game.testUnlock,game.rates?.[key],key==='herb'?HERB_SITES.map(site=>[Math.hypot(game.hero.x-site.x,game.hero.z-site.z)<=3,game.hero.z>=0,game.online?game.herbStock?.[site.id]:availableHerbs(game,site)]):null,
      key==='enchant'?[salvageBlock(game),game.salvageRevision]:null,
      key==='inscription'?[game.hero.glyphs,game.inDuel(),!!game.shortcut,game.social?.trade?.status]:null,
      fieldSkills.has(key)?[game.jewelry?.atBench,game.bag,game.hero.equipped,game.gold,game.hero.moving,!!game.hero.foe,game.combatTimer>0]:null])
    if(stamp===next)return
    const selectors=['.skill-pages','.skill-left','.skill-right']
    const offsets=selectors.map(s=>dialog.querySelector(s)?.scrollTop||0)
    const expanded=dialog.querySelector('details')?.open
    const active=document.activeElement
    const focus=['input[type="search"]','[data-action="train"]','summary','[data-chapter]','[data-step="1"]','[data-step="-1"]','[data-show="'+status+'"]','button[data-page="'+page+'"]'].find(s=>dialog.contains(active)&&active.matches(s))
    const selection=focus&&active.type==='search'?[active.selectionStart,active.selectionEnd]:null
    stamp=next
    dialog.innerHTML=skillBook(game,key,effects[key])
    showPage(page)
    const search=dialog.querySelector('[type="search"]')
    entries=Array.from(dialog.querySelectorAll('.skill-right li'),el=>({el,text:el.querySelector('.skill-entry').textContent.toLowerCase()}))
    if(search){
      search.value=needle
      if(needle||status!=='all')filter(false)
    }
    if(key==='jewel')socketPanel(game,dialog.querySelector('[data-socket-panel]'))
    if(key==='enchant'){
      enchantPanel(game,dialog.querySelector('[data-apply-panel]'))
      salvagePanel(game,dialog.querySelector('[data-salvage-panel]'))
    }
    const details=dialog.querySelector('details')
    if(details&&expanded)details.open=true
    selectors.forEach((s,i)=>{dialog.querySelector(s).scrollTop=offsets[i]})
    if(focus)dialog.querySelector(focus)?.focus({preventScroll:true})
    if(selection)search.setSelectionRange(...selection)
  }
  dialog.addEventListener('input',e=>{
    if(e.target.type==='search'){needle=e.target.value;filter()}
  })
  dialog.addEventListener('change',e=>{
    if(e.target.matches('[data-chapter]'))chapter(e.target.value,'[data-chapter]')
  })
  dialog.addEventListener('keydown',e=>{
    e.stopPropagation()
    if(e.key==='Escape'){e.preventDefault();close()}
  })
  dialog.addEventListener('click',e=>{
    const button=e.target.closest('button')
    if(e.target===dialog||button?.matches('[data-return],[data-close]'))close()
    else if(button?.dataset.step){
      const i=keys.indexOf(key)
      chapter(keys[(i+Number(button.dataset.step)+keys.length)%keys.length],'[data-step="'+button.dataset.step+'"]')
    }
    else if(button?.hasAttribute('data-next-entry')){
      const target=button.textContent.trim().replace(/\s*›$/,'')
      needle=target;status='all'
      const search=dialog.querySelector('[type="search"]')
      search.value=needle;showPage('right');filter()
      search.focus({preventScroll:true})
    }
    else if(button?.dataset.page)showPage(button.dataset.page)
    else if(button?.dataset.show){status=button.dataset.show;filter()}
    else if(button?.hasAttribute('data-reset')){
      const search=dialog.querySelector('[type="search"]')
      needle=search.value='';status='all';filter();search.focus({preventScroll:true})
    }
    else if(key==='inscription'&&button?.dataset.glyph&&!button.disabled){game.assignGlyph(button.dataset.glyph);update()}
    else if(key==='herb'&&button?.dataset.gather&&!button.disabled){
      const site=HERB_SITES.find(s=>String(s.id)===button.dataset.gather)
      if(site)game.profession('gather',site.id)
      update()
    }
    else if(button?.dataset.profession&&!button.disabled){game.profession('make',button.dataset.profession);update()}
    else if(key==='enchant'&&button?.dataset.enchant&&!button.disabled){game.enchant('make',button.dataset.enchant);update()}
    else if(key==='jewel'&&button?.dataset.jewel&&!button.disabled){game.jewel('make',button.dataset.jewel);update()}
    else if(button?.dataset.action==='train'){game.train(key);update()}
  })
  dialog.onclose=()=>{
    if(dialog.open)return
    document.querySelector('.skill-matrix [data-value="'+key+'"]')?.focus({preventScroll:true})
    key=stamp='';entries=[]
    dialog.replaceChildren()
  }
  return {update,open(k){
    chapter(k)
  }}
}
