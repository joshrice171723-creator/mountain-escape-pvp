import {writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {ITEMS} from './game.js'
import {skillRows,skillNames} from './skill-book.js'
import {fishingSpots,rods,baits,fishingChance,registerFish,fishAwards,cookAwards,landChance,cookChance} from './fishing.js'
import {miningState,miningNodes,miningForges} from './mining.js'
import {woodlandState,woodlandCommand,woodRates,treeCounts,logGrades,publicRecipes} from './woodland.js'
import {pilotTrees} from './pilot-ground.js'
import {insideIce} from './ice-access.js'
import {xpForLevel,MAX_XP} from './resource-xp.js'
import {walkable} from './navigation.js'

const target=fileURLToPath(new URL('../../../ex/work/test15/Riftmarch-Wiki.html',import.meta.url))
const context={hero:{x:0,z:3,hp:100},bag:[],usedSlots:()=>0,log(){}}
const {picks,recipes}=miningState(context)
const wood=woodlandState(context)
const fish={}
registerFish((id,name,price,slot,icon,desc,tier,style,stats)=>{fish[id]={name,heal:stats.Healing}})
const coord=({x,z})=>[x,z].map(n=>+n.toFixed(2)).join(', ')
const cost=n=>n?n+' gold':'Free'
const level=(skill,n)=>skill+' '+n
const equip=id=>{
  const req=ITEMS[id]?.requirement
  return req?req.skill[0].toUpperCase()+req.skill.slice(1)+' '+req.level+(req.strength?' + Strength '+req.strength:''):'None'
}
const tier=s=>1+Math.floor((s.level-1)/20)
const bonus=(r,b)=>'+'+Number(((fishingChance(1,r,b)-fishingChance(1,rods[0].id,baits[0].id))*100).toFixed(2))+' pp'
const percent=n=>Number((100*n).toFixed(2))+'%'
const landingBonus=(r,b)=>'+'+Number(((landChance(40,40,r,b)-landChance(40,40,rods[0].id,baits[0].id))*100).toFixed(2))+' pp'
const labels=['Fishing','Cooking','Mining','Smithing','Woodcutting','Firemaking','Fletching','Agility','Equipment','Magic','Levels']
const sections=[]
function table(skill,title,note,columns,rows){
  assert(rows.length&&rows.every(r=>r.length===columns.length&&r.every(v=>v!==undefined)))
  sections.push({skill,title,note,columns,rows})
}
table('Fishing','Fishing banks','Right-click the fishing spot. Select Fish or Change tackle. Keep a bag slot free. Each spot shares 6–16 successful catches. Fish return after 60 seconds plus the required level in seconds. Moving or fighting stops the outing.',
  ['Bank','Unlock','X, Z','Tier','Catch','XP per success'],fishingSpots.map(s=>[s.name+(insideIce(s.x,s.z)?' · Members':''),level('Fishing',s.level),coord(s),tier(s),fish['rawFish'+tier(s)].name,fishAwards[tier(s)]]))
table('Fishing','Rods and bait','Pay for the rod once per outing and the bait on every cast. Misses still cost bait. Only successful casts roll for a hostile creature. Its base chance starts at 9% and rises by 0.06 percentage points per Fishing level. Bonuses add percentage points (pp).',
  ['Item','Unlock','Cost','Charge','Landing bonus','Creature bonus'],[...rods.map(r=>[r.name,level('Fishing',r.level),cost(r.cost),'Per outing',landingBonus(r.id,baits[0].id),bonus(r.id,baits[0].id)]),...baits.map(b=>[b.name,level('Fishing',b.level),cost(b.cost),'Per cast',landingBonus(rods[0].id,b.id),bonus(rods[0].id,b.id)])])
table('Fishing','Chance to land a catch','A cast starts at 56% with the free gear at the bank requirement. Each extra Fishing level adds 0.55 percentage points, up to 98%. A successful cast gives experience and either a fish or an encounter.',
  ['Bank','Unlock','Free gear at unlock','Free gear at 99','Tide rod + blood bait at 99'],fishingSpots.map(s=>[s.name,level('Fishing',s.level),percent(landChance(s.level,s.level,'reed','worm')),percent(landChance(99,s.level,'reed','worm')),percent(landChance(99,s.level,'tide','blood'))]))
const food=[],burns=[]
for(const t of [...new Set(fishingSpots.map(tier))])for(const meat of [false,true]){
  const raw=fish[(meat?'deepMeat':'rawFish')+t],cooked=fish[(meat?'roastMeat':'grilledFish')+t]
  food.push([cooked.name,'Cooking 1',raw.name,t,cooked.heal,Math.round(cookAwards[t]*(meat?1.5:1))])
  burns.push([raw.name,'Cooking 1',...[1,50,99].map(n=>percent(1-cookChance(n,t,meat,0))),percent(1-cookChance(50,t,meat,40))])
}
table('Cooking','Fish and spider meat','Select one raw fish or meat in your bag, then click a campfire. A success makes one meal. A burn consumes the ingredient and grants no XP. Defeat a creature hooked at that tier for spider meat. Healing is the maximum health restored.',
  ['Meal','Unlock','Ingredient','Tier','Healing','Cooking XP'],food)
table('Cooking','Burn risk','The first three risk columns assume bare hands. The last uses equipped gloves with a level 40 requirement. Usable gloves add 3 percentage points to cooking success plus 1 per 10 required levels, up to 12 points.',
  ['Ingredient','Unlock','At level 1','At level 50','At level 99','At 50 with gloves'],burns)
table('Mining','Ore deposits','Right-click a rock and select Mine. Everyone shares 2–6 ore per rock. Stay within 3.2 units of a deposit with a clear path and a free bag slot. Each swing can miss. Higher Mining levels improve success by 1 percentage point per 2.5 levels above the rock requirement, rounded down. Success caps at 98%.',
  ['Deposit','Unlock','X, Z','Respawn','Mining XP'],miningNodes.map(n=>[n.name+(insideIce(n.x,n.z)?' · Members':''),level('Mining',n.level),coord(n),(4+n.level*.4).toFixed(1)+' s',8+2*n.level]))
table('Mining','Pickaxes','Start with the basic pickaxe. Buy a better one at either forge or smith it yourself. An upgrade equips immediately.',
  ['Tool','Unlock','Purchase','Swing time','Iron at tool unlock','Smith instead'],picks.map(p=>[p.name,level('Mining',p.level),cost(p.price),p.seconds+' s',miningState({hero:miningNodes[0],mineXP:xpForLevel(p.level),pick:p.id}).nodes[0].odds.match(/[0-9]+%/)[0],recipes.find(r=>r.id===p.id+'Pick')?.needs??'Starter tool']))
table('Smithing','Forge locations','Stand within 3.2 units of a forge. Right-click either forge to smelt ore, smith gear or buy pickaxes.',
  ['Forge','X, Z','Services'],miningForges.map(f=>[f.name,coord(f),'Smelt · Smith · Buy pickaxes']))
for(const action of ['smelt','smith']){
  const smelt=action==='smelt'
  table('Smithing',smelt?'Smelting':'Smithing recipes',smelt?'Smelting uses Smithing. Each batch produces one bar. Allow one second between successful forge actions.':'Each recipe makes one item. Pickaxes require both the Smithing and Mining levels shown. Equipment can require another skill to wear or wield.',
    ['Output','Unlock','Materials',...(smelt?[]:['Use requirement']),'Smithing XP'],recipes.filter(r=>r.action===action).map(r=>{
      const pick=picks.find(p=>p.id+'Pick'===r.id)
      return [r.name,level('Smithing',r.level),r.needs,...(smelt?[]:[pick?level('Mining',pick.level):equip(r.id)]),smelt?14+3*r.level:(20+2*r.level)*parseInt(r.needs,10)]
    }))
}
// Find a usable example for each actual tree unlock. Test the normal cut command from dry ground.
const examples=new Map()
const probe={...context,woodXP:MAX_XP,iceMember:true,meetsRequirement:()=>true}
for(const seed of [...pilotTrees].sort((a,b)=>Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z))){
  probe.hero={x:seed.x,z:seed.z,hp:100}
  const tree=woodlandState(probe).trees.find(t=>t.id===seed.name)
  if(!tree||examples.has(tree.level)||!tree.name)continue
  for(const [dx,dz] of [[0,2],[2,0],[-2,0],[0,-2]]){
    const x=tree.x+dx,z=tree.z+dz
    if(!walkable(x,z))continue
    probe.hero={x,z,hp:100,equipped:{weapon:'hatchet1'}}
    if(!woodlandCommand(probe,'cut',tree.id))continue
    woodlandCommand(probe,'stop')
    examples.set(tree.level,[tree.name,level('Woodcutting',tree.level),logGrades.find(l=>l.level===tree.level).name,treeCounts[tree.level],coord(tree),insideIce(tree.x,tree.z)?'Members':'Open',25+Math.round(1.4*tree.level)])
    break
  }
}
assert.equal(examples.size,logGrades.length)
table('Woodcutting','Trees and logs','Equip a hatchet. Right-click a tree and choose Cut. Your character walks to the trunk. Logs go into your bag. Each swing takes 2.4 seconds. Each tree shares 3–8 logs across players. Look for copper-colored Heartwood and cool violet Ancient foliage. Lower grades still grow in deep territory. A stump regrows after 3, 4, 5, 6, 7 or 8 minutes at Woodcutting levels 1, 5, 15, 30, 50 or 75 respectively.',
  ['Example tree','Unlock','Yield','Trees','X, Z','Access','XP per log'],[...examples.values()])
