import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {Realm} from './realm.js'
import {addPracticePlayers} from './practice.js'
import {writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const realm=new Realm()
addPracticePlayers(realm)
const groups=new Map(),rivals=[]
for(const a of realm.sim.rivals){
 if(!a.species){rivals.push(a);continue}
 const key=[a.species,a.form,a.biome,a.dragonType,a.boss].join('|')
 if(!groups.has(key))groups.set(key,{a,n:0})
 groups.get(key).n++
}
const rows=[...groups.values()].sort((x,y)=>String(x.a.form).localeCompare(String(y.a.form)))
for(const id of realm.social.companions)rows.push({a:realm.players.get(id).hero,role:'Companion'})
for(const a of rivals)rows.push({a,role:'Rival'})
const bundle=await build({stdin:{resolveDir:process.cwd(),contents:`
import * as T from 'three'
import {makeActor} from './actors.js'
import {makeMonster} from './monsters.js'
import {makeMoonclaw} from './moonclaw-art.js'
import {attachSculpt} from './beast-rig.js'
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
renderer.setSize(256,256)
const scene=new T.Scene(),sun=new T.DirectionalLight(0xffefd8,2.2)
sun.position.set(-4,7,-5)
scene.background=new T.Color(0x29374a)
scene.add(sun,new T.HemisphereLight(0xfffaff,0xc6a599,1.75))
window.paint=async a=>{
 let m=a.species?makeMonster(a.species,a.dragonType,a.form,a.biome):makeActor({kind:'rival',style:a.style,color:a.color,variant:a.variant})
 if(['nyra','kaia','selene'].includes(a.boss))m=makeMoonclaw(a.boss)
 function draw(model,side=1){
 const root=model.root
 scene.add(root)
 model.update({...a,time:.54,dt:.016})
 root.updateMatrixWorld(true)
 const box=new T.Box3()
 root.traverseVisible(o=>{if(o.isMesh){if(o.isSkinnedMesh)o.skeleton.update();o.computeBoundingBox?.();o.geometry.computeBoundingBox();box.union((o.boundingBox||o.geometry.boundingBox).clone().applyMatrix4(o.matrixWorld))}})
 const c=box.getCenter(new T.Vector3()),camera=new T.OrthographicCamera(-1,1,1,-1,.01,100)
 camera.position.copy(c).add(new T.Vector3(10*side,6,-18*side));camera.lookAt(c);camera.updateMatrixWorld()
 const b=box.applyMatrix4(camera.matrixWorldInverse),s=b.getSize(new T.Vector3())
 camera.zoom=1.9/Math.max(s.x,s.y);camera.updateProjectionMatrix()
 renderer.render(scene,camera)
 scene.remove(root)
 return renderer.domElement.toDataURL('image/webp',.93)
 }
 const out=[['Local',draw(m),draw(m,-1)]]
 if(a.boss||a.dragonType||['skeleton','giant'].includes(a.form)){
 const model=attachSculpt(a,m)
 for(let i=0;i<500&&!model.root.userData.sculpt;i++)await new Promise(r=>setTimeout(r,20))
 if(!model.root.userData.sculpt)throw Error(a.name)
 out.push([model.root.userData.sculpt,draw(model),draw(model,-1)])
 }
 return out
}`},bundle:true,write:false})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage()
 p.on('console',m=>{if(m.type()==='error')console.log(m.text())})
 await p.route('**/*',r=>{
 const path=new URL(r.request().url()).pathname
 if(path==='/')return r.fulfill({contentType:'text/html',body:'<body></body>'})
 if(/^\/studio\/studio-[a-z]+\.glb$/.test(path))return r.fulfill({path:resolve('.'+path)})
 return r.abort()
 })
 await p.goto('http://proof.invalid/')
 await p.addScriptTag({content:bundle.outputFiles[0].text})
 let html='<meta charset=utf-8><title>Riftmarch · Encounter atlas</title><style>body{background:#111927;color:#e2ecff;font:15px system-ui;margin:24px}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:10px}figure{margin:0;background:#1e2b3e;padding:8px}img{width:50%}small{display:block;color:#9ec9dd}</style><h1>Riftmarch · Encounter atlas</h1><p>'+groups.size+' creature variants across '+(realm.sim.rivals.length-rivals.length)+' spawns · '+rivals.length+' rivals · '+realm.social.companions.size+' companions. Portraits scaled to fit. Studio models follow their local versions.</p><main>'
 let count=0
 for(const {a,n,role} of rows){
 const pics=await p.evaluate(a=>window.paint(a),a)
 for(const [source,url,back] of pics){
 html+='<figure><img src="'+url+'"><img src="'+back+'"><b>'+a.name+'</b><small>'+[role,a.species,a.form,a.biome,a.dragonType,a.boss,n?'×'+n:a.id].filter(Boolean).join(' · ')+'</small>'+source+'</figure>'
 count++
 }
 }
 writeFileSync('../../outputs/Riftmarch-mob-proof.html',html+'</main>')
 console.log(groups.size,rivals.length,rows.length,count)
 await p.setViewportSize({width:1120,height:800})
 await p.setContent(html+'</main>')
 await p.addStyleTag({content:'main{grid-template-columns:repeat(6,1fr)}figure{font-size:9px;padding:2px}'})
 await p.screenshot({path:'../../outputs/Riftmarch-mob-proof.png',fullPage:true})
}finally{await browser.close()}

