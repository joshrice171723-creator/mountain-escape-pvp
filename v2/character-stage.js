import * as T from 'three'
import {liveAlder} from './live-alder.js'
import {ITEMS} from './game.js'
import {revision} from './wear-art.js'

// The same skeleton, face and equipment used in the field, on a cut stone plinth.
export function characterStage(host){
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-2,2,3.1,-.5,.1,32)
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'})
  const canvas=renderer.domElement
  canvas.className='camp-figure'
  canvas.setAttribute('aria-label','Character preview. Drag to rotate.')
  renderer.setClearColor(0,0)
  host.prepend(canvas)
  camera.position.set(0,2.76,10)
  camera.lookAt(0,0,0)
  scene.add(new T.HemisphereLight(0xffefd8,0x9ca7ca,1.38))
  function sun(color,power,x,y,z){
    const l=new T.DirectionalLight(color,power)
    l.position.set(x,y,z)
    scene.add(l)
  }
  sun(0xffdfbb,2.18,-3,5,4)
  sun(0xacc7ff,1.05,4,2,2)
  sun(0xffad57,3.1,-2,3,-3)
  const deck=new T.Group()
  scene.add(deck)
  function piece(geometry,color,y){
    const obj=new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness:.8}))
    obj.position.y=y
    deck.add(obj)
    return obj
  }
  function step(top,bottom,y,depth,color){
    piece(new T.CylinderGeometry(top,bottom,depth,16),color,y-depth/2)
  }
  step(1.18,1.12,-.158,.112,0x292536)
  step(1.135,1.135,-.136,.032,0xa06931)
  step(1.12,1.16,-.063,.078,0x3d3840)
  step(1.17,1.135,-.018,.053,0xb78748)
  step(1.14,1.17,0,.025,0x57505a)
  for(const [radius,width] of [[1.04,.018],[.95,.009],[.7,.009]]){
    const band=piece(new T.RingGeometry(radius-width,radius,64),0xe2b265,.002)
    band.rotation.x=-Math.PI/2
  }
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8
    const rune=piece(new T.OctahedronGeometry(1),0xe4ae55,.005)
    rune.position.x=Math.sin(a)*.848
    rune.position.z=Math.cos(a)*.848
    rune.rotation.y=a
    rune.scale.set(.043,.012,i%4?.063:.144)
  }
  const shade=document.createElement('canvas')
  shade.width=shade.height=96
  const c=shade.getContext('2d'),grad=c.createRadialGradient(48,48,3,48,48,48)
  grad.addColorStop(0,'#110c17ee')
  grad.addColorStop(.46,'#110c17a0')
  grad.addColorStop(1,'#110c1700')
  c.fillStyle=grad
  c.fillRect(0,0,96,96)
  const shadow=new T.Mesh(new T.PlaneGeometry(1.62,1.03),new T.MeshBasicMaterial({
    transparent:true,depthWrite:false,map:new T.CanvasTexture(shade)
  }))
  shadow.rotation.x=-Math.PI/2
  shadow.position.set(.05,.018,0)
  scene.add(shadow)
  const pivot=new T.Group()
  scene.add(pivot)
  let portrait=false,body,pose,signature,turn=-.24,drag,anim,last=0,painted,disposed=false
  const still=matchMedia('(prefers-reduced-motion: reduce)')
  function draw(now){
    if(!body||disposed||!host.clientWidth)return
    const dt=Math.min(.1,(now-last)/1000)
    last=now
    pivot.rotation.y=turn
    body.update({...pose,time:still.matches?0:now/1000,dt})
    painted=revision
    renderer.render(scene,camera)
  }
  function tick(now){
    if(disposed)return
    if(!document.hidden&&(painted!==revision||(!still.matches&&now-last>=64)))draw(now)
    anim=requestAnimationFrame(tick)
  }
  function size(){
    const width=host.clientWidth,height=host.clientHeight
    if(!width||!height)return
    const span=portrait?Math.max(1.18,.94*height/width):Math.max(3.35,2.85*height/width)
    const center=portrait?2.01:1.16
    camera.left=-span*.5*width/height
    camera.right=-camera.left
    camera.top=center+span*.5
    camera.bottom=center-span*.5
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(1.6,devicePixelRatio,1152/height))
    renderer.setSize(width,height,false)
    draw(performance.now())
  }
  canvas.onpointerdown=e=>{
    if(e.button!==0)return
    drag={x:e.clientX,a:turn}
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove=e=>{
    if(!drag||!canvas.hasPointerCapture(e.pointerId))return
    turn=drag.a+(e.clientX-drag.x)*.015
    draw(performance.now())
  }
  canvas.onlostpointercapture=()=>drag=null
  const observer=new ResizeObserver(size)
  observer.observe(host)
  anim=requestAnimationFrame(tick)
  window.addEventListener('pagehide',e=>{
    if(e.persisted)return
    disposed=true
    observer.disconnect()
    cancelAnimationFrame(anim)
    body?.dispose()
    deck.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
    shadow.geometry.dispose();shadow.material.map.dispose();shadow.material.dispose()
    renderer.dispose()
  },{once:true})
  return {
    focus(on){if(portrait!==on){portrait=on;canvas.classList.toggle('portrait-view',on);size()}},
    show(save){
      const equipped=save?.equipped||{},appearance=save?.appearance??undefined
      const next=JSON.stringify([equipped,appearance])
      if(next===signature)return
      signature=next
      if(body){pivot.remove(body.root);body.dispose()}
      pose={equipped,appearance,style:ITEMS[equipped.weapon]?.style||'melee',
        hp:1,moving:false,running:false,attack:0,hurt:0,dead:false,yaw:0,x:0,z:0}
      body=liveAlder(pose)
      pivot.add(body.root)
      if(!portrait)turn=-.24
      size()
    },
    rotate(amount){turn+=amount;draw(performance.now())}
  }
}
