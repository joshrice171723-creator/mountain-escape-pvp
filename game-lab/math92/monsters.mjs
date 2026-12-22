// current source private source. Pure probability partitions and source roster construction only.
// No saves, live servers, peers, combat steps, loot sampling or level searches.
import {dragons,powerByBoss} from '../../v2/bosses.js'
import {Game,ITEMS,SPELLS,actor,campCreature,installRivals} from '../../v2/game.js'
import {activateRoster} from '../../v2/district-activate.js'
import {syncElites,eliteDamage} from '../../v2/district-elites.js'
import {densitySites} from '../../v2/density-sites.js'
import {createRivalCaps} from '../../v2/district-rival-caps.js'
import {combatStats} from '../../v2/combat.js'
import {DUNGEONS,dungeonFloor} from '../../v2/dungeons.js'
import {DungeonRuns} from '../../v2/dungeon-runs.js'
import {mineZones} from '../../v2/mine-cards.js'
import {sourceTable,gearRolls,signatureId} from '../../v2/underground-gear.js'
import {monsterDrops} from '../../v2/drops.js'
import {tradePrice,shopBasis} from '../../v2/market.js'
import {mineClearance,mineComponent,mineWalkable,MINE_GATES} from '../../v2/mines.js'
import {stands} from '../../v2/mine-stands.mjs'
import {monsterProfile,monsterReach} from '../../v2/monster-ranges.js'
import {professionDrops} from '../../v2/profession-sources.js'
import {transferable} from '../../v2/gear-transfer.js'
import {monsterMeleeType} from '../../v2/creature-armor.js'
import {bones} from '../../v2/burial.js'
import {encounterTables} from '../../v2/underground-tables.js'

function roster(hosted){
  // Instantiate only the source data. No loaded saves, servers, peers, actions or ticks.
  const source=new Game({server:true})
  if(hosted){
    source.ensureBosses()
    activateRoster(source.rivals)
    createRivalCaps()(source.rivals,[],0)
    syncElites(source.rivals,[])
    for(const site of densitySites(source.rivals))source.rivals.push(campCreature(site,source.rivals.length))
    installRivals(source,false)
  }
  source.installMines()
  return source.rivals.filter(a=>a.species&&!a.dormant&&!a.rosterId)
}

import {spellCost} from '../../v2/spell-schools.js'
import {zoneLevel,pvpLevel} from '../../v2/pvp-zones.js'
import {instanceAt} from '../../v2/instances.js'
import {multiAt} from '../../v2/combat-areas.js'
import {gridSize} from '../../v2/creature-size.js'
import {gridSweep} from '../../v2/navigation.js'

const types=['stab','slash','crush','ranged','magic']
const prayerXP=new Map(bones.map(([id,,xp])=>[id,xp]))
const rounded=(n,d=4)=>n==null?null:Number(n.toFixed(d))
const pct=n=>rounded(100*n,9)
const range=xs=>Math.min(...xs)+'–'+Math.max(...xs)
const sum=xs=>xs.reduce((a,b)=>a+b,0)
const distinct=xs=>[...new Set(xs)]
const label=(a,d)=>d?.name??mineZones.find(z=>z.id===a.mineZone)?.name??a.summitName??
  (instanceAt(a.x)==='wild'?'Wilderness '+zoneLevel('wild',a.z):'Legacy '+instanceAt(a.x))
