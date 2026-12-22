// Active-play estimates, not speedrun times. Shared-world contention and deaths
// are excluded. Compare routes, including misses, movement, restocks and banking.
// Processing assumes stocked raw materials. Gathering is timed independently.
import {Game,ITEMS} from './game.js'
import {xpForLevel,MAX_XP} from './resource-xp.js'
import {fishAwards,fishTier,fishingSpots,meals,landChance,cookChance,fishingChance} from './fishing.js'
import {logGrades,publicRecipes} from './woodland.js'
import {miningNodes,picks,mineRate,swingTime,respawnSeconds,forgeRecipes,smithingAward} from './mining.js'
import {jewelryRecipes} from './jewelry.js'
import {enchantingRecipes} from './enchanting.js'
import {professionRecipes} from './professions.js'
import {HERB_SITES} from './profession-sources.js'
import {fieldTiers} from './field-courses.js'
import {arenaTiers,fallChance} from './circuits.js'
import {agilityThreshold} from './district-agility.js'
import {ticks,STEP} from './gameplay-clock.js'
const g=new Game({server:true,shared:true})
const pro=professionRecipes(g),jewels=jewelryRecipes(g),enchant=enchantingRecipes(g)
const grade=[1,15,30,50,70,85,99]
const points=(list,id)=>list.find(x=>x.id===id)?.xp??0
const totals={},late={},round=seconds=>ticks(seconds)*STEP
for(let n=1;n<99;n++){
  const xp=xpForLevel(n+1)-xpForLevel(n)
  function rate(skill,perHour){
    if(!Number.isFinite(perHour)||perHour<=0)throw new Error(skill+' at '+n+' gives '+perHour)
    const needed=skill==='Agility'?agilityThreshold(n+1)-agilityThreshold(n):xp
    const hours=needed/perHour
    totals[skill]=(totals[skill]||0)+hours
    if(n>=92)late[skill]=(late[skill]||0)+hours
  }
  const unlocked=x=>x.level<=n
  // Traverse a group of rocks. Even short hops need an input and an approach.
  // A respawn can overlap the rest of the circuit or a trip to the bank.
  const tool=picks.filter(unlocked).at(-1),groups=new Map()
  for(const node of miningNodes.filter(unlocked)){
    const id=node.id.startsWith('shaft')?node.id.slice(0,6):node.ore
    if(!groups.has(id))groups.set(id,[])
    groups.get(id).push(node)
  }
  const circuits=[...groups.values()].map(sites=>{
    let value=0,time=0,returnTime=0
    for(const [i,node] of sites.entries()){
      const prev=sites.at(i-1),d=Math.max(Math.abs(prev.x-node.x),Math.abs(prev.z-node.z))
      const walk=node.id.startsWith('shaft')?Math.max(1.2,Math.max(0,d-4)*.45):3.6
      const chance=mineRate(n,tool,node).percent/100
      time+=round(swingTime(tool,n))/chance+walk+node.yield*(node.id.startsWith('shaft')?2.4:1.5)
      returnTime=Math.max(returnTime,respawnSeconds[node.ore])
      value+=node.xp
    }
    return 3600*value/Math.max(time,returnTime)
  })
  rate('Mining',Math.max(...circuits))
  const rod=n>=40?'tide':n>=12?'ash':'reed',bait=n>=28?'blood':n>=8?'shrimp':'worm'
  rate('Fishing',Math.max(...fishingSpots.filter(unlocked).map(s=>{
    const chance=landChance(n,s.level,rod,bait)
    const predator=s.shallow?0:fishingChance(n,rod,bait)
    // Moving shoals, depositing fish and fighting hooked creatures.
    const time=round(3-.008*n)/chance+2.4+predator*12
    return 3600*fishAwards[fishTier(s)]/time
  })))
  rate('Cooking',Math.max(...meals.filter(r=>unlocked(r)&&!r.rare).map(r=>
    3600*r.xp*cookChance(n,r.tier,false,0)/(round(1.5-.006*n)+1.2))))
  const wood=logGrades.filter(unlocked).at(-1)
  const axe=Object.entries(ITEMS).filter(([id,r])=>/^hatchet\d+$/.test(id)&&r.requirement?.level<=n).length
  const chop=Math.min(.95,Math.round(55+.65*(n-wood.level)-.3*(wood.level-1)+3*axe)/100)
  rate('Woodcutting',3600*(25+Math.round(1.4*wood.level))/(2.4/chop+2.4))
  rate('Firemaking',3600*wood.xp/2.4)
  // Standard frames and logs only. No dismantling rare drops.
  const bow=publicRecipes.filter(r=>unlocked(r)&&r.level<=85).at(-1)
  rate('Fletching',3600*(25+Math.round(1.1*bow.level))/3)
  const smelt=forgeRecipes.filter(r=>unlocked(r)&&r.action==='smelt').at(-1)
  const smith=forgeRecipes.find(r=>r.action==='smith'&&r.inputs[smelt.id]===2&&!r.upgrade)
  const cost=Object.values(smelt.inputs).reduce((a,b)=>a+b,0)
  rate('Smithing',3600*(smithingAward(smelt)*2+smithingAward(smith))/(3*1.8+(2*cost+1)*.85))
  const j=grade.findLastIndex(v=>v<=n)
  const oreCount=jewels.find(r=>r.id==='uncutStone'+j).oreCount
  rate('Jewelcrafting',3600*(points(jewels,'uncutStone'+j)+points(jewels,'jewelGem'+j))/(3.6+oreCount*1.2))
  // Prepare and enchant one matching scroll. Before 15, prepare Cut blanks.
  const d=j+1,scroll=points(enchant,'enchantScroll'+j)
  rate('Enchanting',j===0?3600*points(enchant,'blankScroll1')/2.4:
    3600*(scroll+points(enchant,'blankScroll'+j)+d*points(enchant,'enchantDust'+j))/(2.4*(d+2)))
  const p=name=>points(pro,name+j),product=key=>pro.find(r=>r.level===grade[j]&&r.id.startsWith(key))?.xp||0
  const craft=(name,award,count)=>rate(name,3600*award/(count*3.6))
  craft('Alchemy',product('coating')+p('vial')+p('oil'),3)
  craft('Inscription',product('glyph')+p('ink')+p('page')+3*p('pulp'),j<5?6:3)
  craft('Leatherworking',points(pro,j?'strap'+j:'strap'),1)
  craft('Tailoring',points(pro,j?'thread'+j:'thread')+p('craftedCape'),2)
  const site=HERB_SITES[Math.min(j,4)]
  // Public patch loop. One inventory holds 16 paired harvests. Include 
  // returning by foot at two tiles per tick and 18s to deposit / return home.
  const gather=site.award
  const seconds=Math.max(1.2,site.respawn/site.nodes)+(site.bankDistance*.30+18)/16
  rate('Herblore',3600*(2*gather+points(pro,'concentrate'+site.grade))/(2*seconds+3.6))
  const courses=[...fieldTiers,...arenaTiers].filter(unlocked)
  rate('Agility',Math.max(...courses.map(c=>{
    // Retry falls and allow one input per obstacle.
    const t=c.ticks.reduce((a,b,i)=>a+(b*STEP+.6+fallChance(c,i,n)/100*5)/Math.max(.1,1-fallChance(c,i,n)/100),0)
    return 3600*(c.steps.length*c.xp+c.bonus)/t
  })))
}
console.table(Object.entries(totals).map(([skill,h])=>({skill,hours:+h.toFixed(2),after92:+late[skill].toFixed(2),averagePerHour:Math.round((skill==='Agility'?agilityThreshold(99):MAX_XP)/h)})))