const axes=Object.entries(ITEMS).filter(([id])=>/^hatchet[0-9]+$/.test(id)).sort((a,b)=>a[1].requirement.level-b[1].requirement.level)
table('Woodcutting','Hatchet comparison','These examples use the same level 1 tree. The columns compare the chance of a log on one swing at two Woodcutting levels. Higher-grade trees are harder to cut. Success caps at 95%.',
  ['Hatchet','Equip','Woodcutting 1','Woodcutting 50'],axes.map(([id,item])=>[item.name,equip(id),...[1,50].map(n=>woodRates({...probe,hero:{equipped:{weapon:id}},woodXP:xpForLevel(n)})[0].detail.match(/[0-9]+%/)[0])]))
table('Firemaking','Campfires','On dry, open ground, select Tinderbox in your bag, then select a log. A log lights a new fire or extends a nearby one. Each level above the fuel requirement adds one second to the duration shown. The tinderbox is included.',
  ['Fuel','Unlock','Duration at unlock','Firemaking XP'],logGrades.map(l=>[l.name,level('Firemaking',l.level),l.seconds+l.level-1+' s',l.xp]))
table('Fletching','Bows and ammunition','Select Knife, click the log to use, then choose a recipe. The knife is included. The use requirement applies to the finished item.',
  ['Output','Unlock','Materials','Use requirement','Fletching XP'],publicRecipes.map(r=>[r.name,level('Fletching',r.level),r.needs,equip(r.id),25+Math.round(1.1*r.level)]))