function table(id,title,description,columns,notes,status='Calculated'){
  return {id:'hunt-'+id,title,description,columns,rows:[],notes,status,problems:[]}
}
function problem(t,msg){
  t.status='Needs review'
  if(!t.problems.includes(msg))t.problems.push(msg)
}
function add(map,k,n){map.set(k,(map.get(k)??0)+n)}
function atLeast(p,target){
  if(p>=1-1e-12)return 1
  const exact=Math.log1p(-target)/Math.log1p(-p)
  return Math.ceil(exact-1e-11)
}
// Each interval represents its exact probability mass. Midpoints only identify
// the result of a branch. Uniform gear indexes need one interval per item.
function intervals(...cuts){
  const bounds=[0,...distinct(cuts.filter(n=>n>0&&n<1)).sort((a,b)=>a-b),1]
  return bounds.slice(1).map((hi,i)=>[(hi+bounds[i])/2,hi-bounds[i]])
}
const choices=n=>Array.from({length:n},(_,i)=>[(i+.5)/n,1/n])
function stream(...xs){
  let i=0
  return ()=>{if(i===xs.length)throw Error('Missing probability interval');return xs[i++]}
}
// Preserve duplicate drops and the full per-kill quantity distribution for
// each item. This matters for P(at least one) and the integer merchant bid.
function mixture(enumerate){
  const items=new Map()
  let mass=0
  enumerate((ids,p)=>{
    mass+=p
    const counts=new Map()
    for(const id of ids)add(counts,id,1)
    for(const [id,n] of counts){
      if(!items.has(id))items.set(id,new Map())
      add(items.get(id),n,p)
    }
  })
  if(Math.abs(mass-1)>1e-9)throw Error('Incomplete probability coverage '+mass)
  for(const dist of items.values()){
    const absent=1-sum([...dist.values()])
    if(absent>1e-12)dist.set(0,absent)
  }
  return items
}
function combine(...sets){
  const out=new Map()
  for(const set of sets)for(const [id,dist] of set){
    if(!out.has(id)){out.set(id,dist);continue}
    const joined=new Map()
    for(const [n,p] of out.get(id))for(const [m,q] of dist)add(joined,n+m,p*q)
    out.set(id,joined)
  }
  return out
}
function fromMonster(a,underground){
  // game.js and underground-awards.js replace the normal gear slot underground.
  const scale=a.density?.kind==='prize'?.45:a.density?.kind==='loot'?.8:1
  const bands=underground?[[.999,1]]:intervals(...[.0025,.005,.03,.10,.25].map(v=>v/scale))
  return mixture(push=>{
    for(const [s,ps] of intervals(.65))for(const [g,pg] of bands){
      const meta={},items=monsterDrops(a,stream(s,g,.5),meta)
      const strip=ids=>underground?ids.filter(id=>id!==meta.gear&&id!=='ledgerSignet'):ids
      if(!meta.poolSize||underground)push(strip(items),ps*pg)
      else for(let i=0;i<meta.poolSize;i++)
        push(monsterDrops(a,stream(s,g,(i+.5)/meta.poolSize)),ps*pg/meta.poolSize)
    }
  })
}
function undergroundGear(a){
  const row=sourceTable(a)
  if(!row)return new Map()
  const [,signature,slots,extra,,enemy]=row
  const optional=a.mineSlot&&a.card.kind==='Training'?Math.min(1,extra):extra
  const width=slots?100:optional
  const cuts=a.vaultGuardian?[25,50,65]:enemy==='Vault guards'?[signature,signature+1.25]:[signature]
  return mixture(push=>{
    for(const [chance,p] of intervals(optional/100)){
      if(!slots&&chance*100>=optional){push(gearRolls(a,stream(chance)),p);continue}
      for(const [draw,q] of intervals(...cuts.map(n=>n/width))){
        // Read the actual slot count for this branch. Subsequent choices
        // are independent draws with replacement from eight base items.
        let calls=0
        gearRolls(a,()=>[chance,draw][calls++]??.5)
        function fill(xs,weight){
          if(xs.length===calls)return push(gearRolls(a,stream(...xs)),weight)
          for(const [u,r] of choices(8))fill([...xs,u],weight*r)
        }
        fill([chance,draw],p*q)
      }
    }
  })
}
function professions(a,d){
  const victim={...a,hp:0},hero={id:'hunter',x:a.x}
  const run=d?{d,members:new Set([hero.id]),monsters:[victim]}:null
  return mixture(push=>{
    for(const [r,p] of intervals(.25)){
      const ids=professionDrops({hero,run},victim,stream(r))
      if(a.eliteTier&&a.eliteTier!=='Gold'&&!a.density)ids.push('food')
      push(ids,p)
    }
  })
}
function catalog(drops){
  const known=new Map(),gearCache=new Map()
  return function profile(a,d){
    const below=!!(a.mineSlot||d),row=below?sourceTable(a):null
    const cacheKey=JSON.stringify([row,a.card?.kind==='Training',!!a.vaultGuardian])
    if(row&&!gearCache.has(cacheKey))gearCache.set(cacheKey,undergroundGear(a))
    const items=combine(fromMonster(a,below),professions(a,d),row?gearCache.get(cacheKey):new Map())
    const entries=[...items].sort(([a],[b])=>a<b?-1:a>b?1:0)
    const key=JSON.stringify(entries.map(([id,v])=>[id,[...v].sort(([x],[y])=>x-y).map(([n,p])=>[n,rounded(p,12)])]))
    if(known.has(key))return known.get(key)
    const code='L'+String(known.size+1).padStart(3,'0')
    const summary={code,items:new Map(),gold:0,bulk:0,prayer:0,guaranteed:[]}
    known.set(key,summary)
    for(const [id,dist] of entries){
      const it=ITEMS[id]
      if(!it){problem(drops,'Missing item '+id+' in '+code);continue}
      const p=Math.min(1,sum([...dist].map(([n,q])=>n?q:0)))
      const sell=transferable(id)
      const n=sum([...dist].map(([k,q])=>k*q))
      if(!(p>0&&p<=1&&n>=p-1e-10)){problem(drops,'Invalid odds for '+code+' / '+id);continue}
      const sale=sell?sum([...dist].map(([k,q])=>tradePrice('sell',id,k)*q)):0
      const bulk=sell?shopBasis(id)*n/4:0
      const xp=(prayerXP.get(id)??0)*n
      const qty=[...dist].filter(([k])=>k).sort(([x],[y])=>x-y)
      const spread=qty.map(([k,q])=>k+' × at '+pct(q)+'%').join(' / ')
      summary.items.set(id,{p,n,sale})
      summary.gold+=sale;summary.bulk+=bulk;summary.prayer+=xp
      if(p>1-1e-10)summary.guaranteed.push(qty[0][0]+' × '+it.name)
      drops.rows.push([code,it.name,id,it.slot,it.rarity??null,it.requirement?.level??null,pct(p),
        rounded(1/p,5),atLeast(p,.5),atLeast(p,.9),rounded(n,10),spread,sell,shopBasis(id),
        sell?tradePrice('sell',id,1):0,rounded(sale,8),rounded(bulk,8),rounded(xp,5)])
    }
    return summary
  }
}


