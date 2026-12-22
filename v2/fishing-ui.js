import * as T from 'three'
import {fishingSpots} from './fishing.js'
import {feedingGround} from './fishing-ground.js'
import {actions,approach} from './skill-actions.js'

function shoal(){
  const group=new T.Group()
  function mesh(parent,geometry,color){
    const item=new T.Mesh(geometry,new T.MeshBasicMaterial({color}))
    parent.add(item)
    return item
  }
  const body=new T.SphereGeometry(1,12,8)
  const tail=new T.ShapeGeometry(new T.Shape([new T.Vector2(-.13,0),new T.Vector2(-.34,.115),new T.Vector2(-.3,0),new T.Vector2(-.34,-.115)]))
  const fish=[0,1,2].map(i=>{
    const root=new T.Group()
    group.add(root)
    const ink=i===1?0x10455a:0x082f43
    mesh(root,body,ink).scale.set(.235,.026,.092)
    const fin=mesh(root,tail,ink)
    fin.rotation.x=-Math.PI/2
    const glint=mesh(root,body,0x76c6bd)
    glint.scale.set(.123,.006,.014)
    glint.position.set(.035,.022,-.028)
    root.scale.setScalar(1-i*.12)
    return root
  })
  const foam=new T.RingGeometry(.935,1,40,1,0,4.9)
  const bubbles=Array.from({length:7},(_,i)=>{
    const root=new T.Group(),a=i*2.4,r=.19+.09*(i%5)
    root.position.set(Math.cos(a)*r,.06,Math.sin(a)*r)
    group.add(root)
    const bead=mesh(root,body,0xb8f7ff)
    const ring=mesh(root,foam,0xd2ffff)
    ring.rotation.set(-Math.PI/2,0,a)
    ring.material.transparent=true
    ring.material.depthWrite=false
    return {bead,ring}
  })
  function update(t){
    fish.forEach((f,i)=>{
      const a=t*(.8+i*.12)+i*2.1,r=.52+.12*Math.sin(t*1.7+i)
      f.position.set(r*Math.cos(a),.026,.78*r*Math.sin(a))
      f.rotation.y=-Math.atan2(.78*Math.cos(a),-Math.sin(a))+.13*Math.sin(9*t+i)
    })
    bubbles.forEach(({bead,ring},i)=>{
      const u=(t/(2.3+i*.11)+i*.618)%1,v=Math.max(0,(u-.48)/.52)
      bead.scale.setScalar(u<.48?(.05+i%3*.015)*Math.sqrt(u/.48):0)
      bead.position.y=.08*u
      ring.scale.setScalar(.08+.4*v)
      ring.material.opacity=v ? .94*(1-v) : 0
    })
  }
  return {group,update}
}

export function fishingMarkers(scene){
  const schools=fishingSpots.map(site=>{
    const school=shoal()
    scene.add(school.group)
    return {...school,site}
  })
  return (view,active,hits)=>{
    const g=view.game,h=g.hero,t=performance.now()/1000
    for(const {site,group,update} of schools){
      const d=Math.hypot(h.x-site.x,h.z-site.z)
      group.visible=!view.scope&&!h.galleryY&&d<75&&!g.fishing?.empty?.[site.id]
      if(!group.visible)continue
      const target=feedingGround(site,g.fishing?.waterTick??Math.floor(Date.now()/600))
      const radius=site.mine ? .84 : 1.22
      group.position.set(target.x,target.y,target.z)
      group.scale.setScalar(radius)
      update(t+site.level)
      if(d>41||g.inDuel())continue
      const p=view.projectAt(target,target.y+.04)
      if(!p.visible)continue
      const east=view.projectAt({...target,x:target.x+radius},target.y+.04)
      const south=view.projectAt({...target,z:target.z+radius},target.y+.04)
      const w=Math.hypot(east.x-p.x,south.x-p.x),height=Math.hypot(east.y-p.y,south.y-p.y)
      hits.push({kind:'fish',site,l:p.x-w,r:p.x+w,t:p.y-height,b:p.y+height})
    }
  }
}
export function clickFish(view,{site},p,choose=rows=>actions(view,p,rows)){
  const g=view.game,f=g.fishing
  if(f.active)return choose([['Stop '+(f.active==='cook'?'cooking':'fishing'),()=>g.fish('stop')]])
  if(f.empty?.[site.id])return choose([[site.name+' · Fish return in '+f.empty[site.id]+'s',null]])
  if(f.level<site.level)return choose([[site.name+' · Fishing '+site.level,null]])
  const start=(rod,bait)=>()=>approach(view,site,3.5,()=>g.fish('start',site.id,rod.id,bait.id))
  const choice=(rod,bait)=>['Fish · '+rod.name+' + '+bait.name+' · '+(rod.cost||bait.cost?rod.cost+'g outing + '+bait.cost+'g/cast':'Free'),start(rod,bait)]
  const rod=f.rods.find(t=>t.id===f.rod),bait=f.baits.find(t=>t.id===f.bait)
  choose([choice(rod,bait),['Change tackle ›',()=>actions(view,p,f.rods.map(r=>[
    r.name+' · Lv '+r.level+' · '+r.cost+'g',r.level<=f.level?()=>actions(view,p,f.baits.map(b=>b.level<=f.level?choice(r,b):[b.name+' · Fishing '+b.level,null])):null]))]])
}
