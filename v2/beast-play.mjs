import {chromium} from 'playwright-core'
import fs from 'node:fs'
import http from 'node:http'
import assert from 'node:assert/strict'
const dir='../graphics/beasts/',stage=dir+'stage/'
const server=http.createServer((q,r)=>{
 if(q.url.startsWith('/play')){r.setHeader('Content-Type','text/html');return fs.createReadStream(stage+'Solo.html').pipe(r)}
 if(/^\/studio\/[\w-]+\.glb$/.test(q.url)&&fs.existsSync('.'+q.url))return fs.createReadStream('.'+q.url).pipe(r)
 r.end()
})
await new Promise(done=>server.listen(0,'127.0.0.1',done));server.unref()
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage','--mute-audio']})
try{
 const p=await b.newPage({viewport:{width:1250,height:790}}),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error'||m.text().includes('Using local monster'))errors.push(m.text().slice(0,300))})
 p.setDefaultTimeout(110000)
 await p.goto('http://127.0.0.1:'+server.address().port+'/play?profile=dev#test')
 await p.waitForFunction(()=>window.testGame?.view!=null)
 await p.evaluate(()=>{const {game:g,view:v}=testGame;g.update=()=>{};g.weather='Clear';v.setQuality('high')})
 for(const key of process.argv.slice(2)){
  const [who,zoom='1.43',pitch='.39',yaw='.41']=key.split(':')
  let id=await p.evaluate(([who,zoom,pitch,yaw])=>{
   const {game:g,view:v}=testGame,a=g.rivals.find(a=>a.dragonType===who||a.name===who)
   if(!a)throw Error(who)
   Object.assign(g.hero,{x:a.x+1.5,z:a.z+(who==='twin'?2.5:4.5),yaw:Math.PI,hp:g.hero.maxHp})
   Object.assign(a,{yaw,dead:0,hp:a.maxHp})
   v.resetCamera();Object.assign(v,{yaw:0,pitch,zoom});return a.id
  },[who,+zoom,+pitch,+yaw])
  await p.waitForFunction(id=>testGame.view.models.get(id)?.root?.parent!=null,id)
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r)))))
  const info=await p.evaluate(id=>{let v=testGame.view,m=v.models.get(id),marks=new Set();m.root.traverse(o=>{if(o.geometry)marks.add(o.geometry.userData.finish)});return [m.root.position.toArray(),[...marks],v.quality]},id)
  console.log(who,info)
  await p.screenshot({path:dir+'final-'+who.replaceAll(' ','-')+'.jpg',quality:94,timeout:100000})
 }
 console.log(errors.slice(0,3));assert.equal(errors.length,0)
}finally{await b.close()}
