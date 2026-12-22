import * as T from 'three'
import {towers} from './district-towers-04.js'
import {towerRoute,towerTransit} from './district-stairs.js'
import data from './district-data.json' with {type:'json'}

// Standalone ray targets. Keep the vertex coordinates local so that distant
// world positions do not round a landing across the adjoining flight.
export function towerPicks(){
  const material=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:T.DoubleSide})
  return towers.map(({s,width,depth,district})=>{
    const row=data.districts.find(d=>d.district===district)
    const p=row?.survey.construction.structures.find(p=>p.kind==='tower')
    const east=s.xMin+width, south=s.zNorth+depth
    const positions=[]
    function strip(w,e,z0,z1,y0,y1=y0){
      const point=(x,y,z)=>[x-s.xMin,y-s.padY,z-s.zNorth]
      const a=point(w,y0,z0),b=point(w,y1,z1),c=point(e,y1,z1),d=point(e,y0,z0)
      positions.push(...a,...b,...c,...a,...c,...d)
    }
    const route=towerRoute(s)
    strip(s.xMin,s.xMax,s.zSouth-1.5,s.zSouth,s.padY)
    for(let i=0;i<s.flights;i++){
      const from=route[4*i], to=route[4*i+1], turn=route[4*i+2]
      strip(from.x-.75,from.x+.75,from.z,to.z,from.y,to.y)
      strip(s.xMin,s.xMax,turn.z-.75,turn.z+.75,to.y)
    }
    // The last landing already fills the open end of the shaft.
    strip(s.xMax,east,s.zNorth,south,s.deckY)
    strip(s.xMin,s.xMax,s.zSouth,south,s.deckY)
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    const mesh=new T.Mesh(geometry,material)
    mesh.name=(p?.name??district)+' walk surfaces'
    mesh.userData.tower=true
    mesh.userData.padY=s.padY
    mesh.position.set(s.xMin,s.padY,s.zNorth)
    mesh.updateMatrixWorld(true)
    return mesh
  })
}

// Only the floor connected by a straight walk from the actor is selectable.
// A nearer overhead deck or an identical XZ on another flight cannot win.
export function pickTower(hits,actor){
  if(!actor) return null
  for(const hit of hits){
    const info=hit.object.userData
    if(!info.tower) continue
    const {x,y,z}=hit.point
    const floor=towerTransit(actor,x,z)
    if(floor!==false && Math.abs((floor?.y??info.padY)-y)<.001) return hit
  }
  return null
}
