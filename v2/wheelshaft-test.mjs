import assert from 'node:assert/strict'
import {Game} from './game.js'
import {Realm} from './realm.js'
import {MINE_GATES,mineWalkable,mineLine} from './mines.js'
import {shaftX,shaftZ,worksFootprints} from './wheelshaft-layout.js'
import {fishCommand,tickFishing} from './angling.js'
import {nearestGrid,pathTo,gridSweep} from './navigation.js'
import {agilityThreshold} from './district-agility.js'
const realm=new Realm(null,()=>false,{encounters:true})
const gate=id=>MINE_GATES.find(t=>t.id===id)
const enter=gate('mine-in-D'),leave=gate('mine-out-D')
const testRoute=(a,b)=>{
 let path
 for(let i=0;i<5;i++){
   path=pathTo(...a,...b)
   if(path.reason!=='waiting')break
 }
 assert(path.length,'unreachable '+b)
 let [x,z]=a
 for(const t of path){assert(gridSweep(null,x,z,t.x,t.z));x=t.x;z=t.z}
 assert.deepEqual([x,z],b)
 return path.length
}
for(const [mode,g] of [['Solo',new Game()],['Realm',realm.join('operator','Operator')]]){
 const h=g.hero,at=(x,z)=>Object.assign(h,{x,z,hp:100,dead:0,moving:false,route:null,upper:false,root:0})
 const next=()=>{g.worldTick=(g.worldTick||0)+1;g.tick(.6,false)}
 g.save=()=>true
 g.agilityXP=agilityThreshold(28);g.agilityLevel=28;g.fishXP=13034431;g.combatTimer=0
 const p=nearestGrid(h,enter.x,enter.z);at(p.x,p.z)
 assert(g.enterGate(enter.id));next()
 assert.deepEqual([h.x,h.z],[shaftX,shaftZ+2])
 const from=[h.x,h.z]
 assert(g.enterGate(leave.id))
 for(let i=0;i<4&&h.x>900;i++)next()
 assert(h.x<425&&Math.hypot(h.x-182,h.z+260)<1.5)
 const crossing=gate('mine-cross-gantry-0')
 at(crossing.x,crossing.z)
 g.agilityXP=agilityThreshold(27);g.agilityLevel=27
 assert(g.enterGate(crossing.id));next()
 assert(!g.shortcut)
 g.agilityXP=agilityThreshold(28);g.agilityLevel=28
 for(const i of [0,1]){
   const a=gate('mine-cross-gantry-'+i)
   assert(g.enterGate(a.id));next()
   assert(g.shortcut?.route.gantry)
   for(let j=1;j<=8;j++){
     next()
     if(j===4)assert(h.shortcutY>2.5&&h.logPose==='stride')
   }
   assert(!g.shortcut&&h.shortcutY==null&&h.logPose==null)
   assert.deepEqual([h.x,h.z],[a.toX,a.toZ])
 }
 at(shaftX+7,shaftZ+24)
 h.bag=[]
 assert(fishCommand(g,'start','fish-wheelrace','reed','worm'),g.fishStatus)
 tickFishing(g,20,()=>0)
 assert(g.bag.some(i=>i.startsWith('rawFish')))
 console.log(mode,'entry, exit, level denial, both crossings, catch passed')
}
for(const [l,n,r,s,solid] of worksFootprints){
  for(let x=l;x<=r;x++)for(let z=n;z<=s;z++)assert(!mineWalkable(shaftX+x,shaftZ+z))
}
assert(!mineLine(1387.5,-279.5,1395.5,-279.5))
const start=[shaftX,shaftZ+2]
for(const end of [[1382.5,-259.5],[1396.5,-247.5],[1360.5,-262.5],[1398.5,-272.5],[1319.5,-159.5]])
 console.log(end,testRoute(start,end),'steps')
console.log('Wheelshaft D collision and route checks passed')

