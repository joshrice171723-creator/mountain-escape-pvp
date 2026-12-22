// current source. In-memory arithmetic only. No simulation, game instance, I/O or random trials.
import assert from 'node:assert/strict'
import {ITEMS, SPELLS, SKILLS, Game, actor} from '../../v2/game.js'
import {pvpImpact} from '../../v2/pvp-impact.js'
import {combatStats} from '../../v2/combat.js'
import {recoveryTicks, STEP} from '../../v2/gameplay-clock.js'
import {prayerFactor, prayers} from '../../v2/prayers.js'
import {meanHit} from '../../v2/hit-calculation.js'
import {MASTERIES, masteryEligible, masteryScale} from '../../v2/mastery.js'
import {acceptLoadout} from '../../v2/mastery-passives.js'
import {combatLevel, earnedPoints, killXP, maxHealth, pvpDeath, validBuild, xpForLevel, MAX_XP} from '../../v2/progression.js'
import {zoneLevel} from '../../v2/pvp-zones.js'

const bands=[100,75,60,50,40,30,20]
const tiers=[[20,5],[30,6],[40,3],[50,7],[60,8],[70,9],[80,10],[90,11],[99,12]]
const skills=Object.keys(SKILLS)
const all=n=>Object.fromEntries(skills.map(k=>[k,n]))
const sum=a=>a.reduce((s,v)=>s+v,0)
const round=x=>Number(x.toFixed(8))
const percent=x=>round(x*100)
const near=(a,b)=>assert(Math.abs(a-b)<1e-9, a+' versus '+b)
const table=(id,title,description,columns,...notes)=>({
  id:'pvp-'+id,title,description,status:'Calculated',columns,rows:[],notes,problems:[]
})

function profile(trained,allocation={},xp){
  const allocations=Object.entries(allocation).flatMap(([k,n])=>Array(n).fill(k))
  xp??=xpForLevel(allocations.length||1)
  const g={
    xp,allocations,points:earnedPoints(xp)-allocations.length,
    levels:Object.fromEntries(skills.map(k=>[k,trained[k]+(allocation[k]||0)])),
    skillXP:Object.fromEntries(skills.map(k=>[k,12*xpForLevel(trained[k])]))
  }
  assert(g.points>=0&&validBuild(g))
  return g
}

// Only stat preparation methods are used. No Game constructor, timers, saves or commands.
function fighter(trained,equipped,stance,blessing=null,allocation={},masteryLoadout=[],spell=null){
  const g=Object.assign(Object.create(Game.prototype),profile(trained,allocation),{masteryLoadout,spell})
  const hp=maxHealth(g.levels.hitpoints)
  g.hero=Object.assign(actor('math','Preview',0,-100,hp),{
    player:true,equipped,stance,blessing,autocast:!!spell
  })
  for(const [slot,id] of Object.entries(equipped)){
    assert(ITEMS[id]&&g.meetsRequirement(id),id+' outside level gates')
    assert(ITEMS[id].slot===slot||slot==='shield'&&ITEMS[id].offhand,id+' wrong slot')
  }
  if(equipped.shield){
    const w=ITEMS[equipped.weapon]
    assert(!w?.twoHanded&&(!ITEMS[equipped.shield].offhand||w?.style==='melee'))
  }
  assert(!blessing||prayers.some(p=>p.id===blessing&&p.level<=g.levels.prayer))
  assert(!spell||SPELLS[spell].level<=g.levels.magic&&!SPELLS[spell].members)
  assert(acceptLoadout(g,masteryLoadout))
  g.stats()
  assert(!g.hero.inactive&&g.hero.level===combatLevel(trained)&&g.hero.maxHp===hp)
  return g
}
function plate(t,shield=false){
  return {armor:'plate'+t,legs:'legs'+t,helm:'fullHelm'+t,boots:'boots'+t,gloves:'gloves'+t,
    ...(shield?{shield:'shield'+t}:{})}
}
const stats=(g,b,s=null)=>combatStats(g,ITEMS,SPELLS,b,g.hero,false,s)
const hpAt=(max,p)=>Math.ceil(max*p/100)

