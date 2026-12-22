import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import {writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='../graphics/blackpine'
mkdirSync(dir,{recursive:true})
const source=`
import * as T from 'three'
import {DUNGEONS,prepareDungeons,dungeonPath,dungeonWalkable} from './dungeons.js'
import {createEntry} from './entry-scene.js'
import {elevation} from './passes.js'
prepareDungeons()
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
renderer.setSize(960,576)
const scene=new T.Scene(),entry=createEntry(DUNGEONS[4].room)
scene.background=new T.Color(0x161827)
scene.add(entry.root,new T.HemisphereLight(0xf3f3ff,0xedd0ac,1.27))
const sun=new T.DirectionalLight(0xffedc7,1.65)
sun.position.set(-3,8,4)
scene.add(sun)
window.approach=()=>{
 const start={x:6640,z:-199},points=[start,...dungeonPath(start.x,start.z,6640,-253)]
 const views={},camera=new T.PerspectiveCamera(50,960/576,.1,185)
 let count=0
 for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i]
   const at=z=>a.x+(b.x-a.x)*(z-a.z)/(b.z-a.z)
   for(const [name,z,dx,dz,h] of [['gate',-199,6,8,6],['aisle',-213,9,12,8],['turn',-232,-6,9,7],['bridge',-241,4,7,5],['court',-253,7,9,6]]){
     if(z<=a.z&&z>=b.z)views[name]=[at(z),z,dx,dz,h]
   }
   const n=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)*2)
   for(let j=0;j<=n;j++){
     const z=a.z+(b.z-a.z)*j/n,x=at(z),y=elevation(x,z)
     if(!dungeonWalkable(x,z)||!Number.isFinite(y))throw Error('blocked '+x+' '+z)
     camera.position.set(x+4,y+5,z+7);camera.lookAt(x,y+1.3,z)
     camera.updateMatrixWorld();entry.update(camera,{x,z},count++*.04)
   }
 }
 if(Object.keys(views).length!==5)throw Error('incomplete approach')
 return {views,count}
}
window.take=([x,z,dx,dz,h])=>{
 const y=elevation(x,z)
 const camera=new T.PerspectiveCamera(50,960/576,.1,185)
 camera.position.set(x+dx,y+h,z+dz)
 camera.lookAt(x,y+1.3,z)
 camera.updateMatrixWorld()
 entry.update(camera,{x,z},.6)
 renderer.render(scene,camera)
 const stats=renderer.info.render
 if(renderer.getContext().getError())throw Error('webgl')
 return [renderer.domElement.toDataURL('image/jpeg',.94).split(',')[1],stats.calls,stats.triangles]
}`
const moving=process.argv.includes('--approach')
const bundle=await build({stdin:{contents:source,resolveDir:process.cwd()},bundle:true,write:false,define:{__STUDIO_FILES__:'[]'}})
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
 const page=await browser.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'}))
 await page.goto('http://127.0.0.1:43734/')
 await page.addScriptTag({content:bundle.outputFiles[0].text})
 const {views:route,count}=moving?await page.evaluate(()=>window.approach()):{}
 if(moving)console.log('approach samples',count,route)
 for(const [name,pose] of Object.entries(moving?route:{yard:[6640,-267,4,7,4],landing:[6640,-199,6,8,6],cells:[6686,-330,8,9,9],battery:[6845,-680,4,6,4],tower:[6791,-1060,6,8,7]})){
   const [bytes,calls,triangles]=await page.evaluate(pose=>window.take(pose),pose)
   assert.deepEqual(errors,[])
   assert(triangles>0&&calls>0)
   writeFileSync(dir+'/'+name+'.jpg',Buffer.from(bytes,'base64'))
   console.log(name,calls,triangles)
 }
}finally{await browser.close()}
