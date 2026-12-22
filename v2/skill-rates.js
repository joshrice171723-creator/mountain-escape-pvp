import {ITEMS} from './game.js'
import {woodRates} from './woodland.js'
import {mineRates} from './mining.js'
import {meals,rods,baits,landChance,cookChance,cookingGloves,fishingSpots,fishingChance} from './fishing.js'
const pct=n=>(100*n).toFixed(1)+'%'
export function skillRates(g){
  const f=g.fishing
  if(!f||!g.mining||!g.woodland)return {}
  const {rod,bait,level,cooking}=f
  const gloves=cookingGloves(g,ITEMS),gear=gloves?ITEMS[g.hero.equipped.gloves].name:'No gloves'
  const tackle=rods.find(r=>r.id===rod)?.name+' + '+baits.find(b=>b.id===bait)?.name
  const fish=[{name:tackle,detail:pct(fishingChance(level,rod,bait))+' predator chance on a bite.'}]
  for(const p of fishingSpots){
    const n=landChance(level,p.level,rod,bait)
    fish.push({name:p.name,detail:n?pct(n)+' bite per cast · '+(1/n).toFixed(2)+' casts on average':'Locked · Fishing '+p.level})
  }
  const cook=[]
  for(const {tier:t,rare,raw,level:required} of meals){
    const n=cookChance(cooking,t,rare,gloves)
    cook.push({name:ITEMS[raw].name,detail:!n?'Locked · Cooking '+required:gear+' · '+pct(n)+' cook · '+pct(1-n)+' burn'})
  }
  return {wood:woodRates(g),mine:mineRates(g),fish,cook}
}
