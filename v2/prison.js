import {gridCenter} from './navigation.js'
import {PENTAGON,inPrison,inDome,PRISON_CENTER} from './prison-site.js'
const present=g=>g?.iceMember&&g.hero.hp>0&&!g.hero.glider&&inPrison(g.hero.x,g.hero.z)
const isWard=a=>a.wardIndex!=null
// A running encounter gets exactly 100 rounds, independent of system clock
// corrections. Before the first round and after reload use the saved expiry.
export function gateRemaining(dragon,tick){
  if(dragon?.gateTick!=null&&tick!=null)return Math.max(0,(dragon.gateTick-tick)*600)
  return Math.max(0,(dragon?.gateUntil??0)-Date.now())
}
export function createPrison(realm,actor){
  const dragon=realm.vesper
  const mages=PENTAGON.map((p,i)=>actor('ward'+i,'Binder',p.x,p.z,160,80+i))
  const state={mages,phase:'bound',channel:0,idle:0,wait:0}
  state.sealed=()=>state.phase==='bound'||state.phase==='mages'||state.phase==='break'&&mages[state.channel].hp>0
  state.relocate=h=>{
    if(!state.sealed()||!inDome(h.x,h.z))return
    Object.assign(h,{x:PRISON_CENTER.x,z:PRISON_CENTER.z+16,moving:false,route:null})
  }
  function summon(ice){
    for(const [i,m] of mages.entries()){
      const p=PENTAGON[i],level=(ice?78:73)+i%3,maxHp=ice?48:56
      Object.assign(m,actor(m.id,'',p.x,p.z,maxHp,80+i),{
        wardIndex:i,level,beastSkill:level,rank:8,home:{...p},name:(ice?'Ice Mage ':'Chain Mage ')+(i+1),
        species:'wolf',form:ice?'iceMage':'binder',biome:ice?'frost':'moor',style:'magic',
        spell:ice?'frost':'spark',defence:11,resistances:{},yaw:Math.atan2(dragon.x-p.x,dragon.z-p.z),
        cd:.6*Math.ceil((i+1)*.75),wait:0,route:null,root:0,retreat:0,boosts:{},hostile:false
      })
      Object.assign(m,gridCenter(m,p.x,p.z))
    }
  }
  summon(false)
  const tell=text=>{for(const g of realm.players.values())if(present(g))g.log(text)}
  function reset(){
    Object.assign(state,{phase:'bound',channel:0,idle:0,target:null,wait:0})
    for(const g of realm.players.values())state.relocate(g.hero)
    delete dragon.gateTick
    Object.assign(dragon,{...PRISON_CENTER,hp:dragon.maxHp,dead:0,wait:0,poison:0,root:0,warning:null,foe:null,cd:1.2,sequence:0,gateUntil:0})
    summon(false)
  }
  // Restored worlds have no live ritual. Never resume stale damage, casts or
  // aggro behind the shell. A legitimate kill keeps its original expiry.
  if(dragon.hp<=0&&dragon.gateUntil>Date.now()){
    state.phase='open'
    dragon.wait=(dragon.gateUntil-Date.now())/1000
    for(const m of mages)Object.assign(m,{hp:0,dead:1})
  }else if(dragon.hp!==dragon.maxHp||dragon.warning||dragon.foe||dragon.gateUntil)reset()
  state.living=()=>mages.reduce((mask,m,i)=>m.hp>0?mask|(1<<i):mask,0)
  state.allowed=(a,b)=>{
    const foe=isWard(a)||a===dragon?a:b
    if(!isWard(foe)&&foe!==dragon)return true
    const other=foe===a?b:a
    if(!present(realm.players.get(other.id)))return false
    if(foe===dragon)return state.phase==='ice'
    return state.phase==='bound'||state.phase==='ice'||state.phase==='mages'&&foe.wardIndex!==state.channel
  }
  state.start=(a,b)=>{
    if(state.phase!=='bound'||!isWard(b)||!state.allowed(a,b))return
    state.channel=b.wardIndex===0?1:0
    state.phase='mages'
    state.target=a.id
    for(const m of mages)if(m.wardIndex!==state.channel)m.foe=a.id
    tell('Four mages attack. Break their chains to shatter the crystal dome.')
  }
  state.fall=(a,killer)=>{
    if(!isWard(a))return false
    if(a.wardIndex===state.channel&&(state.phase==='mages'||state.phase==='break')){
      // Only the scripted execution can end the last binding.
      Object.assign(a,{hp:a.maxHp,dead:0,foe:null})
      return true
    }
    Object.assign(a,{hp:0,dead:1,foe:null})
    for(const g of realm.players.values())if(g.targetId===a.id)g.targetId=null
    if(state.phase==='mages'&&state.living()===(1<<state.channel)){
      state.phase='break'
      state.wait=2.5
      const last=mages[state.channel]
      dragon.yaw=Math.atan2(last.x-dragon.x,last.z-dragon.z)
      dragon.attack=1
      realm.sim.emit('attack',dragon,{targetId:last.id,style:'magic',spell:'Dragonfire',flight:.6,impactX:last.x,impactZ:last.z,execution:true,vesper:true})
      tell('Vesper breaks free and turns on the last mage!')
    }
    return true
  }
  state.open=()=>{
    state.phase='open'
    for(const m of mages)Object.assign(m,{hp:0,dead:1,foe:null})
    tell('Frostfields gate open for 60 seconds. Run north and dodge the volleys.')
  }
  state.step=dt=>{
    if(state.phase==='bound')return
    if(state.phase==='open'){
      if(dragon.hp>0||!gateRemaining(dragon,realm.sim.worldTick))reset()
      return
    }
    let target=realm.players.get(state.target)
    if(!present(target))target=Array.from(realm.players.values()).find(present)
    if(!target&&state.phase!=='break'){
      if(state.phase==='ice'&&dragon.warning)realm.sim.bot(dragon,realm.sim.rivals.indexOf(dragon),dt)
      if((state.idle+=dt)>=12)reset()
      return
    }
    state.idle=0
    state.target=target?.hero.id
    if(state.phase==='break'){
      state.wait-=dt
      const last=mages[state.channel]
      if(state.wait<=1.9+1e-8&&last.hp){
        realm.sim.emit('damage',last,{amount:last.hp,sourceId:dragon.id})
        Object.assign(last,{hp:0,dead:1})
      }
      if(state.wait<=0){
        summon(true)
        state.phase='ice'
        dragon.foe=target?.hero.id??null
        dragon.cd=1.2
        tell('Five Ice Mages rise. Thin their ranks or rush Vesper to open the gate.')
      }
      return
    }
    for(const m of mages){
      if(!m.hp||state.phase==='mages'&&m.wardIndex===state.channel)continue
      realm.sim.tickActor(m,dt)
      const defender=present(realm.players.get(m.foe))?realm.players.get(m.foe):target
      m.foe=defender.hero.id
      defender.fight(m,defender.hero,dt)
    }
    if(state.phase==='ice')target.bot(dragon,realm.sim.rivals.indexOf(dragon),dt)
  }
  return state
}
