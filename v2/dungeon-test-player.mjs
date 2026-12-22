import assert from 'node:assert/strict'
import {combatLevel,xpForLevel} from './progression.js'

// Whole prayer pairs count toward combat. Complete the pair on odd levels.
export function dungeonTraining(level){
  const levels={attack:level,strength:level,defence:level,hitpoints:level,
    ranged:level,magic:level,prayer:Math.min(99,level+level%2)}
  assert.equal(combatLevel(levels),level)
  const skillXP=Object.fromEntries(Object.entries(levels).map(([k,n])=>[k,12*xpForLevel(n)]))
  return {levels,skillXP}
}
export function qualifyDungeon(g,d){
  if(g.hero.level>=d.minCombat)return
  const {levels,skillXP}=dungeonTraining(d.minCombat)
  for(const k of g.allocations)levels[k]++
  Object.assign(g.levels,levels)
  Object.assign(g.skillXP,skillXP)
  g.stats()
  assert.equal(g.hero.level,d.minCombat)
}
