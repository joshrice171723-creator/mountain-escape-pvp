import assert from 'node:assert/strict'
import {soloGame} from './solo-profiles.js'
import {soloInputs} from './gameplay-clock.js'
import {ITEMS} from './game.js'
import {clickMining} from './mining-ui.js'
import {fieldActions,stepSkill} from './skill-actions.js'
import {serviceRoutes} from './navigation.js'

const sites=[['west',-11.5,-1.5,1,'ironOre',10],['duskCoal1',-82.5,-483.5,-1,'coal',18]]
function click(view,id){
  const site=view.game.mining.nodes.find(n=>n.id===id)
  assert(site)
  clickMining(view,{site},{},rows=>fieldActions(view,{},rows,false,()=>assert.fail('Unexpected walk fallback')))
  return site
}
globalThis.localStorage={getItem:()=>null,setItem:()=>{}}
let now=0
globalThis.performance={now:()=>now,timeOrigin:0}
Date.now=()=>1800000000000+now
Math.random=()=>.2
for(const [id,x,z,d,ore,xp] of sites){
  for(const mode of ['normal','debt','manual','hold','redirect','ground','scope','activeMove']){
    const g=soloGame(),h=g.hero,v={game:g}
    g.rivals=[];g.actors=[h]
    soloInputs(g,ITEMS)
    Object.assign(h,{x,z,route:null})
    g.mineXP=10000;g.tickSoloProfessions(0);g.running=false;g.worldTick=10
    g.debtMs=mode==='normal'||mode==='hold'?0:24000
    const tick=(dt=.6)=>{now+=dt*1000;serviceRoutes(2);g.update(dt);stepSkill(v)}
    const n=click(v,id),at=g.pendingInput.at(-1).at
    assert.equal(at,g.debtMs?51:11)
    now+=g.debtMs
    if(mode==='hold')tick()
    if(mode==='manual'||mode==='hold')g.move(-d,0)
    if(mode==='redirect')g.walk(x,z)
    if(mode==='ground')fieldActions(v,{},[],false,()=>g.walk(x,z))
    if(mode==='scope'){v.scope=true;stepSkill(v);v.scope=false;g.walk(x,z)}
    while(g.worldTick<at-1)tick(.001)
    tick()
    const canceled=['manual','hold','redirect','ground','scope'].includes(mode)
    if(canceled){
      assert(!v.pendingSkill,id+' '+mode)
      if(mode==='hold'){g.move(-d,0);tick()}
      g.move(0,0);tick()
      g.move(d,0)
      for(let j=0;j<8&&Math.abs(h.x-n.x)>2.5;j++)tick()
      g.move(0,0);tick()
      assert(Math.hypot(h.x-n.x,h.z-n.z)<=3.2,id+' must return in range')
    }else{
      for(let i=0;i<8&&!g.miningJob;i++){g.move(0,0);tick()}
      assert.equal(g.miningJob?.node.id,id)
      if(mode==='activeMove'){g.move(-d,0);tick();g.move(0,0);tick()}
    }
    for(let j=0;j<7;j++)tick()
    const paid=!canceled&&mode!=='activeMove'
    assert.equal(g.mineXP,10000+(paid?xp:0),id+' '+mode)
    assert.equal(g.bag.includes(ore),paid)
    assert(!g.miningJob)
  }
  console.log(id,'Solo normal, debt, manual, hold, redirect, ground, scope and active interruption passed')
}

// Use the real online input methods against an isolated realm snapshot.
// A canceled approach must never send a mine command on later arrival.
const {Realm}=await import('./realm.js')
const {rulesVersion}=await import('./grid-version.js')
const realm=new Realm(),player=realm.join('qa','Runner')
player.mineXP=10000
globalThis.location={protocol:'http:',hash:''}
globalThis.document={querySelector:()=>({style:{}}),hidden:false}
globalThis.WebSocket=undefined
globalThis.setTimeout=()=>1
globalThis.clearTimeout=()=>{}
const sent=[]
globalThis.fetch=async(path,options)=>{
  const state=structuredClone(realm.snapshot('qa'))
  state.rulesVersion=rulesVersion
  if(path==='/sync')sent.push(...JSON.parse(options.body).actions)
  return {ok:true,json:async()=>path==='/join'?{controller:'mock',state}:state}
}
const {connect}=await import('./online.js')
for(const [id,x,z,d] of sites){
  Object.assign(player.hero,{x,z,moving:false})
  for(const mode of ['normal','hold','redirect']){
    const g=await connect(),v={game:g}
    assert(g.connected)
    sent.length=0
    click(v,id)
    if(mode==='hold'){g.move(-d,0);g.move(-d,0);g.move(0,0)}
    if(mode==='redirect')g.walk(x,z)
    if(mode==='normal')g.move(0,0)
    stepSkill(v)
    assert.equal(!!v.pendingSkill,mode==='normal')
    Object.assign(g.hero,{x:x+d*2,z,moving:false})
    stepSkill(v)
    await new Promise(resolve=>setImmediate(resolve))
    assert(sent.some(a=>a[0]==='walk'))
    assert.deepEqual(sent.filter(a=>a[0]==='mine'),mode==='normal'?[['mine','mine',id]]:[])
  }
  console.log(id,'online click, held movement and redirect dispatch passed')
}
