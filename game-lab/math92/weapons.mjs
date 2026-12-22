// current source formula audit. Import the private source, never instantiate a game or run a fight.
import {Game, ITEMS, SPELLS} from '../../v2/game.js'
import {applyArmor, combatStats} from '../../v2/combat.js'
import {spellAccess, spellCost} from '../../v2/spell-schools.js'
import {projectile} from '../../v2/ammunition.js'
import {pvpImpact} from '../../v2/pvp-impact.js'
import {physicalMax} from '../../v2/hit-calculation.js'
import {TICK_MS} from '../../v2/gameplay-clock.js'

const levels = [1,5,10,20,30,40,50,60,70,80,90,99]
const types = ['stab','slash','crush','ranged','magic']
const hp = 99
const round = (x,d=2) => Number(x.toFixed(d))
const eligible = (it,L) => !it.requirement?.pvp && it.requirement.level <= L && (it.requirement.strength || 0) <= L
const catalog = Object.entries(ITEMS)
const weapons = catalog.filter(([,it]) => it.slot==='weapon' && eligible(it,99))
  .sort((a,b) => a[1].requirement.level-b[1].requirement.level || a[1].name.localeCompare(b[1].name,'en'))
const spells = Object.entries(SPELLS).filter(([,s]) => !s.instant && s.level<=99)
const qualifies = (game,id) => Game.prototype.meetsRequirement.call(game,id)

function makeAudit(){
  const groups = new Map()
  const problems = []
  function check(group,label,actual,expected){
    if(!groups.has(group)) groups.set(group,{count:0,failed:0,first:''})
    const entry=groups.get(group)
    entry.count++
    if(actual===expected || (typeof actual==='number' && typeof expected==='number' &&
        Math.abs(actual-expected)<1e-10)) return
    entry.failed++
    const issue=label+' expected '+expected+', got '+actual
    if(!entry.first) entry.first=issue
    if(problems.length<20) problems.push(group+' · '+issue)
  }
  function summary(){
    const rows = Array.from(groups,([group,g]) => [group,g.count,g.failed,g.first || '—'])
    const failed = rows.reduce((sum,row)=>sum+row[2],0)
    if(failed>problems.length) problems.push((failed-problems.length)+' additional differences are counted by group.')
    return {rows,problems,status:failed?'Needs review':'Verified'}
  }
  return {check,summary}
}

// Sum the number of winning integer pairs (attack > defence). Ties miss.
// This uses a triangle and a rectangle instead of the game's two probability branches.
function chance(a,d){
  const n = Math.min(a,d+1)
  return (n*(n+1)/2 + (a-n)*(d+1))/((a+1)*(d+1))
}

// A successful roll of 0 is raised to 1. Each successful hit consumes at
// least 1 HP. Work upwards from the absorbing state at zero remaining HP.
// Misses are independent, so expected attacks = expected landed hits / accuracy.
function expectedHits(maxHit,lowHit=maxHit){
  const remaining=new Float64Array(hp+1)
  for(let h=1;h<=hp;h++){
    const m=h<hp*.3 ? lowHit : maxHit
    let next=0
    for(let d=0;d<=m;d++)next+=remaining[Math.max(0,h-pvpImpact(Math.max(1,d),false))]
    remaining[h]=1+next/(m+1)
  }
  return remaining[hp]
}

// Independent forward check for every distinct displayed damage distribution.
// Sum survival probabilities after 0, 1, ... landed hits. No random samples.
function forwardHits(maxHit,lowHit){
  let alive=new Float64Array(hp+1), result=0
  alive[hp]=1
  for(let i=0;i<hp;i++){
    const next=new Float64Array(hp+1)
    for(let h=1;h<=hp;h++){
      if(!alive[h]) continue
      result+=alive[h]
      const m=h<hp*.3 ? lowHit : maxHit
      for(let r=0;r<=m;r++){
        const left=h-pvpImpact(Math.max(1,r),false)
        if(left>0) next[left]+=alive[h]/(m+1)
      }
    }
    alive=next
  }
  return result
}

