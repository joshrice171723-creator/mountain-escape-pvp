import {Vector3} from 'three'

const pitch=.18,up=Math.cos(pitch),depth=Math.sin(pitch)
const measured=new WeakMap()

// Measure the posed geometry once. A new sculpt or equipment mesh replaces
// the last child after loading, so the next frame measures it again.
function bounds(root,turning){
  const last=root.children.at(-1),scale=root.scale.x
  const cached=measured.get(root)
  if(cached&&cached.last===last&&cached.scale===scale)return cached
  root.updateMatrixWorld(true)
  const point=new Vector3()
  let left=0,right=0,bottom=0,top=0
  root.traverseVisible(mesh=>{
    if(!mesh.isMesh)return
    const count=mesh.geometry.attributes.position.count
    for(let i=0;i<count;i++){
      mesh.getVertexPosition(i,point).applyMatrix4(mesh.matrixWorld).sub(root.position)
      const {x,y,z}=point
      // A rotating point sweeps a circle. Use its extremes to keep the
      // camera still as wings, tails and weapons turn toward the viewer.
      const r=turning?Math.hypot(x,z):0
      left=Math.min(left,turning?-r:x)
      right=Math.max(right,turning?r:x)
      bottom=Math.min(bottom,y*up-depth*(turning?r:z))
      top=Math.max(top,y*up-depth*(turning?-r:z))
    }
  })
  const result={last,scale,left,right,bottom,top}
  measured.set(root,result)
  return result
}

// Both actors keep their gameplay scales. Only the arena and camera adapt.
export function frameReview(camera,model,hero,width,height,zoom=1){
  hero.rotation.y=.9
  const subject=bounds(model,true),player=bounds(hero,false)
  const gap=Math.max(.42,subject.right*.08)
  hero.position.set(subject.left-gap-Math.max(.64,player.right),0,0)
  const left=hero.position.x+Math.min(-.64,player.left),right=subject.right
  const top=Math.max(subject.top,player.top),bottom=Math.min(subject.bottom,player.bottom,-.12)
  const arena=Math.max(1,right/2.7,-left/4.65,top/4.8)
  if(width<=0||height<=0)return arena

  const available=Math.max(height*.25,height-100-165)
  const units=Math.max((right-left)/width,(top-bottom)/available)*1.10/zoom
  // Center the pair in the unobstructed stage. Zoom toward the subject.
  const x=(left+right)*.5/Math.max(1,zoom)
  const y=(top+bottom)*.5-Math.min(32.5,height*.1)*units
  camera.left=-width*units*.5
  camera.right=-camera.left
  camera.top=height*units*.5+y
  camera.bottom=camera.top-height*units
  camera.far=50*arena
  camera.position.set(x,20*arena*depth,20*arena*up)
  camera.lookAt(x,0,0)
  camera.updateProjectionMatrix()
  return arena
}
