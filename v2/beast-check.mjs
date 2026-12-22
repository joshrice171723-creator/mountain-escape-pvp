import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import fs from 'node:fs'
import http from 'node:http'
const dir='../graphics/beasts/',rows=JSON.parse(fs.readFileSync('../texture85/rows.json'))
const script=(await build({stdin:{resolveDir:process.cwd(),contents:`
import * as T from 'three'
import {sunspireKit} from './sunspire-kit.js'
import {makeActor} from './actors.js'
import {creatureArt} from './dungeon-creatures.js'
import {makeVesper} from './vesper-motion.js'
import {makeMoonclaw} from './moonclaw-art.js'
import {attachSculpt} from './beast-rig.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
const loads=[],load=GLTFLoader.prototype.loadAsync
GLTFLoader.prototype.loadAsync=function(...args){let p=load.apply(this,args);loads.push(p);return p}
const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
r.setClearColor(0x645f59)
const s=new T.Scene(),l=new T.DirectionalLight(0xfff3df,2)
l.position.set(-3,5,4);s.add(l,new T.HemisphereLight(0xffffff,0xaaaabb,1.65))
window.draw=async ([a,size,angle,elevation,attack])=>{
 const state={...a,hp:100,dead:0,hurt:0,equipped:a.form==='knight'?sunspireKit(a):{},armed:a.form==='knight',armored:a.form==='knight',time:1,dt:.016,attack,moving:false}
 let model=a.boss==='dragon'?makeVesper():['nyra','kaia','selene'].includes(a.boss)?makeMoonclaw(a.boss):a.form==='knight'?makeActor({kind:'rival',trial:true}):creatureArt(state,a.court)
 if(a.boss!=='dragon'&&a.boss||a.dragonType||['skeleton','giant'].includes(a.form))model=attachSculpt(state,model)
 await Promise.all(loads)
 s.add(model.root);model.update(state);model.root.rotation.y=angle;model.root.updateMatrixWorld(true)
 let marks=new Set(),verts=0
 model.root.traverse(o=>{if(o.geometry){verts+=o.geometry.attributes.position.count;if(o.material.userData.knightFinish)marks.add("knight");if(o.geometry.userData.finish)marks.add(o.geometry.userData.finish)}o.skeleton?.update()})
 let b=new T.Box3().setFromObject(model.root,true),c=b.getCenter(new T.Vector3()),d=b.getSize(new T.Vector3()),h=Math.max(d.x,d.y,d.z*.6)*.56
 if(!Number.isFinite(h)||h<=0)throw Error(a.name)
 let cam=new T.OrthographicCamera(-h,h,h,-h,.01,1000)
 cam.position.copy(c).add(new T.Vector3(0,elevation*30,30));cam.lookAt(c)
 r.setSize(size,size);r.render(s,cam);s.remove(model.root);model.dispose?.()
 return {marks:[...marks],verts,calls:r.info.render.calls,tri:r.info.render.triangles,img:r.domElement.toDataURL('image/jpeg',.96).split(',')[1]}
}`},bundle:true,write:false})).outputFiles[0].text
const server=http.createServer((q,r)=>{if(q.url==='/favicon.ico')return r.end();if(q.url==='/')return r.end('<body></body>');if(!/^\/studio\/[\w-]+\.glb$/.test(q.url)){r.statusCode=404;return r.end()}fs.createReadStream('.'+q.url).pipe(r)}).listen(0,'127.0.0.1')
let b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
 let page=await b.newPage();page.on('pageerror',console.error);page.on('console',m=>{if(['warning','error'].includes(m.type())&&!m.text().includes('GPU stall'))console.log(m.text().slice(0,360))})
 await page.goto('http://127.0.0.1:'+server.address().port);await page.addScriptTag({content:script})
 const [prefix,size='400',angle='.32',elev='.13333',attack='0',...ids]=process.argv.slice(2)
 const results=[]
 for(let i of ids){
  let {img,...info}=await page.evaluate(a=>window.draw(a),[rows[i],+size,+angle,+elev,+attack])
  fs.writeFileSync(dir+prefix+i+'.jpg',Buffer.from(img,'base64'));results.push({i,name:rows[i].name,...info})
 }
 fs.writeFileSync(dir+prefix+'.json',JSON.stringify(results))
}finally{await b.close();server.close()}