// Game.fight and resolveStrike. The uniform integer zero counts as one ONLY on a successful roll.
// All contacts use plain gear with no crit, set, poison, aid, shield action or temporary effects.
function burst(g,b,ward,charges,early=false){
  const w=ITEMS[g.hero.equipped.weapon], spec=charges?w.special:null
  assert(!charges||spec&&charges*spec.cost<=100)
  assert(!early||spec.instant)
  assert(charges<=1||spec.instant)
  const statsAtRelease=stats(g,b,spec)
  const {accuracy,maxHit,rawSpeed,type,set,attackRoll,defenceRoll}=statsAtRelease
  assert(!set&&g.hero.style==='melee')
  const p=Math.min(1,accuracy+(spec?.aim||0))
  const limit=Math.max(1,Math.floor(maxHit*(spec?.damage??1)+1e-9))
  const guard=prayerFactor(b.blessing,'melee','Defensive')
  const rolls=spec?.instant?charges+Number(!early):spec?.hits??1
  const pmf=[1-p]
  for(let i=0;i<=limit;i++){
    const dealt=Math.max(1,Math.round(Math.max(1,i)*guard))
    pmf[dealt]=(pmf[dealt]||0)+p/(limit+1)
  }
  let prob=[1]
  for(let k=0;k<rolls;k++){
    const next=Array(prob.length+pmf.length-1).fill(0)
    for(const [i,x] of prob.entries())for(const [j,y] of pmf.entries())next[i+j]+=x*y
    prob=next
  }
  // Defensive blessing applies per strike, then the release shares one pressure curve and ward.
  const capped=[]
  for(const [raw,weight] of prob.entries()){
    const hit=pvpImpact(raw,ward,{raw:0,simultaneous:rolls>1,targetId:b.id},b.id)
    capped[hit]=(capped[hit]||0)+weight
  }
  prob=Array.from(capped,x=>x||0)
  near(sum(prob),1)
  const expected=sum(prob.map((x,i)=>x*i))
  if(!ward&&guard===1&&rolls*limit<=(rolls>1?55:40))near(expected,rolls*p*meanHit(limit))
  const tail=Array(prob.length+1).fill(0)
  for(let i=prob.length-1;i>=0;i--)tail[i]=tail[i+1]+prob[i]
  return {
    prob,ko:hp=>tail[hp]??0,p,rolls,limit,expected,max:prob.length-1,
    guardType:spec?.guardType??type,attackRoll,defenceRoll,
    energy:charges*(spec?.cost||0),
    recovery:early?null:recoveryTicks(rawSpeed,spec?.recovery)
  }
}
function food(n){
  const main=n<30?'roastMeat1':n<50?'roastMeat2':n<70?'roastMeat3':n<90?'roastMeat4':'roastMeat5'
  const quick=n<30?'grilledFish1':n<50?'grilledFish2':n<70?'grilledFish3':n<90?'grilledFish4':'grilledFish5'
  assert(!ITEMS[main].quick&&ITEMS[quick].quick)
  return {main,quick,heal:ITEMS[main].stats.Healing,extra:ITEMS[quick].stats.Healing}
}
const openingNote='Percentages use independent hit rolls, including misses. The target stays in legal contact. No return attacks, healing ticks, poison, critical hits or special shield actions.'
const gearNote='Both players train all seven skills to the listed level with no PvP investment. The attacker wears matching plate, full helm, legs, boots and gloves. They use aggressive stance and the best unlocked Edge. The defender uses balanced stance.'
const wardNote='Pressure scales above 40 damage for one hit or 55 for simultaneous hits. Blade reduces the result by 40% before rounding. Each Bastion rank uses its own factor. Protection must be charged at contact. Gear lists use game item IDs.'

