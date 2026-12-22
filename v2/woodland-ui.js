import {approach,resourceHit,actions} from './skill-actions.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {elevation} from './passes.js'
import {walkable} from './navigation.js'

import {pilotTrees} from './pilot-ground.js'

const survey=new Map(pilotTrees.map(tree=>[tree.name,tree]))
function stump(){
  const root=new T.Group()
  root.name='Harvested tree'
  function ring(top,base,height,y,color){
    const mesh=new T.Mesh(new T.CylinderGeometry(top,base,height,10),new T.MeshLambertMaterial({color}))
    mesh.position.y=y
    root.add(mesh)
  }
  ring(1,1.45,.88,.14,0x61402b)
  ring(.91,.91,.025,.58,0xeeb775)
  ring(.61,.61,.01,.595,0xb67540)
  return root
}

export function syncStumps(view){
  const state=view.stumpUI??={pool:[],ids:new Set()}
  const {pool,ids}=state
  view.camera.userData.felled=ids
  ids.clear()
  let n=0
  for(const site of view.game.woodland?.stumps??[]){
    ids.add(site.id)
    const model=pool[n]??(pool[n]=n?pool[0].clone():stump())
    if(!model.parent)view.scene.add(model)
    if(model.userData.id!==site.id){
      const radius=Math.max(.31,survey.get(site.id)?.trunkRadius??.35)
      model.scale.set(radius,1,radius)
      model.position.set(site.x,elevation(site.x,site.z,false),site.z)
      model.userData.id=site.id
    }
    model.visible=true
    n++
  }
  for(;n<pool.length;n++)pool[n].visible=false
}

const range=3.5
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const write=(node,value)=>{if(node.textContent!==value)node.textContent=value}

// The stone ring, split logs and coals share one mesh. Animate only the flames.
function campfire(){
  const group=new T.Group(),parts=[]
  group.name='Woodland campfire'
  function part(geometry,tint,x,y,z){
    const g=geometry.index?geometry.toNonIndexed():geometry
    g.translate(x,y,z)
    const c=new T.Color(tint),colors=new Float32Array(g.attributes.position.count*3)
    for(let i=0;i<colors.length;i+=3)c.toArray(colors,i)
    g.setAttribute('color',new T.BufferAttribute(colors,3))
    parts.push(g)
  }
  function batch(material){
    const mesh=new T.Mesh(mergeGeometries(parts.splice(0)),material)
    group.add(mesh)
  }
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5
    part(new T.DodecahedronGeometry(.18).scale(1,.76,.91).rotateY(a),[0x797078,0x9c8d80,0x534e57][i%3],.63*Math.sin(a),.07,.63*Math.cos(a))
  }
  for(let i=0;i<3;i++){
    const angle=i*Math.PI/3
    part(new T.CylinderGeometry(.105,.12,1.12,7).rotateZ(1.48).rotateY(angle),i===1?0x5f321f:0x824426,0,.13+i*.07,0)
    for(const sign of [-1,1])part(new T.CylinderGeometry(.078,.078,.02,7).rotateZ(1.48).rotateY(angle),0xd49453,
      sign*.56*Math.cos(angle),.13+i*.07-sign*.051,-sign*.56*Math.sin(angle))
  }
  batch(new T.MeshLambertMaterial({vertexColors:true}))
  for(let i=0;i<7;i++){
    const a=i*2.4,h=i===0?.94:.48+.21*Math.sin(a)
    const x=i?.26*Math.sin(a):0,z=i?.26*Math.cos(a):0
    part(new T.ConeGeometry(.19,h,6).rotateZ(.24*Math.cos(a)),i%2?0xff6016:0xff9c1e,x,.23+h/2,z)
    part(new T.ConeGeometry(.13,h*.61,5),0xffed88,x*1.34,.22+h*.305,z*1.34)
    part(new T.OctahedronGeometry(.024),0xffbc46,x,.88+i*.092,z)
  }
  batch(new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}))
  return group
}

