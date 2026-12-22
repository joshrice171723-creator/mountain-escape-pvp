// Only the overhead assembly lifts away. The public travel tile, inlaid
// ballast and flanking lamps stay put when a player walks under the arch.
import * as T from 'three'
const sight=new T.Line3()
const direction=new T.Vector3(),point=new T.Vector3()
const ray=new T.Ray()
// Use the camera's live position object as a view-local key. A second camera
// or a menu preview must not change the player's travel targets.
const hiddenExits=new WeakMap()
export function exitCutAway(gate,eye){
  return hiddenExits.get(eye)?.has(gate)??false
}
export function exitLabelPoint(anchor,head,feet,w,h,radius){
  const half=Math.min(radius,Math.max(0,(w-16)/2))
  const x=Math.min(w-half-6,Math.max(half+6,anchor.x))
  let y=Math.min(h-4,Math.max(26,anchor.y-8))
  const high=Math.min(head.y,feet.y),low=Math.max(head.y,feet.y)
  const margin=Math.max(18,(low-high)*.42)
  if(Math.abs(x-head.x)<half+margin&&y>high-16&&y<low+40)
    y=high>=52?high-21:Math.min(h-4,low+42)
  return {x,y}
}
export function frameMineExit(group,gate){
  const ladder=gate.ladder
  const x=group.position.x,y=group.position.y,z=group.position.z
  const box=new T.Box3(new T.Vector3(x-(ladder?1.86:3.97),y+.14,z-(ladder?1.45:1.62)),
    new T.Vector3(x+(ladder?1.86:3.97),y+(ladder?3.51:6.52),z+(ladder?1.06:1.62)))
  const bodies=group.children.filter(child=>!child.userData.mineSill)
  let raised=false
  return function frame(h,eye){
    let cut=false
    if(eye&&Math.abs(h.x-x)<52&&Math.abs(h.z-z)<52){
      sight.start.copy(eye)
      sight.end.set(h.x,(h.shortcutY??y)+.52,h.z)
      ray.set(eye,sight.delta(direction).normalize())
      cut=box.containsPoint(eye)||(ray.intersectBox(box,point)!==null&&point.distanceToSquared(eye)<sight.distanceSq())
    }
    if(eye){
      let exits=hiddenExits.get(eye)
      if(cut){
        if(!exits)hiddenExits.set(eye,exits=new WeakSet())
        exits.add(gate)
      }else exits?.delete(gate)
    }
    if(raised!==cut){
      for(const body of bodies)body.visible=!cut
      raised=cut
    }
    return cut
  }
}
