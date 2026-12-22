import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import {readFile} from 'node:fs/promises'
const list=process.argv.slice(2)
const script=(await build({stdin:{contents:`
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
window.render=async files=>{
 const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
 const w=325,h=265
 renderer.setSize(w*files.length,h*2)
 document.body.style.margin=0
 document.body.appendChild(renderer.domElement)
 renderer.setClearColor(0x212332)
 renderer.setScissorTest(true)
 for(const [i,f] of files.entries()){
  const {scene}=await new GLTFLoader().parseAsync(Uint8Array.from(atob(f),c=>c.charCodeAt(0)).buffer,'')
  const box=new T.Box3().setFromObject(scene),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3())
  console.log(i,size.toArray(),center.toArray())
  const light=new T.DirectionalLight(0xffeee1,2.2)
  light.position.set(-5,6,5)
  scene.add(new T.HemisphereLight(0xf2fbff,0xe5bdb3,1.62),light)
  for(let j=0;j<2;j++){
   const z=Math.max(size.y,size.x*h/w,size.z*h/w)*.56,s=z*w/h
   const camera=new T.OrthographicCamera(-s,s,z,-z,.001,z*20)
   camera.position.copy(center).add(new T.Vector3(j?z*5:0,z*.6,j?0:z*5))
   camera.lookAt(center)
   renderer.setScissor(i*w,(1-j)*h,w,h);renderer.setViewport(i*w,(1-j)*h,w,h)
   renderer.render(scene,camera)
  }
 }
}`,resolveDir:process.cwd()},write:false,bundle:true})).outputFiles[0].text
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:325*list.length,height:530}})
 page.on('console',msg=>{if(msg.type()==='log')console.log(msg.text())})
 await page.addScriptTag({content:script})
 await page.evaluate(async files=>window.render(files),await Promise.all(list.map(f=>readFile(f,'base64'))))
 await page.screenshot({path:'../gearqa.png'})
}finally{await browser.close()}

