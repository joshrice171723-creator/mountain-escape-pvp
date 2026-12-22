// Shared by the desk, the session ticket and the cloud collector.
// A custom selection must never fall through to the complete comparison.
const DungeonPlan=(()=>{
  const names={charge:'Charge',cover:'Safe spots',dodge:'Safe spots + dodges'}
  function normalize(raw,catalog){
    const check=(ok,message)=>{if(!ok)throw Error(message)}
    check(raw&&Object.keys(raw).sort().join(',')==='attempts,dungeon,levels,tactics','Choose a dungeon plan.')
    const {dungeon,levels,tactics,attempts}=raw
    const d=catalog.find(x=>x.dungeon===dungeon)
    check(d,'Choose a dungeon.')
    check(Array.isArray(levels)&&levels.length>=1&&levels.length<=5,'Choose 1 to 5 players.')
    check(levels.every(n=>Number.isInteger(n)&&n>=d.level&&n<=99),'Each player must start between level '+d.level+' and 99.')
    check(Number.isInteger(attempts)&&attempts>=1&&attempts<=1296,'Choose 1 to 1,296 attempts per tactic.')
    const choices=['charge','cover','dodge'].filter(k=>Array.isArray(tactics)&&tactics.includes(k))
    check(choices.length>0&&choices.length===tactics.length,'Select at least one tactic, with no repeats.')
    return {dungeon,levels:[...levels],tactics:choices,attempts}
  }
  const total=p=>p.attempts*p.tactics.length
  const levels=p=>p.levels.every(n=>n===p.levels[0])?'Lv '+p.levels[0]+(p.levels.length>1?' each':''):'Levels '+p.levels.join(', ')
  function title(p,catalog){
    return [catalog.find(d=>d.dungeon===p.dungeon)?.name||'Dungeon',p.levels.length===1?'Solo':p.levels.length+' players',levels(p)].join(' · ')
  }
  function describe(p,catalog){
    const n=total(p)
    return title(p,catalog)+' · '+p.tactics.map(t=>names[t]).join(' / ')+' · '+p.attempts+' per tactic · '+n+(n===1?' attempt total':' attempts total')
  }
  return {normalize,names,total,levels,title,describe}
})()
if(typeof module!=='undefined')module.exports=DungeonPlan
