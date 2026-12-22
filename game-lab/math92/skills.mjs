// current source static arithmetic. Import data and pure catalog helpers only. Never start a game.
import {stances} from '../../v2/combat.js'
import {ITEMS, SKILLS, SPELLS} from '../../v2/game.js'
import {skillNames} from '../../v2/skill-book.js'
import {MAX_LEVEL, MAX_XP, START_HP, xpForLevel, levelForXP, trainingShares} from '../../v2/progression.js'
import {agilityThreshold, levelForAgility} from '../../v2/district-agility.js'
import {fieldTiers} from '../../v2/field-courses.js'
import {arenaTiers, circuits, fallChance} from '../../v2/circuits.js'
import {shortcuts, ascents, mountainRoutes} from '../../v2/pilot-ground.js'
import {cloudCrossings} from '../../v2/district-cloud.js'
import {bones} from '../../v2/burial.js'
import {picks, mineRate, miningNodes, veinTypes, respawnSeconds, swingTime, forgeRecipes, smithingAward} from '../../v2/mining.js'
import {logGrades, treeCounts, regrowMinutes, publicRecipes, woodRates} from '../../v2/woodland.js'
import {fishAwards, fishingSpots, fishTier, catchId, rods, baits, fishingChance, landChance, meals, cookChance} from '../../v2/fishing.js'
import {HERB_SITES} from '../../v2/profession-sources.js'
import {professionRecipes} from '../../v2/professions.js'
import {jewelryRecipes} from '../../v2/jewelry.js'
import {enchantingRecipes, salvageOptions, gemFamilies} from '../../v2/enchanting.js'
import {tradePrice} from '../../v2/market.js'
import {transferable} from '../../v2/gear-transfer.js'

const targets = [20,40,50,75,99]
const samples = l => [...new Set([l,l+5,l+10,l+20,99].filter(n=>n<=99))]
const sum = a => a.reduce((x,y)=>x+y,0)
const round = n => Number(n.toFixed(5))
const pct = p => round(p*100)
const entries = Object.entries
const check = (ok,reason) => { if(!ok) throw Error('Skills calculation: '+reason) }
const label = id => ITEMS[id]?.name ?? id
const xpAt = (k,l) => k==='agility' ? agilityThreshold(l) : xpForLevel(l)
const bid = (id,n=1) => transferable(id,n) ? tradePrice('sell',id,n) : 0
const materialNames = inputs => entries(inputs).map(([id,n])=>n+' × '+label(id)).join(' + ')||'—'
const bulkBid = (inputs,lots=1) => sum(entries(inputs).map(([id,n])=>bid(id,n*lots)))
const productIds = Object.keys(ITEMS)
const itemByName = name => {
  const matches=productIds.filter(id=>label(id).toLowerCase()===name.toLowerCase())
  check(matches.length===1,'Unresolved material '+name)
  return matches[0]
}
// The guide exposes exact counts for an empty pack. Resolve names back to IDs
// and reject incomplete or ambiguous matches instead of silently pricing a guess.
function ingredients(row) {
  if(row.cost) return {}
  return Object.fromEntries(row.needs.split(' · ')[0].split(' + ').map(s=>{
    const m=s.match(/^(.+) 0\/(\d+)$/)
    check(m,'Unknown ingredient format in '+row.id)
    return [itemByName(m[1]),Number(m[2])]
  }))
}
function recipes() {
  const list=[]
  function add(key,r,inputs,station,seconds,extra={}) {
    const output=r.output||r.id
    check(extra.upgrade||ITEMS[output],'Output '+output)
    for(const [id,n] of entries(inputs)) check(ITEMS[id]&&Number.isInteger(n)&&n>0,'Input '+id)
    list.push({key,id:r.id,level:r.level,xp:r.xp,output,inputs,station,seconds,fee:r.cost||0,count:1,...extra})
  }
  for(const r of forgeRecipes) add('smith',{...r,xp:smithingAward(r)},r.inputs,
    r.upgrade?'Forge · Mining '+r.level+' · permanent upgrade':'Forge · '+r.action,1,{upgrade:r.upgrade})
  for(const r of professionRecipes({})) add(r.key,r,ingredients(r),r.station+' · Tool Box',2)
  for(const r of jewelryRecipes({},true)) add('jewel',r,ingredients(r),'Bench · Tool Box',null)
  for(const r of enchantingRecipes({})) add('enchant',{...r,output:r.id.replace(/^refineScroll/,'enchantScroll')},
    ingredients(r),r.id==='focusRod'?'Altar · Tool Box':'Altar · Focus rod',null)
  for(const r of publicRecipes) {
    const [log,part]=r.needs.split(' + ').map(s=>s.replace(/^1 /,''))
    const choices=log==='log of any grade'?logGrades:logGrades.filter(g=>g.name.slice(0,-1).toLowerCase()===log)
    check(choices.length>0,'Log '+log)
    for(const g of choices) {
      const inputs={[g.id]:1}
      if(part) inputs[itemByName(part)]=1
      add('fletch',{...r,xp:25+Math.round(1.1*r.level)},inputs,'Tool Box · knife',1,
        {count:Number.parseInt(r.name,10)||1})
    }
  }
  for(const g of logGrades) add('fire',g,{[g.id]:1},'Tool Box · tinderbox',1,{effect:true})
  for(const m of meals) add('cook',{...m,id:m.cooked},{[m.raw]:1},'Campfire',null,{meal:m})
  for(const [id,,xp] of bones) add('prayer',{id,level:1,xp},{[id]:1},'Burial',null,{effect:true})
  return list
}

