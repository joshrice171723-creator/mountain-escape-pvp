export const TICK_MS=600, STEP=.6
export const ticks=s=>s>0?Math.ceil(s/STEP-1e-9):0
export const period=s=>Math.max(1,Math.floor(s/STEP+.500000001))
// Apply recovery to the cadence the player actually sees. A faster technique
// always saves a tick unless the weapon already swings on every server tick.
export function recoveryTicks(speed,factor=1){
  const normal=period(speed)
  if(factor===1)return normal
  const scaled=Math.round(normal*factor)
  return factor<1?Math.max(1,Math.min(normal-1,scaled)):Math.max(normal+1,scaled)
}
export function pump(clock,seconds,run){
  if(!(seconds>=0&&Number.isFinite(seconds)))return
  clock.debtMs=(clock.debtMs??0)+seconds*1000
  let n=0
  while(clock.debtMs>=TICK_MS-1e-7&&n<3){
    clock.debtMs=Math.max(0,clock.debtMs-TICK_MS)
    clock.worldTick=(clock.worldTick??0)+1
    run(clock.worldTick)
    n++
  }
  return n
}

// Break Away cancels combat and enables running without choosing a destination.
const moves=new Set(['walk','move','follow','tryObstacle','petDragon'])
const offenses=new Set(['useMastery','useSpecialist','fieldTrap','fireSkyOrb','shieldAction'])
export function enqueue(g,op,execute,at){
  const queue=g.pendingInput??=[]
  if(queue.length>=128)return false
  queue.push({op,execute,at})
  return true
}
function drain(g,round){
  const commands=g.pendingInput??[]
  g.pendingInput=commands.filter(c=>c.at>round.tick)
  const due=commands.filter(c=>c.at<=round.tick)
  const move=due.findLast(c=>moves.has(c.op)),attack=due.findLast(c=>offenses.has(c.op))
  for(const c of due){
    if(moves.has(c.op)&&c!==move)continue
    // A later destination supersedes held axes, including a coalesced key release.
    if(c===move&&c.op!=='move')g.dx=g.dz=0
    if(offenses.has(c.op)){
      if(c===attack)round.attacks.set(g.hero,{execute:c.execute})
    }else c.execute()
  }
}
export function beginRound(games,tick){
  const round={tick,attacks:new Map(),hits:[],deaths:new Map()}
  for(const g of games){g.worldTick=tick;g.round=round}
  for(const g of games)drain(g,round)
}
function flush(round){
  round.hits.sort((x,y)=>String(x.shot.a.id).localeCompare(String(y.shot.a.id)))
  for(const {game,shot} of round.hits)if(shot.b.hp>0)game.resolveStrike(shot)
  round.hits.length=0
  for(const [b,finish] of round.deaths)if(b.hp<=0)finish()
  round.deaths.clear()
}
export function endRound(games){
  const round=games[0].round
  for(const g of games)g.tickStrikes(STEP)
  flush(round)
  for(const [a,{b,execute}] of [...round.attacks].sort(([a],[b])=>Number(!!a.species)-Number(!!b.species)||String(a.id).localeCompare(String(b.id)))){
    if(a.hp>0&&(!b||b.hp>0))execute()
  }
  flush(round)
  for(const g of games){g.finishRound?.();delete g.round}
}
// A later destination supersedes a gathering approach, even before its tick runs.
export function noteTravelInput(g,op,args){
  if(op==='move' ? args[0]||args[1] : op==='walk'||op==='follow'||op==='target'||op==='enterGate'||op==='useShortcut'||op==='tryObstacle'||op==='petDragon')
    g.travelIntent=(g.travelIntent??0)+1
}
export function soloInputs(g,items){
  for(const op of ['move','walk','follow','target','breakAway','setStyle','setSpell','toggleRun','toggleStrafe','toggleSpecial','chainSpecial','setStance','setWard','equipOffhand','use','unequip','eat','tryObstacle','petDragon','useShortcut','enterGate','glide','towerStairs','galleryStairs',...offenses]){
    const fn=g[op]
    if(typeof fn!=='function')continue
    g[op]=function(...args){
      if(this.round)return fn.apply(this,args)
      if(op==='move'){
        const axis=args.join(',')
        if(axis===(this.lastAxis??'0,0'))return
        this.lastAxis=axis
      }
      this.intentFeedback={op,at:performance.now()}
      const item=['eat','use','equipOffhand'].includes(op)?this.bag[args[0]]:null
      const accepted=enqueue(this,op,()=>{if(item!=null&&this.bag[args[0]]!==item){
        if(!['food','potion'].includes(items[item]?.slot))return
        args[0]=this.bag.indexOf(item)
        if(args[0]<0)return
      }
      fn.apply(this,args)},
        (this.worldTick??0)+Math.floor((this.debtMs??0)/TICK_MS)+1)
      if(accepted)noteTravelInput(this,op,args)
      return accepted
    }
  }
}
