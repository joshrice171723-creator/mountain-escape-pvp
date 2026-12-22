import {readFile,writeFile} from 'node:fs/promises'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mineWalkable} from './mines.js'
// Reuse the inspection scene without the full census or writing any game save.
const [kit,world]=await Promise.all(['mine-inspect.mjs','world.js'].map(f=>readFile(f,'utf8')))
const primitives=world.slice(world.indexOf('  let seed=16237;'),world.indexOf('  const wood=0x65351f'))
const fixture=kit.split('const source=`')[1].split('function viewpoint(')[0].replace('${primitives}',()=>primitives)
assert(fixture.includes('buildMines(tools,scene)'))
import {createHash} from 'node:crypto'
const source=fixture+String.raw`
import {shaftOres} from './shaft-ores.js'
import {stands} from './mine-stands.mjs'
import {miningCommand} from './mining.js'
import {shotClear} from './combat-grid.js'
import {elevation} from './passes.js'
import {walkable,gridSweep,pathTo,nearestGrid} from './navigation.js'
const toPoint=([x,z])=>({x,z})
const range=values=>[Math.min(...values),Math.max(...values)].map(n=>+n.toFixed(4))
const meshes=scene.children.filter(n=>n.isMesh&&n.material?.vertexColors)
for(const mesh of meshes)mesh.geometry.computeBoundingBox()
const ruler=new THREE.Raycaster(),eye=new THREE.Vector3(),dir=new THREE.Vector3()
function top(x,z){
  eye.set(x,4,z);dir.set(0,-1,0);ruler.set(eye,dir)
  const hits=ruler.intersectObjects(meshes.filter(m=>{
    const b=m.geometry.boundingBox
    return x>=b.min.x&&x<=b.max.x&&z>=b.min.z&&z<=b.max.z
  }),false)
  return hits[0]?.point.y??0
}
function triangles(obj,offset){
  const out=[]
  obj.updateMatrixWorld(true)
  obj.traverseVisible(n=>{
    if(!n.isMesh)return
    const g=n.geometry
    for(let i=0;i<(g.index?.count??g.attributes.position.count);i+=3){
      const tri=[0,1,2].map(j=>n.getVertexPosition(g.index?g.index.getX(i+j):i+j,new THREE.Vector3()).applyMatrix4(n.matrixWorld).add(offset))
      out.push({tri,box:new THREE.Box3().setFromPoints(tri)})
    }
  })
  return out
}
const ray=new THREE.Ray(),hit=new THREE.Vector3()
function crosses(a,b){
  for(let j=0;j<3;j++){
    ray.origin.copy(a[j])
    const d=ray.direction.subVectors(a[(j+1)%3],a[j]).length()
    if(!d)continue
    ray.direction.normalize()
    if(ray.intersectTriangle(...b,false,hit)&&hit.distanceTo(ray.origin)<d-1e-6)return true
  }
  return false
}
// Only the 22 pairs identified by the original idle proximity pass.
// Keep the pair list stable when testing a new pose or adjusting an outcrop.
const activePairs=[
  ['W',11,3,'A--150.0--104.0'],['W',24,1,'Q--43.1--264.2'],['W',24,3,'Q--21.0--287.0'],
  ['X',4,1,'D-214.0--262.0'],['X',13,3,'S-280.1--203.9'],['X',17,1,'S-315.9--195.2'],
  ['X',27,1,'K-104.0--262.0'],['X',30,1,'D-174.9--285.4'],['X',30,3,'D-153.2--272.4'],['X',36,2,'C-56.0--177.8'],
  ['Y',12,2,'M-292.0--590.0'],['Y',18,2,'U-354.0--432.0'],['Y',22,1,'U-290.0--432.0'],
  ['Y',28,1,'N-74.0--595.8'],['Y',31,1,'M-269.9--612.8'],['Y',32,1,'M-234.1--604.1'],['Y',54,2,'E-292.0--738.0'],
  ['Z',8,2,'X--92.9--463.1'],['Z',14,1,'V--101.0--668.2'],['Z',17,2,'X--92.9--434.9'],
  ['Z',28,1,'X--57.1--426.2'],['Z',30,1,'W--186.0--575.8']
]
function tree(rows){
  const box=new THREE.Box3()
  for(const r of rows)box.union(r.box)
  if(rows.length<=8)return {box,rows}
  const size=box.getSize(new THREE.Vector3())
  const axis=size.x>size.y&&size.x>size.z?'x':size.z>size.y?'z':'y'
  rows.sort((a,b)=>a.box.min[axis]-b.box.min[axis])
  const cut=rows.length>>1
  return {box,left:tree(rows.slice(0,cut)),right:tree(rows.slice(cut))}
}
function overlap(p,node){
  if(!p.box.intersectsBox(node.box))return false
  if(node.rows)return node.rows.some(q=>p.box.intersectsBox(q.box)&&(crosses(p.tri,q.tri)||crosses(q.tri,p.tri)))
  return overlap(p,node.left)||overlap(p,node.right)
}
window.activeAudit=()=>{
  const result={pairs:activePairs.length,modes:{},contacts:[],method:'Visible creature and ore triangle edges. Actor root Y adds 0.032 as in view.js. Attack sampled at the home tile in eight compass directions and toward the vein. Approach follows the last legal grid step into the home from the side opposite the ore. Sampled poses only.'}
  updateMiningArt(view)
  const rounded=n=>+n.toFixed(4)
  for(const mode of ['solo','realm']){
    const counters=result.modes[mode]={actors:0,attack:0,approach:0,contactPoses:0,unavailable:[]}
    for(const [zone,group,slot,key] of activePairs){
      const id='mine-M12'+zone+'-1-G'+group+'-'+slot,ore='shaft'+key
      const site=view.miningModels.find(m=>m.userData.id===ore)
      const home=game.rivals.find(a=>a.id===id)
      if(!site||!home)throw Error(id+' '+ore)
      Object.assign(guest.hero,{x:home.x,z:home.z})
      const a=candidates(mode==='realm').find(a=>a.id===id)
      if(!a||a.x!==home.x||a.z!==home.z)throw Error('Missing matched actor '+id)
      counters.actors++
      site.visible=true
      const stone=tree(triangles(site,new THREE.Vector3()))
      const x=site.position.x,z=site.position.z
      const model=creatureArt(a)
      const heading=Math.atan2(x-a.x,z-a.z)
      const record={mode,id,ore,home:[a.x,a.z],outcrop:[x,z],hits:{}}
      function sample(kind,turn,phase,u,v){
        counters[kind]++
        model.root.rotation.y=turn
        const offset=new THREE.Vector3(u,elevation(u,v)+.032,v)
        if(!triangles(model.root,offset).some(p=>overlap(p,stone)))return
        counters.contactPoses++
        const row=record.hits[kind]??={count:0,first:{turn:rounded(turn),phase,actor:[u,v].map(rounded),point:hit.toArray().map(rounded)}}
        row.count++
      }
      for(const attack of [.9,.7,.5,.3,.1]){
        model.update({...a,attack,moving:false,dt:.04,time:1-attack,reviewGait:0})
        for(let k=0;k<9;k++)sample('attack',k===8?heading:k*Math.PI/4,attack,a.x,a.z)
      }
      const options=Array.from({length:8},(_,k)=>[Math.round(Math.sin(k*Math.PI/4)),Math.round(Math.cos(k*Math.PI/4))])
      const score=([dx,dz])=>((x-a.x)*dx+(z-a.z)*dz)/Math.hypot(dx,dz)
      const step=options.sort((p,q)=>score(q)-score(p)).find(([dx,dz])=>score([dx,dz])>0&&gridSweep(a,a.x-dx,a.z-dz,a.x,a.z))
      if(!step)counters.unavailable.push(id)
      else{
        const [dx,dz]=step,turn=Math.atan2(dx,dz)
        for(let j=0;j<=8;j++){
          const t=j/8
          model.update({...a,attack:0,moving:true,dt:.075,time:t*.6,reviewGait:t*Math.PI*Math.hypot(dx,dz)})
          sample('approach',turn,t,a.x-dx*(1-t),a.z-dz*(1-t))
        }
      }
      if(Object.keys(record.hits).length)result.contacts.push(record)
    }
  }
  return result
}
window.audit=()=>{
  const report={modes:{},issues:{}}
  function issue(key,id){(report.issues[key]??=[]).push(id)}
  const rails=mineZones.flatMap(z=>z.groups.filter(c=>c.rail))
  const low=[],high=[],pull=[]
  for(const c of rails){
    for(const [x,z] of c.rail){
      const y=top(x,z);low.push(y)
      if(y<.3||y>.92)issue('low-height',c.card)
    }
    const h=top(...c.screen);high.push(h)
    if(h<2.4||h>3)issue('screen-height',c.card)
    for(const pt of c.pull){
      const y=top(...pt);pull.push(y)
      if(y>.42)issue('pull-height',c.card)
    }
  }
  report.cover={rails:rails.length,cells:low.length,railCenterY:range(low),pillarCenterY:range(high),pullY:range(pull)}
  const roster=game.rivals.filter(a=>a.mineSlot)
  const same=realm.sim.rivals.filter(a=>a.mineSlot)
  const heights=[],widths=[],bottoms=[],radii=[],extents=[],standsY=[]
  const point=new THREE.Vector3()
  let vertices=0
  report.orePairs=[]
  updateMiningArt(view)
  for(const a of roster){
    const b=same.find(b=>b.id===a.id)
    if(!b||['x','z','name','level','variant','form','species','gridFootprint'].some(k=>a[k]!==b[k]))issue('roster-mismatch',a.id)
    const model=creatureArt(a)
    model.update({...a,time:.45,dt:.04})
    model.root.updateMatrixWorld(true)
    let radius=0,foot=0,min=Infinity,max=-Infinity
    model.root.traverseVisible(obj=>{
      if(!obj.isMesh)return
      const pos=obj.geometry.attributes.position
      for(let i=0;i<pos.count;i++){
        obj.getVertexPosition(i,point).applyMatrix4(obj.matrixWorld)
        vertices++
        const r=point.x**2+point.z**2
        radius=Math.max(radius,r)
        if(point.y<.24)foot=Math.max(foot,r)
        min=Math.min(min,point.y);max=Math.max(max,point.y)
      }
    })
    radius=Math.sqrt(radius);foot=Math.sqrt(foot)
    if(!Number.isFinite(radius+foot+min+max)||max-min<.08||!model.authored)issue('mesh',a.id)
    heights.push(max-min);widths.push(radius*2);bottoms.push(min);radii.push(foot)
    const center=top(a.x,a.z);standsY.push(center)
    if(center>.42)issue('raised-home',a.id)
    if(!mineClearance(a.x,a.z,radius))issue('wall-radius',a.id)
    if(!mineWalkable(a.x,a.z)||elevation(a.x,a.z)!==0)issue('invalid-standing',a.id)
    for(const c of rails)for(const [x,z] of [...c.rail,c.screen]){
      const d=Math.hypot(Math.max(0,Math.abs(x-a.x)-.5),Math.max(0,Math.abs(z-a.z)-.5))
      if(d<radius)issue('cover-radius',a.id)
    }
    for(const [id,x,z] of shaftOres)if(Math.hypot(x-a.x,z-a.z)<radius+1.4){
      const obj=view.miningModels.find(m=>m.userData.id===id)
      obj.visible=true
      const stone=triangles(obj,new THREE.Vector3())
      const size=Math.max(...stone.flatMap(p=>p.tri.map(t=>Math.hypot(t.x-x,t.z-z))))
      const margin=Math.hypot(a.x-x,a.z-z)-radius-size
      const flags=[]
      for(let facing=0;facing<(margin<0?8:1);facing++){
        model.root.rotation.y=facing*Math.PI/4
        const actor=triangles(model.root,new THREE.Vector3(a.x,0,a.z))
        const contacts=[]
        for(const p of actor)for(const q of stone){
          if(!p.box.intersectsBox(q.box))continue
          if(crosses(p.tri,q.tri)||crosses(q.tri,p.tri))contacts.push(hit.y)
        }
        if(contacts.length)flags.push([facing,...range(contacts)])
      }
      report.orePairs.push({actor:a.id,id,contacts:flags.length,rotationMargin:+margin.toFixed(4),limit:+((Math.hypot(a.x-x,a.z-z)-radius-.03)/size).toFixed(3),flags})
      if(flags.length)issue('ore-mesh',a.id)
    }
    for(const prev of extents){
      const d=Math.hypot(prev.x-a.x,prev.z-a.z)
      if(d<radius+prev.radius)issue('pose-radius',a.id+' '+prev.id)
      if(d<foot+prev.foot)issue('foot-radius',a.id+' '+prev.id)
    }
    extents.push({id:a.id,x:a.x,z:a.z,radius,foot})
  }
  report.idle={slots:roster.length,realmSlots:same.length,species:new Set(roster.map(a=>a.name)).size,vertices,height:range(heights),bottomY:range(bottoms),sweptDiameter:range(widths),footRadius:range(radii),staticSurfaceAtHomeY:range(standsY)}
  for(const [mode,g] of [['solo',game],['realm',guest]]){
    g.mineXP=13034431;g.hero.bag=[]
    const heights=[]
    let paths=0,active=0,clear=0,blocked=0
    for(const [node,[x,z],[u,v],exit] of stands){
      const [id]=shaftOres.find(([,a,b])=>a===x&&b===z)
      const gate=MINE_GATES.find(t=>t.id.startsWith('mine-out')&&t.name.endsWith(' - '+exit))
      let p=nearestGrid(null,gate.x,gate.z)
      let route=pathTo(p.x,p.z,u,v)
      for(let j=0;j<4&&route.reason==='waiting';j++)route=pathTo(p.x,p.z,u,v)
      if(route.every(q=>{const ok=gridSweep(null,p.x,p.z,q.x,q.z);p=q;return ok})&&p.x===u&&p.z===v)paths++
      else issue(mode+'-route',node)
      Object.assign(g.hero,{x:u,z:v})
      if(!miningCommand(g,'mine',id))issue(mode+'-command',[node,g.miningStatus])
      else active++
      miningCommand(g,'stop')
      view.game=g;updateMiningArt(view)
      const rock=view.miningModels.find(m=>m.userData.id===id)
      if(!rock?.visible||rock.geometry!==rock.userData.vein||!mineLine(x,z,u,v))issue(mode+'-ore-visibility',node)
      const y=top(u,v);heights.push(y)
      if(y>.42||elevation(u,v)!==0)issue(mode+'-stand-height',node)
    }
    for(const c of rails){
      const a=toPoint(c.pull[0]),b=toPoint(c.pts[0])
      Object.assign(g.hero,a)
      const shooter=mode==='realm'?realm.snapshot('inspector',0,false).hero:g.hero
      if(shotClear(shooter,b,6)&&shotClear(b,shooter,6))clear++
      else issue(mode+'-sight',c.card)
      const [x,z]=c.screen
      if([[1,0],[0,1]].some(([dx,dz])=>{
        const p={x:x-dx,z:z-dz},q={x:x+dx,z:z+dz}
        return walkable(p.x,p.z)&&walkable(q.x,q.z)&&!shotClear(p,q,3)&&!shotClear(q,p,3)
      }))blocked++
      else issue(mode+'-screen',c.card)
    }
    report.modes[mode]={paths,active,workTileY:range(heights),clear,blocked}
  }
  return report
}
`
const bundle=await build({stdin:{contents:source,resolveDir:process.cwd()},bundle:true,write:false,define:{__STUDIO_FILES__:'[]'}})
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
  const page=await browser.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'}))
  await page.goto('http://127.0.0.1:43733/')
  await page.addScriptTag({content:bundle.outputFiles[0].text})
  if(process.argv.includes('--active')){
    const file='../audit/mine-geometry.json'
    const report=JSON.parse(await readFile(file,'utf8'))
    const hashes=Object.fromEntries(await Promise.all(Object.keys(report.hashes).map(async f=>[f,createHash('sha256').update(await readFile(f)).digest('hex')])))
    const active=await page.evaluate(()=>window.activeAudit())
    assert.deepEqual(errors,[])
    active.changedSinceIdle=Object.keys(hashes).filter(f=>hashes[f]!==report.hashes[f])
    active.hashes=hashes
    report.active=active
    await writeFile(file,JSON.stringify(report,null,2))
    console.log(JSON.stringify({modes:active.modes,contacts:active.contacts,changedSinceIdle:active.changedSinceIdle}))
  }else{
  const report=await page.evaluate(()=>window.audit())
  assert.deepEqual(errors,[])
  report.method='Isolated Game and Realm. Shared static meshes measured by downward ray at tile centers. Visible idle vertices measured once for matching roster. Radius is conservative through rotation. Foot band below 0.24 world units. Near ore pairs tested by triangle edge intersection in idle. Candidates with overlapping radii checked in eight directions. No movement or swing clearance claim.'
  report.nearOre={pairs:report.orePairs.length,intersections:report.orePairs.filter(p=>p.contacts).length,minimumRotationMargin:Math.min(...report.orePairs.map(p=>p.rotationMargin)),tightSeam:report.orePairs.find(p=>p.id==='shaftK-104.0--262.0'),eightDirections:report.orePairs.filter(p=>p.rotationMargin<0).length,candidates:report.orePairs.filter(p=>p.contacts)}
  delete report.orePairs
  report.hashes={}
  for(const f of ['mining-art.js','mine-cards.js','mine-cover.js','mine-strata.js','mine-dressing.js','dungeon-creatures.js','underground-art.js','monsters.js'])report.hashes[f]=createHash('sha256').update(await readFile(f)).digest('hex')
  await writeFile('../audit/mine-geometry.json',JSON.stringify(report,null,2))
  delete report.hashes;delete report.method
  for(const [key,v] of Object.entries(report.issues))report.issues[key]=[v.length,...v.slice(0,3)]
  console.log(JSON.stringify(report))
  }
}finally{await browser.close()}
