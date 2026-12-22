// Serialized as source for an owner-started run on the pinned host.
// Each check exercises the live source in memory. Never load a player profile.
export async function checkMechanics({
  early,check,invalid,incomplete,rows,limits,ITEMS,SPELLS,actor,
  validBuild,beginRound,endRound,ticks,STEP,adjacent,fresh,checkpoint,section
}){
  const {g,h}=fresh()
  g.save=()=>true
  const opponent=g.rivals.find(a=>a.mineSlot&&a.name==='Construct'&&adjacent(a))
  invalid(opponent,'Missing Construct or legal contact tile')
  const at=adjacent(opponent)
  let tick=0
  limits.push('Controlled encounters. Positions, levels, stock and selected damage rolls are test inputs. These are rules checks, not clear rates or training times.')
  const equip=id=>{
    h.bag=[id];h.equipped={}
    Object.assign(h,at,{cd:0,attackTick:-1,mealDelay:0,ward:null,wardCharge:100,blessing:null,
      stance:'accurate',specialQueued:false,specialEnergy:100,specialRecharge:0,quiver:null,moving:false})
    g.stats()
    invalid(g.use(0)&&h.equipped.weapon===id,'Unable to equip '+id)
  }
  const protect=style=>{
    h.wardCharge=100
    invalid(g.setWard([style,null])&&h.ward===style,'Protection unavailable '+style)
  }
  const delta=action=>{
    h.hp=h.maxHp
    const start=h.hp
    action()
    return start-h.hp
  }
  check('Starting HP',[g.trainedLevel('hitpoints'),h.maxHp],[10,10])
  check('Tick seconds',STEP,.6)
  section('Gear requirements')
  const levels=early?[[1,1],[5,2],[10,4],[20,5],[30,6],[40,3],[50,7]]:[[60,8],[70,9],[80,10],[90,11],[99,12]]
  for(const [level,tier] of levels){
    checkpoint(g,level)
    const gear=['sword','shortBow','staff','greatSword','plate'].map(key=>key+tier)
    for(const id of gear)check(id+' unlocked at '+level,g.meetsRequirement(id),true)
    if(level>1){
      checkpoint(g,level-1)
      for(const id of gear)check(id+' below '+level,g.meetsRequirement(id),false)
    }
    rows.push({case:'equipment gates',level,gear,checkedBelow:level>1})
  }
  if(early){
    section('Mithril and stance XP')
    const stats=ITEMS.greatSword5.stats
    const mithril=[stats['slash accuracy'],stats['crush accuracy'],stats.Power]
    check('Mithril slash, crush, Strength',mithril,[30,24,31])
    rows.push({case:'Mithril 2H',slash:mithril[0],crush:mithril[1],strength:mithril[2]})
    const {physicalMax}=await import('./hit-calculation.js')
    for(const [bonus,stance,expected] of [[129,'accurate',14],[130,'accurate',15],[133,'accurate',15],[133,'aggressive',16],[133,'defensive',15]]){
      const hit=physicalMax('melee',40,bonus,stance)
      check('40 Strength +'+bonus+' '+stance,hit,expected)
      rows.push({case:'max hit',strength:40,bonus,stance,hit,expected,potion:false,prayer:false,set:false})
    }
    // Twelfths per point of damage. Independent of trainingShares().
    const shares={
      melee:{accurate:{attack:48},aggressive:{strength:48},balanced:{attack:16,strength:16,defence:16},defensive:{defence:48}},
      ranged:{accurate:{ranged:48},aggressive:{ranged:48},balanced:{ranged:48},defensive:{ranged:24,defence:24}},
      magic:{accurate:{magic:24},aggressive:{magic:24},balanced:{magic:24},defensive:{magic:16,defence:12}}
    }
    checkpoint(g,40)
    for(const [style,id] of [['melee','sword3'],['ranged','shortBow3'],['magic','staff3']]){
      for(const [stance,distribution] of Object.entries(shares[style])){
        equip(id)
        if(style==='ranged')h.bag.push('arrow')
        if(style==='magic'){
          invalid(g.setSpell('fire1'),'Fire Lance unavailable')
          for(const [rune,n] of Object.entries(SPELLS.fire1.cost))h.bag.push(...Array(n).fill(rune))
        }
        invalid(g.setStance(stance)&&h.style===style,'Stance unavailable')
        opponent.hp=opponent.maxHp
        const old=opponent.hp,start={...g.skillXP},paid=[...h.bag]
        const random=Math.random
        try{
          Math.random=()=>0
          beginRound([g],++tick)
          g.fight(h,opponent,STEP,true)
          endRound([g])
          invalid(h.attackTick===tick,'No '+style+' release')
          // Change stance while a projectile is in flight.
          g.setStance(stance==='defensive'?'accurate':'defensive')
          for(let i=0;g.pendingStrikes.length&&i<8;i++){beginRound([g],++tick);endRound([g])}
        }finally{Math.random=random}
        const amount=old-opponent.hp
        invalid(amount>0&&!g.pendingStrikes.length,'Controlled hit failed to land')
        const actual={},expected={}
        for(const key of ['attack','strength','defence','ranged','magic','hitpoints']){
          actual[key]=g.skillXP[key]-start[key]
          expected[key]=amount*(key==='hitpoints'?16:distribution[key]??0)+(key==='magic'&&style==='magic'?270:0)
        }
        check(style+' '+stance+' XP twelfths',actual,expected)
        check(style+' '+stance+' paid once',h.bag.length,0)
        rows.push({case:'release stance',style,stance,amount,paid,unitsPerXP:12,actual,expected})
      }
    }
    section('Incoming monster attacks')
    const creatures=g.rivals.filter(a=>a.mineSlot&&a.kind!=='Silver'&&a.style==='melee')
    for(const [type,pattern] of [['stab',/rat|spider|beetle/i],['slash',/scavenger|knight|stalker/i],['crush',/construct|golem/i]]){
      const a=creatures.find(m=>pattern.test(m.name))
      if(!a){incomplete('No suitable '+type+' attacker');continue}
      h.equipped={};g.stats()
      const bare=g.combatStats(h,a)
      h.bag=['plate3']
      invalid(g.use(0)&&h.equipped.armor==='plate3','Cannot wear Runic plate')
      const plate=g.combatStats(h,a)
      check(a.name+' attack type',plate.type,type)
      check(a.name+' armour decreases accuracy',plate.accuracy<bare.accuracy,true)
      check(a.name+' armour preserves maximum damage',plate.maxHit,bare.maxHit)
      rows.push({case:'monster rolls',monster:a.name,level:a.level,type:plate.type,attackRoll:plate.attackRoll,
        defenceRoll:[bare.defenceRoll,plate.defenceRoll],accuracy:[bare.accuracy,plate.accuracy],max:plate.maxHit})
    }
    section('Ward thresholds and ordinary hits')
    h.equipped={}
    for(const [style,level] of [['magic',37],['ranged',40],['melee',43]]){
      checkpoint(g,level-1)
      h.ward=null
      check(style+' prayer below '+level,g.setWard(style),false)
      checkpoint(g,level)
      const a=actor('basic','Basic',h.x+1,h.z,40)
      Object.assign(a,{species:'wolf',style})
      const measure=ward=>{
        protect(ward)
        return delta(()=>g.resolveStrike({a,b:h,style,rolled:20}))
      }
      const damage=[measure(null),measure(style)]
      // At 37 only Arcane is unlocked. Check the wrong style at 43 instead.
      checkpoint(g,43)
      damage.push(measure(style==='magic'?'melee':'magic'))
      check(style+' open / matching / wrong',damage,[20,0,20])
      rows.push({case:'ordinary basic',style,level,open:damage[0],matching:damage[1],wrong:damage[2]})
    }
    section('Boosts and PvP equipment access')
    checkpoint(g,39)
    const bracket=h.level
    h.bag=['attackPotionLarge']
    invalid(g.use(0)&&h.boosts?.attack>0,'Attack tonic unavailable')
    const boosted=g.meetsRequirement('sword3')
    check('Tonic cannot equip Runic sword',boosted,false)
    g.train('attack')
    check('PvP point unlocks Runic sword',[g.meetsRequirement('sword3'),h.level,g.trainedLevel('attack'),validBuild(g)],[true,bracket,39,true])
    rows.push({case:'Runic sword',trained:g.trainedLevel('attack'),boostedAccess:boosted,combined:g.levels.attack,
      afterAllocation:g.meetsRequirement('sword3'),combatBefore:bracket,combatAfter:h.level})
    return
  }

  section('Food and queued dagger')
  checkpoint(g,80)
  for(const [food,delay] of [[[],0],[['food'],3],[['food','trailBite'],5]]){
    equip('dagger8')
    Object.assign(h,{hp:10,bag:[...food]})
    opponent.hp=opponent.maxHp
    invalid(g.toggleSpecial(),'Dagger special unavailable')
    const start=tick+1
    for(let n=0;n<8;n++){
      beginRound([g],++tick)
      if(n===0)for(const id of food)invalid(g.eat(h.bag.indexOf(id)),'Food input failed '+id)
      g.tickActor(h,STEP)
      g.fight(h,opponent,STEP,true)
      endRound([g])
      if(h.attackTick===tick)break
      check('No premature special charge '+n,h.specialEnergy,100)
    }
    const elapsed=h.attackTick===tick?tick-start:null
    check('Food-aware release '+food.length,[elapsed,h.specialEnergy,h.bag.length],[delay,75,0])
    rows.push({case:'queued dagger',food,elapsed,expectedDelay:delay,energy:h.specialEnergy})
  }
  const spent=h.specialEnergy
  for(let n=1;n<=50;n++){
    beginRound([g],++tick)
    g.tickActor(h,STEP)
    endRound([g])
    if(n===49)check('No early recharge',h.specialEnergy,spent)
  }
  check('30 second recharge',h.specialEnergy,spent+10)
  rows.push({case:'special recharge',ticks:50,initial:spent,energy:h.specialEnergy})
  section('Silver warnings')
  const {advanceMine}=await import('./mine-life.js')
  checkpoint(g,99)
  h.equipped={};g.stats()
  const rival=actor('challenger','Challenger',h.x+1,h.z,99)
  rival.player=true
  protect('melee')
  const guarded=delta(()=>g.resolveStrike({a:rival,b:h,style:'melee',rolled:20}))
  check('Player melee against Blade',guarded,12)
  rows.push({case:'player contact',roll:20,blade:guarded})
  const patrols=g.rivals.filter(a=>a.mineSlot&&a.kind==='Silver')
  invalid(patrols.length===4,'Expected four Silver patrols')
  for(const source of patrols){
    const pos=adjacent(source)
    invalid(pos,'No contact tile '+source.name)
    Object.assign(h,pos)
    function warning(ward){
      const a={...source,foe:h.id,cd:0}
      protect(ward)
      g.worldTick=++tick
      advanceMine(g,a,STEP)
      invalid(a.warning?.circles?.some(p=>Math.hypot(p.x-h.x,p.z-h.z)<=p.r),'No exposed cell for '+source.name)
      const due=a.warning.due
      return delta(()=>{while(tick<due){g.worldTick=++tick;advanceMine(g,a,STEP)}})
    }
    const open=warning(null),matching=warning(source.style)
    const expected=Math.round(Math.min(99,source.level)*.23)
    check(source.name+' Silver damage',[open,matching],[expected,Math.max(1,Math.round(expected*.6))])
    rows.push({case:'Silver',monster:source.name,level:source.level,style:source.style,move:source.card.action,open,matching})
  }
  section('Direct boss hit')
  const {fightBoss}=await import('./bosses.js')
  const titan=g.rivals.find(a=>a.name==='Faultline Titan')
  invalid(titan,'Faultline Titan unavailable')
  Object.assign(h,{x:titan.x+3,z:titan.z})
  const fault=ward=>{
    protect(ward)
    const a={...titan,cd:0,sequence:0,warning:null}
    fightBoss(g,a,STEP)
    invalid(a.warning?.name==='Fault line','Titan did not start Fault line')
    return delta(()=>{for(let n=0;a.warning&&n<8;n++)fightBoss(g,a,STEP)})
  }
  const direct=[fault(null),fault('melee'),fault('magic')]
  check('Titan open / Blade / Arcane',direct,[14,8,14])
  rows.push({case:'Faultline Titan',open:direct[0],blade:direct[1],arcane:direct[2]})
  section('Environmental floor damage')
  const {tickVaultSites}=await import('./ashen-hall/site-events.js')
  const beam=(ward,dodge)=>{
    protect(ward)
    Object.assign(h,{x:8122.5,z:-217.5})
    const r={key:'qa',monsters:[],used:new Set(),activations:new Map(),tick:0}
    tickVaultSites(r,[g])
    invalid(r.hazards.has('Eclipse beam'),'No floor warning')
    if(dodge)h.z-=3
    return delta(()=>{for(r.tick=1;r.tick<=4;r.tick++)tickVaultSites(r,[g])})
  }
  const floor=[beam(null,false),beam('magic',false),beam('magic',true)]
  check('Eclipse beam open / Arcane / clear',floor,[8,8,0])
  rows.push({case:'Vault beam',open:floor[0],arcane:floor[1],clear:floor[2]})
  delete h.gridOverlay
  section('Permafrost movement')
  protect(null)
  Object.assign(h,at,{root:0,immunity:0})
  const {mineWalkable}=await import('./mines.js')
  const {meleeContact}=await import('./combat-grid.js')
  const dest=[[1,0],[-1,0],[0,1],[0,-1]].map(([x,z])=>({x:h.x+x,z:h.z+z}))
    .find(p=>mineWalkable(p.x,p.z)&&meleeContact(h,p)&&!g.rivals.some(a=>a.hp>0&&a.x===p.x&&a.z===p.z))
  invalid(dest,'No movement control tile')
  const caster=actor('frost','Caster',at.x+1,at.z,99)
  const freeze=()=>g.resolveStrike({a:caster,b:h,style:'magic',spell:SPELLS.permafrost,rolled:1})
  const move=()=>{
    g.worldTick=++tick
    g.tickActor(h,STEP)
    g.step(h,dest,1,STEP,true,null,1)
  }
  move()
  invalid(h.x===dest.x&&h.z===dest.z,'Unfrozen control cannot step')
  Object.assign(h,at)
  freeze()
  const rooted=ticks(h.root),immune=ticks(h.immunity)
  let firstMove=null
  for(let i=1;i<=47;i++){
    move()
    if(i===12||i===40)freeze()
    if(firstMove===null&&(h.x!==at.x||h.z!==at.z))firstMove=i
    if(i===40)check('Recast during immunity',ticks(h.root),0)
    if(i===46)check('Last immune tick',ticks(h.immunity),1)
  }
  check('Permafrost wind-up, first movement and immunity expiry',[SPELLS.permafrost.castTicks,firstMove,ticks(h.immunity)],[2,33,0])
  freeze()
  check('Freeze after immunity',ticks(h.root),33)
  rows.push({case:'Permafrost',initialRootCounter:rooted,initialImmunityCounter:immune,firstMove,
    blockedMoves:firstMove===null?null:firstMove-1,windUp:SPELLS.permafrost.castTicks,postFreezeImmuneTicks:immune-rooted})
  limits.push('Permafrost uses a controlled contact, a legal movement control and repeated movement. A full player pursuit and every shortcut remain outside this check.')
  check('Allocation integrity',validBuild(g),true)
}
