import assert from 'node:assert/strict'
import {STEP,TICK_MS} from './gameplay-clock.js'
import {tilePose} from './prediction.js'
import {rulesVersion} from './grid-version.js'
import {Realm} from './realm.js'

// Continuous shortcut travel uses buffered poses. Grid movement is checked separately.
const realm=new Realm()
const player=realm.join('p1','Walker')
const banner={style:{},textContent:''}
globalThis.location={protocol:'http:',hash:''}
globalThis.document={querySelector:()=>banner,hidden:false}
let now=0,scheduled,skew=0
const requests=[]
const realTimeout=globalThis.setTimeout
const realClear=globalThis.clearTimeout
const clock=globalThis.performance
globalThis.performance={now:()=>now,timeOrigin:0}
globalThis.setTimeout=fn=>{scheduled=fn;return 1}
globalThis.clearTimeout=()=>{}
globalThis.fetch=async (path,options)=>{
  if(path==='/sync')requests.push(JSON.parse(options.body))
  const state=structuredClone(realm.snapshot('p1'))
  state.rulesVersion=rulesVersion
  state.worldTick=player.hero.tileTick??0
  state.simAt=Math.floor(now/50)*50+skew
  return {ok:true,json:async()=>path==='/join'?{controller:'mock',state}:state}
}
try{
  const {connect}=await import('./online.js')
  Object.assign(player.hero,{x:0,z:2.5,shortcutY:1})
  const client=await connect()
  assert(client.connected)
  const renderedX=g=>g.hero.gridPose?.x??g.hero.x
  let previous=0
  for(let t=15;t<=1500;t+=15){
    now=t
    if(t%75===0||t%75===15){
      player.hero.x=Math.floor(t/50)*50*.0036
      await scheduled()
    }
    if(t>=330&&t<690)continue
    client.update()
    const x=renderedX(client)
    assert(x>=previous,'Movement reversed')
    assert(Math.abs(x-Math.max(0,t-110)*.0036)<.001,'Render rate changed player speed')
    previous=x
  }
  for(const [x,z] of [[700,-21],[32,-16],[500,-21],[0,2.7]]){
    for(let i=0;i<5;i++){
      now+=50
      Object.assign(player.hero,{x,z})
      await scheduled()
      client.update()
      assert.equal(renderedX(client),x,'Camera used a previous zone after teleport')
      assert.equal(client.hero.gridPose?.z??client.hero.z,z)
      assert(!client.rivals.some(a=>a.name==null&&Math.hypot(a.x-x,a.z-z)<42))
    }
  }
  for(const offset of [0,5000,-5000]){
    skew=offset
    Object.assign(player.hero,{x:0,moving:true})
    const walking=await connect()
    for(let i=1;i<=5;i++){
      now+=50
      player.hero.x=i*.18
      await scheduled()
      walking.update()
    }
    assert.ok(Math.abs(renderedX(walking)-.504)<1e-6)
    assert.equal(walking.hero.moving,true)
    now+=150
    walking.update()
    const held=renderedX(walking)
    now+=50
    walking.update()
    assert.equal(renderedX(walking),held)
    assert.equal(walking.hero.moving,false,'A stalled connection kept the walk cycle running')
    player.hero.x+=.72
    await scheduled()
    now+=16
    walking.update()
    assert.ok(renderedX(walking)>held&&renderedX(walking)-held<=.016*3.6*1.15+1e-6,'Late sample jumped the camera')
    assert.equal(walking.hero.moving,true)
    for(let i=0;i<8;i++){
      now+=50
      await scheduled()
      walking.update()
    }
    assert.equal(walking.hero.moving,false,'Blocked actor kept walking in place')
    walking.move(1,0)
    await scheduled()
    assert.deepEqual(requests.at(-1).actions,[['move',1,0]])
    now+=100
    walking.move(1,0)
    await scheduled()
    assert.deepEqual(requests.at(-1).actions,[])
    now+=2100
    walking.move(1,0)
    await scheduled()
    assert.deepEqual(requests.at(-1).actions,[['move',1,0]],'Held input did not recover after realm timeout')
  }
  // The server commits whole grid cells. View draws confirmed trails with
  // a short jitter margin. A missing render must not slow the next sample.
  delete player.hero.shortcutY
  assert.equal(TICK_MS,600)
  for(const stride of [1,2]){
    const h=player.hero
    Object.assign(h,{x:-3.5,z:5.5,route:null,tileTick:0,tileTrail:[],moving:false})
    player.running=stride===2
    player.energy=100
    now+=1000
    const grid=await connect()
    assert(grid.connected)
    const start=now
    let lastX=h.x
    for(let tick=1;tick<=2;tick++){
      player.worldTick=tick
      player.step(h,{x:h.x+1,z:h.z},1,STEP,true)
      assert.equal(h.tileTrail.length,stride)
      assert.equal(h.x,-3.5+tick*stride)
      assert.equal(tilePose(h,tick,TICK_MS/2).x,h.x-stride/2)
      assert.equal(tilePose(h,tick,TICK_MS),undefined)
      now=start+tick*TICK_MS
      await scheduled()
      for(const ms of [0,35,145,315,570,599]){
        now=start+tick*TICK_MS+ms
        grid.update()
        assert.equal(grid.hero.x,h.x,'Rendering changed the occupied tile')
        const x=grid.onlineTilePose(grid.hero)?.x??grid.hero.x
        const elapsed=(tick-1)*TICK_MS+ms
        const ideal=-3.5+stride*elapsed/TICK_MS
        assert(x>=lastX&&x<=ideal+1e-6,'Grid motion reversed or ran ahead')
        assert(ideal-x<=stride*60/TICK_MS,'Grid animation fell over 60 ms behind')
        lastX=x
      }
    }
    now+=150
    grid.update()
    assert.equal(grid.onlineTilePose(grid.hero),undefined,'Finished trail kept animating')
    assert.equal(grid.hero.x,-3.5+2*stride)
  }
  console.log('Movement passed grid walks and runs, continuous frame stalls, late packets, blocked steps, clock offsets, teleports and held input recovery')
}finally{
  globalThis.setTimeout=realTimeout
  globalThis.clearTimeout=realClear
  globalThis.performance=clock
}