function finishes(){
  const finish=table('finishers','Knockout chances at contact',
    'Compare ordinary attacks, dagger specials, Faultline and two-handed finishers at seven health bands. All chances are conditional on one legal contact.',
    ['Level','Attack prayer','Weapon','Off hand','Move','Target kit','Target gear','Protection','HP %','HP before','Defence type','Attack roll','Defence roll','Hit % per roll','Rolls','Raw cap per roll','Burst cap','Mean uncapped','Energy cost','Recovery ticks','Meal','Quick bite','Meal HP','Combo HP','KO % no food','KO % late meal','KO % early meal','KO % early combo'],
    gearNote,wardNote,openingNote,
    'Starting HP rounds up. Late means food is available but resolves after the entire attack. Its KO chance equals no food. Early means the input resolves before contact, on a clear meal timer. Both food columns show health after the meal, capped at maximum.',
    'A standard meal can precede a quick bite on the same tick. Eating delays retaliation. If spare portions remain, each food column also gives the chance of dying with food left under that timing.',
    'Faultline gets a free ordinary swing only when ready. During recovery, paid blows leave the prior cooldown intact. A blank recovery denotes that case. See the pressure table for two separate contacts.',
    'These calculations use game.js fight, resolveStrike, eat and tickActor with combat.js, specials.js, prayers.js and hit-calculation.js. No outcomes from live play.')
  const pressure=table('pressure','Pressure before a weapon switch',
    'Chance of a knockout across two contacts. The opponent can eat between attacks if they survive the opener.',
    ['Level','Target kit','Protection','Opener','Finisher','Gap ticks','Gap seconds','Energy budget','Opener KO %','HP %','HP before','KO % no meal','KO % meal between','KO % combo between','KO % combo before opener','KO % Blade switched on between','Max both','Last recovery ticks','Meal','Quick bite'],
    gearNote,openingNote,wardNote,
    'The dagger opener uses one hand. The maul follow-up arrives one tick later on the same target with no stun or attacker meal delay. It spends two charges and retains the dagger recovery. Other attacks wait for readiness.',
    'The budget covers both attacks if needed. The opener can already kill. All totals include those deaths. One standard meal or a standard plus quick bite is allowed. A surviving defender at full health cannot eat.',
    'The Blade switch column assumes no food and the same blessing. The defender activates Blade between attacks if needed. No defender action may split rolls within a contact. No passive healing or level change between releases.')
  for(const [n,t] of tiers){
    const trained=all(n), edge=n>=47?'edge3':'edge2'
    const d='dagger'+t, sword='greatSword'+t, maul='faultMaul'
    const armed=(weapon,dual=false)=>fighter(trained,{...plate(t),weapon,...(dual?{shield:d}:{})},'aggressive',edge)
    const knife=armed(d),dual=armed(d,true),heavy=armed(sword),hammer=n>=80?armed(maul):null
    const moves=[[knife,0],[knife,1],[dual,0],[dual,1],[heavy,0],[heavy,1]]
    if(hammer)moves.push([hammer,0],[hammer,1],[hammer,2],[hammer,1,true],[hammer,2,true])
    const kit=n<30?1:n<50?2:n<70?3:n<90?4:n<99?5:6
    const targets=[['Bare',{}],['Robes',{armor:'craftedRobe'+kit}],['Leather',{armor:'craftedHide'+kit}],['Plate',plate(t)],['Plate and kite',plate(t,true)]]
    const bastion=n>=58?'bastion3':n>=27?'bastion2':'bastion1'
    const prayers=[[false,null],[false,bastion]]
    if(n>=43)prayers.push([true,null],[true,bastion])
    const {main,quick,heal,extra}=food(n)
    for(const [label,gear] of targets)for(const [ward,blessing] of prayers){
      const b=fighter(trained,gear,'balanced',blessing).hero
      const protection=[ward?'Blade':'',blessing].filter(Boolean).join(' + ')||'None'
      for(const [a,c,early] of moves){
        const w=ITEMS[a.hero.equipped.weapon],z=burst(a,b,ward,c,early)
        const move=!c?'Ordinary':w.special.instant?(early?'Follow-up ':'Ready ')+c+' paid':w.special.name
        for(const band of bands){
          const hp=hpAt(b.maxHp,band),after=Math.min(hp+heal,b.maxHp),both=Math.min(after+extra,b.maxHp)
          const ko=percent(z.ko(hp)),meal=percent(z.ko(after)),combo=percent(z.ko(both))
          assert(ko>=meal&&meal>=combo&&ko<=100&&combo>=0)
          if(hp>z.max)assert.equal(ko,0)
          finish.rows.push([n,edge,w.name,a.hero.equipped.shield||'None',move,label,Object.values(gear).join(', ')||'None',protection,
            band,hp,z.guardType,z.attackRoll,z.defenceRoll,percent(z.p),z.rolls,z.limit,z.max,round(z.expected),z.energy,z.recovery,
            main,quick,after,both,ko,ko,meal,combo])
        }
      }
      if(!hammer)continue
      for(const [first,c1,second,c2,gap] of [
        [knife,0,hammer,2,1],[knife,0,hammer,2],[knife,0,heavy,1],[knife,0,knife,1],
        [knife,1,knife,1],[knife,1,heavy,1],[hammer,0,hammer,2,1],[hammer,0,hammer,0]
      ]){
        const start=burst(first,b,ward,c1),end=burst(second,b,ward,c2,!!gap)
        const switched=ward?end:burst(second,b,true,c2,!!gap)
        const delay=gap??start.recovery
        assert(start.energy+end.energy<=100)
        const sequence=(hp,healBetween=0,final=end)=>sum(start.prob.map((p,i)=>
          p*(i>=hp?1:final.ko(Math.min(b.maxHp,hp-i+healBetween)))))
        const name=(a,c)=>ITEMS[a.hero.equipped.weapon].name+(c?' special ×'+c:' ordinary')
        for(const band of bands){
          const hp=hpAt(b.maxHp,band)
          const no=sequence(hp),meal=sequence(hp,heal),combo=sequence(hp,heal+extra)
          const before=sequence(Math.min(b.maxHp,hp+heal+extra))
          const switchOn=sequence(hp,0,switched)
          assert(no+1e-10>=meal&&meal+1e-10>=combo&&combo+1e-10>=start.ko(hp)&&switchOn<=no+1e-10)
          pressure.rows.push([n,label,protection,name(first,c1),name(second,c2),delay,round(delay*STEP),start.energy+end.energy,
            percent(start.ko(hp)),band,hp,percent(no),percent(meal),percent(combo),percent(before),percent(switchOn),
            start.max+end.max,end.recovery??(start.recovery-delay),main,quick])
        }
      }
    }
  }
  return [finish,pressure]
}


