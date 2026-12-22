import assert from 'node:assert/strict'
import data from './district-data.json' with {type:'json'}
import pilot from './pilot-data.json' with {type:'json'}
import {buildTrails} from './district-trails.js'
import {buildMountainArt} from './district-mountain-art.js'
import {playableTrail} from './district-agility.js'
import {pilotGround as ground} from './pilot-ground.js'

const widow=pilot.districts.find(d=>d?.district==='Widow Glen')
const gated=new Set(['Red Divide','Cloudstep','Glacier Spine'])
const peaks=new Set()
let approaches=0,clefts=0,detours=0
const close=(a,b)=>Math.abs(a-b)<.0001

function survey(name){
  const rocks=[],posts=[]
  const finite=(...values)=>assert(values.flat().every(Number.isFinite),name+' nonfinite geometry')
  const kit={ground,triangle:finite,box:finite,flag:finite,
    rock(...args){
      finite(...args)
      assert(args.slice(3,6).every(d=>d>0),name+' empty rock')
      rocks.push(args)
    },
    beam(a,b,r,color){
      finite(a,b,r,color)
      if(close(a[0],b[0])&&close(a[2],b[2])&&b[1]-a[1]>1)posts.push([a,b])
    }}
  return {kit,rocks,posts}
}

// Match a grounded stack, not every loose rock or piece of scree.
function cairns(rocks,cloud){
  return rocks.filter(([x,y,z,r,h],i)=>{
    if(!close(r,cloud ? .68 : .544)||Math.abs(y-ground(x,z))>h+.05)return false
    let last=rocks[i]
    for(let j=1;j<5;j++){
      const p=rocks[i+j]
      if(!p||p[3]>=last[3]||p[1]<=last[1]||Math.hypot(p[0]-x,p[2]-z)>.15)return false
      last=p
    }
    return true
  })
}

function checkTrail(climb,index,art){
  const t=climb.trails[index],path=playableTrail(climb,index),{peak}=climb
  assert.deepEqual(path.at(-1).slice(0,2),[peak.x,peak.z],t.name+' summit')
  const [[x,z],[u,v]]=path,len=Math.hypot(u-x,v-z),half=t.width/2
  const markers=cairns(art.rocks,climb.name==='Cloudstep')
  for(const side of [-1,1]){
    assert(markers.some(([a,,b,r])=>{
      const across=side*((a-x)*(v-z)-(b-z)*(u-x))/len
      return across>=half+r&&Math.hypot(a-x,b-z)<half+3.5
    }),t.name+' missing entrance cairn on side '+side)
  }
  approaches++
  assert.equal(Number.isInteger(t.gate_index),gated.has(climb.name),t.name+' cleft requirement')
  if(!Number.isInteger(t.gate_index))return
  const [a,b]=path[t.gate_index],[c,d]=path[t.gate_index+1]
  assert.deepEqual([a,b],t.gate_XZY.slice(0,2),t.name+' cleft start')
  const length=Math.hypot(c-a,d-b),dx=(c-a)/length,dz=(d-b)/length
  for(const side of [-1,1]){
    const offset=side*(half-.17)
    for(const along of [0,Math.min(10,length*.88)]){
      const hx=a+dx*along-dz*offset,hz=b+dz*along+dx*offset,y=ground(hx,hz)
      assert(art.posts.some(([foot,top])=>close(foot[0],hx)&&close(foot[2],hz)&&foot[1]<y&&top[1]>y+.9),
        t.name+' unseated handline '+side+' at '+along)
    }
    assert(art.rocks.some(([rx,ry,rz,r,h])=>{
      const across=side*((rz-b)*dx-(rx-a)*dz),along=(rx-a)*dx+(rz-b)*dz
      return h>1&&along>0&&along<length&&across-r>=half&&across<half+2.5&&ry-h<ground(rx,rz)
    }),t.name+' missing cleft buttress '+side)
  }
  clefts++
}

for(const district of [...data.districts,widow]){
  const {climbs,ground_shortcuts,construction}=district.survey
  const art=survey(district.district)
  if(district===widow){
    for(const climb of climbs)buildMountainArt(art.kit,climb)
  }else{
    buildTrails(district,art.kit)
    detours+=ground_shortcuts.length
  }
  for(const climb of climbs){
    const {x,z,Y}=climb.peak
    peaks.add(climb.name)
    assert.equal(climb.trails.length,2,climb.name)
    for(const [u,v] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]])
      assert(close(ground(x+u,z+v),Y*1.25),climb.name+' uneven summit')
    for(const [i,t] of climb.trails.entries()){
      // Cloudstep has replacement paths. Widow Glen has a separate survey format.
      if(district!==widow&&climb.name!=='Cloudstep'){
        const {works}=construction.trails.find(w=>w.name===t.name)
        assert.equal(works.filter(w=>['Bench','Stone steps'].includes(w.method)).length,
          t.waypoints_XZ_trailY_groundY.length-1,t.name)
      }
      checkTrail(climb,i,art)
    }
  }
}
assert.equal(peaks.size,15)
assert.equal(approaches,30)
assert.equal(clefts,6)
assert.equal(detours,7)
console.log('Trail art',{summits:peaks.size,approaches,clefts,detours})

