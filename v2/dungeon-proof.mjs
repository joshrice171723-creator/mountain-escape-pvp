import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import {writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const source=`
import * as T from 'three'
import {DUNGEONS,prepareDungeons} from './dungeons.js'
import {createEntry} from './entry-scene.js'
import {createHall} from './ashen-hall/scene.js'
import {elevation} from './passes.js'
import {liveAlder} from './live-alder.js'
import {creatureArt} from './dungeon-creatures.js'
import {attachSculpt} from './beast-rig.js'
import {monsterScale} from './creature-size.js'
prepareDungeons()
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
const w=572,h=350,gap=10,top=52
renderer.setSize(w,h)
renderer.setClearColor(0x161827)
const canvas=document.createElement('canvas')
canvas.width=w*2+gap*3
canvas.height=top+2*(h+35)
document.body.append(canvas)
const c=canvas.getContext('2d')
function text(value,x,y,size=14,color='#efd6a7'){
  c.font='600 '+size+'px sans-serif';c.fillStyle=color;c.fillText(value,x,y)
}
function map(data,mode,l,t){
  const rooms=data.rooms
  const minX=Math.min(...rooms.map(([x,z,w])=>x-w/2)),minZ=Math.min(...rooms.map(([x,z,w,d])=>z-d/2))
  const maxX=Math.max(...rooms.map(([x,z,w])=>x+w/2)),maxZ=Math.max(...rooms.map(([x,z,w,d])=>z+d/2))
  const s=Math.min(115/(maxX-minX),110/(maxZ-minZ))
  const X=x=>l+6+(x-minX)*s,Z=z=>t+6+(z-minZ)*s
  c.fillStyle='#091121ee';c.fillRect(l,t,127,122)
  c.fillStyle='#5c6b87'
  for(const [x,z,w,d] of rooms)c.fillRect(X(x-w/2),Z(z-d/2),Math.max(1,w*s),Math.max(1,d*s))
  c.fillStyle='#ffbb6e'
  for(const [x,z] of mode.homes)c.fillRect(X(x)-1,Z(z)-1,2.5,2.5)
  c.strokeStyle='#f8fcff';c.lineWidth=1.5
  c.strokeRect(X(data.target[0])-8,Z(data.target[1])-6,16,12)
}
let floor,index,scene
const pose={hp:100,time:.43,equipped:{armor:'plate1',helm:'helm1',legs:'legs1',boots:'boots1',gloves:'gloves1'}}
const player=liveAlder(pose)
player.update(pose)
window.captureFloor=data=>{
  c.fillStyle='#101824';c.fillRect(0,0,canvas.width,canvas.height)
  text(data.title,14,31,21,'#f4f3ee')
  text(data.group+'     Enemy '+data.target.join(', ')+'      Player '+data.hero.join(', '),510,30,15)
  const d=DUNGEONS[data.index]
  if(index!==data.index){
    index=data.index
    scene=new T.Scene()
    floor=index===7?createHall():createEntry(d.room)
    scene.add(floor.root,player.root,new T.HemisphereLight(0xf3f3ff,0xedd0ac,1.27))
    const light=new T.DirectionalLight(0xffedc7,1.65)
    light.position.set(-3,8,4);scene.add(light)
  }
  const [x,z]=data.target,[px,pz]=data.hero,dx=px-x,dz=pz-z,len=Math.hypot(dx,dz)
  const y=elevation(x,z),py=elevation(px,pz)
  player.root.position.set(px,py+.032,pz);player.root.rotation.y=Math.atan2(-dx,-dz)
  const result=[]
  for(const [i,mode] of data.modes.entries()){
    const actors=new T.Group()
    scene.add(actors)
    for(const a of mode.nearby){
      let m=creatureArt(a,index)
      if(a.boss||a.dragonType||a.form==='skeleton'||a.form==='giant')m=attachSculpt(a,m)
      m.root.position.set(a.x,elevation(a.x,a.z)+.032,a.z)
      m.root.rotation.y=Math.atan2(px-a.x,pz-a.z)
      m.root.scale.setScalar(monsterScale(a))
      m.update({...a,time:.43,dt:.04})
      actors.add(m.root)
    }
    const row=top+i*(h+35)
    const stats={mode:mode.mode,count:actors.children.length,views:[]}
    for(const overhead of [true,false]){
      const camera=new T.PerspectiveCamera(47,w/h,.1,220)
      if(overhead){
        camera.position.set(x,y+33,z+.05)
        camera.lookAt(x,y,z)
      }else{
        camera.position.set(px+(dx*3.9-dz*.94)/len,py+3.65,pz+(dz*3.9+dx*.94)/len)
        camera.lookAt(x,y+1.05,z)
      }
      camera.updateMatrixWorld()
      floor.update(camera,{x:px,z:pz},.43,mode.overlay)
      renderer.render(scene,camera)
      if(renderer.getContext().getError()!==0)throw Error('WebGL error '+data.title)
      const left=overhead?gap:w+2*gap
      text(mode.mode+'    '+(overhead?'Overhead · '+mode.homes.length+' on floor':'Player view · '+mode.nearby.length+' nearby'),left+4,row+13)
      c.drawImage(renderer.domElement,left,row+21)
      if(overhead)map(data,mode,left+7,row+28)
      stats.views.push({view:overhead?'overhead':'player',camera:camera.position.toArray(),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles})
    }
    scene.remove(actors)
    result.push(stats)
  }
  return {result,bytes:canvas.toDataURL('image/jpeg',.93).split(',')[1]}
}
`
export async function capture(shots,dir,done){
  const bundle=await build({stdin:{contents:source,resolveDir:process.cwd()},bundle:true,write:false,define:{__STUDIO_FILES__:'[]'}})
  const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
  try{
    const page=await browser.newPage(),errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'}))
    await page.goto('http://127.0.0.1:43734/')
    await page.addScriptTag({content:bundle.outputFiles[0].text})
    assert.deepEqual(errors,[])
    for(const shot of shots){
      const {bytes,result}=await page.evaluate(data=>window.captureFloor(data),shot)
      assert.deepEqual(errors,[])
      assert(result.every(v=>v.count>0&&v.views.every(s=>s.triangles>0)))
      writeFileSync(resolve(dir,shot.file),Buffer.from(bytes,'base64'))
      done(shot.title,result)
    }
  }finally{await browser.close()}
}
