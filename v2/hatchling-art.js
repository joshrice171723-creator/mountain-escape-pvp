import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {liveAlder} from './live-alder.js'
import {cinder,keeper,petPrice} from './hatchling.js'

async function load(view){
  const {default:url}=await import('./Cinder.glb')
  const {scene,animations}=await new GLTFLoader().loadAsync(url)
  const mixer=new T.AnimationMixer(scene)
  mixer.clipAction(animations[0]).play()
  scene.position.set(cinder.x,0,cinder.z)
  scene.rotation.y=-.69
  scene.scale.setScalar(2.05)
  const npc=liveAlder({equipped:{}},{sex:0,hair:3,hairColor:1,eyes:2,skin:2,beard:2,cloth:0x338491})
  npc.root.position.set(keeper.x,0,keeper.z)
  npc.root.rotation.y=.6
  const root=new T.Group()
  root.add(scene,npc.root)
  const geo=new T.IcosahedronGeometry(1,1)
  const smoke=Array.from({length:4},()=>{
    const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({color:0x76cfff,transparent:true,depthWrite:false}))
    root.add(mesh)
    return mesh
  })
  root.visible=false
  view.scene.add(root)
  view.hatchling={root,mixer,npc,smoke,head:scene.getObjectByName('Head')}
}
export function updateDragon(v,dt,events){
  const g=v.game,h=g.hero
  const near=g.area==='arena'&&Math.hypot(h.x-cinder.x,h.z-cinder.z)<44
  if(!v.hatchling){
    if(near&&!v.loadingDragon)v.loadingDragon=load(v).catch(e=>console.error('Cinder',e))
    return
  }
  const {root,mixer,npc,head,smoke}=v.hatchling
  root.visible=near
  if(!near)return
  for(const e of events)if(e.type==='dragonPet'){v.petAt=v.time;v.petActor=e.actorId}
  const t=v.time-(v.petAt??-10)
  npc.update({time:v.time,dt,armed:false,armored:false})
  mixer.update(dt)
  if(head&&t<1.6)head.rotateY(.33*Math.sin(Math.PI*t/1.6))
  smoke.forEach((m,i)=>{
    const u=(t-.25-i*.13)/.9
    m.visible=u>0&&u<1
    if(!m.visible)return
    m.scale.setScalar(.035+.12*u)
    m.material.opacity=.55*(1-u)
    m.position.set(cinder.x+.16*Math.sin(i+u*3),1.06+.58*u,cinder.z+.67+.34*u)
  })
}
export function labelDragon(v,active,hits){
  if(!v.hatchling?.root.visible||v.game.hero.galleryY||v.scope||v.game.inDuel())return
  for(const [id,a,title,height] of [['keeper',keeper,'Keeper Nia',2.35],['cinder',cinder,'Cinder',1.74]]){
    if(Math.hypot(v.game.hero.x-a.x,v.game.hero.z-a.z)>26)continue
    const p=v.project(a,height),feet=v.project(a)
    if(!p.visible)continue
    const el=v.tag(id)
    active.add(id)
    el.textContent=title
    el.style.color='#ffdc92'
    el.style.transform='translate('+p.x+'px,'+p.y+'px) translate(-50%,-50%)'
    const radius=Math.max(10,(feet.y-p.y)*(id==='keeper'?.21:.47))
    hits.push({id,kind:id,l:p.x-radius,r:p.x+radius,t:p.y-10,b:feet.y,y:999})
  }
}
export function petOptions(g){
  return [['Pet Cinder · '+petPrice+' gold',()=>g.petDragon()],
    ['Talk to Nia',()=>g.log('Nia: Hold your hand out flat. He likes a scratch between the horns.')],
    ['Examine',()=>g.log('A blue hatchling with warm scales and a whisker of smoke curling from his nose.')]]
}

