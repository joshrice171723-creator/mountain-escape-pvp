// Isolated rendering of the mine builders, the actual world primitive emitters,
// portal materials, ore models and creature rigs. This never opens a save.
import {createHash} from 'node:crypto'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const output=resolve(process.env.RIFT_TEST_OUTPUT||'../mine-inspection')
await mkdir(output,{recursive:true})
const world=await readFile('world.js','utf8')
const primitives=world.slice(world.indexOf('  let seed=16237;'),world.indexOf('  const wood=0x65351f'))
assert(primitives.includes('function beam('))
const source=`
import * as THREE from 'three'
import {insidePilot,outsidePilot} from './pilot-art.js'
import {waterSurface} from './water-surface.js'
import {stands} from './mine-stands.mjs'
import {mineZones} from './mine-cards.js'
import {MINE_GATES,mineLine} from './mines.js'
import {buildMines} from './mine-art.js'
import {buildPortals} from './portal-art.js'
import {updateMiningArt} from './mining-art.js'
import {creatureArt} from './dungeon-creatures.js'
import {Game} from './game.js'
import {Realm} from './realm.js'
import {mineDeath,advanceMine} from './mine-life.js'
import {floors} from './mine-floor.js'
import {mineWalkable,mineClearance} from './mines.js'
import {liveAlder} from './live-alder.js'
import {fishingMarkers} from './fishing-ui.js'
const game=new Game(),realm=new Realm(null,()=>false,{encounters:true}),guest=realm.join('inspector','Inspector')
realm.join('observer','Observer')
const scene=new THREE.Scene()
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
const w=528,h=312,output=document.createElement('canvas'),ctx=output.getContext('2d')
document.body.style.margin=0;document.body.append(output)
renderer.setSize(w,h)
renderer.setClearColor(0x14121c)
const camera=new THREE.PerspectiveCamera(49,w/h,.1,123)
const sun=new THREE.DirectionalLight(0xffe9c5,1.85)
sun.position.set(-5,8,3)
scene.add(sun,new THREE.HemisphereLight(0xfff1e0,0x9fa1ca,1.28))
scene.fog=new THREE.FogExp2(0x191422,.023)
function make(){
  ${primitives}
  const tools={tri,quad,box,beam,post,shape,rock,gem,chip,r,pick,layer(name){cells=name==='light'?light:terrain}}
  buildMines(tools,scene)
  const portal=buildPortals(scene,MINE_GATES.filter(g=>g.x>930),tools)
  for(const pool of [terrain,light]){
    const props={vertexColors:true,side:THREE.DoubleSide}
    const mat=pool===light?new THREE.MeshBasicMaterial(props):new THREE.MeshLambertMaterial({...props,flatShading:true})
    for(const data of pool.values()){
      const geo=new THREE.BufferGeometry()
      geo.setAttribute('position',new THREE.Float32BufferAttribute(data.p,3))
      geo.setAttribute('color',new THREE.Float32BufferAttribute(data.c,3))
      geo.setIndex(data.main)
      geo.computeVertexNormals()
      scene.add(new THREE.Mesh(geo,mat))
    }
  }
  return portal
}
const portals=make()
const view={scene,game,scope:false,project:()=>({visible:false})}
const pose={hp:100,time:.4,equipped:{armor:'plate1',helm:'helm1',legs:'legs1',boots:'boots1',gloves:'gloves1'}}
const hero=liveAlder(pose)
hero.update(pose);scene.add(hero.root)
const active=new Map()
const banks=fishingMarkers(scene,()=>0)
const candidates=(multiplayer,world=false)=>!multiplayer?game.rivals:world?realm.sim.rivals:realm.snapshot('inspector',0,false).rivals
function show(a,px,pz){
  let model=active.get(a.id)
  if(!model){model=creatureArt(a);scene.add(model.root);active.set(a.id,model)}
  model.root.visible=true;model.root.position.set(a.x,0,a.z)
  model.root.rotation.y=Math.atan2(px-a.x,pz-a.z)
  model.update({...a,time:.45,dt:.04})
}
function resetScene(x,z){
  for(const obj of active.values())obj.root.visible=false
  Object.assign(game.hero,{x,z});Object.assign(guest.hero,{x,z})
  hero.root.position.set(x,0,z)
  portals(.4,game.hero);updateMiningArt(view)
  banks(view,true,[])
}
function viewpoint(tx,tz,scale,prefer=0){
  for(let n=0;n<16;n++){
    const angle=prefer+n*Math.PI/8
    const x=Math.floor(tx+Math.sin(angle)*scale)+.5,z=Math.floor(tz+Math.cos(angle)*scale)+.5
    const cx=x+Math.sin(angle)*3.8-Math.cos(angle)*1.26,cz=z+Math.cos(angle)*3.8+Math.sin(angle)*1.26
    if(mineWalkable(x,z)&&mineLine(x,z,tx,tz)&&mineLine(tx,tz,cx,cz)&&mineClearance(cx,cz,1.28))return [x,z]
  }
  throw Error('No camera route '+tx+' '+tz)
}
window.inspect=({mode,multiplayer})=>{
  output.width=w*2;output.height=(h+22)*4
  renderer.setSize(w,h)
  scene.fog=new THREE.FogExp2(0x191422,.023);hero.root.visible=true
  const reports=[]
  for(const [index,zone] of mineZones.entries()){
    const card=mode==='wanderer'?zone.groups.find(c=>c.wanderer):
      mode==='center'?zone.groups[[22,35,34,32][index]-1]:
      mode==='cluster'?zone.groups[[22,21,35,32][index]-1]:mode==='perimeter'?zone.groups.find(c=>c.kind==='Silver'):zone.groups[0]
    const gate=MINE_GATES.find(g=>g.id.startsWith('mine-out')&&g.name.includes(zone.name))
    const [point,title]=zone.features[2]
    const ore=stands.find(([id])=>id[0]===zone.id.at(-1))
    const [tx,tz]=mode==='extract'||mode==='elevated'?ore[1]:mode==='entry'?[gate.x,gate.z]:mode==='bank'?zone.features[0][0]:mode==='landmark'?point:card.pts[0]
    const [px,pz]=mode==='extract'?ore[2]:mode==='cover'||mode==='camp'?card.pull[0]:mode==='wanderer'?viewpoint(tx,tz,5,index===2?Math.PI/2:0):viewpoint(tx,tz,mode==='entry'?5:mode==='bank'?3:5,mode==='bank'||mode==='landmark'?Math.PI:0)
    const dx=px-tx,dz=pz-tz,len=Math.hypot(dx,dz)
    resetScene(px,pz)
    hero.root.rotation.y=Math.atan2(-dx,-dz)
    let count=0
    for(const a of candidates(multiplayer))if(a.mineSlot&&a.hp>0&&Math.hypot(a.x-tx,a.z-tz)<33){
      show(a,px,pz)
      count++
    }
    for(const col of [0,1]){
      const y=index*(h+22)
      if(mode==='cover'){
        camera.position.set(tx+(col?-2.7:6.6),col?2.25:3.42,tz+(col?.52:7.35))
        camera.lookAt(tx+3.7,1.28,tz-.65)
      }else if(!col){
        camera.position.set(px+(dx*3.8-dz*1.26)/len,mode==='elevated'?10:mode==='landmark'?4.5:3.75,pz+(dz*3.8+dx*1.26)/len)
        camera.lookAt(tx,mode==='landmark'?2.24:1.42,tz)
      }else{
        const [u,v]=mode==='wanderer'?card.route[1]:[tx,tz]
        camera.position.set((tx+u)/2,mode==='wanderer'?25:20,(tz+v)/2+.001)
        camera.lookAt((tx+u)/2,0,(tz+v)/2)
      }
      camera.updateMatrixWorld()
      renderer.render(scene,camera)
      ctx.drawImage(renderer.domElement,col*w,y)
      ctx.fillStyle='#14151e';ctx.fillRect(col*w,y+h,w,22)
      ctx.fillStyle='#f4dec3';ctx.font='13px sans-serif'
      const name=mode==='extract'||mode==='elevated'?ore[0]+' '+mode:mode==='landmark'?title:mode==='entry'?gate.name:mode==='bank'?zone.features[0][1]:card.card
      ctx.fillText((multiplayer?'Realm':'Solo')+' / '+zone.name+' / '+name+' / '+(mode==='cover'?(col?'Reverse':'Side'):(col?'Overhead':'Player'))+' '+tx+', '+tz,col*w+9,y+h+15)
      if(renderer.getContext().getError())throw Error(zone.name)
    }
    reports.push([zone.id,card.card,mineLine(px,pz,tx,tz),tx,tz,count])
  }
  return reports
}
window.census=({index,multiplayer,respawn})=>{
  const zone=mineZones[index],ring=floors[index].rings[0]
  const rows=candidates(multiplayer,true).filter(a=>a.mineZone===zone.id)
  if(rows.length!==zone.groups.reduce((n,c)=>n+c.pts.length,0))throw Error('Census '+zone.id)
  const sim=multiplayer?realm.sim:game
  resetScene(0,3)
  if(respawn){
    sim.worldTick=(sim.worldTick||0)+1
    for(const a of rows){a.hp=0;mineDeath(a);a.mineUntil=Date.now()-1}
    for(const a of rows){
      advanceMine(sim,a,.6)
      if(!a.hp||a.x!==a.home.x||a.z!==a.home.z)throw Error('Unrestored slot '+a.mineSlot)
    }
  }
  const X=ring.map(p=>p[0]),Z=ring.map(p=>p[1])
  const x=Math.min(...X)-3,z=Math.min(...Z)-3,dx=Math.ceil(Math.max(...X)-x+3),dz=Math.ceil(Math.max(...Z)-z+3)
  const pixels=7
  scene.fog=null;hero.root.visible=false
  for(const a of rows)show(a,a.x,a.z+1)
  for(const obj of view.miningModels)obj.visible=obj.position.x>=x&&obj.position.x<=x+dx&&obj.position.z>=z&&obj.position.z<=z+dz
  const cam=new THREE.OrthographicCamera(0,dx,0,-dz,.1,201)
  cam.position.set(x,120,z);cam.up.set(0,0,-1);cam.lookAt(x,0,z)
  renderer.setSize(dx*pixels,dz*pixels)
  renderer.render(scene,cam)
  output.width=dx*pixels;output.height=dz*pixels+30
  ctx.fillStyle='#12151d';ctx.fillRect(0,0,output.width,output.height)
  ctx.drawImage(renderer.domElement,0,30)
  ctx.font='bold 17px sans-serif';ctx.fillStyle='#fff4de'
  ctx.fillText((multiplayer?'Realm':'Solo')+' / '+zone.name+' / '+(respawn?'Respawn':'Spawn')+' / '+rows.length+' slots / 7 px per tile',14,21)
  for(const [i,c] of zone.groups.entries()){
    const [u,v]=c.pts[0],a=(u-x)*pixels,b=(v-z)*pixels+30
    ctx.strokeStyle='#ffedb9';ctx.lineWidth=1.05
    ctx.beginPath();ctx.moveTo(a,b-5);ctx.lineTo(a+8,b-15);ctx.stroke()
    ctx.font='bold 13px sans-serif';ctx.lineWidth=3;ctx.strokeStyle='#131622'
    ctx.strokeText('G'+(i+1),a+8,b-15);ctx.fillText('G'+(i+1),a+8,b-15)
  }
  return {width:output.width,height:output.height,slots:rows.length,zone:zone.id}
}
`
const bundle=await build({stdin:{contents:source,resolveDir:process.cwd()},bundle:true,write:false,define:{__STUDIO_FILES__:'[]'}})
const hash=async path=>createHash('sha256').update(await readFile(path)).digest('hex')
const sourceFiles=['mine-cards.js','mine-life.js','mine-cover.js','mines.js','mine-art.js','mine-props.js','mine-dressing.js','mine-strata.js','mine-inspect.mjs']
const sourceHashes=Object.fromEntries(await Promise.all(sourceFiles.map(async f=>[f,await hash(f)])))
const manifest={created:new Date().toISOString(),sourceHashes,
  method:'Isolated Game and two-player Realm with shared mine geometry, portal, gear and monster builders. Focus views use a Realm snapshot. Census uses server world actors at spawn and after forced timer expiry. Camera and lighting are inspection fixtures.',
  limits:'No public session, owner approval, live performance claim or final grade. Movement, death and combat checks are separate.',
  checks:{cluster:1,center:2,perimeter:3,wanderer:4,camp:5,cover:5},images:[]}
