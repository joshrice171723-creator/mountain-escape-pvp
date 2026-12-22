import {itemArt} from './item-art.js'
import {PACK_SIZE} from './pack-size.js'
import {armorBoxes} from './apex-gear.js'
import {testBoxPlan} from './sets.js'
import './test-shop.css'
import {ITEMS,SPELLS} from './game.js'
import {icon} from './icons.js'

const hatchet=id=>/^hatchet[0-9]+$/.test(id)
const filters={
  All:()=>true,
  'Full sets':()=>false,
  Woodcutting:(i,id)=>hatchet(id)||id==='logs',
  'Raw materials':i=>i.slot==='raw',
  Food:i=>i.slot==='food',
  'Skill tools':()=>false,
  'Ammo & runes':i=>i.stackable,
  Weapons:i=>i.slot==='weapon',
  Armor:i=>['armor','helm','legs','gloves','boots','cape','shield'].includes(i.slot),
  Supplies:i=>['bones','food','potion','raw'].includes(i.slot),
  Specials:i=>i.special
}

export function mountTestShop(game){
  const launch=document.createElement('button')
  launch.id='test-shop-open'
  launch.className='rim'
  launch.textContent='Test shop'
  launch.title='Open test shop (Y)'
  launch.hidden=true
  document.querySelector('#vitals').append(launch)
  const dialog=document.createElement('dialog')
  dialog.id='test-shop'
  dialog.setAttribute('aria-labelledby','test-shop-heading')
  dialog.innerHTML=`
    <header>${icon('shop')}<h2 id="test-shop-heading">Test shop</h2><strong></strong><button aria-label="Close test shop">×</button></header>
    <label><input type="checkbox"> Ignore gear and spell levels <small title="Saved on this character"></small></label>
    <button type="button" class="ts-mobility" role="switch" aria-checked="false" hidden>2× speed · Unlimited energy</button>
    <div class="ts-filter"><input type="search" placeholder="Search items or effects" aria-label="Search items or effects" autocomplete="off"><select aria-label="Category">${Object.keys(filters).map(f=>'<option>'+f+'</option>').join('')}</select></div>
    <nav aria-label="Quick categories">${['Woodcutting','Raw materials','Food','Full sets'].map(name=>`<button>${name}</button>`).join('')}</nav>
    <div class="ts-list"></div>
    <footer><a style="color:#ffdb89" href="/#review" target="_blank" rel="noopener">Open review arena ↗</a> · Free items · Demo</footer>`
  document.body.append(dialog)
  const find=s=>dialog.querySelector(s)
  const list=find('.ts-list'),search=find('input[type=search]'),category=find('select'),levels=find('input[type=checkbox]')
  const mobility=find('.ts-mobility')
  const entries=Object.entries(ITEMS).sort(([,a],[,b])=>a.name.localeCompare(b.name))
  let stamp=''
  function tools(){
    if(!game.testImmortal)return []
    return [['pick',game.mining?.picks],['rod',game.fishing?.rods],['bait',game.fishing?.baits]]
      .flatMap(([kind,rows])=>(rows||[]).map(t=>({...t,kind})))
  }
  function sync(){
    if(!game.testShop&&dialog.open)dialog.close()
    if(launch.hidden===!!game.testShop)launch.hidden=!game.testShop
    if(!dialog.open)return
    levels.checked=game.pendingLevels??!!game.testUnlock
    mobility.hidden=typeof game.ownerMobility!=='boolean'
    if(!mobility.hidden)mobility.setAttribute('aria-checked',String(game.ownerMobility))
    const status=game.pendingLevels==null?'✓ Saved':'Saving…'
    if(find('label small').textContent!==status)find('label small').textContent=status
    const slots=game.usedSlots(game.bag)
    const weapon=game.hero.equipped.weapon
    const next=[weapon,game.testUnlock,game.levels.attack,game.mining?.pick,game.mining?.mining,game.mining?.active,
      game.fishing?.rod,game.fishing?.bait,game.fishing?.level,game.fishing?.active,game.stash?.filter(hatchet)].join('/')+':'+slots+':'+game.bag.join(',')+':'+JSON.stringify(game.testRunes)
    if(next===stamp)return
    stamp=next
    const counts=new Map()
    for(const id of game.bag)counts.set(id,(counts.get(id)||0)+1)
    find('header strong').textContent='Bag '+slots+'/'+PACK_SIZE
    for(const row of list.children){
      const id=row.dataset.id
      if(row.dataset.box){
        const b=row.querySelector('button')
        const {error,reserve}=testBoxPlan(game,Number(row.dataset.box),ITEMS,SPELLS)
        b.disabled=!!error
        b.textContent=error||'Unpack'
        const balance=row.querySelector('.ts-reserve')
        if(balance)balance.textContent='Current reserve · '+Object.keys(reserve).map(id=>ITEMS[id].name+' × '+(game.testRunes?.[id]??0).toLocaleString('en-US')).join(' · ')
        continue
      }
      if(row.dataset.tool){
        const kind=row.dataset.tool,skill=kind==='pick'?game.mining:game.fishing
        const selected=skill[kind]===id,level=Number(row.dataset.level)
        const weaker=kind==='pick'&&skill.picks.find(t=>t.id===skill.pick)?.level>level
        const b=row.querySelector('button')
        b.textContent=selected?'Selected':weaker?'Upgraded':level>(skill.mining??skill.level)?'Locked':skill.active?'Busy':'Select'
        b.disabled=b.textContent!=='Select'
        continue
      }
      if(!id)continue
      const count=counts.get(id)||0
      row.querySelector('small').textContent=ITEMS[id].slot+' · Bag ×'+count
      for(const button of row.querySelectorAll('button')){
        if(button.hasAttribute('data-equip')){
          const locked=!game.meetsRequirement(id)
          const full=!count&&weapon&&slots>=PACK_SIZE
          button.disabled=weapon===id||locked||!!full
          button.textContent=weapon===id?'Equipped':locked?'Lvl '+ITEMS[id].requirement.level:full?'Bag full':'Equip'
          button.title=locked?'Requires Attack '+ITEMS[id].requirement.level:full?'Make room for your weapon':
            count?'Equip from your bag':game.stash?.includes(id)?'Equip from bank':'Get and equip free'
          continue
        }
        button.disabled=!(ITEMS[id].stackable&&count)&&slots+(ITEMS[id].stackable?1:Number(button.value))>PACK_SIZE
        button.title=button.disabled?'No bag space':'Take '+button.value+' free'
      }
    }
  }
  function render(){
    const q=search.value.trim().toLowerCase()
    for(const tab of dialog.querySelectorAll('nav button'))tab.setAttribute('aria-pressed',tab.textContent===category.value)
    const boxes=['All','Full sets','Armor'].includes(category.value)?[
      ...armorBoxes.map(box=>box.tier),...(category.value==='Armor'?[]:[8,9,10,11,12,1,2,4,5,6,3,7])
    ].map(tier=>{
      const {pieces,reserve,bonus}=testBoxPlan(game,tier,ITEMS,SPELLS)
      const parts=pieces.map(k=>ITEMS[k])
      const title=armorBoxes.find(box=>box.tier===tier)?.title??(parts[1].name.replace(' chest plate','')+' Set')
      const names=parts.map(i=>i.name).join(' · ')
      const runes=Object.entries(reserve).map(([id,n])=>ITEMS[id].name+' × '+n.toLocaleString('en-US')).join(' · ')
      if(![title,names,bonus,runes].join(' ').toLowerCase().includes(q))return ''
      return `<article data-box="${tier}"><details><summary>
        <span class="ts-chest" aria-hidden="true">${itemArt(parts[0])}${itemArt(parts[6])}<i></i></span>
        <span>${title}<small>${parts.length} items${bonus?' + '+bonus:''}</small></span></summary><p>${names}</p>${parts[0].collection?'<p>'+parts[0].desc+'</p>':''}
        ${runes?'<p>Added to the rune reserve · '+runes+'</p><p class="ts-reserve"></p>':''}</details><div><button>Unpack</button></div></article>`
    }).join(''):''
    const toolRows=['All','Skill tools'].includes(category.value)?tools().filter(t=>
      (t.kind+' '+t.name+' '+(t.kind==='pick'?'mining pickaxe':'fishing')).toLowerCase().includes(q)
    ).map(t=>`<article data-tool="${t.kind}" data-id="${t.id}" data-level="${t.level}"><details>
      <summary><span>${t.name}<small>${t.kind==='pick'?'Mining':'Fishing'} ${t.level} &middot; ${t.kind}</small></span></summary>
      <p>${t.kind==='pick'?t.seconds+' seconds per swing. Upgrades replace the current pickaxe.':
        t.cost+' gold per '+(t.kind==='rod'?'outing':'cast')+'. Select for your next fishing trip.'}</p></details>
      <div><button>Select</button></div></article>`).join(''):''
    const rows=category.value==='Woodcutting'?[...entries].sort(([,a],[,b])=>(a.requirement?.level??100)-(b.requirement?.level??100)):entries
    list.innerHTML=toolRows+boxes+rows.filter(([id,i])=>filters[category.value](i,id)&&
      [id,i.name,hatchet(id)?'axe woodcutting tree':'',i.style,i.slot,i.type,i.desc,i.special?.name,i.special?.desc,...Object.keys(i.stats)].join(' ').toLowerCase().includes(q)
    ).map(([id,i])=>{
      const req=i.requirement
      const stats=Object.entries(i.stats).map(([k,v])=>k+' '+v)
      if(req)stats.unshift(req.skill+' level '+req.level)
      if(i.twoHanded)stats.push('Two-handed')
      for(const [k,v] of Object.entries(i.resistances||{}))if(v)stats.push(k+' resist '+v)
      return `<article data-id="${id}"><details>
        <summary>${itemArt(i)}<span>${i.name}<small></small></span></summary>
        <p>${i.desc}</p>${i.special?`<p><b>${i.special.name} · ${i.special.cost} energy</b> ${i.special.desc}</p>`:''}
        ${stats.length?'<p>'+stats.join(' · ')+'</p>':''}</details>
        <div>${game.testImmortal&&hatchet(id)?'<button data-equip>Equip</button>':''}${(i.stackable?[1,25,100]:[1,5]).map(n=>`<button value="${n}" aria-label="Take ${n} ${i.name}">+${n}</button>`).join('')}</div></article>`
    }).join('')||'<p>No matches. Try another category or search.</p>'
    list.scrollTop=0
    stamp=''
    sync()
  }
  launch.onclick=()=>{
    if(!game.testShop||dialog.open)return
    const toolOption=[...category.options].find(o=>o.value==='Skill tools')
    toolOption.hidden=!game.testImmortal
    if(toolOption.hidden&&category.value==='Skill tools')category.value='All'
    dialog.showModal()
    render()
  }
  search.oninput=category.onchange=render
  find('nav').onclick=e=>{
    const tab=e.target.closest('button')
    if(!tab)return
    search.value=''
    category.value=category.value===tab.textContent?'All':tab.textContent
    render()
  }
  levels.onchange=()=>game.testLevels(levels.checked)
  mobility.onclick=()=>{
    if(game.testShop&&typeof game.ownerMobility==='boolean')
      game.socialAction('ownerMobility',!game.ownerMobility)
  }
  find('header button').onclick=()=>dialog.close()
  list.onclick=e=>{
    const button=e.target.closest('button')
    if(!button||!game.testShop)return
    const row=button.closest('article')
    if(row.dataset.tool)game.testItem('skillTool',row.dataset.tool,row.dataset.id)
    else if(button.hasAttribute('data-equip'))game.testItem('equipHatchet',row.dataset.id)
    else if(row.dataset.box)game.testItem('setBox',Number(row.dataset.box))
    else game.testItem(row.dataset.id,Number(button.value))
    sync()
  }
  window.addEventListener('keydown',e=>{
    if(dialog.open){
      e.stopImmediatePropagation()
      if(e.key==='Escape'){e.preventDefault();dialog.close()}
    }else if(game.testShop&&e.code==='KeyY'&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&
      !e.target.closest?.('input,textarea,select,[contenteditable],dialog')){
      e.preventDefault()
      e.stopImmediatePropagation()
      launch.click()
    }
  },true)
  sync()
  setInterval(sync,250)
}