function energy(){
  const tab=table('special-energy','Special energy and recovery',
    'Available charges and wait times for each weapon and shield technique.',
    ['Item ID','Item','Move','Slot','Level','Cost','Starting energy','Charges available','Remaining after one','Seconds to afford one now','Seconds from one use to next','Seconds from one use to full','Weapon recovery ticks','Two charges at once'],
    'Game.tickActor restores 10 energy every 30 seconds, up to 100. Times assume a fresh recharge timer. A partial interval can reduce each positive wait by under 30 seconds.',
    'Charges are the energy budget, independent of attack speed, targets or shield expiry. Only Faultline spends two on one release. Weapon recovery excludes equipment modifiers, rapid stance and spell windup. A recovery follow-up preserves the previous timer.')
  for(const [id,it] of Object.entries(ITEMS)){
    const s=it.special||it.shieldSpecial
    if(!s)continue
    for(const start of [0,25,50,75,100]){
      const wait=cost=>Math.ceil(Math.max(0,cost)/10)*30
      const left=start>=s.cost?start-s.cost:null
      tab.rows.push([id,it.name,s.name,it.slot,it.requirement.level,s.cost,start,Math.floor(start/s.cost),left,
        wait(s.cost-start),left===null?null:wait(s.cost-left),left===null?null:wait(100-left),
        it.special?recoveryTicks(it.stats['Seconds per hit'],s.recovery):null,!!s.instant&&start>=2*s.cost])
    }
  }
  return tab
}

