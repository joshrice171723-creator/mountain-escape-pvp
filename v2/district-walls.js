import {siteTop as boneHollow} from './district-07.js'
import {siteTop as flintRidge} from './district-08.js'
import {siteTop as oldCairns} from './district-09.js'
import {siteTop as cragPass} from './district-10.js'

import {siteTop as duskFen} from './district-11.js'
import {siteTop as brokenTor} from './district-12.js'
import {siteTop as ironReach} from './district-13.js'
import {siteTop as cinderGulch} from './district-14.js'
import {siteTop as graveMarch} from './district-15.js'
import {siteTop as highScar} from './district-16.js'
import {siteTop as paleWatch} from './district-17.js'
import {siteTop as coldBarrow} from './district-18.js'
import {siteTop as icefall} from './district-19.js'
import {siteTop as rimePeaks} from './district-20.js'

const siteHeights=new Map([
  ...['Watchtower','Terrace','Wall gap'].map(name=>[name,boneHollow]),
  ...['Basalt kiln','Cooling basin','Ore shed'].map(name=>[name,flintRidge]),
  ...['Stone circle','Cache','Standing stone'].map(name=>[name,oldCairns]),
  ...['Toll fort','Gate tower','Caravan'].map(name=>[name,cragPass]),
  ...['Sunken amphitheater','Portal dais','Broken arch'].map(name=>[name,duskFen]),
  ...['Outer moat','Rampart envelope','Keep'].map(name=>[name,brokenTor]),
  ...['Saddle platform','Giant camp','Stone cairn'].map(name=>[name,ironReach]),
  ...['Arsenal yard','Furnace','Supply cart'].map(name=>[name,cinderGulch]),
  ...['Crypt','Grave terrace','Shrine'].map(name=>[name,graveMarch]),
  ...['Vault ring','Obsidian pillar','Drake ledge'].map(name=>[name,highScar]),
  ...['Gatehouse','Ice buttress','Guard room'].map(name=>[name,paleWatch]),
  ...['Windbreak camp','Ice pillar','Shelter'].map(name=>[name,coldBarrow]),
  ...['Beacon tower','Rib shelter','Lookout shelf'].map(name=>[name,icefall]),
  ...['Observatory','Lens dais','Ice shelf'].map(name=>[name,rimePeaks])
])

// Ground movement and direct cover only. Roofs, lintels and stair levels have
// no vertical projection onto the clear travel lanes below them.
const open = -Infinity
const rubble = [3,3,2.55,2.1,2.55,2.1,1.65,1.65,1.2,.75,.55]

function yardTop(p,x,z,side,south) {
  const [w,n,e,b]=p.bounds_XZ
  const [gate]=south?p.opening_XZ:p.exit_XZ
  const gap=(south?p.face_cut_width:p.clear_width)/2
  const distance=Math.abs(x-gate)
  if(p.name==='Camp enclosure'){
    if(south && !side){
      if(distance<=gap+.41) return p.top_Y
      if(distance<gap+3.2) return p.pad_Y+2.26
    }
    // The two horizontal rails stop below the projecting post caps.
    const length=side?b-n-.4:(x<gate?gate-w:e-gate)-gap-.6
    const pitch=length/Math.ceil(length/3.3)
    const u=side?z-n-.2:distance-gap-.21
    const i=Math.round(u/pitch)
    return p.pad_Y+(Math.abs(u-i*pitch)<=.135 ? 1.64+.13*((i*3)%5) : 1.34)
  }
  const length=side?b-n-2*p.thickness:(x<gate?gate-w:e-gate)-gap
  if(p.name==='Timber stockade'){
    if(!side && distance<=gap+.84) return p.top_Y
    const u=side?z-n-p.thickness:x<gate?x-w:distance-gap
    const count=Math.ceil(length/.56)
    const i=Math.min(count-1,Math.floor(u*count/length))
    return p.top_Y-(i%8===0||i===count-1 ? 0 : .28+.075*((i*7)%5))
  }
  // The palisade runs clockwise. Its broken tips vary with the local log index.
  const east=x>(w+e)/2
  const start=side?(east?e-.25:w+.25):south?(east?e:gate-gap):(east?gate+gap:w)
  const u=side?(east?z-n-.5:b-.5-z):Math.abs(x-start)
  const count=Math.ceil(length/.48)
  const i=Math.min(count-1,Math.floor(u*count/length))
  return !i||i===count-1 ? p.top_Y
    : p.pad_Y+5.25+.49*Math.sin(i*17.23+start)-Math.max(0,3-Math.abs(i%23-9))*.64
}

