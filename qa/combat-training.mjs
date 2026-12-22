// Serialized by combatProgram. All imports below resolve on the pinned host.
export async function measurePace({
  job,runId,early,check,invalid,incomplete,rows,limits,evidence,store,ITEMS,SPELLS,
  xpForLevel,levelForXP,validBuild,STEP,soloInputs,adjacent,fresh,checkpoint,section
}){
  const {serviceRoutes}=await import('./navigation.js')
  const {spellCost,spellAccess}=await import('./spell-schools.js')
  const {PACK_SIZE}=await import('./pack-size.js')
  const anchors={1:0,10:1154,20:4470,30:13363,40:37224,50:101333,51:111945,
    60:273742,70:737627,80:1986068,90:5346332,98:11805606,99:13034431}
  evidence.thresholds=[]
  let sum=0
  for(let level=1;level<=99;level++){
    if(level>1)sum+=Math.floor(level-1+300*2**((level-1)/7))
    if((level<=50)!==early)continue
    const reference=anchors[level]??Math.floor(sum/4)
    const wanted=Math.ceil(reference/10),game=xpForLevel(level)
    check('XP threshold '+level,game,wanted)
    check('Level at threshold '+level,levelForXP(wanted),level)
    if(level>1)check('Below threshold '+level,levelForXP(wanted-1),level-1)
    if(level in anchors)evidence.thresholds.push({level,reference,game,wanted})
  }
  check('Game seconds per tick',STEP,.6)
  limits.push('XP thresholds use published anchors and the classic formula between anchors. They do not imply a tenfold reduction in playtime.',
    'Separate two-minute mine samples start with trained levels, legal equipment and stocked supplies. No travel to the mine or restocking in these windows.',
    'Full game ticks include movement, incoming attacks, respawns and idle time. Rates use elapsed game time. No extrapolated time to 99.')
  evidence.timeTo99=null
  const mode=job.mode.toLowerCase()
  const anchorTime=Date.now()
  let t=0
  Date.now=()=>anchorTime+t*600
  const count=(g,id)=>g.bag.filter(key=>key===id).length
  const distance=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.z-b.z))
  for(const level of early?[20,40,50]:[51,75,90,98]){
    for(const [style,skill,family] of [['melee','attack','sword'],['ranged','ranged','shortBow'],['magic','magic','staff']]){
      section('Mine '+level+' '+style)
      const seed=1974+level
      let state=seed
      Math.random=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296)
      const {g,h,realm}=fresh()
      checkpoint(g,level)
      const target=g.rivals.filter(a=>a.mineSlot&&a.kind==='Training'&&a.hp>0&&a.level<=level&&adjacent(a))
        .sort((a,b)=>b.level-a.level||a.id.localeCompare(b.id))[0]
      invalid(target,'No legal mine training tile')
      const best=prefix=>Object.keys(ITEMS).filter(id=>id.startsWith(prefix)&&/^\d+$/.test(id.slice(prefix.length))&&g.meetsRequirement(id))
        .sort((a,b)=>(ITEMS[b].requirement?.level??0)-(ITEMS[a].requirement?.level??0))[0]
      const gear=[best(family),...(style==='melee'?[best('plate')]:[])]
      for(const id of gear){
        invalid(id,'No eligible '+family+' gear')
        h.bag.push(id)
        invalid(g.use(g.bag.length-1)&&Object.values(h.equipped).includes(id),'Cannot equip '+id)
      }
      const spell=style==='magic'?['fire4','fire3','fire2','fire1','flame','spark'].find(id=>spellAccess(g,SPELLS[id])):null
      if(spell)invalid(g.setSpell(spell),'Spell unavailable '+spell)
      const unit=spell?spellCost(SPELLS[spell],h,ITEMS):style==='ranged'?{arrow:1}:{}
      for(const [id,n] of Object.entries(unit))h.bag.push(...Array(n*60).fill(id))
      h.bag.push(...Array(10).fill('food'))
      const startSupply=Object.fromEntries(Object.keys(unit).map(id=>[id,count(g,id)]))
      invalid(g.setStance('accurate')&&h.style===style&&g.usedSlots(g.bag)<=PACK_SIZE,'Loadout or stance invalid')
      const origin=adjacent(target)
      Object.assign(h,origin)
      if(!realm)soloInputs(g,ITEMS)
      const initial={level:h.level,xp:g.skillXP[skill],hpXP:g.skillXP.hitpoints,defXP:g.skillXP.defence,
        kills:g.kills,food:g.food,position:[h.x,h.z]}
      let elapsed=0,attacks=0,damage=0,hits=0,engaged=0,firstAttack=null,damageTaken=0
      const enemies=new Map()
      const milestones=[]
      let last=level
      for(;elapsed<200&&h.hp>0&&g.levels[skill]<99;elapsed++){
        if(h.hp<h.maxHp*.55&&g.food&&!(h.mealDelay>0))g.eat()
        const active=g.rivals.find(a=>a.id===g.targetId&&a.hp>0)
        if(active)engaged++
        else{
          const next=g.rivals.filter(a=>a.hp>0&&a.mineZone===target.mineZone&&a.kind==='Training'&&distance(a,origin)<=12)
            .sort((a,b)=>distance(a,h)-distance(b,h)||a.id.localeCompare(b.id))[0]
          if(next)g.target(next.id)
        }
        t++
        serviceRoutes(3)
        if(realm)realm.step(STEP)
        else g.update(STEP)
        if(h.attackTick===g.worldTick){attacks++;firstAttack??=elapsed+1}
        for(const e of g.events.splice(0)){
          if(e.type==='damage'&&e.sourceId===h.id&&e.amount>0){damage+=e.amount;hits++}
          if(e.type==='damage'&&e.actorId===h.id&&e.amount>0){
            damageTaken+=e.amount
            const source=g.rivals.find(a=>a.id===e.sourceId&&a.species)
            if(source){
              const entry=enemies.get(source.name)??{monster:source.name,level:source.level,hits:0,maxHit:0,total:0}
              entry.hits++
              entry.total+=e.amount
              entry.maxHit=Math.max(entry.maxHit,e.amount)
              enemies.set(source.name,entry)
            }
          }
        }
        if(realm)realm.sim.events.length=0
        if(g.levels[skill]!==last){
          last=g.levels[skill]
          milestones.push({level:last,tick:elapsed+1})
        }
      }
      const seconds=elapsed*STEP
      const xpGained=(g.skillXP[skill]-initial.xp)/12
      const spent=Object.fromEntries(Object.entries(startSupply).map(([id,n])=>[id,n-count(g,id)]))
      const row={kind:'mine',seed,style,skill,level,combat:initial.level,position:initial.position,
        target:target.name,targetLevel:target.level,gear,spell,stance:'accurate',ticks:elapsed,seconds,
        engaged,firstAttack,attacks,hits,damage,damageTaken,incoming:[...enemies.values()],
        observedDPS:seconds?Number((damage/seconds).toFixed(3)):null,
        kills:g.kills-initial.kills,food:initial.food-g.food,spent,
        endLevel:g.levels[skill],xpGained,xpPerHour:seconds?Math.round(xpGained*3600/seconds):null,
        hitpointsXP:(g.skillXP.hitpoints-initial.hpXP)/12,defenceXP:(g.skillXP.defence-initial.defXP)/12,
        milestones,stop:h.hp<=0?'death':g.levels[skill]===99?'cap':'time'}
      rows.push(row)
      check(style+' '+level+' allocation integrity',validBuild(g),true)
      check(style+' '+level+' Defence XP',row.defenceXP,0)
      if(h.hp>0)for(const [id,amount] of Object.entries(unit)){
        check(style+' '+level+' spent '+id,spent[id],attacks*amount)
      }
      if(!attacks||!xpGained||row.stop==='death')incomplete(style+' '+level+' · '+(row.stop==='death'?'died':'no measurable training'))
    }
  }
  if(!early)return
  // Preserve the existing fresh-start route and stop checks. Read its saved
  // report, never command output or another trial's partial result.
  section('Fresh start '+mode)
  const fs=require('node:fs')
  const root='../game-lab/agent/'+runId
  fs.mkdirSync(root,{recursive:true,mode:0o700})
  const output=root+'/'+job.id+'-journey.json'
  invalid(!fs.existsSync(output),'Journey report already exists for this run')
  store.clear()
  process.env.POLICY='ammo'
  process.env.MAX_SPEED='100'
  process.env.RETALIATE='0'
  process.argv=[process.execPath,'../game-lab/astra/drive.mjs',mode,'balanced','1974','6',output]
  await import('../game-lab/astra/drive.mjs')
  const report=JSON.parse(fs.readFileSync(output,'utf8'))
  const stop=report.log.at(-1)?.what
  invalid(report.mode===mode&&report.target==='balanced'&&report.seed===1974&&report.sec>0&&report.sec<=360,'Invalid journey report')
  check('Fresh start allocation integrity',report.valid,true)
  rows.push({kind:'fresh',seed:report.seed,stance:report.target,seconds:report.sec,stop,
    first:report.first,ticksByActivity:report.ticks,skills:report.state.levels,combat:report.state.combat,
    kills:report.state.kills,deaths:report.deaths.length,food:report.meals,damageEvents:report.hits,
    reachedField:report.log.find(e=>e.what==='field')?.sec??null})
  limits.push('Only the fresh journey starts with an empty account. Solo and Realm follow different existing routes. A six-minute window cannot establish total training time.')
  if(stop!=='time'||!report.hits)incomplete('Fresh journey · '+(!report.hits?'no damage XP observed':stop))
}