function makeTargets(game,L,armorRows,check){
  const best = pattern => catalog.filter(([id,it])=>pattern.test(id) && eligible(it,L))
    .sort((a,b)=>b[1].requirement.level-a[1].requirement.level)[0][0]
  const plate=best(/^plate\d+$/), tier=ITEMS[plate].tier
  const profiles = [
    ['Naked',[]],
    ['Plate',[plate]],
    ['Chain',[best(/^chain\d+$/)]],
    ['Hide',[best(/^craftedHide\d+$/)]],
    ['Robe',[best(/^craftedRobe\d+$/)]],
    ['Full plate',['plate','fullHelm','legs','boots','gloves','cape','shield'].map(k=>k+tier)]
  ]
  return profiles.map(([name,ids])=>{
    const gear=Object.fromEntries(ids.map(id=>[ITEMS[id].slot,id]))
    const target={player:true,id:'target',style:'melee',stance:'accurate',equipped:gear,
      armored:!!gear.armor,playerDefence:L*1.5,playerMagic:L,hp,maxHp:hp}
    const tag='L'+L+' '+name
    check('Armor slots',tag,Object.keys(gear).length,ids.length)
    for(const id of ids) check('Armor requirements',tag+' '+id,qualifies(game,id),true)
    applyArmor(target,gear,ITEMS)
    const defense={}
    for(const t of types){
      defense[t]=ids.reduce((sum,id)=>sum+ITEMS[id].resistances[t],0)
      check('Armor totals',tag+' '+t,target.resistances[t],defense[t])
    }
    const body=gear.armor ? ITEMS[gear.armor].name : 'None'
    armorRows.push([L,name,body,gear.armor ? ITEMS[gear.armor].requirement.level : 0,
      ...types.map(t=>target.resistances[t]),ids.map(id=>ITEMS[id].name).join(', ') || 'None',ids.join(', ') || '—'])
    return {name,body,target,defense}
  })
}

function supply(id,w,spell,actor,check){
  if(w.style==='ranged') return {label:'1 '+ITEMS[actor.quiver.id].name,count:1}
  if(!spell) return {label:'None',count:0}
  const cost=spellCost(spell,actor,ITEMS)
  const expected={...spell.cost}
  if(Object.keys(expected).length>1){
    if(id==='foxRod') delete expected.fireRune
    if(id==='riftRod') delete expected.rune
  }
  const format = obj=>Object.entries(obj).sort().map(([key,n])=>n+' '+ITEMS[key].name).join(', ')
  const label=format(cost)
  check('Runes per cast',id+' '+spell.name,label,format(expected))
  return {label,count:Object.values(cost).reduce((a,b)=>a+b,0)}
}

function checkAttack(L,id,w,spellId,spell,profile,stats,check){
  const label='L'+L+' '+id+' '+profile.name+(spellId?' '+spellId:'')
  const type=w.style==='melee'?w.type:w.style
  const a=(L+11)*(64+w.stats.Accuracy)
  const armor=Math.max(-63,profile.defense[type])
  const penetration=spellId==='comet'?.25:(spell?.pierce || 0)
  const d=Math.floor((L+8)*(64+armor)*(1-penetration))
  const p=chance(a,d)
  const ammo=w.ammo?Math.min(w.ammoCap,projectile(stats.ammoId).strength):0
  const power=w.stats.Power+ammo
  const max=spell ? Math.floor(spell.damage*(100+w.stats['Spell damage %'])/100) :
    Math.max(1,Math.round((L+8+(w.style==='ranged'?3:0))*(64+power)/640))
  const ticks=Math.round(w.baseInterval*1000/600)+(spell?.castTicks || 0)
  let total=0
  for(let r=0;r<=max;r++) total+=pvpImpact(Math.max(1,r),false)
  check('Attack type',label,stats.type,type)
  check('Attack roll',label,stats.attackRoll,a)
  check('Defence roll',label,stats.defenceRoll,d)
  check('Hit probability',label,stats.accuracy,p)
  check('Minimum hit',label,stats.minHit,1)
  check('Maximum hit',label,stats.maxHit,max)
  if(!spell) check('Physical strength',label,stats.strengthBonus,power)
  if(w.style==='ranged') check('Projectile strength',label,stats.ammoBonus,ammo)
  check('Attack interval',label,stats.speed,ticks*.6)
  check('Direct DPS',label,stats.dps,p*total/(max+1)/(ticks*.6))
}

