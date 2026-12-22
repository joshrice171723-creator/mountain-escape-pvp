import {summitRoster} from './district-elites.js'
import {Group} from 'three'
import data from './district-data.json' with {type:'json'}
import pilot from './pilot-data.json' with {type:'json'}
import {buildMountainArt} from './district-mountain-art.js'
import {addDuskFX} from './district-dusk-art.js'
import {createKit} from './district-kit.js'
import {buildSites as briar} from './district-01.js'
import {buildSites as tusk} from './district-02.js'
import {buildSites as thornwood} from './district-03.js'
import {buildSites as copper} from './district-04.js'
import {buildSites as stoneford} from './district-05.js'
import {buildSites as bone} from './district-07.js'
import {buildSites as flint} from './district-08.js'
import {buildSites as cairns} from './district-09.js'
import {buildSites as crag} from './district-10.js'
import {buildSites as dusk} from './district-11.js'
import {buildSites as tor} from './district-12.js'
import {buildSites as iron} from './district-13.js'
import {buildSites as cinder} from './district-14.js'
import {buildSites as grave} from './district-15.js'
import {buildSites as scar} from './district-16.js'
import {buildCrossingDetails} from './district-crossings-04.js'
import {buildWater} from './district-water.js'
import {buildTrails} from './district-trails.js'
import {buildShortcuts} from './district-shortcuts.js'
import {addPlanting} from './district-population.js'

import {buildSites as pale} from './district-17.js'
import {buildSites as cold} from './district-18.js'
import {buildSites as ice} from './district-19.js'
import {buildSites as rime} from './district-20.js'
const sites = new Map([
  ['Briar Vale',briar], ['Tusk Run',tusk], ['Thornwood',thornwood],
  ['Copper Rise',copper], ['Stoneford',stoneford], ['Bone Hollow',bone],
  ['Flint Ridge',flint], ['Old Cairns',cairns], ['Crag Pass',crag],
  ['Dusk Fen',dusk], ['Broken Tor',tor], ['Iron Reach',iron],
  ['Cinder Gulch',cinder], ['Grave March',grave], ['High Scar',scar],
  ['Pale Watch',pale], ['Cold Barrow',cold], ['Icefall',ice], ['Rime Peaks',rime]
])

export function addDistricts(scene,ground) {
  const groups=[], meshes=[], kits=[], groves=[]
  for (const [name,buildSites] of sites) {
    const d=data.districts.find(row=>row?.district===name)
    if (!d) throw Error('Missing district '+name)
    const group=new Group()
    group.name=name
    const kit=createKit(group,ground)
    if(name==='Flint Ridge')for(const climb of pilot.districts.find(d=>d?.district==='Widow Glen').survey.climbs)buildMountainArt(kit,climb)
    const crossings=d.build_milestone==='M04' ? buildCrossingDetails : buildShortcuts
    for (const build of [buildSites,buildWater,buildTrails,crossings]) build(d,kit)
    // Faceted outcrops below the graded lip identify the fighting shelf.
    for(const p of summitRoster()){
      if(!p.homeId.startsWith(d.routes[0].route_id.slice(0,2)+':'))continue
      const cold=p.z< -900,stone=cold?0x8597b1:p.x>150?0x956343:0x756665
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6,dx=Math.sin(a),dz=Math.cos(a)
        const x=p.x+dx*.96,z=p.z+dz*.96,y=ground(x,z)
        if(y==null||y>p.y+.07)continue
        const depth=Math.min(3,Math.max(.28,p.y-y+.25))
        kit.rock(x,p.y-depth,z,.52,depth,.5,i%3?stone:cold?0xb2c3d5:0x8b7f75)
      }
    }
    meshes.push(...kit.finish())
    if(name==='Dusk Fen')kits.push(addDuskFX(group))
    const grove=addPlanting(group,d,ground)
    groves.push(grove)
    meshes.push(...grove.meshes)
    groups.push(group)
    kits.push(kit)
  }
  scene.add(...groups)

  // Bounds are in world coordinates. Height must not hide the valley under a summit.
  function cull(x,z,radius,camera,actorFloorY,frustum) {
    const actorY=camera ? (actorFloorY ?? ground(x,z) ?? NaN)+1 : NaN
    for(const grove of groves)grove.cutaway(x,z,camera,actorY,frustum)
    const limit=radius*radius
    for (const mesh of meshes) {
      const box=mesh.boundingBox??mesh.geometry.boundingBox
      const {min,max}=box
      const dx=Math.max(min.x-x,0,x-max.x), dz=Math.max(min.z-z,0,z-max.z)
      mesh.visible=dx*dx+dz*dz<=limit&&(!frustum||frustum.intersectsBox(box)||
        mesh.castShadow&&dx*dx+dz*dz<32*32)
    }
  }
  function dispose() {
    for (const grove of groves) grove.dispose()
    groves.length=0
    for (const kit of kits) kit.dispose()
    for (const group of groups) group.removeFromParent()
    meshes.length=groups.length=kits.length=0
  }
  return {groups,meshes,cull,dispose}
}