export function surfaceTop(p,x,z){
  // Wall gap has returns just outside its surveyed clear rectangle.
  const measure=siteHeights.get(p.name)
  if(measure)return measure(p,x,z)
  const [w,n,e,b]=p.bounds_XZ
  if(x<w||x>e||z<n||z>b) return open
  const u=Math.abs(x-(w+e)/2), v=Math.abs(z-(b+n)/2)
  const y=p.pad_Y
  switch(p.name){
    case 'Broken wall':
      return y+rubble[Math.min(10,Math.floor((x-w)*11/(e-w)))]
    case 'Stone terrace':
      if(Math.abs(u-13.8)>.9||Math.abs(z-n-1.6)>.9) return open
      return Math.max(Math.abs(u-13.8),Math.abs(z-n-1.6))>.765 ? y+.56 : p.top_Y
    case 'Chest platform':
      if(Math.abs(x-w-1.23)>1.085||Math.abs(z-n-.78)>.67) return open
      return Math.abs(x-w-1.23)<=.89&&Math.abs(z-n-.78)<=.55 ? p.top_Y : y+.25
    case 'Trail shelter':
      if(Math.abs(u-4.18)>.275||Math.abs(v-2.7)>.275) return open
      return y+(Math.max(Math.abs(u-4.18),Math.abs(v-2.7))<=.19 ? 3.29 : .56)
    case 'Supply tent': {
      const rib=v<=.07||Math.abs(v-3.38)<=.07
      if(rib && Math.abs(u-4.9)<=.065) return y+.14
      if(Math.abs(u-4.43)<=(rib?.07:.05)) return y+3.14
      if(Math.abs(v-3.4)<=.07 && u>=1.51 && u<=4.44) return y+3.78-.7*(u/4.5)**2
      return open
    }
  }
  if(p.kind==='solid') return p.top_Y
  const south=z>=b-p.thickness, north=z<=n+p.thickness
  const side=!south&&!north&&(x<=w+p.thickness||x>=e-p.thickness)
  if(south && Math.abs(x-p.opening_XZ[0])<p.face_cut_width/2) return open
  if(north && p.exit_XZ && Math.abs(x-p.exit_XZ[0])<p.clear_width/2) return open
  if(!south&&!north&&!side) return open
  return p.kind==='yard' ? yardTop(p,x,z,side,south) : p.top_Y
}

// Visibility-graph candidates on each side of the actual apertures. A solid
// structure has an interaction face only. Never route through its footprint.
export function wallNodes(p){
  const [w,n,e,b]=p.bounds_XZ, [x]=p.opening_XZ
  // The courtyard is reachable only through the shared south drawbridge.
  // Outside corners of the rampart fall in water, so place bends inside instead.
  if(p.kind==='moat')return [[x,b+1],[x,b-1],[w-1,b+1],[e+1,b+1],[w-1,n-1],[e+1,n-1]]
  if(p.name==='Rampart envelope')return [[x,b+1],[x,b-2],[190,-625],[184,-630],[175,-633],
    [w+2,b-2],[e-2,b-2],[w+2,n+2],[e-2,n+2]]
  if(p.name==='Portal dais')return [[-312,-600],[-315,-600],[-320,-600],[-325,-600],[-327,-600]]
  if(p.name==='Sunken amphitheater')return [[-254,-600],[-260,-600],[-280,-600],[-312,-600]]
  if(p.name==='Vault ring')return [[x,b+1],[x,b-2],[x,n+2],[x,n-1],[313,-800],[302,-786]]
  if(p.name==='Arsenal yard')return [[274,-724],[277,-724],[323,-724],[326,-724],
    [w-1,b+1],[e+1,b+1],[w-1,n-1],[e+1,n-1]]
  // Radial approaches share the dais centerline. The bronze cradle spans above it.
  if(p.name==='Observatory')return [[228,-1028],[x,b+1],[x,b-2],[x,n+2],[x,n-1],
    [x-8,-1060],[x+8,-1060]]
  if(p.name==='Lens dais')return [[x,b+1],[x,b-1],[x,-1060],[x,n+1],[x,n-1]]
  if(p.name==='Beacon tower')return [[x,b+1],[x,b-1.6],[x,-1050],
    [w-1,b+1],[e+1,b+1],[w-1,n-1],[e+1,n-1]]
  if(p.name==='Stone circle'){
    // Both apertures lie on a diagonal diameter. Route around the central
    // cache on either side, within the innermost arc.
    const cx=(w+e)/2,cz=(n+b)/2
    const dx=x-cx,dz=p.opening_XZ[1]-cz,r=Math.hypot(dx,dz)
    const point=(along,across=0)=>[cx+(along*dx-across*dz)/r,cz+(along*dz+across*dx)/r]
    const nodes=[]
    for(const sign of [-1,1]){
      nodes.push(point(sign*(r+1)),point(sign*r),point(sign*8))
      for(const side of [-1,1])nodes.push(point(sign*5,side*4.5))
    }
    return nodes
  }
  const nodes=[[x,b+1],[w-1,b+1],[e+1,b+1],[w-1,n-1],[e+1,n-1]]
  if(p.kind!=='solid'){
    nodes.push([x,b-p.thickness-1])
    if(p.exit_XZ){
      const [exit]=p.exit_XZ
      nodes.push([exit,n+p.thickness+1],[exit,n-1])
    }
  }
  return nodes
}
