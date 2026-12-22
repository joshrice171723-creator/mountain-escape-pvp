import {keepAwards,restoreAwardWorld,tickAwards} from './underground-awards.js'
import {DungeonRuns} from './dungeon-runs.js'
import {dungeonAt} from './dungeons.js'
import {actor,ITEMS} from './game.js'

export function attachSoloDungeons(g){
  const realm={solo:true,players:new Map([[g.hero.id,g]]),social:{parties:new Map()},sim:{}}
  const runs=new DungeonRuns(realm,actor)
  function restore(){
    if(!g.soloSurface)return
    const world=g.soloSurface
    if(g.hero===world.hero){
      g.rivals=world.rivals
      g.actors=[g.hero,...g.rivals]
      g.loot=world.loot
    }
    for(const r of runs.runs)if(!keepAwards(r))runs.runs.delete(r)
    g.run=g.soloSurface=undefined
  }
  g.restoreDungeonSurface=restore
  g.dungeonGate=p=>{
    if(p?.kind==='entry')checkDormantRuns()
    const world={hero:g.hero,rivals:g.rivals,loot:g.loot}
    realm.sim.loot=g.soloSurface?.loot??g.loot
    if(!runs.enter(g,p))return false
    if(p.kind==='entry'){
      g.soloSurface=world
      g.rivals=g.run.monsters
      g.actors=[g.hero,...g.rivals]
      g.log('Solo dungeon. Reloading returns you to this entrance.')
    }else if(p.kind==='exit')restore()
    return true
  }
  function checkDormantRuns(){
    for(const run of runs.runs)if(run!==g.run){
      if(run.awards.graves.some(b=>!b.closed))tickAwards(run)
      if(!keepAwards(run))runs.runs.delete(run)
    }
  }
  g.checkSoloDungeon=()=>{
    checkDormantRuns()
    if(g.run&&(g.hero!==g.soloSurface.hero||dungeonAt(g.hero.x)!==g.run.d))restore()
  }
  g.dungeonRuns=runs
  restoreAwardWorld(runs,g.awardSave)
  // Solo reloads at the surface. Only the owning run may reissue carried seals.
  g.hero.bag=g.bag.filter(id=>!ITEMS[id]?.vaultKey)
  const surface={hero:g.hero,rivals:g.rivals,loot:g.loot}
  runs.reconnect(g)
  if(g.run){
    g.soloSurface=surface
    g.rivals=g.run.monsters
    g.actors=[g.hero,...g.rivals]
    g.loot=g.run.loot
  }
}