function beginCut(view,tree){
  const g=view.game,h=g.hero
  if(!g.woodland?.axe||h.hp<=0)return
  if(g.woodland.wood<tree.level){g.log('Requires Woodcutting '+tree.level+'.');return}
  if(distance(h,tree)<=range&&!h.moving){g.woodcraft('cut',tree.id);return}
  const bearing=Math.atan2(h.z-tree.z,h.x-tree.x)
  for(const turn of [0,1,-1,2,-2,3,-3,4]){
    const angle=bearing+turn*Math.PI/4,x=tree.x+2.2*Math.cos(angle),z=tree.z+2.2*Math.sin(angle)
    if(!walkable(x,z))continue
    view.pendingCut={id:tree.id,x,z,until:performance.now()+12000}
    g.walk(x,z)
    return
  }
  g.log('Move closer to an open side of the tree.')
}

export function clickWoodland(view,hit,p,right){
  if(!hit.tree){
    const g=view.game,food=g.selectedFood
    if(!food){g.log('Select a raw fish or meat in your bag first.');return}
    const fire=hit.site
    g.selectedFood=null
    approach(view,fire,3.5,()=>g.fish('cook',food,fire.x,fire.z))
    return
  }
  if(!view.game.woodland?.axe)return
  if(!right)return beginCut(view,hit.tree)
  actions(view,p,[['Cut '+hit.tree.name,()=>beginCut(view,hit.tree)]])
}

export function updateWoodland(view,active,hits){
  const g=view.game,h=g.hero,s=g.woodland
  const ui=view.woodlandUI??={pool:[]}
  const show=!!s&&h.hp>0&&!view.scope&&!g.inDuel()&&!h.galleryY
  const pending=view.pendingCut
  if(pending){
    const tree=s?.trees.find(t=>t.id===pending.id)
    if(!show||!s.axe||!tree||performance.now()>pending.until)view.pendingCut=null
    else if(!h.moving&&distance(h,tree)<=range&&distance(h,pending)<1.25){
      view.pendingCut=null
      g.woodcraft('cut',tree.id)
    }
  }
  let count=0
  const t=performance.now()*.001
  for(const fire of s?.fires??[]){
    if(distance(h,fire)>65)continue
    const model=ui.pool[count]??(ui.pool[count]=count?ui.pool[0].clone():campfire())
    if(!model.parent)view.scene.add(model)
    model.visible=true
    if(model.userData.x!==fire.x||model.userData.z!==fire.z){
      model.position.set(fire.x,elevation(fire.x,fire.z,false),fire.z)
      model.userData.x=fire.x;model.userData.z=fire.z
    }
    const flame=model.children[1]
    flame.scale.y=1+.09*Math.sin(t*11+count)+.06*Math.cos(t*17)
    flame.rotation.y=t*.7+count
    count++
  }
  for(let i=count;i<ui.pool.length;i++)ui.pool[i].visible=false
  if(!show)return
  const trees=s.trees
  for(const fire of s.fires)if(distance(h,fire)<22)resourceHit(view,hits,fire,'fire',1.3,1)
  if(!s.axe)return
  for(const tree of trees){
    if(distance(h,tree)>18)continue
    const spec=survey.get(tree.id),height=spec?.height_target??7
    const foot=view.project(tree,.1),fork=view.project(tree,height*.76),top=view.project(tree,height*1.38)
    const scale=Math.hypot(foot.x-top.x,foot.y-top.y)/height
    function target(a,b,radius){
      if(!a.visible||!b.visible)return
      hits.push({kind:'woodland',id:'wood.'+tree.id,tree,y:foot.y,
        l:Math.min(a.x,b.x)-radius,r:Math.max(a.x,b.x)+radius,
        t:Math.min(a.y,b.y)-radius*.5,b:Math.max(a.y,b.y)+radius*.5})
    }
    target(foot,fork,Math.max(20,scale*((spec?.trunkRadius??.3)+.7)))
    target(fork,top,Math.max(24,scale*(spec?.radius??2)*1.22))
  }
}