export async function calculate() {
  const tables=[]
  function table(id,title,description,columns,notes=[],status='Calculated') {
    const t={id:'skill-'+id,title,description,columns:columns.split('|'),rows:[],notes,status,problems:[]}
    tables.push(t)
    return (...row)=>t.rows.push(row)
  }
  const xp=table('xp','Experience thresholds','Independent checks of both training curves, including the last point below each level.',
    'Level|Full curve XP|Expected XP|Source XP|XP to next|Agility expected|Agility source|Agility to next|Boundaries pass',
    ['Standard XP uses one tenth of the whole full-curve threshold, rounded up. Agility uses 20 × (level − 1)².',
     'The calculation follows the formula documented in progression.js. Actual training times remain unmeasured.'],'Verified')
  let running=0
  for(let l=1;l<=99;l++) {
    if(l>1) running+=Math.trunc(l-1+300*Math.pow(2,(l-1)/7))
    const full=Math.trunc(running/4), expected=Math.trunc((full+9)/10), ag=20*(l-1)**2
    const ok=expected===xpForLevel(l)&&ag===agilityThreshold(l)&&
      levelForXP(expected)===l&&levelForAgility(ag)===l&&
      (l===1||levelForXP(expected-1)===l-1&&levelForAgility(ag-1)===l-1)
    xp(l,full,expected,xpForLevel(l),l<99?xpForLevel(l+1)-expected:null,ag,agilityThreshold(l),
      l<99?agilityThreshold(l+1)-ag:null,ok)
    if(!ok) tables[0].problems.push('Threshold or boundary mismatch at level '+l)
  }
  if(MAX_LEVEL!==99||MAX_XP!==1303444||agilityThreshold(99)!==192080||levelForXP(MAX_XP+1)!==99||levelForAgility(192081)!==99)
    tables[0].problems.push('Maximum level or XP cap differs from current source.')
  if(tables[0].problems.length) tables[0].status='Needs review'

  const actions=[]
  const train=(key,name,level,award,unit,inputs={},fee=0)=>{
    if(award>0 && level<99) actions.push({key,name,level,award,unit,inputs,fee})
  }
  const damage=table('damage','Combat training shares','Base XP for each point of qualifying direct damage.',
    'Style|Stance|Skill|Twelfths per damage|XP per damage|XP per 12 damage',
    ['Magic can also earn cast XP. Damage rows isolate the damage component. Rested bonuses and player-versus-player points are excluded.'])
  for(const style of ['melee','ranged','magic']) {
    for(const stance of stances) for(const [k,units] of entries(trainingShares(style,stance))) {
      damage(style,stance,SKILLS[k],units,round(units/12),units)
      train(k,style+' · '+stance,k==='hitpoints'?START_HP:1,units/12,'direct damage')
    }
  }
  const spells=table('spells','Magic training costs','Base supplies and cast awards for spells with a trained requirement of 99 or lower.',
    'Spell|ID|Level|Members|Action|Base supplies|Cast XP|Supply bid|Instant cooldown s',
    ['Assumes a successful eligible cast outside duels. Staff substitutions, rested bonuses and damage XP are excluded.',
     'Healing, cleansing and travel have additional conditions. The action count does not guarantee repeatability.'])
  for(const [id,s] of entries(SPELLS)) if(s.level<=99) {
    const value=s.instant?(s.xp??Math.max(1,Math.ceil(s.level/5))):Object.keys(s.cost).length?s.castXP||0:0
    spells(s.name,id,s.level,!!s.members,s.instant||'combat',materialNames(s.cost),value,bulkBid(s.cost),s.instant?2.4:null)
    train('magic',s.name,s.level,value,'eligible casts',s.cost)
  }

  const site=table('sites','Gathering locations','Each ore rock, fishing bank and herb site. Trees are grouped by log grade.',
    'Skill|Site ID|Name|Level|X|Z|Output per success|Stock low|Stock high|Respawn s|Nominal XP',
    ['Stock counts successful harvests. A bite spends stock even when a predator replaces the fish. Herb nodes recover independently.',
     'The table does not prove a route, area access, safe gathering or available stock.'])
  const mining=table('mining','Mining by vein and pickaxe','The fastest eligible pickaxe at each sample, including the level 85 speed change.',
    'Vein|Unlock|Mining|Rocks|Pickaxe|Pick gold|Seconds per swing|Success %|Swings per win|Active s per win|Ore per win|XP per win|Reset s|XP per active hour|XP per hour one rock|Lot bid',
    ['Active rates assume an unlimited supply of fresh rocks and no walking. A single rich vein cannot sustain that rate.',
     'The one-rock rate includes the full reset after each success. All rates show nominal XP. Trained XP stops at 99.',
     'Pickaxe price is the one-time direct purchase price. A crafted upgrade also requires Mining and Smithing.'])
  for(const r of miningNodes) site('Mining',r.id,r.name,r.level,r.x,r.z,r.yield+' × '+label(r.ore),1,1,respawnSeconds[r.ore],r.xp)
  for(const r of veinTypes) {
    const sites=miningNodes.filter(n=>n.level===r.level&&n.ore===r.ore)
    train('mine',r.name,r.level,r.xp,'successful veins')
    for(const l of [...new Set([...samples(r.level),85])].filter(l=>l>=r.level).sort((a,b)=>a-b)) {
      const best=picks.filter(p=>p.level<=l).map(p=>({p,sec:swingTime(p,l),chance:mineRate(l,p,r).percent/100}))
        .sort((a,b)=>a.sec/a.chance-b.sec/b.chance)[0]
      const {p,sec,chance}=best, active=sec/chance, wait=respawnSeconds[r.ore]
      mining(r.name,r.level,l,sites.length,p.name,p.price,sec,pct(chance),round(1/chance),round(active),r.yield,r.xp,
        wait,round(3600*r.xp/active),round(3600*r.xp/(active+wait)),bid(r.ore,r.yield))
    }
  }
  const wood=table('wood','Woodcutting and Firemaking','Compare a starter hatchet with the highest eligible grade when Attack equals Woodcutting.',
    'Logs|Unlock|Skill level|Hatchet|Attack gate|Starter %|Best %|Active s per log|Cut XP|Regrow s|Mean stock|XP per active hour|XP per hour one tree|Fire XP|Fire duration s',
    ['Each swing takes 2.4 seconds. Stock is uniform. The one-tree rate includes full regrowth and all logs.',
     'The active rate excludes movement and regrowth. All rates show nominal XP. Trained XP stops at 99.',
     'Fire duration uses the same numerical Firemaking level. It is independent of Woodcutting and the hatchet.'])
  const tools=table('tools','Gathering and cooking equipment','Tool requirements and source costs. Equipment skill requirements are separate from production levels.',
    'Activity|Tool|ID|Gate|Level|Gold|Charge|Effect',
    ['Hatchets and standard gloves use the material series. Equivalent glove gates give the same bonus. No equipment ownership is assumed.'])
  for(const p of picks) tools('Mining',p.name,p.id,'Mining',p.level,p.price,'Purchase once',p.seconds+' s per swing'+(p.id==='dragonsteel'?' · 0.6 s at 85':''))
  const series=rx=>productIds.filter(id=>rx.test(id)).sort((a,b)=>ITEMS[a].requirement.level-ITEMS[b].requirement.level)
  const axes=series(/^hatchet\d+$/), gloves=series(/^gloves\d+$/)
  for(const [group,key] of [[axes,'Woodcutting'],[gloves,'Cooking']]) for(const [i,id] of group.entries()) {
    const req=ITEMS[id].requirement
    tools(key,label(id),id,SKILLS[req.skill],req.level,null,'Equipped',
      group===axes?'Grade '+(i+1):'+'+Math.min(12,3+Math.floor(req.level/10))+' percentage points before cap')
  }
  for(const [group,unit] of [[rods,'Outing'],[baits,'Cast']]) for(const a of group)
    tools('Fishing',a.name,a.id,'Fishing',a.level,a.cost,unit,group===rods?'Rod':'Bait')
  for(const id of ['sickle','toolBox','focusRod']) tools(id==='sickle'?'Herblore':id==='toolBox'?'Production':'Enchanting',label(id),id,'Carry',1,null,'Reusable','Required in pack')
  for(const [i,g] of logGrades.entries()) {
    const award=25+Math.round(1.4*g.level), low=g.level<=5?1:3, high=g.level<=5?2:8, avg=(low+high)/2, wait=regrowMinutes(g.level)*60
    site('Woodcutting',g.id,treeCounts[g.level]+' trees',g.level,null,null,'1 × '+g.name,low,high,wait,award)
    train('wood',g.name,g.level,award,'logs')
    for(const l of samples(g.level)) {
      const axe=axes.findLast(id=>ITEMS[id].requirement.level<=l)
      const rate=id=>Number(woodRates({woodXP:xpForLevel(l),hero:{equipped:{weapon:id}},meetsRequirement:k=>ITEMS[k].requirement.level<=l})[i].detail.match(/(\d+)% per swing/)[1])
      const best=rate(axe), active=240/best
      wood(g.name,g.level,l,label(axe),ITEMS[axe].requirement.level,rate(axes[0]),best,round(active),award,wait,avg,
        round(3600*award/active),round(3600*award/(active+wait/avg)),g.xp,g.seconds+l-1)
    }
  }
  const herbs=table('herbs','Herblore supply','Each sickle action gathers one leaf and one fiber. Two pack slots are needed.',
    'Site|Unlock|Herblore|Area|Nodes|Regrow s|Leaf|Fiber|XP per node|XP per full stock|Pairs per hour from respawn|Bank distance|Forge distance',
    ['Rates describe replenishment at one site. They exclude travel, other players, access restrictions and input speed.',
     'Distances come from profession-sources.js. Instance sites have no surface bank or forge distance.'])
  for(const h of HERB_SITES) {
    const leaf=label('herb'+h.grade), fiber=label('fiber'+h.grade)
    site('Herblore',h.id,h.name,h.level,h.x,h.z,leaf+' + '+fiber,h.nodes,h.nodes,h.respawn,h.award)
    train('herb',h.name,h.level,h.award,'leaf and fiber pairs')
    for(const l of samples(h.level)) herbs(h.name,h.level,l,h.instance,h.nodes,h.respawn,leaf,fiber,h.award,h.award*h.nodes,
      round(3600*h.nodes/h.respawn),h.bankDistance,h.forgeDistance)
  }
  const fish=table('fishing','Fishing by bank and tackle','All eligible rod and bait combinations. Best labels separate bite chance from ordinary fish yield.',
    'Bank|ID|Unlock|Fishing|Catch|Rod|Bait|Best bite|Best fish yield|Rod gold per outing|Bait gold per cast|Repeat cast s|Bite %|Predator roll per bite %|Fish per cast if hooks succeed|Fish per cast if hooks fail|Casts per bite|First bite mean s|XP per bite|XP per repeat hour|Bait gold per bite',
    ['The first cast takes 3 seconds. Later casts take 3 − 0.008 × Fishing seconds. Recasting after phase changes costs another rod charge.',
     'A successful bite always pays XP. A valid predator spawn replaces the fish and interrupts casting. Shallow banks suppress predators.',
     'Rates exclude respawns, recasting, encounters, bank trips and interruptions. Each shoal supports 6–16 bites.',
     'Best fish yield assumes every predator roll produces a valid encounter. All rates show nominal XP. Trained XP stops at 99.'])
  for(const s of fishingSpots) {
    const award=fishAwards[fishTier(s)], item=label(catchId(s))
    site('Fishing',s.id,s.name,s.level,s.x,s.z,item+(s.shallow?'':' or encounter'),6,16,60+s.level,award)
    train('fish',s.id+' · '+item,s.level,award,'successful bites')
    for(const l of samples(s.level)) {
      const options=[]
      for(const r of rods) for(const b of baits) if(l>=Math.max(r.level,b.level)) {
        const bite=landChance(l,s.level,r.id,b.id), hook=s.shallow?0:fishingChance(l,r.id,b.id)
        options.push({r,b,bite,hook,yield:bite*(1-hook)})
      }
      const period=3-.008*l, best=k=>Math.max(...options.map(o=>o[k]))
      for(const o of options) {
        const {r,b,bite,hook}=o
        fish(s.name,s.id,s.level,l,item,r.name,b.name,bite===best('bite'),o.yield===best('yield'),r.cost,b.cost,round(period),
          pct(bite),pct(hook),round(o.yield),round(bite),round(1/bite),round(3+(1/bite-1)*period),award,
          round(3600*bite*award/period),round(b.cost/bite))
      }
    }
  }
  const cook=table('cooking','Campfire cooking','Burn risk, expected food and XP. The glove comparison assumes Defence equals Cooking.',
    'Meal|Unlock|Cooking|Gloves|Defence gate|Seconds per try|Cook %|Burn %|Mean raw per meal|Nominal XP per meal|Mean XP per try|Mean heal capacity per try|Mean output bid per try|Mean bid change per try',
    ['Each attempt consumes one raw item. A burn pays no XP. Healing is the listed capacity before health limits and gear bonuses.',
     'The bid comparison uses one raw item and one cooked item. It excludes the cost of lighting a fire.',
     'Expected XP excludes the training cap. A level 99 cook earns no further trained XP.'])
  for(const m of meals) for(const l of samples(m.level)) {
    const glove=gloves.findLast(id=>ITEMS[id].requirement.level<=l)
    for(const id of [null,glove]) {
      const gate=id?ITEMS[id].requirement.level:0, p=cookChance(l,m.tier,m.rare,gate)
      cook(label(m.cooked),m.level,l,id?label(id):'None',gate,round(1.5-.006*l),pct(p),pct(1-p),round(1/p),m.xp,
        round(m.xp*p),round(ITEMS[m.cooked].stats.Healing*p),round(p*bid(m.cooked)),round(p*bid(m.cooked)-bid(m.raw)))
    }
  }

  const agility=table('agility','Agility laps and branches','Chance of avoiding every slip on a fresh lap at a fixed Agility level.',
    'Course|Tier|Agility|Branch|Stations|XP per station|Bonus XP|Full lap XP|Obstacle ticks|Obstacle s|No slip %|Risk checks',
    ['Multiplies independent station survival probabilities. A safe branch adds six ticks and removes only its own risk.',
     'Obstacle time excludes walking, approaches, restarts, interruptions and other overhead. A repeated paid station does not pay again on that lap.',
     'A lap uses its starting tier. Higher Arena tiers replace lower tiers. XP can raise Agility during an actual lap.',
     'Full lap XP is the nominal award before the level 99 cap.'])
  for(const c of [...fieldTiers,...arenaTiers,...circuits.filter(c=>!c.field&&c.id!=='yard')]) {
    const n=c.steps.length, award=n*c.xp+c.bonus
    if(c.id!=='yard'||c.level===arenaTiers.at(-1).level) train('agility',c.name,c.level,award,'clean complete laps')
    for(const l of samples(c.level)) {
      if(c.id==='yard'&&arenaTiers.findLast(t=>t.level<=l)!==c) continue
      for(const safe of c.branch==null?[false]:[false,true]) {
        const risk=c.steps.map((_,i)=>safe&&i===c.branch?0:fallChance(c,i,l))
        const ticks=sum(c.ticks)+(safe?6:0)
        agility(c.name,c.level,l,safe?c.safe:'Direct',n,c.xp,c.bonus,award,ticks,round(ticks*.6),
          pct(risk.reduce((p,x)=>p*(1-x/100),1)),risk.filter(Boolean).length)
      }
    }
  }
  const routes=table('routes','Agility route requirements','Shortcut requirements and nominal action times in the skill guide.',
    'Route|ID|Level|Direction|Action s|Area',
    ['Traversal does not imply a lap award. A completed eligible summit out-and-back pays 120 XP with a five-minute cooldown per trail.',
     'Action seconds come from route definitions. Travel time and route availability have not been measured.'])
  for(const r of [...shortcuts,...ascents,...mountainRoutes,...cloudCrossings])
    routes(r.name||r.id,r.id,r.level,r.direction??null,r.action_s??null,r.district??null)

  const craft=table('recipes','Production and consumable actions','Full recipe variants, reusable tools, output counts and nominal XP.',
    'Skill|Action ID|Level|Station or tool|Inputs|Gold fee|Output|Output ID|Quantity|XP per success|Seconds|Timing rule|Repeatable',
    ['A blank duration means no fixed timer was identified. A one-second lock limits consecutive actions. It does not delay the first payout.',
     'A pickaxe upgrade is permanent and cannot be repeated. Oil accepts slate char for perch and umbral eel for pike. Standard fish are consumed first.',
     'Prospecting chooses one of '+gemFamilies.length+' families uniformly per grade. Cutting accepts any family of that grade. Fire duration depends on Firemaking.',
     'XP is nominal before the cap. At level 99 the action can still produce items but adds no trained XP.'])
  const costs=table('economy','Production and vendor bids','Compare selling ingredients with selling the finished lot. Both use the same vendor rules.',
    'Skill|Action ID|Level|Ingredients|Output|Fee|Input bid|Output bid|Change per lot|Change per 4 lots|XP per lot|Direct purchase avoided',
    ['A vendor bids one quarter of the shop basis, rounded down per item type and transaction. A zero bid cannot be sold separately.',
     'Four lots pool identical items before rounding. This comparison assumes eligible transfers and excludes equipment, labor and travel.',
     'These are game vendor calculations. They do not estimate player prices, demand or profit. Cooking compares successes only. Fire and burial have no resale output.',
     'Pickaxe upgrades replace a purchase. Their value is separate from sale proceeds.'])
  const all=recipes()
  for(const r of all) {
    const {key,id,level,xp,inputs,fee,output,count,seconds}=r
    const pick=picks.find(p=>p.id===r.upgrade)
    const item=r.effect?(key==='fire'?'Campfire time':'Prayer XP'):pick?pick.name:label(output)
    const name=key==='prayer'?'Bury '+label(id):key==='fire'?'Burn '+label(id):item
    const timing=r.meal?'At unlock · varies by level':seconds===1?'Cooldown':seconds===2?'Duration':'Unspecified'
    const duration=r.meal?round(1.5-.006*level):seconds
    const out=pick||r.effect?null:output
    craft(skillNames[key],id,level,r.station,materialNames(inputs),fee,item,out,out?count:null,xp,duration,timing,!pick)
    const delta=n=>(out?bid(out,count*n):0)-bulkBid(inputs,n)-fee*n
    costs(skillNames[key],id,level,materialNames(inputs),item,fee,bulkBid(inputs),out?bid(out,count):0,delta(1),
      pick?null:delta(4),xp,pick?.price??null)
    if(!pick) train(key,name+' · '+id,level,xp,r.meal?'successful meals':key==='prayer'?'burials':'completed actions',inputs,fee)
  }
  const salvage=table('salvage','Salvage returns','Eligible unmodified items when the pack and trade state permit salvage.',
    'Item|ID|Output|Output ID|Quantity|Input bid|Output bid|Change|XP',
    ['Salvage destroys the item and requires confirmation, a focus rod and free space. No items were changed.'])
  for(const r of salvageOptions({bag:productIds})) {
    const before=bid(r.id), after=bid(r.output,r.count)
    salvage(r.name,r.id,label(r.output),r.output,r.count,before,after,after-before,0)
  }
  const milestones=table('milestones','Training milestones by action','How many successful actions cover the XP gap from each unlock to a target level?',
    'Skill|Target|Start|Action or method|Unit|Base XP per unit|Start XP|Target XP|Gap XP|Units required|Direct input minimum|Gold fees',
    ['Each row starts exactly at the listed level threshold. Hitpoints starts at 10. A later unlock does not cover earlier training.',
     'Counts use whole successful actions and exclude rested XP, failed attempts, bonuses and other activities. Direct damage uses exact twelfths.',
     'For spells the rows isolate cast XP from damage XP. A meal count excludes burns. Herb and fishing rows count successful harvests.',
     'These are arithmetic comparisons. No route, time to level 99, stock availability or practical repeatability is assumed.'])
  const coverage=new Set()
  actions.sort((a,b)=>skillNames[a.key].localeCompare(skillNames[b.key])||a.level-b.level)
  for(const target of targets) for(const a of actions) if(a.level<target) {
    const start=xpAt(a.key,a.level), end=xpAt(a.key,target), gap=end-start
    const units=Math.round(a.award*12), n=Math.ceil(gap*12/units)
    check((n-1)*units<gap*12&&n*units>=gap*12,'Milestone '+a.name)
    if(a.level===(a.key==='hitpoints'?START_HP:1)) coverage.add(a.key+'-'+target)
    milestones(skillNames[a.key],target,a.level,a.name,a.unit,round(a.award),start,end,gap,n,
      materialNames(Object.fromEntries(entries(a.inputs).map(([k,v])=>[k,v*n]))),a.fee*n)
  }
  for(const key of Object.keys(skillNames)) for(const target of targets)
    check(coverage.has(key+'-'+target),'No starting method for '+key+' to '+target)
  for(const t of tables) {
    check(t.rows.length>0&&t.rows.length<50000,'Row count '+t.id)
    for(const row of t.rows) check(row.length===t.columns.length&&row.every(v=>v===null||
       typeof v==='string'||typeof v==='boolean'||Number.isFinite(v)),t.id+' '+JSON.stringify(row))
  }
  return tables
}