function masteries(){
  const tab=table('mastery','Mastery requirements and scaling',
    'Allocation thresholds include predecessor requirements. Each cut removes one required point but keeps total earned points unchanged.',
    ['ID','Name','Path','Slot','Predecessor','Listed minimum','Required allocation','Points','XP at unlock','Available','All one-point cuts blocked','Mana','Cooldown ticks','Cooldown seconds','Minimum scale','Scale ceiling','Max-scale allocation','Scale there','Rule'],
    'Availability combines the runtime implementation flag with the allocation gate. Scale is the internal masteryScale value, whose units depend on the effect. It does not measure actual damage or healing.',
    'The scale example adds points up to the depth cap for its one, two or three branches. It leaves spare points unallocated. No actions were cast. Equipment, target conditions, mutually exclusive variants and loadout limits still apply.')
  const catalog=new Map(MASTERIES.map(r=>[r.id,r]))
  const fmt=o=>Object.entries(o).map(([k,n])=>k+' '+n).join(', ')
  for(const r of MASTERIES){
    const need={},seen=new Set()
    for(let row=r;row;row=row.prior==='-'?null:catalog.get(row.prior)){
      assert(!seen.has(row.id)&& (row.prior==='-'||catalog.has(row.prior)))
      seen.add(row.id)
      for(const [key,n] of row.requirements)need[key]=Math.max(need[key]||0,n)
    }
    const n=sum(Object.values(need)),g=profile(all(99),need)
    const open=masteryEligible(g,r)
    const blocked=Object.keys(need).every(k=>!masteryEligible(profile(all(99),{...need,[k]:need[k]-1},g.xp),r))
    const peak={...need}
    const caps=[null,[99],[46,41],[26,21,16]][r.branch.length]
    r.requirements.forEach(([key],i)=>peak[key]=Math.max(peak[key],caps[i]))
    const maximum=masteryScale(profile(all(99),peak),r)
    if(!open||!blocked||Math.abs(maximum-r.ceiling)>1e-8||n!==r.total_pvp_required)
      tab.problems.push(r.id+' needs review of the allocation or scale against mastery-data.js')
    tab.rows.push([r.id,r.working_name,r.path,r.slot,r.prior,r.pvp_minima,fmt(need),n,g.xp,r.implemented&&open,blocked,
      r.cost,r.cooldownTicks,r.cooldown_s,round(masteryScale(g,r)),r.ceiling,fmt(peak),round(maximum),r.rule])
  }
  if(tab.problems.length)tab.status='Needs review'
  return tab
}
function progression(){
  const tab=table('progression','PvP investment and death penalties',
    'Exact level thresholds, constant-health kill counts, and death at each threshold with all points allocated to Hitpoints.',
    ['PvP level','XP threshold','Target max HP','Kills from zero','Kill XP at threshold','Trained HP','HP after investment','Combat level','Skull','Death XP lost','Points lost','HP after death','Retained ordinary items','Inventory gold lost %'],
    'The killer gains at most the pre-death maximum HP of the defeated player in XP. Kill counts assume identical targets and no deaths. The death example uses a separate level-99 character at exactly the listed XP threshold.',
    'A normal fresh profile starts with one point at zero XP. A voluntary reset can start with zero. Death rolls back allocations from the end. Trained levels persist.',
    'In the ordinary Wilderness, the three most expensive ordinary items survive without a skull, up to inventory size. A skull removes this protection. Modified instance items are protected separately. Gold refers to carried gold. These are rules, not loot recovery observations.')
  for(let n=1;n<=99;n++)for(const target of [10,50,80,99,150,198])for(const skull of [false,true]){
    const g=profile(all(99),{hitpoints:n}),xp=g.xp,hp=maxHealth(g.levels.hitpoints)
    const death=pvpDeath(g,hp,skull,g.skillXP)
    assert(validBuild(g)&&hp===99+n&&g.levels.hitpoints===hp-death.lostPoints)
    assert.equal(death.loss,Math.min(xp,(skull?20:5)*hp))
    tab.rows.push([n,xp,target,Math.ceil(xp/killXP(target)),Math.min(MAX_XP-xp,killXP(target)),99,hp,combatLevel(all(99)),
      skull,death.loss,death.lostPoints,g.levels.hitpoints,skull?0:3,100])
  }
  return tab
}
function builds(){
  const roster=table('builds','Specialist profiles and investment',
    'Sample legal stat and gear gates, grouped by intended role. Variants hold the same trained levels when comparing PvP investment.',
    ['Profile','Combat','Attack','Strength','Defence','HP','Ranged','Magic','Prayer','PvP allocation','Max HP','Style','Stance','Blessing','Gear','Spell','Equipped passives','Masteries available','Stab','Slash','Crush','Ranged defence','Magic defence'],
    'Skill columns are trained values. The profiles are arithmetic examples. They do not show training histories or prove that a particular XP distribution is economical to train.',
    'Skiller and runner illustrate exposure only. Travel, support actions, stamina, switching and escape require play evidence. Inactive prayers, equipment beyond level 99, temporary boosts and consumables are omitted.')
  const match=table('matchups','Specialist first attacks',
    'Conditional opening accuracy and damage against each profile. Each defender keeps their listed equipment and blessing.',
    ['Attacker','Defender','Attacker combat','Defender combat','Level gap','Shallowest eligible band','Attack type','Attack roll','Defence roll','Hit %','Max hit','Mean per attempt','Attack interval s','Mean damage per second','Target HP','Target HP % per attempt'],
    'Only the level-gap rule is evaluated. A blank band exceeds the maximum difference. Both players must be in an eligible Wilderness area, outside safety and free of other locks.',
    'Attacks assume legal contact and any required ammunition or runes. An unarmed character uses the baseline melee formula. No wards, temporary effects, movement, poison, active masteries or specials. Rates divide expected direct damage by ordinary attack interval. They exclude overkill limits, flight, control and healing.',
    'Tanks, hybrids and skillers can have different combat levels. These opening rolls cannot predict wins or prove a balance defect.')
  const list=[]
  const add=(name,v,weapon,gear={},blessing=null,allocation={},passives=[])=>{
    const [attack,strength,defence,hitpoints,ranged,magic,prayer]=v
    const trained={attack,strength,defence,hitpoints,ranged,magic,prayer}
    const style=ITEMS[weapon]?.style
    const spell=style==='magic'?'fire3':null
    const kit=weapon?{...gear,weapon}:gear
    const g=fighter(trained,kit,style==='magic'?'accurate':weapon?'aggressive':'defensive',blessing,allocation,passives,spell)
    const h=g.hero,r=h.resistances
    const count=MASTERIES.filter(row=>row.implemented&&masteryEligible(g,row)).length
    const investment=Object.entries(allocation).map(([k,n])=>k+' +'+n).join(', ')
    roster.rows.push([name,h.level,...v,investment||'None',h.maxHp,style||'Unarmed',h.stance,blessing||'None',
      Object.values(kit).join(', ')||'None',spell,passives.join(', ')||'None',count,r.stab,r.slash,r.crush,r.ranged,r.magic])
    list.push({name,g})
  }
  add('Defence 1 melee pure',[60,90,1,85,1,1,1],'sword8')
  add('Strength pure',[20,99,1,90,1,1,1],'greatSword5')
  add('Mauler',[80,95,1,90,1,1,47],'faultMaul',{},'edge3')
  add('Dagger specialist',[60,90,1,85,1,1,47],'dagger8',{shield:'dagger8'},'edge3')
  add('Two-handed finisher',[80,95,1,90,1,1,47],'greatSword10',{},'edge3')
  add('Ranged pure',[1,1,1,85,95,1,49],'shortBow11',{armor:'craftedHide0'},'flight3')
  add('Magic pure',[1,1,1,85,1,95,52],'staff11',{armor:'craftedRobe0'},'ember3')
  add('Prayer pure',[60,75,1,75,1,1,70],'dagger8',{},'edge3')
  const low=[60,80,1,90,80,80,52],tri=[80,80,70,90,80,80,77]
  add('Low-Defence hybrid, dagger',low,'dagger8',{},'edge3')
  add('Low-Defence hybrid, spells',low,'staff10',{armor:'craftedRobe0'},'ember3')
  add('Berserker',[80,95,45,90,1,1,47],'sword10',plate(3,true),'edge3')
  add('Ranged tank',[1,1,90,90,90,1,74],'crossbow11',{armor:'craftedHide5',shield:'shield11',legs:'legs11'},'flight3')
  add('Melee tank',[80,80,90,90,1,1,70],'sword10',plate(11,true),'edge3')
  add('Magic tank',[1,1,90,90,1,90,77],'staff11',{armor:'craftedRobe5',shield:'shield11',legs:'legs11'},'ember3')
  add('Tri-hybrid, melee',tri,'sword10',plate(9,true),'edge3')
  add('Tri-hybrid, ranged',tri,'shortBow10',{armor:'craftedHide4'},'flight3')
  add('Tri-hybrid, magic',tri,'staff10',{armor:'craftedRobe4'},'ember3')
  add('Support specialist',[1,1,80,90,1,80,80],'staff10',{armor:'craftedRobe4'},'ember3',{defence:46,prayer:41})
  add('Skiller',[1,1,1,10,1,1,1],null)
  add('Agility runner',[1,1,1,10,1,1,30],null,{},'stride')
  const main=[80,80,80,80,80,80,80]
  for(const [name,allocation,passives] of [
    ['Balanced main',{},[]],['Veteran, Attack',{attack:99},['A12','A11']],
    ['Veteran, Strength',{strength:99},[]],['Veteran, Hitpoints',{hitpoints:99},[]],
    ['Veteran, Defence',{defence:99},['D02']]
  ])add(name,main,'sword10',plate(10,true),'edge3',allocation,passives)
  const bands=Array.from(new Set(Array.from({length:1520},(_,i)=>zoneLevel('wild',-i-1))))
  for(const {name,g} of list)for(const {name:other,g:target} of list){
    const a=g.hero,b=target.hero,s=stats(g,b)
    const diff=Math.abs(a.level-b.level)
    const expected=max=>Array.from({length:max+1},(_,i)=>pvpImpact(Math.max(1,i),false)).reduce((x,y)=>x+y,0)/(max+1)
    const avg=s.accuracy*((1-s.extraChance)*expected(s.lowHit)+s.extraChance*expected(s.maxHit))
    near(avg/s.speed,s.dps)
    assert(!s.set)
    match.rows.push([name,other,a.level,b.level,diff,bands.find(n=>n>=diff)??null,s.type,s.attackRoll,s.defenceRoll,percent(s.accuracy),
      s.previewMax,round(avg),round(s.speed),round(s.dps),b.maxHp,percent(avg/b.maxHp)])
  }
  return [roster,match]
}

export async function calculate(){
  const tabs=[...finishes(),energy(),masteries(),progression(),...builds()]
  for(const t of tabs)for(const row of t.rows){
    assert.equal(row.length,t.columns.length,t.id)
    assert(row.every(x=>x===null||typeof x==='string'||typeof x==='boolean'||Number.isFinite(x)),t.id)
  }
  return tabs
}
