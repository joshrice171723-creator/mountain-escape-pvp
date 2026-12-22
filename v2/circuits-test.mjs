import assert from 'node:assert/strict'
import {Game} from './game.js'
import {Realm} from './realm.js'
import {circuits,arenaTiers,fallChance} from './circuits.js'
import {fieldTiers} from './field-courses.js'
import {agilityThreshold} from './district-agility.js'
import {addCircuits} from './circuit-art.js'
import {Scene} from 'three'
const scene=new Scene()
addCircuits(scene)
assert(scene.children.length)
const realm=new Realm()
realm.sim.rivals=[]
const players=[new Game({server:true}),realm.join('p1','Runner')]
for(const g of players){
 g.actors=[g.hero];g.rivals=[]
 for(const c of [...fieldTiers,...circuits.filter(c=>!c.field&&c.id!=='yard'),...arenaTiers]){
  delete g.agilityRewards['lap:'+c.id] // Separate level fixtures after interrupted-lap checks.
  const base=agilityThreshold(c.level)
  const start=c.points[0],h=g.hero
  const runTicks=[]
  function approach(i){
    const a=c.points[i]
    if(c.deck!=null&&!i)return 0
    if((c.field||c.deck!=null)&&i>0){
      const landing=c.landings[i-1],xp=g.agilityXP
      for(let n=0;n<5;n++){
        g.tick(.6,false)
        assert.deepEqual([h.x,h.z],[landing.x,landing.z])
        assert.equal(g.circuit.index,i)
        assert.equal(g.agilityXP,xp)
        assert(!h.moving&&!g.shortcut&&!g.goal&&!h.logPose)
      }
      if(h.x!==a.x||h.z!==a.z){
        const jump='lap:'+c.id+':'+i+':approach'
        assert(!use(i))
        assert(g.tryObstacle(jump),jump)
        finish()
        assert(!g.tryObstacle(jump),'stale click repeated the transfer')
        for(let j=0;j<5;j++)g.tick(.6,false)
        assert.deepEqual([h.x,h.z],[a.x,a.z])
        assert(!g.shortcut&&!g.goal&&!h.moving&&!h.logPose)
        assert.equal(g.agilityXP,xp)
        assert.equal(g.circuit.index,i)
      }
      return 0
    }
    if(h.x===a.x&&h.z===a.z)return 0
    g.running=true;g.energy=100
    g.walk(a.x,a.z)
    let ticks=0
    while((h.x!==a.x||h.z!==a.z)&&ticks<25){
      g.tick(.6,false);ticks++
      if(i===0)assert.equal(g.circuit,null,'ground return must not start a lap')
      else assert.equal(g.circuit?.index,i,c.id+' reset approaching '+i+' at '+[h.x,h.z])
    }
    assert.equal(h.x,a.x,c.id+' missed X '+i)
    assert.equal(h.z,a.z,c.id+' missed Z '+i)
    return ticks
  }
  delete h.galleryY
  if(c.deck)h.galleryY=c.deck
  Object.assign(h,start)
  const use=(i,safe=false)=>(c.deck!=null&&!safe?g.tryObstacle.bind(g):g.useShortcut.bind(g))('lap:'+c.id+':'+i+(safe?':safe':c.field&&!i?':t'+c.level:''))
  const finish=()=>{let n=0;while((g.shortcut||g.goal?.obstacle)&&n++<60)g.tick(.6,false);assert(!g.shortcut&&!g.goal?.obstacle)}
  if(c.level>1){g.agilityLevel=c.id==='yard'?9:c.level-1;assert(!use(0))}
  g.agilityLevel=c.level;g.agilityXP=base
  if(c.deck!=null){
   h.galleryY=c.deck?0:5
   assert(!use(0))
   if(c.deck)h.galleryY=c.deck
   else delete h.galleryY
  }
  assert(!use(1));assert(!use(0,true))
  for(let lap=0;lap<2;lap++){
   for(let i=0;i<c.steps.length;i++){
    const ran=approach(i)
    if(lap)runTicks.push(ran)
    assert(!use((i+1)%c.steps.length))
    if(!lap&&c.deck==null&&fallChance(c,i,g.agilityLevel)){
     const random=Math.random,before=g.agilityXP
     h.hp=h.maxHp
     try{
       Math.random=()=>0
       assert(use(i))
       while(g.shortcut&&!g.shortcut.fell)g.tick(.6,false)
       assert.equal(h.logPose,'fall')
       assert(h.shortcutY>=0)
       if(c.id==='signal')assert(h.shortcutY>130)
       g.walk(start.x,start.z)
       finish()
       assert.equal(g.agilityXP,before)
       assert.equal(g.circuit,null)
       assert.equal(h.hp,h.maxHp-Math.min(8,2+2*Math.floor(Math.max(c.items[i].a.height,c.items[i].b.height)/4)))
       assert.equal(h.x,c.points[i].x)
       assert(!use(i))
       assert(!use(i,true))
       Object.assign(h,start)
       Math.random=()=>.99
       for(let j=0;j<i;j++){
         approach(j)
         assert(use(j));finish()
         assert.equal(g.agilityXP,before,'replayed a paid station')
       }
       approach(i)
     }finally{Math.random=random}
    }
    assert(use(i,c.branch===i&&!lap),c.id+i+' '+g.events.at(-1)?.text)
    if(g.goal?.obstacle){const goal=g.goal;assert(use(i));assert.equal(g.goal,goal)}else assert(!use(i))
    if(c.branch===i||c.risk){
     const random=Math.random
     try{Math.random=()=>c.branch===i&&!lap?0:.8;finish()}finally{Math.random=random}
    }else finish()
    if(c.floors)assert.equal(h.galleryY??0,c.floors[i+1])
    const target=c.landings[i]
    assert.equal(h.x,target.x)
    assert.equal(h.z,target.z)
    if(c.deck!=null&&c.points[i+1])assert(h.shortcutY>=(h.galleryY??0))
    if(i===0&&g===players[1])assert.equal(realm.snapshot('p1').circuit.index,1)
   }
   assert.equal(g.circuit,null)
   assert.equal(g.agilityXP,base+(lap+1)*(c.steps.length*c.xp+c.bonus))
   assert.equal(h.z,c.landings.at(-1).z)
   assert(g.courseTicks>=c.ticks.reduce((a,b)=>a+b))
  }
  console.log(g===players[0]?'Solo':'Realm',c.name,g.agilityXP-base,'XP',g.courseTicks,'ticks',runTicks.join(','))
  if(c.deck!=null)for(const index of c.risk.filter(i=>fallChance(c,i,c.level))){
    const before=g.agilityXP,random=Math.random
    try{
      Math.random=()=>.99
      h.hp=h.maxHp
      for(let i=0;i<index;i++){approach(i);assert(use(i));finish()}
      approach(index)
      const earned=g.agilityXP
      Math.random=()=>0
      assert(use(index));finish()
      assert.equal(g.agilityXP,earned)
      assert.equal(g.circuit,null)
      assert.equal(h.galleryY??0,c.deck)
      assert.equal(h.hp,h.maxHp-((c.floors?.[index]??c.deck)?4:2))
      assert.equal(h.x,start.x);assert.equal(h.z,start.z)
      assert(!use(index))
      assert.equal(h.shortcutY,undefined)
      assert(use(0));finish()
      assert.equal(g.agilityXP,earned,'paid for repeating a station')
      assert(earned>=before)
      Object.assign(h,{x:start.x+16,z:start.z+16});g.tick(.6,false);Object.assign(h,start)
    }finally{Math.random=random}
  }
  if(c.types.at(-1)==='dismount'){
    const end=c.landings.at(-1),earned=g.agilityXP
    assert(!use(0),'the finish must not reach the first obstacle')
    assert(!use(c.steps.length-1),'the dismount cannot run backwards')
    for(let n=0;n<5;n++)g.tick(.6,false)
    assert.deepEqual([h.x,h.z],[end.x,end.z])
    assert(h.shortcutY==null&&!g.goal&&!g.shortcut&&!g.circuit)
    assert(approach(0)>0)
    assert.equal(g.agilityXP,earned)
  }
  assert(use(0));finish()
  const before=g.agilityXP
  Object.assign(h,{x:start.x+16,z:start.z+16});g.tick(.6,false);Object.assign(h,start)
  assert(!g.circuit);assert(use(0));finish()
  assert.equal(g.agilityXP,before)
  Object.assign(h,{x:start.x+16,z:start.z+16});g.tick(.6,false);Object.assign(h,start)
 }
}