const book={mining:{picks,recipes},woodland:wood}
table('Agility','Routes and crossings','Each pursuer must meet the same Agility requirement. Fighting does not delay an Agility action. Other area entry rules still apply.',
  ['Route','Unlock','Area or activity'],skillRows(book,'agility').map(r=>[r.name,level('Agility',r.level),r.needs||'Wilderness']))
for(const key of ['attack','strength','defence','hitpoints','prayer','ranged','magic']){
  const label=skillNames[key]
  table('Equipment',label+' equipment','The use requirement applies when you equip the item. The crafting column shows recipes available in this guide.',
    ['Item','Use requirement','Crafting'],Object.entries(ITEMS).filter(([,it])=>it.requirement?.skill===key)
      .sort((a,b)=>a[1].requirement.level-b[1].requirement.level).map(([id,item])=>{
        const craft=recipes.find(r=>r.id===id),bow=publicRecipes.find(r=>r.id===id)
        return [item.name,equip(id)+(item.requirement.pvp?' · PvP allocation only':''),craft?'Smithing '+craft.level+' · '+craft.needs:bow?'Fletching '+bow.level+' · '+bow.needs:'—']
      }))
}
table('Magic','Spell costs','Each cast uses the listed runes.',
  ['Spell','Unlock','Runes'],skillRows(book,'magic').filter(r=>!r.equipment).map(r=>[r.name,level('Magic',r.level),r.needs]))
