import assert from 'node:assert/strict'
import data from './district-data.json' with {type:'json'}
import {moatWet} from './district-12.js'
import {surfaceTop,wallNodes} from './district-walls.js'

const sites=data.districts.flatMap(d=>d.survey.construction.structures)
assert.equal(sites.length,57)
const site=name=>sites.find(p=>p.name===name)
const clear=(p,x,z)=>assert.equal(surfaceTop(p,x,z),-Infinity,p.name+' obstructed at '+[x,z])
const blocked=(p,x,z)=>assert.ok(Number.isFinite(surfaceTop(p,x,z)),p.name+' missing at '+[x,z])
function corridor(p,[x,z],[u,v],width){
  const length=Math.hypot(u-x,v-z), dx=(u-x)/length, dz=(v-z)/length
  const steps=Math.ceil(length*8)
  for(let i=0;i<=steps;i++)for(const side of [-1,0,1]){
    const t=i/steps, offset=side*(width/2-.01)
    clear(p,x+t*(u-x)-offset*dz,z+t*(v-z)+offset*dx)
  }
}
for(const p of sites){
  const [w,n,e,b]=p.bounds_XZ, [x]=p.opening_XZ
  for(const node of wallNodes(p)) clear(p,...node)
  if(p.name==='Sunken amphitheater'||p.name==='Portal dais'){
    corridor(p,[-336,-600],[-289,-600],4)
    if(p.kind==='ring'){
      corridor(p,[-312,-600],[-250,-600],4)
    }else blocked(p,-320,-604.64)
    continue
  }
  if(p.name==='Vault ring'){
    corridor(p,[320,-782],[320,-818],4)
    corridor(p,[313,-800],[302,-786],3)
    blocked(p,336.6,-800)
    continue
  }
  if(p.name==='Arsenal yard'){
    for(const node of [[274,-724],[277,-724],[323,-724],[326,-724]])
      assert(wallNodes(p).some(([a,c])=>a===node[0]&&c===node[1]))
    corridor(p,[274,-724],[326,-724],5)
    for(const [face,width] of [[w,p.face_cut_width],[e,p.clear_width]]){
      for(const side of [-1,1]){
        clear(p,face,-724+side*(width/2-.01))
        blocked(p,face,-724+side*(width/2+.1))
      }
    }
    blocked(p,300,n+.2)
    blocked(p,300,b-.2)
    continue
  }
  if(p.name==='Stone circle'){
    const [gx,gz]=p.opening_XZ,[ex,ez]=p.exit_XZ
    const length=Math.hypot(gx-ex,gz-ez),dx=(gx-ex)/length,dz=(gz-ez)/length
    for(const [a,c,width] of [[gx,gz,p.face_cut_width],[ex,ez,p.clear_width]]){
      for(let i=-20;i<=20;i++){
        const offset=i*(width/2-.01)/20
        clear(p,a-dz*offset,c+dx*offset)
      }
    }
    for(let i=0;i<=180;i++){
      const t=i/180
      for(const offset of [-2.99,0,2.99])
        clear(p,gx+(ex-gx)*t-dz*offset,gz+(ez-gz)*t+dx*offset)
    }
    const cache=site('Cache')
    for(const node of wallNodes(p))clear(cache,...node)
    // The inner bypasses must clear the separate solid cache on both sides.
    for(const side of [-1,1])for(let i=0;i<=100;i++){
      const u=(gx+ex)/2+(i/10-5)*dx-side*4.5*dz
      const v=(gz+ez)/2+(i/10-5)*dz+side*4.5*dx
      clear(p,u,v)
      clear(cache,u,v)
    }
    continue
  }
  clear(p,x,b+.01)
  if(p.kind==='solid'){
    blocked(p,x,(n+b)/2)
    continue
  }
  for(const side of [-1,1]){
    for(let i=0;i<=20;i++){
      const t=i/20
      clear(p,x+side*t*(p.face_cut_width/2-.01),b-p.thickness/2)
      if(p.exit_XZ) clear(p,p.exit_XZ[0]+side*t*(p.clear_width/2-.01),n+p.thickness/2)
    }
    if(['tower','room','yard'].includes(p.kind)){
      blocked(p,x+side*(p.face_cut_width/2+.1),b-p.thickness/2)
      if(p.exit_XZ)blocked(p,p.exit_XZ[0]+side*(p.clear_width/2+.1),n+p.thickness/2)
      blocked(p,side<0?w+.1:e-.1,(n+b)/2)
      if(!p.exit_XZ) blocked(p,x,n+.1)
    }
  }
  if(p.exit_XZ){
    for(let i=0;i<=100;i++){
      const t=i/100
      clear(p,x+(p.exit_XZ[0]-x)*t,b-p.thickness-t*(b-n-2*p.thickness))
    }
  }
}
const wall=site('Broken wall')
for(const [i,h] of [3,3,2.55,2.1,2.55,2.1,1.65,1.65,1.2,.75,.55].entries())
  assert.equal(surfaceTop(wall,-183+2*i,-33),wall.pad_Y+h)