export async function calculate(){
  const {check,summary}=makeAudit()
  const rows=[],armorRows=[],distributions=new Map()
  let pairs=0,spellPairs=0,comparisons=0
  check('Catalog','Weapons through level 99',weapons.length,164)
  check('Catalog','Attack spells through level 99',spells.length,46)
  check('Timing','Tick in milliseconds',TICK_MS,600)
  for(const [bonus,stance,hit] of [[129,'accurate',14],[130,'accurate',15],
    [133,'accurate',15],[133,'aggressive',16],[133,'defensive',15]]){
    check('Level 40 melee controls','+'+bonus+' '+stance,physicalMax('melee',40,bonus,stance),hit)
  }
  for(const L of levels){
    const game={levels:{attack:L,strength:L,magic:L,ranged:L,defence:L},iceMember:true}
    const profiles=makeTargets(game,L,armorRows,check)
    for(const [id,w] of weapons){
      check('Weapon requirements','L'+L+' '+id,qualifies(game,id),eligible(w,L))
      if(!eligible(w,L)) continue
      pairs++
      const actor=game.hero={id:'attacker',player:true,style:w.style,stance:'accurate',
        equipped:{weapon:id},armed:true,autocast:w.style==='magic',hp,maxHp:hp}
      applyArmor(actor,actor.equipped,ITEMS)
      if(w.style==='ranged') check('Projectile type',id,w.ammo,/crossbow/i.test(id)?'bolt':'arrow')
      if(w.ammo){
        const ids=catalog.map(([id])=>id).filter(k=>projectile(k)?.kind===w.ammo&&projectile(k).level<=L&&projectile(k).strength<=w.ammoCap)
        const ammo=ids.sort((a,b)=>projectile(b).strength-projectile(a).strength)[0]
        actor.quiver={id:ammo,n:1}
        check('Launcher limit',id,projectile(ammo).strength,w.ammoCap)
      }
      const eligibleSpells = w.style==='magic' ? spells.filter(([sid,s])=>{
        const allowed=spellAccess(game,s)
        check('Spell access','L'+L+' '+id+' '+sid,allowed,L>=s.level)
        return allowed
      }) : [[null,null]]
      if(w.style==='magic') spellPairs+=eligibleSpells.length
      const options=eligibleSpells.map(([sid,s])=>({sid,s,cost:supply(id,w,s,actor,check)}))
      for(const profile of profiles){
        let best=null
        for(const option of options){
          const {sid,s,cost}=option
          game.spell=sid
          const stats=combatStats(game,ITEMS,SPELLS,profile.target,actor)
          comparisons++
          checkAttack(L,id,w,sid,s,profile,stats,check)
          let low=stats.maxHit
          if(sid==='eclipse'){
            low=combatStats(game,ITEMS,SPELLS,{...profile.target,hp:29},actor).maxHit
            check('Eclipse below 30%','L'+L+' '+id+' '+profile.name,low,Math.round(stats.maxHit*1.3))
          }
          if(!best || stats.dps>best.stats.dps || (stats.dps===best.stats.dps &&
             (cost.count<best.cost.count || (cost.count===best.cost.count && s.level<best.s.level))))
            best={...option,stats,low}
        }
        const {stats,s,cost,low}=best
        const {maxHit,accuracy,dps,speed,type}=stats
        const key=maxHit+'/'+low
        if(!distributions.has(key)){
          const hits=expectedHits(maxHit,low)
          distributions.set(key,hits)
          check('Expected hits to remove 99 HP',key,hits,forwardHits(maxHit,low))
        }
        const attempts=distributions.get(key)/accuracy
        const seconds=(attempts-1)*speed
        const req=w.requirement
        rows.push([L,w.name,profile.name,type,round(accuracy*100,3),stats.previewMax,round(dps,4),
          round(seconds),Math.round(speed*1000/TICK_MS),s?.name || (w.ammo ? ITEMS[actor.quiver.id].name : '—'),
          profile.body,round(attempts,3),round(dps*speed,4),w.style,req.skill+' '+req.level+
          (req.strength?' + strength '+req.strength:''),stats.attackRoll,stats.defenceRoll,
          profile.defense[type],s?.level ?? null,!!s?.members,cost.label,id])
      }
    }
  }
  check('Coverage','Weapon and skill combinations',pairs,1047)
  check('Coverage','Staff, spell and skill combinations',spellPairs,4614)
  check('Coverage','Matchup rows',rows.length,pairs*6)
  check('Coverage','Armor profiles',armorRows.length,levels.length*6)
  const grades=[]
  for(const [id,w] of weapons.filter(([,w])=>w.ammo)){
    const L=w.requirement.level
    for(const [ammo] of catalog.filter(([key])=>projectile(key)?.kind===w.ammo)){
      const a=projectile(ammo)
      const actor={id:'archer',player:true,style:'ranged',stance:'accurate',equipped:{weapon:id},armed:true,quiver:{id:ammo,n:1},hp,maxHp:hp}
      applyArmor(actor,actor.equipped,ITEMS)
      const stats=combatStats({hero:actor,levels:{attack:L,strength:L,magic:L,ranged:L,defence:L}},ITEMS,SPELLS,{rank:1,defence:0},actor)
      check('Ammo cap and quiver',id+' '+ammo,stats.ammoBonus,Math.min(a.strength,w.ammoCap))
      grades.push([L,w.name,ITEMS[ammo].name,a.strength,w.ammoCap,stats.ammoBonus,stats.maxHit,round(stats.dps,4),id,ammo])
    }
  }
  const audit=summary()
  const common={status:audit.status==='Verified'?'Calculated':'Needs review',
    problems:audit.problems.length ? ['See Weapon formula checks for differences.'] : []}
  return [
    {...common,id:'weapon-matchups',title:'Weapons against armor',
      description:weapons.length+' weapons at '+levels.length+' skill levels, each against six player targets. Compare ordinary attacks in Accurate stance.',
      columns:['Skill level','Weapon','Target','Attack type','Hit %','Max hit','DPS','99 HP (s)','Ticks','Spell or ammo',
        'Target body','Expected attacks','Damage per attack','Style','Requirement','Attack roll','Defence roll','Armor bonus',
        'Spell level','Member spell','Cost per attack','Weapon ID'],rows,
      notes:[
        'Skill level sets Attack, Strength, Ranged and Magic for the attacker. The target has matching Defence and Magic. Both use Accurate stance.',
        'The attacker equips only the weapon. No bonuses from prayers, boosts, special attacks, jewelry, masteries, sets or off-hand gear.',
        'Each focus uses the eligible spell with the highest opening direct damage per second. Ties favor fewer runes, then lower Magic. Members have access to all listed spells.',
        'Damage per attack includes misses. A landed zero becomes one. Each tick lasts 0.6 seconds. Ranged uses the highest eligible ammunition within the launcher limit. Single hits above 40 use PvP scaling.',
        '99 HP time starts at the first possible impact, even on a miss. It ends on the lethal hit. The calculation includes misses and excess damage on the last hit.',
        'Assumes steady attacks, full supplies and equal travel times. Excludes movement, healing, return fire, damage over time and status combinations. These are formula results.'
      ]},
    {...common,id:'weapon-ammo',title:'Ammunition by launcher',
      description:'Each launcher at its required level against an unarmored rank 1 target. Each row assumes the listed quiver is supplied.',
      columns:['Ranged level','Launcher','Ammunition','Strength','Launcher limit','Applied','Max hit','DPS','Weapon ID','Ammo ID'],rows:grades,
      notes:['Accurate stance. No other equipment, vulnerabilities or prayer. Includes above-cap ammunition to check the limit.']},
    {...common,id:'weapon-armor',title:'Target armor by skill level',
      description:'Use the target name and skill level to find the exact equipment and defence bonuses for a matchup.',
      columns:['Skill level','Target','Body','Required Defence','Stab','Slash','Crush','Ranged','Magic','Equipment','Item IDs'],rows:armorRows,
      notes:['Plate, Chain, Hide and Robe use the highest eligible body piece in each regular or crafted line. The other slots are empty.',
        'Full plate adds a matching full helm, legs, boots, gloves, cape and kite shield. Naked has no equipment.',
        'Negative Magic defence makes a target easier to hit with spells. Armor affects hit chance. It does not reduce the ordinary maximum hit here.']},
    {id:'weapon-checks',title:'Weapon formula checks',
      description:comparisons+' direct attack calculations cover '+pairs+' weapon and skill combinations, including '+spellPairs+' staff, spell and skill combinations before armor.',
      columns:['Check','Comparisons','Differences','First difference'],...audit,
      notes:['Independent arithmetic uses the same current source item and spell catalog as combatStats. It checks rolls, accuracy, damage, projectile strength, spell cost and timing.',
        'Each integer attack roll must beat the defence roll. The independent calculation counts winning roll pairs and sums damage outcomes.',
        'Two independent calculations agree when expected landed hits match the sum of survival probabilities. Each damage distribution is checked once.',
        'The level 40 controls use the existing melee reference examples at +129, +130 and +133 Strength bonus. These checks do not exercise a running game.']}
  ]
}