function dataTables(){
  const roster=table('roster','Monster stats and weaknesses','One row per populated home. Match the loot code to the drop table.',[
    'Mode','Area','Spawn','Enemy','Role','Level','HP','Attack','Max basic hit','Basic attack roll','Reach tiles','Detection tiles',
    'Lowest defence roll','Stab roll','Slash roll','Crush roll','Ranged roll','Magic roll','Stab armour','Slash armour','Crush armour',
    'Ranged armour','Magic armour','Defence skill','Magic defence skill','X','Z','Floor','Loot code','Encounter','Technique','Warning ticks','Cycle ticks','Impact %','Impact vs 0 armour','Impact vs 160 armour','World boss hit at 0 armour','World boss hit at 160 armour','Enraged hit at 0 armour','Enraged hit at 160 armour'
  ],[
    'Game, Realm and DungeonRuns constructors supply fresh current source positions. Mine and dungeon homes appear once for both modes. Dormant slots and human rivals are excluded.',
    'Lowest defence roll compares (skill + 9) × (64 + armour). A build can favor another attack. The five weapon comparisons use actual attack rolls.',
    'Basic hits use combatStats without target effects. Boss patterns and silver patrol techniques replace normal hits where applicable. Boss reach is the warning lock range.',
    'Impact shows the configured damage reference before protection for a damaging technique. A heal, summon or interrupt may deal no damage. A tick is 0.6 seconds.',
    'World bosses resolve area strikes from bosses.js. At half health or less, power rises by 25% before armour and rounding. The strike must connect.',
    'Locations describe spawn data. Legacy instances, home access, hidden triggers, combat outcomes and scheduled movement remain unverified.'
  ])
  const drops=table('drops','Item odds and merchant value','One row per distinct loot code and item. Quantities include repeated copies in the same kill.',[
    'Loot code','Item','Item ID','Slot','Rarity','Required level','Chance %','Mean kills','Kills for 50%','Kills for 90%','Units per kill','Quantity odds','Transferable','Shop basis','Sell one','Sale per kill','Bulk per kill','Prayer XP per kill'
  ],[
    'Calculated from drops.js, profession-sources.js, underground-gear.js and underground-awards.js. Every probability interval and each item choice is weighted separately.',
    'Mean kills is 1 divided by the chance of at least one copy. The 50% and 90% columns assume independent eligible kills. They are not guarantees.',
    'Sale per kill uses market.js for one sale per item type per kill. Bulk uses the unrounded quarter-price limit over many sales. Zero bids require batching or cannot be sold.',
    'Underground gear replaces regular field gear. The probabilities precede party distribution. No exchange quotes, personal loot guarantees or objective prizes are included.'
  ])
  const returns=table('returns','Gold and materials per kill','Gross rewards before supplies. The budget per kill shows how much a hunter can spend before losing gold.',[
    'Mode','Area','Spawn','Enemy','Level','HP','Loot code','Carried gold','Bounty','Merchant gold','Gross gold','Bulk gross gold','Gold per 100 HP',
    'Trout budget','Prayer XP if buried','Respawn seconds','Guaranteed items','Named reward','Reward %','Mean kills','Kills for 90%','Loot scope'
  ],[
    'A player earns the kill at the home tile, takes all loot and sells each item stack separately. Profession materials can change when a target crosses a depth boundary.',
    'Dungeon values cover all eligible contributors together. Coins split among them, materials rotate and gear follows party settings. Each permanent enemy pays once per run.',
    'The trout budget divides gross gold by the current shop purchase price of roast trout. Selling bones and burying those bones are mutually exclusive.',
    'Excludes cosmetic tokens, crests, keys, contested pickups, extra world rewards and objective payouts. Elite timers use their mean. A blocked home can delay respawn.'
  ])
  const rates=table('rates','Hunting costs by weapon','Model for five level 80 weapons. Each row uses one target and continuous accurate-stance attacks.',[
    'Mode','Area','Spawn','Enemy','Level','HP','Weapon','Attack','Spell','Hit %','Max hit','Cycle seconds','Damage per second','Mean attacks','Attack seconds','Ammo or runes per attack',
    'Supply gold per attack','Supply gold per kill','Gross gold','After supply gold','After supply and one trout','Wait seconds','Kills per hour','Gross gold per hour','After supply per hour','After supply and one trout per hour','Loot code'
  ],[
    'All combat skills are 80. The hunter wears only the listed weapon. No prayers, boosts, special attacks, sets, spells other than Fire Tempest, or buffs.',
    'Use combatStats, spellCost and full merchant purchase prices. Attacks include misses and overkill. A successful zero becomes one. Attack time includes a full cycle per attempt.',
    'Hourly figures assume one home and the nominal respawn timer. Dungeons, scripted bosses, legacy areas and changing elite spawns have no hourly forecast.',
    'The trout column charges exactly one purchased roast trout per kill as a sensitivity check. Other food, travel, banking, incoming damage, deaths and equipment costs are excluded.',
    'This model omits retaliation, guard effects, linked pulls, phase mechanics and downtime. It cannot predict clears or prove a route works.'
  ])
  const mines=table('mines','Mine placement checks','Each shared mine slot is checked against its card, floor, ore stands, exits and reward record.',[
    'Mine','Spawn','Card','Enemy','Level','Role','X','Z','Reach','Detect','Aggression rule','Route leader','Walkable','Clearance 2.5','Nearest ore','Ore distance','Stand distance','Exit distance','Respawn seconds','Loot code','Result'
  ],[
    'Chebyshev distances and minimum separations follow mine-placement-test.mjs. Positions use the live mine cards. Ore work tiles come from mine-stands.mjs.',
    'Both mode rosters must agree on each slot. An exposed target must also meet range and sight rules. This check does not exercise pursuit, sight, respawns or safe spots.'
  ],'Verified')
  const dungeons=table('dungeons','Dungeon entry and rewards','Trained combat requirements, actual roster ranges and reward totals for all permanent slots.',[
    'Dungeon','Portal','X','Z','Wilderness','Entry level','Recommended','Party min','Party max','Special entry','Floors','Ordinary slots','Ordinary levels','Ordinary enemies and levels',
    'Boss count','Bosses in order','Objective or gate','Total HP','Permanent slots','Linked groups','Gear-eligible slots','Gross gold for all slots','Result'
  ],[
    'DUNGEONS, dungeon-runs.js and dungeon-objectives.js supply the private roster and rules. Challenges, temporary adds and alarm reinforcements do not pay permanent kill rewards.',
    'Recommendations assume five supplied players. Entry uses trained combat before PvP allocations. Private runs reserve seats and rewards. Returning seats and test unlocks have exceptions.',
    'Gross totals assume the party defeats every permanent enemy once. Optional objectives, cache fragments, keys and seal rewards are separate. This is not an estimate of a typical clear.',
    'Structure checks cover gates, combat limits, footprint separation, floor placement, unique IDs, reward linkage and roster totals. Entry and combat have not been played.'
  ],'Verified')
  const bosses=table('bosses','Dungeon bosses and trophies','Permanent bosses in encounter order. The Ashen Vault guardian is optional.',[
    'Dungeon','Entry','Recommended','Boss','Enemy','Role','Floor','Level','HP','Attack','Weakest defence','Technique','Loot code','Named item','Item level','Chance %','Mean eligible kills','Kills for 90%','Expected gear slots','Gross gold','Spawn'
  ],[
    'Odds apply to the whole party before Need / Greed, round robin or random assignment. One party member can receive a particular item.',
    'The Ashen Vault run centers on the Ledger cache. One seal yields one fragment per eligible member. Two seals yield two fragments and summon alarm guards.'
  ])
  const matched=table('matched','Shared rare equipment','Compare each identical named mine and dungeon trophy before party distribution.',[
    'Item','Item ID','Mine','Mine enemy','Mine %','Mine mean kills','Dungeon','Dungeon enemy','Dungeon %','Dungeon mean kills','Ratio','Minimum ratio','Result'
  ],[
    'M12N requires at least five times the mine chance per eligible kill for matched rare equipment. Common gear pools and unrelated items with similar names do not qualify.',
    'Includes the second named roll from Vault guards. Personal odds and hourly returns depend on contribution, party settings and run length.'
  ],'Verified')
  return {roster,drops,returns,rates,mines,dungeons,bosses,matched}
}
function waitSeconds(a,d){
  if(d)return null
  if(a.mineSlot)return a.card.reward[4]
  if(a.density)return a.density.kind==='training'?18+Number(a.id.slice(1))%7:a.density.kind==='prize'?60:30
  if(a.eliteTier)return a.eliteTier==='Gold'?720:1200
  if(a.boss==='dragon')return 60
  return a.boss||a.dragonType||a.species==='wyrm'?120:24
}
function attackInfo(a){
  const resist=types.map(t=>a.resistances[t]??a.defence??0)
  const skill=a.beastSkill??a.rank,magic=a.beastMagic??skill
  const rolls=resist.map((v,i)=>((i===4?magic:skill)+9)*(64+v))
  const weakness=types.filter((_,i)=>rolls[i]===Math.min(...rolls)).join(' / ')
  const pattern=a.boss||a.dragonType
  const basic=pattern||a.kind==='Silver'?null:combatStats({},ITEMS,SPELLS,{rank:1},a)
  const power=a.name==='Skyhold Warden'?4:a.dragonType?dragons.find(d=>d.key===a.dragonType)?.damage:powerByBoss[a.boss]
  const strike=(armour,rage=1)=>pattern?Math.ceil(power*rage/(1+armour*.005)):null
  const patternStyle=a.boss==='titan'?'crush':a.boss==='nyra'||a.boss==='kaia'?'slash':
    a.boss==='selene'?'magic':'magic / crush'
  const type=pattern?patternStyle:a.style==='melee'?monsterMeleeType(a,a.kind==='Silver'):a.style
  const card=a.mineSlot&&a.kind!=='Silver'?null:a.card
  const [warn,cycle,,damage]=card?.clock??[]
  const impact=armor=>damage>0?Math.max(1,Math.round(Math.min(99,Math.max(10,a.level))*damage/100/(1+armor/160))):null
  return {weakness,type,stats:[
    type,basic?eliteDamage(a,basic.maxHit):null,basic?.attackRoll??null,pattern?monsterProfile(a).attack:monsterReach(a),
    a.mineDetect??monsterProfile(a).detect,weakness,...rolls,...resist,skill,magic,rounded(a.x,3),rounded(a.z,3),a.floor??null
  ],warning:[card?.action??null,warn??null,cycle??null,rounded(damage),impact(0),impact(160),strike(0),strike(160),strike(0,1.25),strike(160,1.25)]}
}
function benchmarks(){
  const level=80
  return ['dagger10','sword10','warhammer10','bow10','staff10'].map(id=>{
    const item=ITEMS[id],style=item.style,spell=style==='magic'?'fire3':null
    const hero=Object.assign(actor('hunter','',0,0,80),{armed:true,equipped:{weapon:id},style,stance:'accurate',autocast:!!spell})
    const levels={attack:level,strength:level,defence:level,ranged:level,magic:level,prayer:level,hitpoints:level}
    const game={hero,levels,spell}
    const supplies=spell?spellCost(SPELLS[spell],hero,ITEMS):style==='ranged'?{[item.ammo]:1}:{}
    const cost=sum(Object.entries(supplies).map(([id,n])=>tradePrice('buy',id,n)))
    const uses=Object.entries(supplies).map(([id,n])=>n+' × '+ITEMS[id].name).join(', ')||'None'
    const name=spell?SPELLS[spell].name:null
    return {item,game,hero,cost,uses,name}
  })
}
// Successful hit rolls have weights 2,1,1,... because zero converts to one.
// Compute mean successful hits by remaining HP, then account for misses.
function expectedHits(cache,max,hp){
  if(!cache.has(max))cache.set(max,{e:[0],sums:[0]})
  const {e,sums}=cache.get(max)
  for(let h=e.length;h<=hp;h++){
    const earlier=sums[h-1]-(sums[h-max-1]??0)
    e[h]=1+(earlier+e[h-1])/(max+1)
    sums[h]=sums[h-1]+e[h]
  }
  return e[hp]
}
function ratesFor(t,ref,cache,a,head,code,gross,wait,perHour){
  const trout=tradePrice('buy','food',1)
  for(const {item,game,hero,cost,uses,name} of ref){
    const s=combatStats(game,ITEMS,SPELLS,a,hero)
    if(!(s.accuracy>0&&s.accuracy<=1&&s.maxHit>0&&s.speed>0)){
      problem(t,'Invalid rate for '+a.name+' / '+item.name)
      continue
    }
    const attempts=expectedHits(cache,s.maxHit,a.maxHp)/s.accuracy
    const seconds=attempts*s.speed,kph=perHour?3600/(seconds+wait):null
    const spent=cost*attempts,net=gross-spent
    t.rows.push([...head,item.name,s.type,name,pct(s.accuracy),s.maxHit,rounded(s.speed),rounded(s.dps),rounded(attempts),
      rounded(seconds),uses,cost,rounded(spent),rounded(gross),rounded(net),rounded(net-trout),wait,rounded(kph),
      kph?rounded(kph*gross):null,kph?rounded(kph*net):null,kph?rounded(kph*(net-trout)):null,code])
  }
}


