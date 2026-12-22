import assert from 'node:assert/strict'
import {Game,ITEMS} from './game.js'
import {Realm} from './realm.js'
import {MAX_XP,validBuild} from './progression.js'
import {DUNGEONS} from './dungeons.js'
import {beginRound,endRound,STEP} from './gameplay-clock.js'
import {tickMastery} from './mastery.js'
import {tickMana} from './mana.js'
import {gridSize,gridSweep} from './navigation.js'

const samples=Number(process.argv[2]??2)
assert(Number.isInteger(samples)&&samples>0)
const roles={
  pure:['sword',{strength:60,attack:39}],mauler:['greataxe',{strength:70,attack:29}],
  ranger:['bow',{ranged:99}],caster:['staff',{magic:99}],hybrid:['bow',{ranged:50,strength:49}],
  dueler:['dagger',{attack:60,strength:39}],tank:['sword',{defence:60,hitpoints:39}],
  healer:['sword',{defence:46,prayer:53}],oracle:['staff',{prayer:61,magic:38}]
}
const realm=new Realm(),pool=Array.from({length:5},()=>new Game({server:true,shared:true}))
const base=structuredClone(pool[0].hero)
const templates=new Map()
for(const [index,kind] of [[7,'Pack'],[6,'Boss'],[8,'Boss']]){
  const d=DUNGEONS[index],s=d.spawns.find(s=>s.kind===kind)
  templates.set(index,realm.dungeons.createMonster(d,s,'target',0))
}
function build(role,i,tier){
  const g=pool[i],[weapon,points]=roles[role],h=structuredClone(base)
  Object.assign(g,{hero:h,xp:MAX_XP,points:0,allocations:[],pendingStrikes:[],mana:100,masteryCooldowns:{},
    targetId:null,goal:null,combatTimer:0,energy:100,running:false,spell:'spark',social:{},worldTick:0,
    masteryLoadout:role==='healer'?['DP01M','DP03M']:role==='oracle'?['P10']:[]})
  for(const k of Object.keys(g.levels)){
    g.skillXP[k]=MAX_XP*12
    g.levels[k]=99+(points[k]||0)
    g.allocations.push(...Array(points[k]||0).fill(k))
  }
  assert(validBuild(g))
  const kit=[weapon,'fullHelm','plate','legs','boots','gloves','cape']
  if(!ITEMS[weapon+tier].twoHanded)kit.push('shield')
  Object.assign(h,{id:'p'+i,player:true,autocast:weapon==='staff',stance:role==='tank'?'defensive':'balanced',
    equipped:Object.fromEntries(kit.map(k=>[ITEMS[k+tier].slot,k+tier])),bag:[],autoRetaliate:false})
  g.stats()
  assert(h.armed&&!h.inactive?.length)
  h.hp=h.maxHp
  h.playerDefence=g.levels.defence*1.5
  if(weapon==='bow'||weapon==='staff')h.bag.push(...Array(80).fill(weapon==='bow'?'arrow':'rune'))
  if(role==='hybrid')h.bag.push('sword'+tier)
  // Stop at lethal damage. Exclude post-match payouts and character progression.
  g.die=g.finishDuel=g.trainDamage=()=>{}
  return g
}