table('Levels','Experience by level','Fishing, Cooking, Mining, Smithing, Woodcutting, Firemaking and Fletching share these thresholds. Each skill earns its own experience.',
  ['Level','Total XP','XP from prior level'],Array.from({length:99},(_,i)=>[i+1,xpForLevel(i+1).toLocaleString('en-US'),i?(xpForLevel(i+1)-xpForLevel(i)).toLocaleString('en-US'):'—']))
import {Game,SPELLS} from './game.js'
import {trainingShares} from './progression.js'
import {agilityThreshold} from './district-agility.js'

import {instanceAt} from './instances.js'
const game=new Game({server:true})
const first=sections.length
table('Combat','Choose a combat stance','Each point of damage trains Hitpoints and the skills below. These base rates exclude rested bonuses. Bury bones for 3 Prayer XP each. Death can cost PvP points, but you keep trained skill XP.',
 ['Style','Stance','Base XP per damage'],['melee','ranged','magic'].flatMap(style=>(style==='melee'?['accurate','aggressive','defensive','balanced']:['standard','defensive']).map(stance=>[style,stance,Object.entries(trainingShares(style,stance)).map(([skill,n])=>skillNames[skill]+' '+({4:'⅓',6:'½',12:'1'}[n])).join(' · ')])))
table('Combat','Combat skills','Select Equipment to check what you can wear or wield. Some weapons require both Attack and Strength.',
 ['Skill','Training','Field use'],[
 ['Attack','Accurate melee','Unlock melee weapons and hatchets.'],
 ['Strength','Aggressive melee','Meet the second requirement on heavy weapons.'],
 ['Defence','Defensive stance','Equip armour for a dangerous return trip.'],
 ['Hitpoints','Deal damage in any stance.','Build health for longer fights.'],
 ['Ranged','Deal damage with ranged weapons.','Carry ammunition for attacks at a distance.'],
 ['Magic','Cast spells and deal magic damage.','Check rune costs before leaving town.'],
 ['Prayer','Bury bones for 3 XP each.','Check Prayer requirements on equipment.']])
const opening=sections.splice(first)
sections.unshift(...opening)
const spells=sections.find(s=>s.title==='Spell costs')
spells.columns.push('Base cast XP')
for(const row of spells.rows){
 const spell=Object.values(SPELLS).find(s=>s.name===row[0])
 row.push(spell.xp??Math.max(1,Math.ceil(spell.level/5)))
}
const agility=sections.find(s=>s.skill==='Agility')
agility.note+=' Follow the town course for 30 XP per eligible segment and 120 more for a full loop. A complete summit trail round trip gives 120 XP. Each reward has a five-minute cooldown.'
const levels=sections.find(s=>s.skill==='Levels')
levels.note='Combat and resource skills use the same thresholds. Agility has a separate curve. Each skill earns its own XP.'
levels.columns.push('Agility total XP')
levels.rows.forEach(r=>r.push(agilityThreshold(r[0]).toLocaleString('en-US')))
const shops=new Map()
for(const merchant of game.townMerchants){
 Object.assign(game.hero,{x:merchant.x,z:merchant.z})
 for(const id of game.shopItems)shops.set(id,merchant.name+' · '+merchant.shopLabel)
}
table('Items','Item directory','Search by name, stat or merchant. A dash means no town seller is listed here. Look for the item in the recipe and monster tables too.',
 ['Name','Use requirement','Description','Stats','Town seller'],Object.entries(ITEMS).sort((a,b)=>a[1].name.localeCompare(b[1].name)).map(([id,it])=>[it.name,equip(id)+(it.requirement?.pvp?' · PvP allocation only':''),it.desc||it.slot||'—',Object.entries(it.stats||{}).map(([k,v])=>k+' '+v).join(' · ')||'—',shops.get(id)||'—']))