async function add(file,evidence){
  manifest.images.push({file,sha256:await hash(resolve(output,file)),...evidence})
}
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
  const page=await browser.newPage({viewport:{width:1056,height:1336}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
  await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'}))
  await page.goto('http://127.0.0.1:43733/')
  await page.addScriptTag({content:bundle.outputFiles[0].text})
  if(errors.length)throw Error(errors.join('\n'))
  const modes=process.argv.slice(2)
  for(const mode of modes.length?modes:['entry','camp','cover','landmark','bank','cluster','center','perimeter','wanderer','census']){
    for(const multiplayer of [mode==='elevated']){
      const prefix=multiplayer?'realm-':'solo-'
      if(mode==='census'){
        for(const index of [0,1,2,3])for(const respawn of [false,true]){
          const report=await page.evaluate(opts=>window.census(opts),{index,multiplayer,respawn})
          console.log(prefix,report.zone,respawn,report.slots)
          const name=prefix+report.zone+(respawn?'-respawn':'-spawn')
          await page.locator('canvas').screenshot({path:resolve(output,name+'.jpg'),quality:93})
          await add(name+'.jpg',{mode,multiplayer,respawn,...report})
        }
      }else{
        const rows=await page.evaluate(opts=>window.inspect(opts),{mode,multiplayer})
        console.log(prefix,mode,rows)
        const file=prefix+mode+'.jpg'
        await page.screenshot({path:resolve(output,file),quality:90})
        await add(file,{mode,multiplayer,views:mode==='cover'?['side','reverse']:['player','overhead'],
          rows:rows.map(([zone,group,sight,x,z,count])=>({zone,group:manifest.checks[mode]?group:null,sight,x,z,nearby:count}))})
      }
    }
  }
  assert.deepEqual(errors,[])
  if(!modes.length)await writeFile(resolve(output,'mine-views.json'),JSON.stringify(manifest,null,2))
}finally{await browser.close()}