function trial(mode,lineup,seed,aid){
  let state=seed
  Math.random=()=>{
    let x=state=(state+0x6d2b79f5)>>>0
    x=Math.imul(x^x>>>15,x|1)
    x^=x+Math.imul(x^x>>>7,x|61)
    return ((x^x>>>14)>>>0)/4294967296
  }
  const duel=mode==='duel',escape=mode==='cargo',pvp=duel||escape
  const crown=mode==='crown'||mode==='crownHigh'
  const tier=(seed%2?5:6)+(mode==='crownHigh'?6:0),team=lineup.map((r,i)=>build(r,i,tier))
  const people=team.map(g=>g.hero),[main,peer]=people
  const foes=pvp?[]:Array.from({length:mode==='pack'?3:1},(_,i)=>{
    const a=structuredClone(templates.get(crown?8:mode==='boss'?6:7))
    const r=(gridSize(a)-1)/2
    return Object.assign(a,{id:'e'+i,x:6.5+r,z:-80.5+r+i*2})
  })
  const actors=[...people,...foes],stats={healed:0,waste:0,spent:0,empty:0,casts:0,stall:0}
  const delay=seed%3,food=(seed>>1)%2?2:0,cover=duel&&seed%4===0
  for(const [i,g] of team.entries()){
    const h=g.hero
    Object.assign(h,{x:cover?(i?-4.5:-13.5):duel?-8.5+(i?1+seed%8:0):escape?-10.5:5.5,
      z:cover?168.5:duel?172.5:escape?-25.5-i*(2+seed%4):-80.5+i*2,yaw:seed%2?0:Math.PI,cd:i?0:delay*STEP})
    if(!pvp&&seed%4===0)g.mana=15
    if(escape&&!i){
      h.bag.push(...Array(8).fill('bones'))
      g.running=true
      h.hp=Math.floor(h.maxHp*([.15,.25,.5,.75][(seed>>2)%4]))
    }
    if(!escape)h.bag.push(...Array(food).fill('food'))
    if(duel)g.social.duel={status:'active',peer:people[1-i],style:'any',startsAt:0,food:true,movement:true}
    g.actors=actors;g.rivals=actors.filter(a=>a!==h)
    g.sameParty=(a,b)=>!pvp&&people.some(p=>p.id===a)&&people.some(p=>p.id===b)
    g.heal=(a,n)=>{
      const before=a.hp
      Game.prototype.heal.call(g,a,n)
      stats.healed+=a.hp-before
      stats.waste+=Math.max(0,n-(a.hp-before))
    }
  }
  if(duel)assert(team[0].isDuel(main,peer))
  for(const a of actors)assert(gridSweep(a,a.x,a.z,a.x,a.z),mode+' '+a.id+' spawn')
  const inventory=()=>people.reduce((n,p)=>n+p.bag.filter(id=>['rune','arrow','food'].includes(id)).length,0)
  const initial=inventory()
  let stall=0,previous='',outcome='timeout',t=0
  for(;t<100;t++){
    beginRound(team,t)
    for(const g of team){
      const h=g.hero
      if(!h.hp)continue
      g.tickActor(h,STEP);tickMana(g,STEP);tickMastery(g,STEP,true)
      g.combatTimer=Math.max(0,g.combatTimer-STEP)
    }
    for(const a of foes)if(a.hp)team[0].tickActor(a,STEP)
    for(const [i,g] of team.entries()){
      const h=g.hero
      if(!h.hp)continue
      if(escape&&!i){
        if(t>=delay)g.step(h,{x:.5,z:.5},0,STEP)
        continue
      }
      const enemy=pvp?people[1-i]:foes.find(a=>a.hp>0)
      if(!enemy)continue
      if(lineup[i]==='hybrid'&&Math.abs(h.x-enemy.x)<=1&&Math.abs(h.z-enemy.z)<=1&&h.style==='ranged')g.setStyle('melee')
      if(h.hp<h.maxHp*.4&&g.bag.includes('food'))g.eat()
      if(!pvp&&g.masteryLoadout.length){
        const lowest=people.filter(a=>a.hp>0).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0]
        const target=aid==='self'?h:lowest
        const id=lineup[i]==='oracle'?'P10':aid==='quick'?'DP01M':'DP03M'
        if(target.hp<target.maxHp&&g.useMastery(id,target.id)){stats.casts++;continue}
        if(target.hp<target.maxHp&&!g.masteryCooldowns[id]&&g.mana<(id==='DP01M'?5:id==='DP03M'?11:10))stats.empty=1
      }
      g.fight(h,enemy,STEP)
    }
    for(const [i,a] of foes.entries()){
      const g=team[i%team.length].hero.hp?team[i%team.length]:team.find(v=>v.hero.hp)
      if(a.hp&&g)g.fight(a,g.hero,STEP)
    }
    endRound(team)
    const key=actors.map(a=>[a.hp,a.x,a.z].join(',')).join('/')
    stall=key===previous?stall+1:0
    stats.stall=Math.max(stats.stall,stall)
    previous=key
    if(duel&&(!main.hp||!peer.hp)){outcome=main.hp?'win':peer.hp?'loss':'draw';break}
    if(escape&&(!main.hp||main.z>=0)){outcome=main.hp?'win':'loss';break}
    if(!pvp&&(!foes.some(a=>a.hp)||!people.some(a=>a.hp))){outcome=people.some(a=>a.hp)?'win':'loss';break}
  }
  stats.spent=initial-inventory()
  return {...stats,outcome,seconds:Math.min(100,t+1)*STEP,remaining:foes.reduce((sum,a)=>sum+a.hp,0)}
}

const original=Math.random
const mean=a=>a.length?+(a.reduce((s,n)=>s+n,0)/a.length).toFixed(2):null
function measure(mode,lineup,aid='deep'){
  const results=Array.from({length:samples},(_,i)=>trial(mode,lineup,12029+i,aid))
  const won=results.filter(r=>r.outcome==='win'),hits=won.length,p=hits/samples
  const z=1.96,d=1+z*z/samples,c=(p+z*z/(2*samples))/d,e=z*Math.sqrt((p*(1-p)+z*z/(4*samples))/samples)/d
  const sum=k=>results.reduce((n,r)=>n+r[k],0)
  console.log(JSON.stringify({mode,lineup,aid,wins:hits,n:samples,ci95:[c-e,c+e].map(n=>+n.toFixed(3)),
    timeout:results.filter(r=>r.outcome==='timeout').length,draw:results.filter(r=>r.outcome==='draw').length,
    remaining:mean(results.map(r=>r.remaining)),
    winSeconds:mean(won.map(r=>r.seconds)),supplies:mean(results.map(r=>r.spent)),casts:sum('casts'),
    overheal:sum('waste'),healed:sum('healed'),manaLow:sum('empty'),stallSeconds:+(Math.max(...results.map(r=>r.stall))*STEP).toFixed(1)}))
}
try{
  if(process.argv[3]!=='crown'){
    for(const opponent of ['pure','ranger','caster'])for(const role of Object.keys(roles))measure('duel',[role,opponent])
    for(const role of ['tank','pure','healer','ranger'])for(const mode of ['cargo','farm'])measure(mode,mode==='cargo'?[role,'ranger']:[role])
  }
  for(const mode of process.argv[3]==='crown'?['crown','crownHigh']:['pack','boss','crown','crownHigh']){
    const extra=mode.startsWith('crown')?['caster','pure']:[]
    if(extra.length)assert.equal(3+extra.length,DUNGEONS[8].min)
    for(const team of [['tank','pure','ranger'],['healer','pure','ranger'],['tank','healer','ranger'],['tank','oracle','ranger']])measure(mode,[...team,...extra])
    for(const aid of ['self','quick'])measure(mode,['tank','healer','ranger',...extra],aid)
  }
}finally{Math.random=original}