const beasts=new Map()
for(const a of game.rivals.filter(a=>a.species)){
 const place=instanceAt(a.home.x)
 const key=[a.name,a.level,a.maxHp,place,a.density?.kind].join('|')
 if(beasts.has(key))continue
 beasts.set(key,[a.name,a.level,a.maxHp,a.style||a.species,place+' · '+coord(a.home)])
}
table('Monsters','Monster locations','Search by creature or area. Open Monster drop rates and item sources above for calculated probabilities.',
 ['Name','Level','Health','Style','Area · X, Z'],[...beasts.values()].sort((a,b)=>a[1]-b[1]))
labels.unshift('Combat','Items','Monsters')

const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const tables=sections.map(({skill,title,note,columns,rows},i)=>`
<section data-skill="${skill}" aria-labelledby="heading${i}">
<div class="kicker">${skill} / ${String(i+1).padStart(2,'0')}</div>
<h2 id="heading${i}">${title}</h2><p>${note}</p>
<table aria-labelledby="heading${i}"><thead><tr>${columns.map(c=>'<th scope="col">'+escape(c)+'</th>').join('')}</tr></thead>
<tbody>${rows.map(row=>'<tr>'+row.map((v,j)=>'<td data-label="'+escape(columns[j])+'">'+escape(v)+'</td>').join('')+'</tr>').join('')}</tbody></table>
</section>`).join('')
const html=`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Player wiki · Mountain Escape PvP</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f5f2ea;color:#202d40;font:16px/1.5 system-ui,sans-serif}
main,header>div,.tools>div{max-width:1120px;margin:auto;padding-inline:clamp(16px,4vw,44px)}
header{background:#15253c;color:white;overflow:hidden;position:relative}
header>div{position:relative;padding-block:38px 36px}
svg{position:absolute;height:100%;right:0;bottom:0;max-width:53%}
.kicker{font-size:11px;letter-spacing:.16em;text-transform:uppercase;font-weight:800;color:#8d521a}
header .kicker{color:#f1c477}h1,h2{font-family:Georgia,serif;font-weight:500;line-height:1.08;margin:8px 0 12px}
h1{font-size:clamp(36px,5vw,60px);letter-spacing:-.04em}header p{margin:0;color:#d5dfed;max-width:55%}
.tools{position:sticky;top:0;background:#fffcf5;z-index:2;border-bottom:1px solid #d8d5ca;box-shadow:0 4px 10px #23304309}
.tools>div{display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding-block:15px}
input,button{border:1px solid #b9c0c6;font:inherit;background:white;color:inherit;padding:10px 13px;border-radius:6px}
input{flex:1;min-width:0}button{cursor:pointer;font-size:14px;font-weight:600;padding:8px 12px;white-space:nowrap}
button:hover{border-color:#385e81}button[aria-pressed=true]{color:#fff;background:#274a69;border-color:#274a69}
:focus-visible{outline:3px solid #cb8834;outline-offset:2px}
nav{display:flex;flex-wrap:wrap;gap:6px;width:100%;overflow:auto;padding:3px;scrollbar-width:thin}
output{font-size:14px;color:#435468;font-variant-numeric:tabular-nums}
main{padding-bottom:50px}section{margin-top:36px}h2{font-size:32px;letter-spacing:-.02em}
p{max-width:80ch;color:#455569;margin:0 0 18px}
table{border:1px solid #d9d5c9;border-radius:9px;border-spacing:0;background:#fffefa;width:100%;font-size:15px;overflow:hidden;font-variant-numeric:tabular-nums}
th,td{padding:12px 15px;text-align:left}th{background:#253d58;color:#fff;font-size:13px}td{border-top:1px solid #e6e2da}
td:first-child{font-weight:680}td:nth-child(2){color:#225378;font-weight:600}tr:nth-child(even){background:#f6f7f6}tbody tr:hover{background:#fff1d4}
[hidden]{display:none!important}#empty{padding-block:42px}footer{border-top:1px solid #d8d5ca;margin-top:30px;padding-top:20px;font-size:14px;color:#495669}
@media(max-width:740px){nav{flex-wrap:nowrap}td{overflow-wrap:anywhere}
header>div{padding-block:24px}header p{max-width:95%;font-size:14px}svg{opacity:.2;max-width:90%}
.tools>div{padding-block:10px;gap:6px}input{font-size:16px;padding:9px}output{font-size:12px}
h2{font-size:28px}section{margin-top:26px}section p{font-size:15px}
table,tbody{display:block}thead{position:absolute;clip-path:inset(100%);width:1px;height:1px;overflow:hidden}
tbody tr{display:block;padding:10px 14px;border-top:1px solid #c9cdd0}
td{display:flex;gap:12px;align-items:baseline;justify-content:space-between;border:0;padding:3px 0;text-align:right;font-size:14px}
td:first-child{font-size:17px;text-align:left;display:block;margin-bottom:4px}
td:not(:first-child):before{content:attr(data-label);color:#526073;font-weight:400;flex-shrink:0;text-align:left}}
@media print{.tools,svg{display:none}tr,h2,p{break-inside:avoid}section{margin-top:18px}th,header,header p{background:white;color:black}td,th{padding:5px}}
</style>
<header><svg viewBox="0 0 560 216" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
<circle cx="385" cy="98" r="64" fill="#ebb869"/><path fill="#476787" d="M0 216 144 91 199 149 308 30 393 128 467 69 560 162V216Z"/>
<path fill="#d8e6ef" d="m242 102 66-72 64 74-46-31-13 13-21-22zM426 102l41-33 47 47-44-26-13 8-6-5z"/>
<path fill="#2c4866" d="M25 216 173 139 230 172 307 103 379 162 473 113 560 155V216Z"/>
<path fill="#1c334e" d="M0 216 186 182 255 197 354 146 419 185 560 122V216Z"/></svg>
<div><div class="kicker">Mountain Escape PvP</div><h1>Player wiki</h1><p>Compare combat stances, find a recipe or plan your route home.</p><a style="color:#ffd98c" href="/loot" target="_blank" rel="noopener">Monster drop rates and item sources ↗</a></div></header>
<div class="tools"><div><input type="search" aria-label="Search skills, items and locations" placeholder="Search items, places or levels"><output aria-live="polite"></output>
<nav aria-label="Filter by topic">${['Everything',...labels].map((v,i)=>'<button type="button" aria-pressed="'+!i+'">'+v+'</button>').join('')}</nav></div></div>
<main><div id="empty" hidden>No matching entries. <button type="button">Clear filters</button></div>${tables}
<footer>Coordinates follow X, Z. Negative Z leads north. XP means experience points. Member banks require entry through the ice gate.</footer></main>
<script>
const q=document.querySelector('input'),tabs=[...document.querySelectorAll('nav button')],sections=[...document.querySelectorAll('section')],out=document.querySelector('output')
const data=sections.map(s=>{
  const key=s.querySelector("p").textContent+" "+s.dataset.skill+' '+s.querySelector('h2').textContent+' '
  return {s,rows:[...s.querySelectorAll('tbody tr')].map(row=>({row,text:(key+[...row.cells].map(c=>c.textContent).join(' ')).toLowerCase()}))}
})
let chosen=tabs[0]
function filter(){
  let count=0
  const terms=q.value.trim().toLowerCase().replaceAll('−','-').split(/\\s+/)
  for(const {s,rows} of data){
    let shown=0
    for(const {row,text} of rows){
      const match=(chosen===tabs[0]||chosen.textContent===s.dataset.skill)&&terms.every(term=>text.includes(term))
      if(row.hidden===match)row.hidden=!match
      if(match)shown++
    }
    s.hidden=!shown
    count+=shown
  }
  out.textContent=count+(count===1?' entry':' entries')
  document.querySelector('#empty').hidden=count>0
}
function select(button){
  chosen=button
  tabs.forEach(b=>b.setAttribute('aria-pressed',String(b===button)))
  filter()
  window.scrollTo(0,0)
}
tabs.forEach(b=>b.onclick=()=>select(b))
q.oninput=()=>{filter();window.scrollTo(0,0)}
document.querySelector('#empty button').onclick=()=>{q.value='';select(tabs[0]);q.focus()}
filter()
</script></html>`
await writeFile(target,html)
console.log(target,sections.length,'tables',sections.reduce((n,s)=>n+s.rows.length,0),'entries')
