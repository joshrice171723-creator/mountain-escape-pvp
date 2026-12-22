import assert from 'node:assert/strict'
import data from './district-data.json' with {type:'json'}
import {buildWater} from './district-water.js'
import {buildShortcuts,shortcutBlocked} from './district-shortcuts.js'

// Exercise the kit contract without WebGL. Accept the M05 or M06 data export.
const districts=data.districts.filter(d=>['M05','M06'].includes(d.build_milestone))
assert.ok([6,10].includes(districts.length),'Expected six M05 districts plus optional M06')
let routes=0, crossings=0, ponds=0
for(const d of districts){
  const kit={ground:()=>6}, shapes=[]
  for(const kind of ['box','beam','triangle','rock']){
    kit[kind]=(...args)=>{
      assert.ok(args.flat().every(Number.isFinite),d.district+' invalid '+kind)
      if(kind==='box'||kind==='rock') assert.ok(args.slice(3,6).every(v=>v>0),d.district+' dimensions')
      shapes.push([kind,...args])
    }
  }
  const {water}=d.survey.construction
  for(const span of water.crossings){
    shapes.length=0
    buildWater({...d,survey:{construction:{water:{ponds:[],crossings:[span]}}}},kit)
    const [,[x,z,y],[u]]=span.points_XZY
    const tops=shapes.filter(([kind,,cy,,,dy])=>kind==='box'&&Math.abs(cy+dy/2-y)<1e-6)
    for(let a=x+.01;a<u;a+=.19)for(let off=-span.width/2+.01;off<span.width/2;off+=.21){
      assert.ok(tops.some(([,X,,Z,w,,depth])=>Math.abs(a-X)<=w/2+1e-6&&Math.abs(z+off-Z)<=depth/2+1e-6),
        span.name+' missing tread at '+[a,z+off])
    }
    crossings++
  }
  shapes.length=0
  buildWater(d,kit)
  for(const pond of water.ponds){
    const triangles=shapes.filter(([kind])=>kind==='triangle')
    assert.ok(triangles.some(([,a])=>a[1]===pond.water_Y),pond.name+' water plane')
    if(pond.shortcut_id){
      const [[x,z,y],[u,v,h]]=pond.points_XZY
      assert(shapes.some(([kind,a,b,r])=>kind==='beam'&&r===.43&&
        Math.hypot(a[0]-x,a[1]+r-y,a[2]-z,b[0]-u,b[1]+r-h,b[2]-v)<1e-6),
        pond.name+' missing balance log')
    }
    ponds++
  }
  for(const t of d.survey.ground_shortcuts){
    shapes.length=0
    buildShortcuts({survey:{ground_shortcuts:[t]}},kit)
    if(t.barrier_XZ.length){
      assert.ok(shapes.length,t.id+' missing barrier')
      const [x,z]=t.travel_XZY[1]
      assert.equal(shortcutBlocked(t,x,z),true,t.id+' walk trigger')
      assert.equal(shortcutBlocked(t,x,z,true),false,t.id+' projectile opening')
      for(const [u,v] of t.shortcut_XZY)assert.equal(shortcutBlocked(t,u,v),false,t.id+' blocked pad')
    }else assert.ok(water.ponds.some(p=>p.shortcut_id===t.id),t.id+' missing pond')
    routes++
  }
}
for(const d of data.districts){
  for(const g of d.survey.ground_shortcuts)assert.ok(!g.assembly.includes('vault crest')&&!/AG(01|04|05|08)A/.test(g.id))
  for(const p of d.survey.construction.water.ponds)if(p.shortcut_id)assert.ok(d.survey.ground_shortcuts.some(g=>g.id===p.shortcut_id))
}
assert.equal(routes,6)
console.log({districts:districts.length,ponds,crossings,routes})