const distance=(a,[x,z])=>Math.max(Math.abs(x-a.x),Math.abs(z-a.z))
function checkMines(t,solo,hosted,record){
  const realm=new Map(hosted.map(a=>[a.id,a])),occupied=new Set(),ids=new Set()
  const exits=MINE_GATES.filter(g=>g.id.startsWith('mine-out')).map(g=>[g.x,g.z])
  const expected=[100,126,156,174]
  if(solo.length!==556||realm.size!==556||hosted.length!==556)problem(t,'Expected 556 homes in each mode.')
  const fields=a=>[a.mineZone,a.name,a.level,a.maxHp,a.x,a.z,a.kind,a.style,a.mineDetect,a.card.attack,a.card.reward,a.resistances]
  for(const [index,z] of mineZones.entries()){
    const members=solo.filter(a=>a.mineZone===z.id)
    const cards=z.groups.flatMap(c=>c.pts.map((point,i)=>['mine-'+c.card+'-'+(i+1),point]))
    const planned=new Map(cards)
    if(members.length!==expected[index]||planned.size!==members.length)problem(t,z.name+' placement count differs.')
    const guarded=stands.filter(([id,ore])=>id[0]===z.id.at(-1)&&members.some(a=>distance(a,ore)<=3)).length
    if(guarded!==[11,13,15,17][index])problem(t,z.name+' has '+guarded+' guarded deposits.')
    for(const a of members){
      const failures=[],pt=a.x+','+a.z,other=realm.get(a.id),row=sourceTable(a)
      const ore=stands.map(([id,p,s])=>[id,distance(a,p),distance(a,s)])
      const [nearest,oreD]=ore.sort((x,y)=>x[1]-y[1])[0]
      const standD=Math.min(...ore.map(r=>r[2])),exitD=Math.min(...exits.map(p=>distance(a,p)))
      const walk=mineWalkable(a.x,a.z),clear=mineClearance(a.x,a.z,2.5)
      if(!other||JSON.stringify(fields(a))!==JSON.stringify(fields(other)))failures.push('Mode mismatch')
      if(ids.has(a.id)||occupied.has(pt)||!planned.has(a.id)||distance(a,planned.get(a.id))!==0)failures.push('Home identity')
      occupied.add(pt);ids.add(a.id)
      if(!walk||!clear||mineComponent(a.x,a.z)!==index)failures.push('Floor or clearance')
      if(oreD<1.5||standD<2||exitD<8)failures.push('Ore, stand or exit clearance')
      if(!row||row[5]!==a.name||row[6]!==z.name||row[4]!==a.level||
         String(a.card.reward)!==String([...row.slice(0,4),+row[7]]))failures.push('Reward source')
      if(!(a.card.reward[4]>0&&a.card.attack>0&&a.mineDetect>0))failures.push('Clock or range')
      const result=record(a,'Both')
      if(failures.length)problem(t,a.id+' '+failures.join(', '))
      const rule=a.kind==='Training'?'Passive':a.card.route||a.crossingGuard||a.kind==='Vein guard'?'Any level in sight':'Below '+(2*a.level)+' combat'
      t.rows.push([z.name,a.id,a.card.card,a.name,a.level,a.kind,a.x,a.z,a.card.attack,a.mineDetect,rule,
        !!a.lead,walk,clear,nearest,rounded(oreD),rounded(standD),rounded(exitD),a.card.reward[4],result.loot.code,failures.join(', ')||'Pass'])
    }
  }
}
const objectives=[
  'Clear the first shardlings, ring the Resonator and defeat the echoes for the Prism.',
  'Turn Near wheel before Far wheel. A kiln adept or cinderling unlocks the Chute reward.',
  'Clear both pens and lift both latches for the Resin press reward.',
  'Clear the lock keepers for the Drain wheel. Bring a catch to the Bait chest.',
  'Defeat floor bosses and release the captive, then secure the Shield cart.',
  'Defeat floor bosses. Use both anchors and the Choir seal to progress.',
  'Defeat floor bosses and use Bell loft before stair C.',
  'Open the Ledger cache with one or two seals. The guardian is optional.',
  'Defeat floor bosses. Use Cooling well and both second-floor valves.'
]
function checkDungeons(t,record){
  const builder=new DungeonRuns({},actor),ids=new Set()
  if(DUNGEONS.length!==9)problem(t.dungeons,'Expected nine dungeons.')
  for(const d of DUNGEONS.slice().sort((a,b)=>a.minCombat-b.minCombat)){
    const gate=d.gates[0],actors=[],results=[],issues=[]
    const [low,high]=d.recommended.split('–').map(Number)
    if(d.min!==1||d.max!==5||!(d.minCombat<=low&&low<=high&&high<=99))issues.push('Party or combat range')
    if(gate.kind!=='entry'||gate.minCombat!==d.minCombat||gate.recommended!==d.recommended||
      !d.gates.some(g=>g.kind==='exit'))issues.push('Portal')
    for(const [i,s] of d.spawns.entries()){
      const a=builder.createMonster(d,s,'audit-'+d.index+'-',i,actors)
      a.id=s.encounterId+'-'+s.slot
      if(ids.has(a.id))issues.push(a.id+' duplicate')
      ids.add(a.id)
      if(!multiAt(a)||zoneLevel(instanceAt(a.x),a.z)!==0||dungeonFloor(a.x,a.z)!==s.floor||
         !gridSweep(a,a.x,a.z,a.x,a.z)||actors.some(b=>distance(a,[b.x,b.z])<(gridSize(a)+gridSize(b))/2))issues.push(a.id+' position')
      const row=sourceTable(a)
      if((!row&&a.kind!=='Patrol')||(row&&(row[4]!==a.level||row[5]!==a.name||row[6]!==d.name)))issues.push(a.id+' reward')
      if(!(a.level>0&&a.maxHp>0&&a.card.detect>0&&a.card.attack>0&&a.attackBonus===Math.min(99,a.level)))issues.push(a.id+' combat')
      actors.push(a)
      results.push({a,s,...record(a,'Both',d)})
    }
    const mobs=results.filter(r=>!r.s.boss),bosses=results.filter(r=>r.s.boss)
    const levels=distinct(mobs.map(({a})=>a.name+' '+a.level)).join(', ')
    const bossList=bosses.map(({a})=>a.name+' '+a.level).join(' → ')
    if(!bosses.length||!mobs.length||range(actors.map(a=>a.level))!==gate.foeRange)issues.push('Roster range')
    if(d.index===7&&(!d.gates.some(g=>g.name==='Ledger cache')||!bosses.some(r=>r.a.vaultGuardian)))issues.push('Cache or guardian')
    for(const [i,{a,loot,info,signature,p,gross}] of bosses.entries()){
      const row=sourceTable(a),name=ITEMS[signature]?.name??null
      const chance=p?1/p:null
      t.bosses.rows.push([d.name,d.minCombat,d.recommended,'Boss #'+(i+1)+' of '+bosses.length,a.name,
        a.vaultGuardian?'Optional guardian':a.kind,a.floor,a.level,a.maxHp,info.type,info.weakness,a.card.action??null,loot.code,
        name,ITEMS[signature]?.requirement?.level??null,pct(p),rounded(chance),p?atLeast(p,.9):null,
        row?row[2]+row[3]/100:0,rounded(gross),a.id])
    }
    if(issues.length)problem(t.dungeons,d.name+' · '+issues.join(', '))
    const entry=d.index===5?'Membership and open Vesper gate':d.index===8?'Bound Fire Gate Key':'Trained combat'
    t.dungeons.rows.push([d.name,d.gateId,gate.x,gate.z,pvpLevel(gate.z),d.minCombat,d.recommended,d.min,d.max,entry,
      distinct(actors.map(a=>a.floor)).length,mobs.length,range(mobs.map(({a})=>a.level)),levels,bosses.length,bossList,objectives[d.index],
      sum(actors.map(a=>a.maxHp)),actors.length,distinct(actors.map(a=>a.link)).length,actors.filter(a=>sourceTable(a)).length,
      rounded(sum(results.map(r=>r.gross))),issues.length?issues.length+' checks to review':'Pass'])
  }
}
function checkMatched(t,pairs){
  for(const [id,groups] of pairs){
    for(const m of groups.mine.values())for(const d of groups.dungeon.values()){
      const ratio=d.p/m.p,pass=ratio>=5-1e-9
      if(!pass)problem(t,ITEMS[id].name+' falls below the fivefold minimum.')
      t.rows.push([ITEMS[id].name,id,m.area,m.enemy,pct(m.p),rounded(1/m.p),d.area,d.enemy,pct(d.p),
        rounded(1/d.p),rounded(ratio,8),5,pass?'Pass':'Below minimum'])
    }
  }
  if(!t.rows.length)problem(t,'No matched mine and dungeon item was found.')
}
export async function calculate(){
  const t=dataTables(),getLoot=catalog(t.drops),ref=benchmarks(),hits=new Map(),pairs=new Map(),sources=new Set()
  const trout=tradePrice('buy','food',1)
  function record(a,mode,d){
    const area=label(a,d),head=[mode,area,a.id,a.name,a.level,a.maxHp]
    const info=attackInfo(a),loot=getLoot(a,d),wait=waitSeconds(a,d)
    const role=a.kind??a.eliteTier??(a.boss?'World boss':a.dragonType?'Dragon':a.density?.kind??a.districtRole??'Field')
    const row=(d||a.mineSlot)?sourceTable(a):null
    const signature=row?signatureId(row[0]):[...loot.items.keys()].find(id=>['thornHowl','nightSpire','faultMaul'].includes(id))
    const p=loot.items.get(signature)?.p??0
    const bounty=d?3+3*a.rank:a.mineSlot||a.density?.iceSpider||a.density?.kind==='training'?0:3+3*a.rank
    const coins=a.gold+bounty,gross=coins+loot.gold
    const regular=instanceAt(a.x)==='wild'||a.mineSlot
    const hourly=!!regular&&!d&&!a.eliteTier&&!a.boss&&!a.dragonType
    if(!Number.isFinite(gross)||!(a.maxHp>0&&a.level>0))problem(t.roster,'Invalid source values for '+a.id)
    if(row){
      sources.add(row)
      if(Math.abs(100*p-row[1])>1e-7)problem(t.drops,a.name+' signature differs from the stated '+row[1]+'%.')
      for(const [id,item] of loot.items){
        if(!id.startsWith('under')&&id!=='faultMaul'&&id!=='ledgerSignet')continue
        if(!pairs.has(id))pairs.set(id,{mine:new Map(),dungeon:new Map()})
        pairs.get(id)[d?'dungeon':'mine'].set([area,a.name,pct(item.p)].join('|'),{area,enemy:a.name,p:item.p})
      }
    }
    t.roster.rows.push([...head.slice(0,4),role,...head.slice(4),...info.stats,loot.code,a.encounterId??a.card?.card??null,...info.warning])
    t.returns.rows.push([...head,loot.code,a.gold,bounty,rounded(loot.gold),rounded(gross),rounded(coins+loot.bulk),
      rounded(gross*100/a.maxHp),rounded(gross/trout),rounded(loot.prayer),wait,loot.guaranteed.join(', '),
      ITEMS[signature]?.name??null,p?pct(p):null,p?rounded(1/p):null,p?atLeast(p,.9):null,
      d?'Party before distribution':!regular?'Legacy home, access unverified':'Individual kill'])
    ratesFor(t.rates,ref,hits,a,head,loot.code,gross,wait,hourly)
    return {loot,gross,info,signature,p}
  }
  const solo=roster(false),realm=roster(true)
  for(const [mode,population] of [['Solo',solo],['Realm',realm]])for(const a of population)if(!a.mineSlot)record(a,mode)
  checkMines(t.mines,solo.filter(a=>a.mineSlot),realm.filter(a=>a.mineSlot),record)
  checkDungeons(t,record)
  checkMatched(t.matched,pairs)
  const missing=Object.entries(encounterTables).filter(([,row])=>!sources.has(row)).map(([key])=>key)
  if(missing.length)problem(t.drops,'Unused reward tables: '+missing.join(', '))
  t.drops.notes.push(sources.size+' underground reward rows are backed by a placement. Vault patrols have no special gear roll.')
  for(const section of Object.values(t)){
    if(section.rows.length>=50000)throw Error('Too many rows in '+section.id)
    if(section.rows.some(r=>r.length!==section.columns.length||r.some(c=>c!==null&&typeof c!=='string'&&typeof c!=='boolean'&&!Number.isFinite(c))))
      throw Error('Invalid row in '+section.id)
  }
  return Object.values(t)
}

