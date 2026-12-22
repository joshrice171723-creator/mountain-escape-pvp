import {combatDistance,shotClear,applyRoot} from './combat-grid.js'
import {gridSweep} from './navigation.js'
import {monsterMeleeType} from './creature-armor.js'
import fixtures from './dungeon-fixtures.js'

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const circle=(a,r)=>({x:a.x,z:a.z,r})
const inside=(cells,h)=>cells.some(c=>distance(c,h)<=c.r)
const stopped=a=>a.root>0||a.silence>0||a.stun>0||a.interrupted
const notify=(players,text)=>players.forEach(g=>g.log(text))
const warn=(a,circles,ticks,kind)=>{a.warning={duration:ticks*.6,remaining:ticks*.6,kind,circles}}
const active=(r,name,age)=>(r.activations.get(name)??-Infinity)>r.tick-age

// Encounter damage uses a fixed level reference. The normal hit resolver handles
// current prayer, shielding, equipment effects, death attribution and immunity.
export function impact(g,a,percent,style=a.style??'magic'){
  const h=g.hero
  if(h.hp<=0||h.immortal)return
  const type=style==='melee'?monsterMeleeType(a,true):style
  const armor=Math.max(0,h.resistances?.[type]??h.defence??0)
  const reference=Math.min(99,Math.max(10,a.level||1))
  const rolled=Math.max(1,Math.round(reference*percent/100/(1+armor/160)))
  g.resolveStrike({a,b:h,style,rolled,secondary:true})
}
export function footprint(a,target,type,length){
  if(type==='pool')return [circle(target,2)]
  if(type==='pulse')return [circle(a,length)]
  if(type==='swing')return [circle(target,.82)]
  if(type==='guard'||type==='mend'||type==='call')return [circle(a,1.5)]
  const angle=Math.atan2(target.z-a.z,target.x-a.x),cells=[]
  const fan=type==='fan',width=type==='strip'||type==='double'?1.55:.72
  if(fan&&length>16){
    // A full-room breath uses widening bands. Avoid sending thousands of
    // overlapping circles in every private realm snapshot.
    for(let depth=1;depth<=length;depth+=Math.max(1,Math.floor(depth*.25))){
      const r=Math.max(1,depth*.24)
      for(let i=-2;i<=2;i++){
        const heading=angle+i*.24,p={x:a.x+Math.cos(heading)*depth,z:a.z+Math.sin(heading)*depth,r}
        if(shotClear(a,p))cells.push(p)
      }
    }
    return cells
  }
  const segments=fan?Math.max(2,Math.ceil(length/2)):0
  for(let j=-segments;j<=segments;j++){
    const heading=angle+(segments?j/segments*35*Math.PI/180:0)
    for(let i=1;i<=length;i++){
      const p={x:a.x+Math.cos(heading)*i,z:a.z+Math.sin(heading)*i,r:fan?1.05:width}
      if(!shotClear(a,p))break
      cells.push(p)
    }
  }
  return cells
}
function shape(a,h,type){
  const boss=a.kind==='Boss'||a.kind==='Mini-boss'
  const length=({'M1 Rimehorn':20,'M2 Pale Wyrm':20,'Choir Matriarch':54,
    'The Last Juror':52,'Ash jackals':6,'Vault guards':a.alarmGuard?5:6,
    'Oath mages':9,'Seal thieves':10})[a.name]??
    ({double:12,bolt:a.card.attack,dash:8,strip:boss?16:8,fan:boss?12:4})[type]??1
  return footprint(a,h,type,length)
}
function summon(run,a,label,where){
  const template=run.d.spawns.find(s=>s.label===label)
  if(!template)return
  for(const dx of [-3,3]){
    const add=run.spawn({...template,floor:a.floor,x:where.x+dx,z:where.z,
      link:a.id+'-wave',card:{...template.card,motion:null}})
    add.foe=a.foe
  }
}
function phase(run,a,players){
  const fraction=a.hp/a.maxHp,p=a.phase??={}
  if(a.name==='Choir Matriarch'||a.name==='The Last Juror'){
    p.cover??=run.d.cover.filter(b=>b.floor===a.floor&&['Ice rib','Pillar'].includes(b.kind))
    p.broken??=new Set()
  }
  if(a.name==='M1 Coalmaw'){
    if(a.exposed>0)a.exposed--
  }
  if(a.name==='Choir Matriarch'&&fraction<=.3){
    if(!p.link&&run.tick>=(p.linkReady??0)){
      const [first,second]=players.map(g=>g.hero).sort((x,y)=>distance(a,x)-distance(a,y))
      p.link={first,second:second??circle(first,0),due:run.tick+6}
      notify(players,'Choir link! Separate by eight tiles in six ticks.')
    }
    if(p.link&&run.tick>=p.link.due){
      const {first,second}=p.link
      if(distance(first,second)<8){
        applyRoot(first,1.8)
        if(second.id)applyRoot(second,1.8)
      }
      p.link=null
      p.linkReady=run.tick+12
    }
  }
  const crown=a.name==='Crown of Cinders'
  if(!(crown&&fraction<=.25||a.name==='The Last Juror'&&fraction<=.4))return
  const period=crown?20:24
  const name=()=>((p.turn??0)%2?'East':'West')+(crown?' valve':' bell')
  if(!p.due){
    p.due=run.tick+period
    p.turn=p.losses=0
    notify(players,name()+' next. You have '+period+' ticks.')
    if(crown){
      const valve=run.d.gates.find(b=>b.floor===a.floor&&b.name==='East valve')
      summon(run,a,'Rune drakes',valve??a.home)
    }
  }
  if(run.tick>=p.due){
    const last=run.activations.get(name())??-Infinity
    const wrongBell=p.turn%2?'West bell':'East bell'
    const repeated=!crown&&(run.activations.get(wrongBell)??-Infinity)>p.due-period
    if(last<=p.due-period||repeated){
      p.losses++
      if(!crown){
        const bell=run.d.gates.find(b=>b.name===(repeated?wrongBell:name()))??a.home
        const intact=p.cover.filter((b,i)=>!p.broken.has(i)).sort((b,c)=>distance(bell,b)-distance(bell,c))
        if(intact.length)p.broken.add(p.cover.indexOf(intact[0]))
      }
      notify(players,crown?'Lava floods quadrant '+p.losses+'.':'A pillar breaks. The tide rises.')
      if(crown&&p.losses>=4)for(const g of players){
        if(g.hero.immortal||g.hero.hp<=0)continue
        g.hero.hp=0
        g.die(g.hero,a)
      }
    }
    p.turn++
    p.due+=period
    p.flood=run.tick+9
    notify(players,name()+' next. You have '+period+' ticks.')
  }
  for(const g of players){
    const h=g.hero,index=Number(h.x>=a.home.x)+2*Number(h.z>=a.home.z)
    const [w,d]=a.arena??[112,94]
    const margin=Math.min(w/2-Math.abs(h.x-a.home.x),d/2-Math.abs(h.z-a.home.z))
    if(margin>=0&&run.tick%3===0&&(crown?index<p.losses:p.flood>run.tick&&margin<6))impact(g,a,12)
  }
}
// Intact ribs and pillars cast a shadow for the room attack. The run overlay
// removes broken cover from later movement, ordinary shots and boss waves.
function shelter(a,h){
  const p=a.phase,dx=h.x-a.x,dz=h.z-a.z,len=dx*dx+dz*dz
  if(!len||!p?.cover)return -1
  return p.cover.findIndex((b,i)=>{
    if(p.broken.has(i))return false
    const t=((b.x-a.x)*dx+(b.z-a.z)*dz)/len
    return t>0&&t<1&&Math.hypot(a.x+dx*t-b.x,a.z+dz*t-b.z)<=2
  })
}
function shieldRaised(h){
  return h.shieldTime>0&&!h.inactive?.includes('shield')&&h.shieldSource===h.equipped?.shield
}
function resolve(run,a,g,players,group,s,call,dt){
  const {type,cells}=s
  const target=g.hero
  if(type==='call'){call();return}
  if(type==='guard'){
    a.guarding={style:a.lastOffense??target.style,yaw:a.yaw,until:run.tick+3}
    if(a.name==='M2 Silent Judge')notify(players,'Mirror law · switch from '+a.guarding.style+' for three ticks.')
    return
  }
  if(type==='bolt'&&a.name==='M2 Brass Widow'&&!shotClear(a,s.target,a.card.attack))return
  if(type==='mend'){
    const ally=s.ally
    if(ally?.hp>0&&shotClear(a,ally,7)){
      ally.hp=Math.min(ally.maxHp,ally.hp+Math.ceil(ally.maxHp*(a.card.healer?.1:.08)))
      if(a.card.healer)a.healed=true
    }
    return
  }
  if(type==='horn'){
    const posts=run.d.spawns.find(p=>p.floor===a.floor&&p.label==='Bolt crews')
    summon(run,a,'Bolt crews',posts??a.home)
    return
  }
  if(a.name==='M2 Pale Wyrm'){
    const anchor=run.d.gates.find(p=>p.name==='East anchor')
    if(anchor&&cells.some(c=>distance(c,anchor)<=c.r+1)){
      run.used.add(anchor.name)
      notify(players,'The breath melts the east chain.')
    }
  }
  if(type==='dash'){
    const next=cells[s.step++]
    if(!next)return
    const x=a.x+Math.sign(Math.round(next.x-a.x)),z=a.z+Math.sign(Math.round(next.z-a.z))
    if(a.name==='M1 Coalmaw'&&run.used.has('Cooling well')&&!s.cracked){
      // The distant well feeds the western channel of Coalmaw's chamber.
      if(Math.abs(next.x-(a.home.x-4))<=1.5){
        s.cracked=true
        a.exposed=8
        notify(players,'The shell cracks for eight ticks.')
      }
    }
    if(a.name==='M1 Rimehorn'){
      const anchor=run.d.gates.find(p=>p.name==='West anchor')
      if(anchor&&distance(next,anchor)<2.5){
        run.used.add(anchor.name)
        s.stun=5
        applyRoot(a,3)
        notify(players,'The west anchor breaks. Rimehorn is stunned.')
        return
      }
    }
    if(!gridSweep(a,a.x,a.z,x,z)){
      if(a.name==='M1 Rimehorn'){s.stun=5;applyRoot(a,3)}
      return
    }
    if(a.x!==x||a.z!==z)g.step(a,{x,z},1,dt,true,null,1)
    s.continue=s.step<cells.length
  }
  if(type==='pool')s.continue=++s.step<3
  const consumed=new Set()
  for(const peer of players){
    const h=peer.hero
    if(h.hp<=0||s.hit.has(h.id))continue
    if(a.phase?.cover){
      const [w,d]=a.arena??[112,94]
      if(Math.abs(h.x-a.home.x)>w/2||Math.abs(h.z-a.home.z)>d/2)continue
      if(type==='fan'&&Math.cos(Math.atan2(h.x-a.x,h.z-a.z)-a.yaw)<Math.cos(35*Math.PI/180))continue
      const i=shelter(a,h)
      if(i>=0){if(type==='fan')consumed.add(i);continue}
    }else{
      if(type==='dash'?combatDistance(a,h)>1:!inside(cells,h))continue
      if(!shotClear(a,h)||type==='swing'&&combatDistance(a,h)>1)continue
    }
    if(a.name==='M4 Ash Regent'&&active(run,'Quench lever',14))continue
    if(a.name==='Marshal Venn'&&type==='double'){
      const raised=shieldRaised(h)
      if(raised&&Math.cos(Math.atan2(a.x-h.x,a.z-h.z)-h.yaw)>.5)continue
      peer.log(raised?'Turn toward Venn.':s.raised.has(h.id)?'Shield expired or lowered.':'Shield down.')
    }
    s.hit.add(h.id)
    impact(peer,a,s.damage)
    if(a.card.action==='Undertow'&&h.hp>0){
      const patrol=group.find(b=>b.card.motion&&b.hp>0&&b.encounterId===a.encounterId)
      if(patrol)peer.step(h,patrol,1,dt,true,null,Math.min(2,combatDistance(h,patrol)))
    }
    if(a.name==='M2 Brass Widow'&&h===s.target&&applyRoot(h,2.4))a.web=h
  }
  for(const i of consumed)a.phase.broken.add(i)
}
function start(run,a,g,players,group,type,ticks,damage,repeat=false){
  let target=g.hero
  if(a.name==='M1 Cantor Iri'||type==='bolt'||a.name==='M2 Brass Widow'){
    const visible=players.map(g=>g.hero).filter(h=>shotClear(a,h,a.card.attack)).sort((h,k)=>distance(a,h)-distance(a,k))
    target=(a.name==='M1 Cantor Iri'?visible.at(-1):visible[0])??target
  }
  let ally
  if(type==='mend'){
    ally=group.filter(b=>b.hp>0&&!b.vaultGuardian&&b.hp<b.maxHp*(a.card.healer?.5:1)&&shotClear(a,b,7))
      .sort((b,c)=>b.hp/b.maxHp-c.hp/c.maxHp)[0]
    if(!ally)return
  }
  if(a.name==='Marshal Venn'&&type==='double')notify(players,'Turn your active shield toward Venn to block the barrage.')
  if(a.name==='M1 Coalmaw'&&run.used.has('Cooling well'))notify(players,'Bait the rush through the wet lane four tiles west of the den.')
  if(a.name==='M3 Glass Herald'){
    const p=a.phase??={}
    p.east=!p.east
    target={x:a.x+(p.east?16:-16),z:a.z}
    notify(players,p.east?'Avalanche east. Move west.':'Avalanche west. Move east.')
  }
  if(a.name==='M4 Ash Regent'){
    const p=a.phase??={}
    const prev=p.lane
    p.lane={x:a.x-(target.x-a.x),z:a.z-(target.z-a.z)}
    if(prev)target=prev
  }
  const cells=type==='horn'?[circle(a,2)]:shape(a,target,type)
  a.ability={type,damage,due:run.tick+ticks,cells,step:0,hit:new Set(),ally,repeat,target,low:a.hp<a.maxHp*.5}
  if(a.name==='Marshal Venn'&&type==='double')
    a.ability.raised=new Set(players.filter(p=>shieldRaised(p.hero)).map(p=>p.hero.id))
  a.encounterHold=true
  a.yaw=Math.atan2(target.x-a.x,target.z-a.z)
  if(type==='guard'&&a.name!=='M2 Silent Judge')a.guarding={style:target.style,yaw:a.yaw,until:run.tick+ticks}
  warn(a,cells,ticks,type)
  if(a.kind!=='Pack'||['mend','call'].includes(type))
    notify(players,a.name+' · '+(type==='horn'?'Interrupt the horn':type==='mend'?'Interrupt the heal':a.card.action)+' · '+ticks+' ticks')
}
const specialKinds=new Set(['Boss','Mini-boss','Guardian','Elite','Hybrid'])
export function tickTechnique(run,a,g,players,group,dt,call){
  // Keep the pack identity for links and loot. Enable the wardens' guard card.
  const warden=run.d.index===4&&a.kind==='Pack'&&a.name==='Iron wardens'
  if(!warden&&!specialKinds.has(a.kind)&&a.style!=='hybrid')return
  const c=a.card
  if(!c.clock)return
  phase(run,a,players)
  if(g.run!==run||!a.foe||a.hp<=0)return
  if(a.guarding?.until<=run.tick)a.guarding=null
  const [ticks,cycle,recovery,damage]=c.clock
  const s=a.ability
  if(s){
    if(!a.warning||g.run!==run||a.hp<=0){a.ability=null;return}
    a.encounterHold=true
    if(a.name==='M2 Captain Vey'&&s.type==='double'&&s.repeat&&run.used.has('Shield cart')){
      a.warning=a.ability=null
      a.recovery=run.tick+recovery
      notify(players,'The cart cable snaps. Rear shot cancelled.')
      return
    }
    if(stopped(a)&&['call','horn','mend','dash'].includes(s.type)){
      a.warning=a.ability=null
      return
    }
    if(s.raised)for(const peer of players)if(shieldRaised(peer.hero))s.raised.add(peer.hero.id)
    a.warning.remaining=Math.max(0,(s.due-run.tick)*.6)
    if(run.tick<s.due){
      if(run.d.index!==7&&s.due-run.tick===1&&['fan','strip','double','dash','bolt'].includes(s.type)){
        a.yaw=Math.atan2(s.target.x-a.x,s.target.z-a.z)
        a.warning.circles=s.cells=shape(a,s.target,s.type)
      }
      return
    }
    s.continue=false
    resolve(run,a,g,players,group,s,call,dt)
    if(s.continue||g.run!==run||a.hp<=0)return
    a.warning=a.ability=null
    a.recovery=run.tick+Math.max(recovery,s.stun?s.stun+1:0)
    const rearDisabled=a.name==='M2 Captain Vey'&&run.used.has('Shield cart')||
      a.name==='Marshal Venn'&&run.used.has('Cart brake')
    if(s.type==='double'&&!s.repeat&&!rearDisabled)start(run,a,g,players,group,'double',4,damage,true)
    else if(s.type==='double'&&a.name==='Marshal Venn'&&a.hp<a.maxHp*.5&&!a.phase.horn){
      if(!a.phase.chained){
        a.phase.chained=true
        start(run,a,g,players,group,'double',4,damage)
      }else{
        a.phase.horn=true
        start(run,a,g,players,group,'horn',4,0,true)
      }
    }
    else if(s.type==='mend'&&a.name==='M3 Red Bishop'&&s.low&&!s.repeat)
      start(run,a,g,players,group,'mend',4,0,true)
    return
  }
  if(a.recovery>run.tick){a.encounterHold=true;return}
  // The first pen signals during its half-health escape, once per pull.
  if(a.encounterId==='M12O-1-G2')return
  if(a.engaged<4||run.tick<a.nextSpecial||stopped(a)||!shotClear(a,g.hero))return
  if(group.some(b=>b!==a&&b.link===a.link&&run.tick-b.lastSpecial<4))return
  const heal=c.healer&&!a.healed&&group.some(b=>b.hp>0&&b.hp<b.maxHp*.5&&!b.vaultGuardian&&shotClear(a,b,7))
  if(!heal&&c.type==='bolt'&&combatDistance(a,g.hero)>c.attack)return
  start(run,a,g,players,group,heal?'mend':c.type,heal?3:ticks,damage)
  a.nextSpecial=run.tick+cycle
  a.lastSpecial=run.tick
}
export function tickHazards(run,floor,players,group){
  const map=fixtures.find(p=>p.index===run.d.index&&p.floor===floor)
  if(!map?.traps.length||!group.length)return
  const traps=run.traps??=new Map()
  for(const [x,z,name] of map.traps){
    const key=x+','+z,trap=traps.get(key),center={x,z}
    if(trap?.due>run.tick){
      if(trap.actor.warning?.circles===trap.cells)trap.actor.warning.remaining=(trap.due-run.tick)*.6
      continue
    }
    if(trap?.ready>run.tick)continue
    if(trap?.due){
      if(trap.actor.warning?.circles===trap.cells)trap.actor.warning=null
      if(trap.actor.hp>0)for(const g of players)
        if(inside(trap.cells,g.hero)&&shotClear(center,g.hero))impact(g,trap.actor,15)
      traps.set(key,{ready:run.tick+16})
      continue
    }
    const entrant=players.find(g=>distance(center,g.hero)<=3)
    if(!entrant||run.d.gates.some(p=>distance(center,p)<3))continue
    const actor=group.find(a=>!a.foe&&!a.warning&&!a.vaultGuardian)
    if(!actor)continue
    const type=/spike|fissure|volley|jet|surge|avalanche|flare/i.test(name)?'strip':
      /arrow/i.test(name)?'bolt':/fan/i.test(name)?'fan':'pool'
    const cells=type==='pool'?[circle(center,/Icefall/.test(name)?7:3)]:footprint(center,entrant.hero,type,8)
    traps.set(key,{due:run.tick+4,cells,actor})
    warn(actor,cells,4,'trap')
    notify(players,name+' in four ticks.')
  }
}