blocked(site('Timber stockade'),-228,-283.7)
blocked(site('Timber stockade'),-222,-248.3)
blocked(site('Stone terrace'),236.2,-80.4)
blocked(site('Chest platform'),-92.77,-162.22)
blocked(site('Trail shelter'),294.18,-89.7)
blocked(site('Supply tent'),-177.43,-133)
clear(site('Trail shelter'),294.18,-87)
clear(site('Supply tent'),-173,-136.4)
for(const x of [-147,-139]){
  clear(site('Wall gap'),x,-401)
  blocked(site('Wall gap'),x===-147?x-.5:x+.5,-401)
}
blocked(site('Terrace'),-236.75,-379.75)
blocked(site('Ore shed'),200.75,-385)
blocked(site('Ore shed'),199.8,-385)
clear(site('Ore shed'),195,-385)
blocked(site('Toll fort'),185,-495)
clear(site('Toll fort'),180,-495)
for(const radius of [10,15,20]){
  let hits=0
  for(let i=0;i<360;i++){
    const a=i*Math.PI/180
    if(Number.isFinite(surfaceTop(site('Stone circle'),-234+radius*Math.cos(a),-494+radius*Math.sin(a))))hits++
  }
  assert.ok(hits>0&&hits<360,'Missing interrupted arc at radius '+radius)
}
for(const name of ['Outer moat','Rampart envelope','Keep']){
  const p=site(name)
  for(const [x,z] of wallNodes(p))assert(!moatWet(x,z),name+' water node '+[x,z])
  corridor(p,[190,-591],[190,-630],8)
  corridor(p,[190,-625],[184,-630],6)
  corridor(p,[184,-630],[175,-633],6)
  corridor(p,[190,-630],[190,-654],3)
  for(let i=0;i<100;i++){
    const a=i*Math.PI/50
    clear(p,190+10*Math.cos(a),-629+10*Math.sin(a))
  }
}
clear(site('Broken arch'),-261,-600)
blocked(site('Saddle platform'),-269,-686.6)
blocked(site('Giant camp'),-310.7,-669)
blocked(site('Drake ledge'),248.3,-816)
blocked(site('Shrine'),-238.46,-858)
// Follow the last measured leg to each entrance, including both lane edges.
for(const [name,from,to,width] of [
  ['Gatehouse',[-187,-934],[-195,-954],5],
  ['Windbreak camp',[259,-910],[245,-931],6],
  ['Beacon tower',[-154,-1018],[-150,-1044],4],
  ['Observatory',[228,-1028],[220,-1042],5]
])corridor(site(name),from,to,width)
corridor(site('Beacon tower'),[-150,-1043],[-150,-1050],4)
blocked(site('Shelter'),280.36,-957)
blocked(site('Rib shelter'),-200.8,-1041.8)
blocked(site('Lookout shelf'),-119.8,-1070.8)
const drum=site('Observatory'),lens=site('Lens dais')
for(const p of [drum,lens]){
  corridor(p,[220,-1041],[220,-1079],5)
  for(const node of [...wallNodes(drum),...wallNodes(lens)])clear(p,...node)
}
assert(wallNodes(lens).some(([x,z])=>x===220&&z===-1060))
for(const side of [-1,1]){
  blocked(drum,220+side*17.5,-1060)
  blocked(lens,220+side*3.7,-1060)
  blocked(site('Ice shelf'),260+side*4,-1081.75)
}
corridor(site('Ice shelf'),[260,-1067],[260,-1082],3)
console.log('M03–M06 walls: 57 footprints, route nodes, face cuts, exits and cover heights passed')
