// Render both live rigs on the same camera and light. No game saves or network.
import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const output=resolve(process.env.RIFT_TEST_OUTPUT||'../armor-inspection')
await mkdir(output,{recursive:true})
const src=String.raw`
import * as T from 'three'
import {ITEMS} from './game.js'
import {makeActor} from './actors.js'
import {liveAlder} from './live-alder.js'
import {equippedArt} from './equipped-art.js'
const scene=new T.Scene(),light=new T.DirectionalLight(0xffeed7,2.2)
light.position.set(-4,6,4)
scene.add(light,new T.HemisphereLight(0xfffaff,0xc1c7ee,1.65))
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
renderer.setClearColor(0x212935)
const h=298
const page=document.createElement('canvas'),ctx=page.getContext('2d')
document.body.style.margin=0;document.body.append(page)
const camera=new T.OrthographicCamera(-1.2,1.2,1.57,-1.57,.1,20)
camera.position.set(0,1.88,7);camera.lookAt(0,1.34,0)
const slots=['armor','helm','gloves','legs','boots','cape']
const full=t=>({armor:'plate'+t,helm:'fullHelm'+t,gloves:'gloves'+t,legs:'legs'+t,boots:'boots'+t,cape:'cape'+t,weapon:'sword'+t,shield:'shield'+t})
const sets=['Solace','Titan','Guardian','Templar','Assassin','Deadeye','Archmage','Oracle','Bloodforged']
const specialist=(name,grade)=>Object.fromEntries(slots.map(s=>[s,'kit'+name+grade+s]))
window.draw=sheet=>{
  const w=sheet==='motion'?342:228
  renderer.setSize(w,h)
  camera.right=w/190
  camera.left=-camera.right
  camera.updateProjectionMatrix()
  const groups={
    motion:[full(1),full(8),{...full(4),armor:'craftedHide3',weapon:'bow4',shield:null},
      {...full(5),armor:'craftedRobe2',weapon:'staff5',shield:null},specialist('Oracle','Veteran'),full(7)],
    rear:[full(1),full(8),full(9),full(10),full(11),full(12)],
    pilot:[full(1),full(8),{armor:'chain1',helm:'medHelm1'},{armor:'armor1',helm:'helm1'},{armor:'craftedHide2'},{armor:'craftedRobe1'}],
    metals:[2,4,5,6,3,7].map(full),signature:[8,9,10,11,12].map(full),
    entry:sets.map(name=>specialist(name,'Entry')),veteran:sets.map(name=>specialist(name,'Veteran')),
    mixed:[{weapon:'sword1',shield:'bookAstralCodex',helm:'medHelm2',armor:'craftedRobe4'},
      {armor:'chainRuin',helm:'underWardenvisor',gloves:'underBarkbracer',weapon:'sword1',shield:'buckler'},
      {armor:'underPyrecuirass',helm:'underRegentcrown',boots:'boots3',weapon:'sword1',shield:'towerShield'},{}]
  }
  const list=groups[sheet]
  page.width=w*list.length;page.height=(h+25)*2
  for(const [i,equipped] of list.entries())for(const j of [0,1]){
    const pose={equipped,armed:!!equipped.weapon,armored:!!equipped.armor,style:ITEMS[equipped.weapon]?.style??'melee',hp:100,time:.3,dt:.03}
    const actor=j?liveAlder(pose):makeActor({kind:'hero',trial:true,fitKit:equippedArt(equipped)})
    actor.update(pose)
    if(sheet==='motion'){
      for(let frame=0;frame<11;frame++)actor.update({...pose,moving:true,running:true,attack:frame*.054,time:frame*.03})
    }
    actor.root.rotation.y=sheet==='rear'?Math.PI-.24:sheet==='motion'?[-1.13,.73,.94,-.76,1.25,2.88][i]:.31
    scene.add(actor.root);renderer.render(scene,camera)
    if(renderer.getContext().getError())throw Error('WebGL '+sheet)
    const y=j*(h+25)
    ctx.drawImage(renderer.domElement,i*w,y)
    ctx.fillStyle='#101721';ctx.fillRect(i*w,y+h,w,25)
    ctx.font='14px sans-serif';ctx.fillStyle='#e3e8f1'
    ctx.fillText((j?'Human':'Dwarf')+' · '+(ITEMS[equipped.armor]?.name??'Bare'),i*w+8,y+h+17)
    scene.remove(actor.root);actor.dispose()
  }
  return page.width
}
`
const kit=await build({stdin:{contents:src,resolveDir:process.cwd()},define:{__STUDIO_FILES__:'[]'},bundle:true,write:false})
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
  const page=await browser.newPage({viewport:{width:2100,height:700}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
  await page.route('**/*',route=>{
    const path=new URL(route.request().url()).pathname
    if(path==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'})
    if(/^\/studio\/studio-[a-z]+\.glb$/.test(path))return route.fulfill({contentType:'model/gltf-binary',path:resolve('.'+path)})
    return route.abort()
  })
  await page.goto('http://127.0.0.1:43733/')
  await page.addScriptTag({content:kit.outputFiles[0].text})
  const sheets=process.argv.slice(2)
  for(const sheet of sheets.length?sheets:['pilot','metals','signature','entry','veteran','mixed','motion','rear']){
    const width=await page.evaluate(sheet=>window.draw(sheet),sheet)
    await page.screenshot({path:resolve(output,sheet+'.jpg'),quality:91,clip:{x:0,y:0,width,height:646}})
    console.log(sheet,width)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
