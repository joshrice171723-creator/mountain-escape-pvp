import {WALL_X,WALL_END,VENUE_END} from './duel-venue.js'
import {dungeonAt} from './dungeons.js'
import {alders,gateGroves} from './town-sites.js'
import {buildRamparts} from './alderwatch-walls.js'
import {buildNorthArt} from './north-art.js'
import {buildIceWall} from './ice-wall.js'
import {createKit as createRiftKit} from './district-kit.js'
import {buildSouthRifts} from './rift-south.js'
import {buildNorthRifts} from './rift-north.js'
import {addPilotArt,insidePilot,outsidePilot} from './pilot-art.js';
import {pilotTravel} from './pilot-ground.js';
import {addPlanting} from './district-population.js'

import {addLandDetail} from './land-detail.js'
import {finishLand} from './land-material.js'
import {willows} from './willow-sites.js'
import pilotDistrictData from './pilot-data.json' with {type:'json'}
import {addDistricts} from './district-assembly.js'
import {towerPicks} from './district-picks.js'
import {pilotGround as districtGround,pilotRiver} from './pilot-ground.js'
import {addPilotSites} from './pilot-sites.js';
import {propContacts} from './prop-contacts.js';
import {waterSurface} from './water-surface.js';
import {summitRoster} from './district-elites.js'
import {castle} from './castle-site.js';
import {biomeArt} from './biome-art.js';
import {paveSquare,buildSquare} from './town-square.js';
import {landscapeFinish} from './land-finish.js';
import {buildInstances} from './instances-art.js';
import {lanternLight} from './field-light.js'
import {trunks} from './trunks.js';
import {DUEL_GROUND} from './duel-ground.js';
import {riverScale,northRoad,bridgeBoards} from './geography.js';
import {WILD_HALF,WILD_DEPTH,BRIDGES,COURSE,PONDS,riverX as river,region,LANDMARKS} from './navigation.js';
import * as THREE from 'three';

// Share one draw per neighborhood. Keep the original cell bounds and
// index prefixes so visibility and detail thresholds stay independent.
function combineScenery(group){
  const first=group[0],mesh=first.mesh,g=new THREE.BufferGeometry();
  let vertices=0,indices=0;
  const parts=group.map(({mesh,main,large})=>{
    const source=mesh.geometry;
    const part={box:source.boundingBox,main,large,offset:vertices,source,count:0};
    vertices+=source.attributes.position.count;
    indices+=source.index.count;
    return part;
  });
  for(const key of ['position','normal','color']){
    const data=new Float32Array(vertices*3);
    for(const part of parts)data.set(part.source.attributes[key].array,part.offset*3);
    g.setAttribute(key,new THREE.BufferAttribute(data,3));
  }
  const Index=vertices>=65535?Uint32Array:Uint16Array;
  for(const part of parts){
    const src=part.source.index.array;
    part.indices=new Index(src.length);
    for(let i=0;i<src.length;i++)part.indices[i]=src[i]+part.offset;
    delete part.source;
  }
  g.setIndex(new THREE.BufferAttribute(new Index(indices),1).setUsage(THREE.DynamicDrawUsage));
  g.computeBoundingBox();g.computeBoundingSphere();
  mesh.geometry=g;
  return {...first,parts,large:parts.some(p=>p.large)};
}

function updateScenery({mesh,parts,land},v,detail,terrainReach,scenery,frustum){
  let dirtyStart=-1,total=0;
  for(const part of parts){
    const distance=part.box.distanceToPoint(v);
    const visible=distance<(land||part.large?terrainReach:scenery)&&
      (!frustum||(mesh.castShadow&&distance<32)||frustum.intersectsBox(part.box));
    const count=visible?(distance<detail?part.indices.length:part.main):0;
    if(count!==part.count&&dirtyStart<0)dirtyStart=total+Math.min(count,part.count);
    part.count=count;
    total+=count;
  }
  mesh.visible=total>0;
  if(dirtyStart<0||!total)return;
  const g=mesh.geometry;
  g.setDrawRange(0,total);
  // A shorter tail needs only a draw range change. Earlier indices stay valid.
  if(dirtyStart===total)return;
  let at=0;
  for(const part of parts)if(part.count){
    const skip=Math.max(0,dirtyStart-at);
    if(skip<part.count)g.index.array.set(part.indices.subarray(skip,part.count),at+skip);
    at+=part.count;
  }
  // A missed render can leave a previous upload pending.
  for(const range of g.index.updateRanges)dirtyStart=Math.min(dirtyStart,range.start);
  g.index.clearUpdateRanges();
  g.index.addUpdateRange(dirtyStart,total-dirtyStart);
  g.index.needsUpdate=true;
}

// Both paths consume the same deterministic scenery stream. Only the browser
// startup path yields to input, networking and paint between complete batches.
export function createWorld(scene){
  const steps=worldSteps(scene)
  let step
  do step=steps.next();while(!step.done)
  return step.value
}
export async function prepareWorld(game){
  const scene=new THREE.Scene(),steps=worldSteps(scene)
  let deadline=performance.now()+12
  while(!game.staleTab){
    const step=steps.next()
    if(step.done)return {scene,world:step.value}
    if(performance.now()<deadline)continue
    if(globalThis.scheduler?.yield)await globalThis.scheduler.yield()
    else await new Promise(resolve=>setTimeout(resolve,0))
    deadline=performance.now()+12
  }
  return null
}
function* worldSteps(scene) {
  const lanterns=[]
  const contacts=propContacts();
  let seed=16237;
  const rand=()=> (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
  const r=(a,b)=>a+(b-a)*rand(), pick=a=>a[Math.floor(rand()*a.length)];
  const V=THREE.Vector3, tau=Math.PI*2;
  const water=new Map(), waves=waterSurface();
  const solid=new Map(), terrain=new Map(), light=new Map();
  let cells=terrain,batch,bank,detail=false;
  function select(x,z){
    if(bank){batch=bank;return}
    const span=cells===water?112:Math.abs(x)>90||z< -120?44:22;
    const key=(span===44?100000:0)+Math.floor(x/span)*128+Math.floor(z/span);
    batch=cells.get(key);
    if(!batch){batch={p:[],c:[],main:[],fine:[]};cells.set(key,batch)}
  }
  const color=new THREE.Color(), v=new V(), rot=new THREE.Quaternion(), matrix=new THREE.Matrix4();
  const cube=new THREE.BoxGeometry().toNonIndexed(), rock=new THREE.DodecahedronGeometry(1), gem=new THREE.IcosahedronGeometry(1);
  const cylinders=new Map(),chip=new THREE.OctahedronGeometry(1);
  function point(x,y,z) {batch.p.push(x,y,z);batch.c.push(color.r,color.g,color.b)}
  let pilot=false,skipLegacyTree=false;
  function tri(c,a,b,d) {
    if(skipLegacyTree)return;
    // The coffer is assembled around a local origin. World clippers would
    // discard parts of the lid and brasswork at the north terrain boundary.
    if(pilot||bank?.coffer)return addTriangle(c,a,b,d);
    outsidePilot(a,b,d,(p,q,s)=>addTriangle(c,p,q,s));
  }
  function addTriangle(c,a,b,d) {
    select(a[0],a[2]);color.set(c);
    const start=batch.p.length/3;
    (detail?batch.fine:batch.main).push(start,start+1,start+2);
    point(...a);point(...b);point(...d);
  }
  // Interpolate between shallow and deep water without changing the shoreline.
  function waterQuad(a,b,c,d,near,far){
    if(!pilot&&(insidePilot(a[0],a[2])||insidePilot(b[0],b[2])||insidePilot(c[0],c[2])||insidePilot(d[0],d[2]))){
      tri(near,a,b,c);tri(far,a,c,d);return;
    }
    select(a[0],a[2]);
    const i=batch.p.length/3;
    batch.main.push(i,i+1,i+2,i,i+2,i+3);
    if(pilot&&a[2]>=-30&&a[2]<-10&&near!==0x71c7b1&&far!==0x18587e){
      // Vary the river tint continuously across adjacent strips and chunk seams.
      const shade=(p,tint)=>{
        const [x,,z]=p,fade=Math.min(1,(z+30)/3,(-10-z)/3);
        color.set(tint).multiplyScalar(1+fade*(.09*Math.sin(x*1.2+z*.77)+.05*Math.sin(z*2.1-x*.52)));
        point(...p);
      };
      shade(a,near);shade(b,near);shade(c,far);shade(d,far);
    }else{
      color.set(near);point(...a);point(...b);
      color.set(far);point(...c);point(...d);
    }
  }
  function quad(c,a,b,d,e){tri(c,a,b,d);tri(c,a,d,e)}
  function shape(g,c,x,y,z,w,h,d,yaw=0,roll=0,pitch=0) {
    if(!pilot&&!bank?.coffer&&insidePilot(x,z))return;
    select(x,z);
    if(typeof yaw==='number')rot.setFromEuler(new THREE.Euler(pitch,yaw,roll,'YXZ'));
    else rot.copy(yaw);
    matrix.compose(new V(x,y,z),rot,new V(w,h,d));
    color.set(c);
    // Index the small set of source primitives once, before duplicating them
    // across the world. Flat lighting keeps the original faceted silhouettes.
    if(!g.userData.indexed){
      const ids=new Map(),vertices=[],indices=[],a=g.attributes.position;
      for(let i=0;i<a.count;i++){
        v.fromBufferAttribute(a,i);
        const key=v.toArray().join(',');
        if(!ids.has(key)){ids.set(key,vertices.length);vertices.push(v.clone())}
        indices.push(ids.get(key));
      }
      g.userData.indexed={vertices,indices};
    }
    const start=batch.p.length/3,target=detail?batch.fine:batch.main;
    const {vertices,indices}=g.userData.indexed;
    for(const src of vertices){v.copy(src).applyMatrix4(matrix);point(v.x,v.y,v.z)}
    for(const index of indices)target.push(start+index);
  }
  const box=(...a)=>shape(cube,...a);
  function post(c,x,y,z,w,h,t=1,n=8){
    const id=n+':'+t;
    if(!cylinders.has(id))cylinders.set(id,new THREE.CylinderGeometry(t,1,1,n).toNonIndexed());
    shape(cylinders.get(id),c,x,y,z,w,h,w);
  }
  function beam(c,a,b,w,d=w){
    const dir=new V(...b).sub(new V(...a)), len=dir.length();
    const q=new THREE.Quaternion().setFromUnitVectors(new V(0,1,0),dir.normalize());
    box(c,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,w,len,d,q);
  }
  const wood=0x65351f, oak=0xa75b2e, gold=0xffc452, iron=0x3b3440;
  const stones=[0x827886,0x706979,0xae9e92,0x9e8c84,0x8a8084];
  const grass=[0x71983a,0x75a03c,0x82a944,0x86ac46,0x769635];
  const path=northRoad;
  const width=z=>1.75+.24*Math.sin(z*1.3)+Math.max(0,Math.min(2.35,z*.55));
  const scrub=[0x96a340,0xa2ad45,0x9ea93e,0x929d35,0xa6a642];
  // Low irregular facets. The walking surface stays level through the gate.
  const palettes={fire:[0x362936,0x4b3742,0x231f29],scrub,town:grass,pine:[0x508453,0x46794b,0x538953,0x639653],clay:[0xbc6642,0xae5e39,0xb9633d,0xb86940],moor:[0x856b89,0x917594,0x825f82,0x946c8b],frost:[0xb8d5dd,0xd8e6e7,0xaccbd6,0xc2dce4]};
  // Sample both sides of region boundaries without changing the gameplay map
  // or consuming the random sequence used for props and paths.
  const tones=Object.fromEntries(Object.entries(palettes).map(([name,list])=>{
    const mean=new THREE.Color(0);
    for(const hex of list)mean.add(new THREE.Color(hex));
    return [name,mean.multiplyScalar(1/list.length)];
  }));
  function groundTone(p){
    if(p.tone)return p.tone;
    const [x,,z]=p;
    const u=x+3.7*Math.sin(.17*z+.08*x),v=z+3*Math.cos(.13*x-.09*z);
    const radius=Math.abs(x)>56||z< -90?11:5;
    const sample=(a,b)=>{
      const biome=region(a,b);
      const edge=-16+4*Math.sin(a*.27+b*.19)+2*Math.sin(a*.15-b*.37);
      return tones[biome==='scrub'&&b>edge?'town':biome];
    };
    const tone=sample(u,v).clone().multiplyScalar(2);
    tone.add(sample(u-radius,v)).add(sample(u+radius,v));
    tone.add(sample(u,v-radius)).add(sample(u,v+radius));
    return p.tone=tone.multiplyScalar((1+.045*Math.sin(.48*x+.32*z)+.04*Math.cos(.71*z-.13*x))/6);
  }
  function groundTri(hex,a,b,c){
    outsidePilot(a,b,c,(u,v,w)=>legacyGround(hex,u,v,w));
  }
  function legacyGround(hex,a,b,c){
    select(a[0],a[2]);
    const start=batch.p.length/3;
    batch.main.push(start,start+1,start+2);
    for(const p of [a,b,c]){
      color.copy(groundTone(p)).lerp(facet.set(hex),.075);
      point(...p);
    }
  }
  const facet=new THREE.Color();
  // Extend below the horizon in every camera direction.
  const horizon=WILD_HALF+182,north=-WILD_DEPTH-182;
  quad(0x738393,[-horizon,-3,north],[-horizon,-3,VENUE_END+70],[horizon,-3,VENUE_END+70],[horizon,-3,north]);
  const outerGround=new Map();
  cells=outerGround;
  let prev;
  // Stretch the same grid outside the original valley. Adjacent cells
  // share their edges even where the spacing changes.
  const axis=(i,n)=>i*1.6+Math.sign(i)*(Math.max(0,Math.abs(i)-n)*3.4+Math.max(0,Math.abs(i)-n-22)*8);
  const extent=(d,n)=>n+22+Math.ceil((d-n*1.6-110)/13);
  const nx=extent(WILD_HALF+165,35),nz=extent(-north,56);
  for(let j=-nz;j<=extent(VENUE_END+70,56);j++){
    if(j%12===0)yield
    let row=[];
    for(let i=-nx;i<=nx;i++){
      let x=axis(i,35)+r(-.53,.53),z=axis(j,56)+r(-.53,.53);
      const rise=Math.max(0,Math.abs(x)-WILD_HALF-14,-z-WILD_DEPTH-14,z-VENUE_END-20);
      const beneathInstance=x>458&&z> -86&&z<42;
      row.push([x,beneathInstance?-4:(z>14.8&&Math.abs(x)<34?-.1:-.023)+rise*r(.09,.28),z]);
      let k=row.length-1;
      const biome=region(x,z+r(-1,1));
      const fringe=Math.sin(x*.27+z*.19)*4+Math.sin(x*.15-z*.37)*2;
      const palette=biome==='scrub'&&z>-16+fringe?grass:palettes[biome];
      if(prev&&k){
        const c=pick(palette),d=pick(palette),a=prev[k-1],b=row[k-1],e=row[k],f=prev[k];
        if(z< -210&&Math.abs(x)<60){
          // Match the long northern cells to the close spacing along the trail.
          const mix=(p,q,t)=>[p[0]+t*(q[0]-p[0]),p[1],p[2]+t*(q[2]-p[2])];
          let l=a,rhs=f;
          for(let n=1;n<=4;n++){
            const left=mix(a,b,n/4),right=mix(f,e,n/4);
            groundTri(n%2?c:d,l,left,right);
            groundTri(palette[Math.abs(17*i+j*23+n)%palette.length],l,right,rhs);
            l=left;rhs=right;
          }
        }else{groundTri(c,a,b,e);groundTri(d,a,e,f)}
      }
    }
    prev=row;
  }
  cells=terrain;
  const dirt=[0xd59b64,0xdea268,0xe2aa71,0xdca06a,0xd29861];
  const nearRing=(x,z,margin)=>(x-DUEL_GROUND.x)**2+(z-DUEL_GROUND.z)**2<(DUEL_GROUND.radius+margin)**2;
  prev=null;
  for(let z=-WILD_DEPTH-1;z<31;z+=z<-89?1.1:.55){
    const row=[-1,-.7,0,.73,1].map(m=>[path(z)+m*width(z)+r(-.19,.19),-.008,z+r(-.22,.22)]);
    if(prev)for(let i=0;i<4;i++){
      const c=pick(dirt);
      if(z>16)continue;
      tri(c,prev[i],row[i],row[i+1]);
      tri(dirt[(dirt.indexOf(c)+1)%dirt.length],prev[i],row[i+1],prev[i+1]);
    }
    prev=row;
  }
  // Twin cart tracks fade into the grass beneath the north gate.
  for(const side of [-1,1]){
    const rut=(z,d)=>[path(z)+side*(.79+.06*Math.sin(z*1.31)+d),-.002,z];
    for(let i=0;i<86;i++){
      const z=-i*.57;
      if(i%13===8||i%17===7)continue;
      quad(i%3?0xc79260:0xcf9a68,rut(z,-.081),rut(z,.084),rut(z-.57,.074),rut(z-.57,-.081));
    }
  }
  detail=true;
  for(let i=0;i<950;i++){
    let z=r(-88,14),x=path(z)+r(-1.18,1.18)*width(z),s=r(.025,.19);
    const broad=s>.154&&z>-28;
    const c=pick([0xb78152,0xe8c48d,0xc08d68,0xe9b67d]),depth=s*r(.45,.95),yaw=r(0,tau);
    if(!nearRing(x,z,.31)&&(z<0||Math.abs(x)>2.1&&!(x<0&&z>5.8&&z<10.2)))shape(broad?gem:chip,c,x,-.005,z,s*(broad?1.46:1),.009+s*(broad?.27:.06),depth,yaw);
  }
  detail=false;
  prev=null;
  const wet=(x,z)=>(Math.abs(x-castle.x)<50&&Math.abs(z-castle.z)<50)||Math.abs(x-river(z))<1.1*riverScale(z)+.36||PONDS.some(([u,v,w,d])=>((x-u)/(w+.6))**2+((z-v)/(d+.6))**2<1);
  for(let z=COURSE[0][1];z<=30;z+=.5){
    const row=[-1.1,-.85,-.61,.62,.85,1.1].map((m,i)=>[river(z)+m*riverScale(z)+r(-.055,.055),[.013,.037,.039,.039,.037,.013][i],z]);
    if(prev&&z<=14)for(let i=0;i<5;i++){
      cells=i>0&&i<4?water:terrain;
      const deep=pick([0x14698c,0x126f91,0x106c90]);
      if(cells===water)waterQuad(prev[i],row[i],row[i+1],prev[i+1],i===1?0x48bca9:deep,i===3?0x48bca9:deep);
      else quad(i?0x96774e:0x896d47,prev[i],row[i],row[i+1],prev[i+1]);
    }
    cells=terrain;
    prev=row;
    // Preserve the scenery generator sequence after replacing painted glints.
    for(let j=0;j<6;j++)rand();
    if(rand()<.6){
      // The channel ends at the drain. Retain the six placement and
      // shape draws downstream so removing gravel never shifts scenery.
      if(z<14)boulder(river(z)+pick([-1,1])*riverScale(z),z,r(.095,.26));
      else for(let i=0;i<6;i++)rand();
    }
  }
  // The turquoise edge follows the collision ellipse. Only the dry margin meanders.
  for(const [x,z,w,d] of PONDS){
    const biome=region(x,z),ice=biome==='frost',marsh=biome==='moor';
    const deep=ice?0x428cbd:marsh?0x365682:0x095679;
    const edge=ice?0xe4faff:marsh?0x88ac92:0xb19061;
    const n=48;
    const ring=Array.from({length:n},(_,i)=>{
      const a=tau*i/n,c=Math.cos(a),b=Math.sin(a),off=r(.2,.62);
      const at=(k,y,t=0)=>[x+c*(w*k+t),y,z+b*(d*k+t)];
      if(i%3===0)boulder(x+c*(w+.23),z+b*(d+.23),r(.13,.41));
      if(!ice&&Math.sin(a*4)>.25)for(let j=0;j<7;j++){
        const X=x+c*w+r(-.27,.27),Z=z+b*d+r(-.27,.27),h=r(.25,.8);
        tri(pick([0x63782e,0x8caa42,0xb0bc52]),[X-.055,0,Z],[X+.055,0,Z],[X+c*.14,h,Z+b*.14]);
        if(!j)post(0x8a4b2a,X+c*.14,h,Z+b*.14,.036,.19,.85,5);
      }
      return [at(1,.001,off),at(1,.034),at(r(.84,.91),.038),at(r(.53,.71),.039)];
    });
    for(let i=0;i<n;i++){
      const a=ring[i],b=ring[(i+1)%n];
      for(let j=0;j<3;j++){
        cells=j?water:terrain;
        const mid=marsh?0x397e91:ice?0x68adcc:0x187f9b;
        if(j)waterQuad(a[j],b[j],b[j+1],a[j+1],j===1?(ice?0x95e8ed:0x41abac):mid,j===1?mid:deep);
        else quad(edge,a[j],b[j],b[j+1],a[j+1]);
      }
      tri(deep,a[3],b[3],[x,.039,z]);
      cells=terrain;
      const theta=r(0,tau),k=r(.18,.89),u=x+w*k*Math.cos(theta),v=z+d*k*Math.sin(theta);
      rand(); // Former glint width.
      if(!ice&&k>.64&&i%2){
        post(0x649b46,u,.066,v,.19,.027,1,7);
        shape(chip,0xffb7da,u,.14,v,.1,.12,.1);
      }
    }
  }
  detail=true;
  for(let i=0;i<4000;i++){
    if(i%256===0)yield
    const X=i<1100?r(-19,19):r(-54,54),Z=i<1100?r(-33,18):r(-88,0);
    if(Math.abs(X-path(Z))<width(Z)+.08||wet(X,Z))continue;
    if(Z<0&&rand()<.22){boulder(X,Z,r(.05,.22));continue}
    const flowers=rand()<.085,biome=region(X,Z);
    for(let j=0;j<6;j++){
      const x=X+r(-.31,.31),z=Z+r(-.29,.29),h=r(.11,.33),w=h*.27;
      const c=pick(biome==="frost"?[0xdde7e6,0x81949a,0x98c1cc]:biome==="moor"?[0xb49dc1,0x967392,0xc59998]:Z<0&&biome!=="pine"?[0xc6b330,0xf6cc56,0x948322,0xb4a328]:[0x627d1c,0x8ca524,0xd2d33c,0xd8c535,0x849818]);
      const tip=x+(x-X)*.43;
      const bloom=flowers&&j<3?pick([0xfff7d7,0xffce26,0xfffcdf]):null;
      if(z>15.75||z>0&&x>-28&&x<36||x< -4&&x> -23&&z>1.6||nearRing(x,z,.28))continue;
      tri(c,[x-w,-.03,z],[x+w,-.03,z],[tip,h,z+.02]);
      tri(c,[x,-.03,z-w],[x,-.03,z+w],[x-w,h*.82,z+(z-Z)*.39]);
      if(bloom)shape(chip,bloom,tip,h,z,.073,.045,.07);
    }
  }
  function boulder(x,z,s){
    if(s>=.32&&!insidePilot(x,z))contacts.mark(x,z,s*1.55);
    shape(s<.32?chip:rock,pick(stones),x,.26*s,z,s,s*r(.63,1.1),s*.85,r(0,tau),r(-.45,.45));
  }
  // A broken fringe of taller blades and daisies follows the road cut.
  // Use a separate seed so decorating the verge never moves distant scenery.
  const landscapeSeed=seed;
  // Transform to the coffer's local frame. Allow for the width of the
  // grass blades and daisies outside its 2.55 by 1.78 stone footing.
  const bankCos=Math.cos(-.38),bankSin=Math.sin(-.38);
  const byCoffer=(x,z)=>Math.abs((x-3.75)*bankCos-(z-3.65)*bankSin)<1.44&&
    Math.abs((x-3.75)*bankSin+(z-3.65)*bankCos-.05)<1.06;
  for(const [cx,cz,w,d] of [[3.65,4.72,1.58,.18],[2.32,3.72,.19,1.12],[-5.12,6.12,.68,.21],[-4.71,2.28,.39,.53],[-4.49,1.04,.61,.3],[5.24,.98,.79,.26]]){
    for(let i=0;i<28;i++){
      const x=cx+r(-w,w),z=cz+r(-d,d),h=r(.13,.34);
      for(let j=-1;j<=1;j++){
        const a=x+j*.067;
        const color=pick([0x819021,0xbbc62c,0xa2ae20,0xe6d840]),tip=h*r(.76,1.13);
        if(!byCoffer(a,z))tri(color,[a-.067,-.025,z],[a+.067,-.025,z],[a+j*.085,tip,z+.025]);
      }
    }
  }
  for(const side of [-1,1])for(let i=0;i<115;i++){
    const z=r(-20,14),x=path(z)+side*(width(z)+r(-.06,.52));
    if(z>0&&(Math.abs(x)<2.2||x<0&&z>5.7&&z<10.3)||Math.abs(x-river(z))<1.26||nearRing(x,z,.46))continue;
    const size=r(.13,.32);
    for(let j=-3;j<=3;j++){
      const a=x+j*.048,b=z+r(-.09,.09),h=size*r(.6,1.22);
      const color=pick([0x879321,0xc3c82c,0x9eae20,0xe0d840]);
      if(!byCoffer(a,b))tri(color,[a-.047,-.025,b],[a+.047,-.025,b],[a+j*.041,h,b+.04]);
    }
    if(i%7===0)for(let j=0;j<3;j++){
      const a=x+r(-.13,.13),b=z+r(-.15,.15),y=size+r(.04,.15);
      if(byCoffer(a,b))continue;
      tri(0x64801e,[a-.019,0,b],[a+.019,0,b],[a,y,b]);
      const petal=(t,d)=>[a+Math.sin(t)*d,y+Math.cos(t)*d*.45,b-Math.cos(t)*d*.8];
      for(let k=0;k<5;k++){
        const t=k*tau/5;
        quad(0xfff9e3,[a,y,b],petal(t-.58,.045),petal(t,.075),petal(t+.58,.045));
      }
      shape(chip,0xffb520,a,y+.012,b,.031,.025,.03);
    }
  }
  seed=landscapeSeed;
  detail=false;
  // Keep mountains and perimeter rocks completely outside walkable land.
  // The foothills and high ridges sit beyond the playable boundary.
  function ridge(x,z,side){
    const size=r(7,15),h=r(13,37);
    const dx=side*size,dz=side?0:-size;
    post(pick([0x677487,0x827684,0x596e80,0x505e70]),x+dx,h*.45,z+dz,size,h*1.22,0,6);
    if(z< -80&&h>22)post(0xd6e2e2,x+dx,h*.966,z+dz,size*.21,h*.238,0,6);
    shape(gem,region(x,z)==='frost'?0xa5bacc:0x698552,x+dx*.53,-.6,z+dz*.53,7,r(2,6),7);
  }
  for(const side of [-1,1]){
    for(let i=0;i<WILD_DEPTH;i+=9)ridge(side*(WILD_HALF+6),-i,side);
    for(let i=0;i<WILD_HALF;i+=9)ridge(side*(i+4),-WILD_DEPTH-6,0);
    for(let i=0;i<WILD_DEPTH;i+=3)shape(gem,pick(stones),side*(WILD_HALF+1.4),.16,-i-1,1.24,r(.55,2.2),r(1.6,2.3));
    for(let i=0;i<WILD_HALF;i+=3)shape(gem,pick(stones),side*(i+1),.19,-WILD_DEPTH-1.4,2,r(.6,2.2),1.22);
    for(let i=side<0?76:109;i<WILD_HALF;i+=3)shape(gem,pick(stones),side*(i+1),.15,1.2,2,r(.7,1.8),1.16);
    for(let i=0;i<8;i++){
      const x=side<0?-28.35:90.35,z=1+2*i;
      if(side<0&&z>5&&z<11||Math.abs(x-river(z))<1.1)continue;
      box(wood,x,.43,z,.15,.88,.15);
      box(oak,x,.54,z,.12,.17,side<0?1.94:2.03);
    }
    // The old rock border at the fountain is paved over. Preserve
    // the stone colour draws on each side of the former channel.
    for(let i=0;i<(side<0?8:6);i++)rand();
  }
  const fires=[]; cells=solid;
  for(const z of BRIDGES){
    const x=river(z);
    const n=bridgeBoards(z),arch=i=>.085+.17*(1-(i/n)**2);
    for(let i=-n;i<=n;i++)box(pick([oak,0xb36c35,0xcd8644]),x+i*.27,arch(i),z,.266,.126,2.23+r(-.05,.05),0,-i*.025*(7/n)**2);
    for(const k of [-1,1]){
      const b=z+k*1.1;
      for(const j of [-1,0,1]){
        const a=x+j*(n*.27-.04),y=arch(j*n);
        post(wood,a,(y+.7)*.5,b,.116,y+.73,1,6);
        post(0xe7b56f,a,y+.72,b,.12,.052,1,6);
        if(j)for(const h of [.01,.52])beam(h?oak:wood,[x,arch(0)+h,b],[a,y+h,b],h?.088:.16,.12);
      }
    }
  }
  const [mineX,mineZ]=LANDMARKS.find(([, , ,kind])=>kind==='mine');
  for(let i=0;i<12;i++)boulder(mineX+r(-2,2),mineZ-2+r(-1.3,.1),r(1.15,2.6));
  box(0x271e1b,mineX,1.14,mineZ,2.45,2.3,.25);
  for(const k of [-1,1]){
    box(wood,mineX+k*1.18,1.25,mineZ+.22,.28,2.56,.34);
    beam(oak,[mineX+k*1.18,1.46,mineZ+.41],[mineX+k*.4,2.37,mineZ+.41],.21);
    box(iron,mineX+k*.46,.081,mineZ+1.9,.08,.08,3.7);
  }
  box(oak,mineX,2.49,mineZ+.25,3.1,.31,.42);
  for(let i=0;i<8;i++)box(wood,mineX,.024,mineZ+.2+i*.46,1.46,.07,.19);
  torch(mineX-1.5,mineZ+.8,1.58);
  const needles={
    frost:[0x264c60,0x52849a,0xb6dcea,0xf3ffff],
    pine:[0x103f39,0x19624c,0x20804f,0x61a94b],
    clay:[0x803421,0xa1471e,0xdc6921,0xf6ab30],
    moor:[0x342748,0x523d68,0x81568e,0xb781b0]
  };
  const canopyTrees=[],originalTrees=new Map();
  function tree(x,z,h,autumn=false){
    const layer=cells;
    if(Math.abs(x)<=23&&z>=-9&&z<=20)cells=originalTrees;
    // Preserve the historical random stream for unrelated scenery.
    skipLegacyTree=true;
    buildTree(x,z,h,autumn);
    skipLegacyTree=false;
    cells=layer;
  }
  function buildTree(x,z,h,autumn=false){
    if(z< -1320)return;
    if(!insidePilot(x,z))contacts.mark(x,z,h*.17);
    const trunk=h;
    // Keep trunk footprints stable while raising the crown above head height.
    h*=z<0?1.6:x< -8&&x> -28?1.23:1.43;
    const zone=region(x,z);
    if(z<=0&&!insidePilot(x,z))canopyTrees.push([x,z,h,autumn,zone]);
    if((z< -280||Math.abs(x)>170)&&(zone==='clay'||autumn)){
      post(wood,x,h*.3,z,trunk*.059,h*.6,.67,5);
      shape(gem,0xa84521,x,h*.61,z,h*.35,h*.21,h*.34);
      shape(gem,zone==='clay'?0xf6ac3e:0xeb7622,x,h*.74,z,h*.3,h*.16,h*.29);
      return;
    }
    if(z<0&&zone==='clay'){
      // Forked desert acacias with flat, sunlit crowns.
      post(wood,x,h*.26,z,trunk*.062,h*.54,.61,6);
      for(const k of [-1,0,1]){
        const u=x+h*k*.22,v=z+h*(k?.08:-.14),y=h*(k?.61:.8);
        beam(wood,[x,h*.32,z],[u,y,v],h*.052);
        shape(rock,0xad4c1a,u,y,v,h*.31,h*.12,h*.23);
        shape(rock,k?0xed8424:0xffbd34,u,y+h*.06,v,h*.28,h*.11,h*.21);
      }
      return;
    }
    post(wood,x,h*.27,z,trunk*.055,h*.56,.6,7);
    if(autumn){
      const palette=pick([[0xc53711,0xf6680e,0xffad12],[0xb22b12,0xec4b10,0xff9215]]);
      const near=Math.abs(x)<15&&z>-12;
      for(let i=0;i<6;i++){
        const a=i*2.4,dx=i===5?0:Math.cos(a)*h*(near?.27:.18),dz=i===5?0:Math.sin(a)*h*.19;
        const y=h*(i===5?.85:r(.54,.72));
        if(near){
          const elbow=[x+dx*.68,h*.415,z+dz*.68];
          beam(wood,[x,h*.24,z],elbow,h*.071);
          beam(0x80411f,elbow,[x+dx,y,z+dz],h*.049);
          beam(wood,[x,h*.18,z],[x+dx*.36,.02,z+dz*.41],h*.052);
          shape(gem,palette[0],x+dx*1.3,y-h*.069,z+dz*1.4,h*.17,h*.143,h*.17,a,.48);
          shape(rock,palette[2],x+dx*.96,y+h*.13,z+dz*1.14,h*.155,h*.14,h*.17,a,.3);
        }else beam(wood,[x,h*.27,z],[x+dx,y,z+dz],h*.042);
        shape(rock,palette[i===5?2:y<h*.61?0:1],x+dx,y,z+dz,h*.236,h*.215,h*.22,a,.25);
      }
    }else{
      for(let i=0;i<4;i++){
        const y=h*(.39+i*.134),w=h*(.246-i*.038);
        const c=(needles[zone]||[0x124236,0x205941,0x326938,0x54853e])[i];
        if(Math.abs(x)>55||z< -76){post(c,x,y,z,w,h*.45,0,7);continue}
        const tip=[x+w*.11,y+h*.225,z];
        const edge=j=>{
          const a=j*tau/12+i*1.16,d=w*(j%2?.75:1);
          return [x+d*Math.sin(a),y-h*(j%2?.156:.225),z+d*Math.cos(a)];
        };
        for(let j=0;j<12;j++)tri(c,tip,edge(j),edge(j+1));
      }
    }
  }
  for(let i=0;i<390;i++){
    if(i%32===0)yield
    const x=i<110?r(-WILD_HALF,WILD_HALF):pick([-1,1])*(WILD_HALF+r(3,9)),z=i<110?-WILD_DEPTH-r(3,10):r(-WILD_DEPTH,1);
    tree(x,z,r(4,10),z>-67&&rand()<.16);
  }
  // The final four trunks are the large gate trees built with the town.
  for(const [x,z,h] of trunks.slice(0,-4))tree(x,z,h,['town','scrub','pine'].includes(region(x,z))&&rand()<.2);
  const lairs=[[0,-1000,0x65ffff],[-320,-693,0xff7d34],[320,-800,0xff923d]];
  // Walk-through ground cover only. Large objects use shared collision data.
  cells=terrain;
  detail=true;
  for(let i=0;i<13500;i++){
    const x=i<4700?r(-170,170):r(-WILD_HALF,WILD_HALF),z=i<4700?r(-280,-1):r(-WILD_DEPTH,-1),biome=region(x,z);
    if(biome==="fire"||Math.abs(x-path(z))<2.5||wet(x,z))continue;
    if(lairs.some(([u,v])=>(x-u)**2+(z-v)**2<100))continue;
    if(z>-88&&Math.abs(x)<54&&rand()<.87)continue;
    const ice=biome==='frost',moor=biome==='moor';
    const tint=pick(ice?[0x5dbed3,0xc6ecec,0x95dde3]:moor?[0x9775b5,0xb992cd,0x6e5b88]:biome==='pine'?[0x577133,0x8ca53c]:[0xdeae51,0x908238]);
    if(rand()<.15){boulder(x,z,r(.09,.31));continue}
    for(let j=0;j<4;j++){
      const a=x+r(-.46,.46),b=z+r(-.46,.46),h=r(.13,.49);
      if((ice||moor)&&j===0)shape(chip,tint,a,h*.35,b,.14,h,.14,0,r(-.45,.45));
      else {
        tri(tint,[a-.09,-.03,b],[a+.09,-.03,b],[a+.14,h,b+.03]);
        tri(tint,[a,-.03,b-.09],[a,-.03,b+.09],[a-.07,h,b-.12]);
      }
    }
  }
  detail=false;
  // Broad leaves, broken stone and alpine flowers grow in small colonies.
  const understorySeed=seed;
  detail=true;
  for(const [tx,tz,h] of trunks){
    if(tz>=-2)continue;
    const zone=region(tx,tz),ice=zone==='frost',clay=zone==='clay';
    const palette=ice?[0x568793,0x90c5c3,0xc6e9ec]:clay?[0xa58e3a,0xd89835,0xffd266]:
      zone==='moor'?[0x514269,0x965896,0xcb8eb8]:[0x3f712c,0x659630,0xa9bd36];
    for(let i=0;i<3;i++){
      const t=rand()*tau,q=r(.42,1.89),x=tx+Math.cos(t)*q,z=tz+Math.sin(t)*q;
      if(wet(x,z)||Math.abs(x-path(z))<width(z))continue;
      const size=r(.23,.54);
      if(!i){
        shape(gem,ice?0x8295a7:0x857b70,x,size*.24,z,size,size*.62,size*.84,t);
        shape(gem,ice?0xe4f3fb:clay?0xc9a05f:0x718441,x,size*.55,z,size*.81,size*.37,size*.69,t);
      }
      for(let j=0;j<6;j++){
        const a=j*2.4+t,b=Math.cos(a)*size,c=Math.sin(a)*size;
        const v=[x,-.025,z],tip=[x+b,size*r(.5,1.55),z+c],mid=[x+b*.39,size*.59,z+c*.39];
        for(const k of [-1,1]){
          const edge=[mid[0]+k*c*.23,mid[1]-.06,mid[2]-k*b*.23];
          tri(palette[k<0?0:1],v,mid,edge);
          tri(palette[k<0?1:2],mid,edge,tip);
        }
      }
      if(i===2&&rand()<.48){
        const y=size*1.3;
        shape(chip,ice?0x8ee5f9:clay?0xf29929:0xf4bfe0,x,y,z,.117,.162,.116);
        shape(chip,0xffda48,x,y+.097,z,.076,.086,.075);
      }
    }
  }
  const habitats=biomeArt({shape,chip,gem,post,tri,region,wet,path});
  habitats.scatter();
  seed=understorySeed;
  detail=false;
  // Inlaid stone and broken concentric runes leave the entire arena open.
  for(const [x,z,tint] of lairs){
    const polar=(a,r,y=.018)=>[x+r*Math.sin(a),y,z+r*Math.cos(a)];
    const arc=(c,a,b,inner,outer,y)=>quad(c,polar(a,inner,y),polar(a,outer,y),polar(b,outer,y),polar(b,inner,y));
    for(let i=0;i<72;i++){
      const a=tau*i/72,b=tau*(i+1)/72;
      tri(pick([0x454250,0x434351,0x484554]),[x,.002,z],polar(a,9,.002),polar(b,9,.002));
      arc(i%2?0x766d71:0x655e69,a+.003,b-.003,6.55,8.7,.008);
      arc(tint,a,b,6.28,6.42,.015);
      arc(tint,a,b,2.4,2.57,.015);
      if(i%6!==0)arc(tint,a,b,8.28,8.45,.015);
      if(i%6===0){
        quad(tint,polar(a,6.81),polar(a-.063,7.46),polar(a,8.12),polar(a+.063,7.46));
        tri(tint,polar(a-.09,2.8),polar(a, i%12?4.2:5.97),polar(a+.09,2.8));
        for(let j=0;j<3;j++)shape(chip,tint,...polar(a,9.55+j*.72,.038),.14,.065,.14);
      }
    }
    for(let i=0;i<6;i++){
      const a=tau*i/6;
      tri(tint,[x,.018,z],polar(a-.36,1.92),polar(a+.36,1.92));
    }
  }
  cells=solid;
  for(const [x,z,name,kind] of LANDMARKS){
    if(kind==='mine')continue;
    const zone=region(x,z),frost=zone==='frost';
    const sigil={pine:0x99ff89,moor:0xf2a0ff,clay:0xff8736,frost:0x72ffff,scrub:0xffda63};
    if(kind==='camp'){
      for(const k of [-1,1]){
        const a=x+k*2.9;
        const cloth=pick([0xa7462a,0x255767,0x96502f]);
        const crown=k>0?3.82:3.36,edge=1.13;
        for(const j of [-1,1]){
          const u=a+1.35*j;
          beam(wood,[u,.02,z+1.4],[u,edge,z+1.4],.14);
          beam(wood,[u,edge,z+1.4],[a,crown,z+1.4],.13);
          quad(cloth,[u,0,z-1.4],[u,edge,z-1.4],[u,edge,z+1.4],[u,0,z+1.4]);
          for(let panel=0;panel<5;panel++){
            const t=z-1.48+panel*.592;
            quad(panel%2?cloth:0xe1bf85,[a,crown,t],[a,crown,t+.592],[u,edge,t+.592],[u,edge,t]);
          }
          tri(cloth,[a,crown,z+1.38],[u,edge,z+1.38],[a+j*.64,edge,z+1.38]);
          quad(cloth,[u,edge,z+1.38],[a+j*.64,edge,z+1.38],[a+j*.84,0,z+1.38],[u,0,z+1.38]);
          beam(0xffdb8c,[a,crown,z+1.4],[a+j*.83,.02,z+1.4],.062);
          beam(wood,[u,edge,z-1.43],[u,edge,z+1.43],.114);
        }
        box(wood,a,crown,z,.14,.14,3.23);
        post(wood,a,crown+.68,z,.058,1.47);
        tri(cloth,[a,crown+1.42,z],[a+1.54*k,crown+1.02,z+.15],[a,crown+.71,z]);
        lantern(a+k*1.28,1.57,z+1.42,.77);
        barrel(a+k*1.84,z+1.33);
      }
      for(let j=0;j<9;j++)boulder(x+.61*Math.sin(j*tau/9),z+.61*Math.cos(j*tau/9),.23);
      for(let j=0;j<4;j++)box(wood,x,.13+j*.05,z,1.08,.13,.16,j*1.92);
      torch(x,z,.48);
    }else{
      const rune=kind==='rift'?(sigil[zone]||0x72ffff):frost?0x67bcdc:0xffb54d;
      for(const k of [-1,1]){
        for(let i=0;i<4;i++){
          const a=x+k*(i===0?1.74:3.68),b=z+(i<2?-2.55:i===2?0:2.55);
          const height=i===0?5:i===1?8:i===2?2:4;
          box(0x565963,a,.29,b,1.42,.58,1.42);
          for(let j=0;j<height;j++)box(pick(stones),a,.91+j*.72,b,1,.7,1,r(-.03,.03));
          box(frost?0xd7e1df:0xb8a788,a,.69+height*.72,b,1.26,.24,1.26);
          if(i===1)habitats.finial(zone,a,.81+height*.72,b);
          if(!i)for(let j=0;j<3;j++)box(rune,a,1.8+j*.56,b+.532,.27,.27,.05,0,.785);
        }
        torch(x+k*2.5,z+2.5,1.73);
      }
      for(const k of [-1,1]){
        const u=x+k*3.68;
        box(0x665966,u,6.74,z-2.55,1.38,.41,1.38);
        for(const t of [-1,1])box(0xc0ad94,u+t*.46,7.19,z-2.55,.45,.53,1.27);
        post(rune,u,7.49,z-2.55,.185,1.12,0,5);
      }
      box(0x63616a,x,4.73,z-2.55,5.17,.71,1.4);
      box(0xc7b89a,x,5.14,z-2.55,5.55,.15,1.51);
      box(rune,x,4.74,z-1.81,.56,.56,.11,0,.785);

    }
  }
  for(const side of [-1,1]){
    for(let i=0;i<22;i++)tree(side*r(side<0?87:76,side<0?103:96),r(2,15),r(4,9),i%4===0);
    tree(side*9.7,-3.2,6.3,true);
    tree(side*10.8,-6.4,8.3);

  }
  // Broken sanctuary overlooking the road.
  for(let i=0;i<8;i++){
    const x=mineX+i*2.45,z=mineZ-5+Math.sin(i)*.35,h=[5,5,2,1,3,6,6,2][i];
    if(Math.abs(x-river(z))<1.8)continue;
    box(0x686b62,x,.32,z,1.65,.64,1.65);
    for(let j=0;j<h;j++)box(pick(stones),x,.98+j*.73,z,1.04,.715,1.04,r(-.055,.055));
    if(i===0||i===5)box(0x939082,x+1.22,h*.73+.98,z,4.04,.74,1.3);
    for(let j=0;j<5;j++)boulder(x+r(-1,1),z+r(-1.5,1.5),r(.23,.68));
  }

  function torch(x,z,y){
    post(wood,x,y/2,z,.075,y);
    post(iron,x,y,z,.09,.27,1.75);
    if(insidePilot(x,z))return;
    const flame=new THREE.Mesh(new THREE.OctahedronGeometry(.16),new THREE.MeshBasicMaterial({color:0xffb42c}));
    flame.position.set(x,y+.29,z);scene.add(flame);fires.push(flame);
  }
  // Brass cage and glass share the same geometry batches as the town and
  // portal inlays. The panes stay bright in shadow without extra lights.
  function lantern(x,y,z,s=1){
    lanterns.push([x,y,z])
    const prevCells=cells;
    cells=light;
    box(0xffcb42,x,y,z,.295*s,.405*s,.295*s);
    shape(gem,0xfff8a3,x,y,z,.179*s,.22*s,.179*s);
    cells=prevCells;
    for(const i of [-1,1]){
      box(iron,x,y+i*.235*s,z,.405*s,.069*s,.405*s);
      box(0xc57a22,x,y+i*.19*s,z,.365*s,.03*s,.365*s);
      for(const j of [-1,1])box(iron,x+i*.15*s,y,z+j*.15*s,.042*s,.43*s,.042*s);
    }
    post(iron,x,y+.338*s,z,.276*s,.16*s,.37,8);
    post(iron,x,y+.485*s,z,.041*s,.18*s,1,6);
    shape(chip,gold,x,y-.296*s,z,.082*s,.122*s,.082*s);
  }
  for(const side of [-1,1]){
    for(let i=0;i<116;i++){
      if(side===1&&Math.abs(5.72+i*.42-river(0))<1.12)continue;
      const x=side*(5.72+i*.42),h=r(1.75,2.12),c=pick([0x844620,0x99572c,0x905027,0xae6938]);
      if(x<=-27.5||Math.abs(x)<(side===1?8.71:11.79))continue;
      post(c,x,h*.5,0,.231,h,1,7);
      post(0xd59652,x,h+.195,0,.231,.39,0,7);
    }
    // Keep fixed rails on fixed curtain only. The gate bays have a camera cutaway.
    for(const y of [.44,1.44])box(wood,side*17,y,.2,4,.21,.18);
    for(let i=0;i<7;i++)boulder(side*r(6,9),r(-1.5,-.7),r(.16,.53));
    for(let Z of [4.4,11.4]){
      const X=side*(side>0?141.4:78.4),front=X-side*2.55;
      const lift=Z>8?(side>0?2.94:2.38):(side>0?1.02:1.74);
      const tile=Z>8&&side<0?[0x3b545b,0x496776,0x516b72]:[0x913d2a,0xaf5439,0xb95c39,0xa94632];
      box(0xead19a,X,1.82+lift*.5,Z,5,lift+3.64,5.5);
      box(0x84796c,X,.31,Z,5.22,.62,5.63);
      for(let z of [-2.69,-1.1,1.1,2.69])box(wood,front,1.93+lift*.5,Z+z,.22,lift+3.6,.18);
      for(let y of [.69,2.75,3.56])box(wood,front,y,Z,.25,.2,5.72);
      box(wood,front,3.55+lift,Z,.27,.23,5.72);
      for(const k of [-1,1]){
        beam(wood,[front,3.58,Z+k*2.58],[front,3.54+lift,Z+k*1.19],.145);
        box(wood,front,3.58+lift*.5,Z+k*.47,.23,lift*.76,.72);
        box(0xffbd61,front-side*.13,3.58+lift*.5,Z+k*.47,.05,lift*.61,.5);
        box(wood,front-side*.18,3.58+lift*.5,Z+k*.47,.04,.062,.54);
      }
      tri(0xe7bd80,[front,lift+3.52,Z-2.75],[front,lift+3.52,Z+2.75],[front,lift+6.75,Z]);
      box(wood,front,lift+5.11,Z,.21,3.28,.19);
      for(let k of [-1,1]){
        beam(wood,[front,lift+3.6,Z+2.75*k],[front,lift+6.76,Z],.24);
        box(wood,front,1.82,Z+k*1.9,.22,1.44,1.14);
        box(0xffb649,front-side*.13,1.82,Z+k*1.9,.05,1.18,.89);
        box(wood,front-side*.18,1.82,Z+k*1.9,.05,1.18,.08);
        box(wood,front-side*.18,1.82,Z+k*1.9,.05,.09,.89);
        // Shingles only need an exposed top and a short overlapping lip.
        // Keep the dark underside continuous even at grazing camera angles.
        const roof=(a,row,off=0)=>[X+a,lift+7.08-row*.407+off,Z+k*row*.36];
        quad(wood,roof(-3.2,0,-.09),roof(3.2,0,-.09),roof(3.2,9,-.09),roof(-3.2,9,-.09));
        for(let j=0;j<9;j++)for(let i=0;i<10;i++){
          const left=i*.64-3.2,right=left+.638,back=j+.012,edge=j+1.068;
          quad(pick(tile),roof(left,back),roof(right,back),roof(right,edge,.053),roof(left,edge,.053));
          quad(Z>8&&side<0?0x253946:0x742d1b,roof(left,edge,.053),roof(right,edge,.053),roof(right,edge,-.028),roof(left,edge,-.028));
        }
        box(wood,X,lift+3.31,Z+k*3.21,6.54,.19,.18);
        for(const sign of [-1,1])beam(oak,roof(sign*3.18,0),roof(sign*3.18,9.08),.156);
        beam(wood,[front,lift+3.64,Z+k*1.53],[front,lift+5.59,Z],.15);
        box(wood,front-side*.12,1.19,Z+k*1.9,.43,.118,1.43);
      }
      box(wood,X,lift+7.055,Z,6.62,.22,.25);
      box(Z>8&&side<0?0x728496:0xd36b33,X,lift+7.168,Z,6.75,.11,.33);
      box(0x826b5c,X+side*.8,lift+5.46,Z+1.45,.87,2.95,.91);
      box(0x614941,X+side*.8,lift+6.93,Z+1.45,1.04,.31,1.08);
      box(wood,front,1.34,Z,.29,2.66,1.8);
      for(let i=-3;i<=3;i++)box(oak,front-side*.16,1.21,Z+i*.21,.08,2.41,.2);
      for(const y of [.46,1.96])box(iron,front-side*.222,y,Z-.37,.064,.117,.75);
      shape(gem,gold,front-side*.255,1.15,Z+.43,.098,.103,.089);
      box(0xa7998d,front-side*.34,.09,Z,.74,.18,1.97);
      lantern(front-side*.31,2.16,Z+1.05,.77);
    }
  }
  function barrel(x,z){
    post(oak,x,.24,z,.362,.47,1.16,10);
    post(0x995027,x,.705,z,.42,.47,.86,10);
    for(let y of [.19,.756]){
      post(iron,x,y,z,.402,.107,1,10);
      post(0x827684,x,y+.026,z,.408,.069,1,10);
    }
    post(0xd88c45,x,.94,z,.364,.035,1,10);
    for(let j=-1;j<=1;j++)box(wood,x+j*.156,.96,z,.013,.012,j?.58:.675);
  }
  for(const k of [-1,1]){
    const x=k*13.5,z=75.5;
    for(const a of [-1,1])for(const b of [-1,1])box(wood,x+a*1.43,1.15,z+b*.86,.11,2.3,.11);
    for(let i=-4;i<=4;i++)for(const a of [-1,1])box(i%2?0xf7d896:k<0?0x224766:0x357768,x+i*.39,2.53,z+a*.54,.39,.09,1.33,0,0,a*.52);
    box(oak,x,.5,z,3.06,1,1.56);
    for(let j=0;j<18;j++)shape(gem,pick([0xd45622,0x83ab39,0xf8bd39]),x+r(-1.35,1.35),1.12,z+r(-.6,.6),.19,.16,.19);
    barrel(x-k*2,z);
    tree(k*19.8,75.5,6.5,true);
  }
  post(wood,-3.6,1,8.6,.105,2.05);
  for(let [y,k] of [[1.33,-1],[1.81,1]]){
    box(oak,-3.6,y,8.6,1.31,.34,.14);
    tri(0xc48041,[-3.6+k*.65,y+.17,8.6],[-3.6+k*.93,y,8.6],[-3.6+k*.65,y-.17,8.6]);
    shape(gem,iron,-3.6,y,8.685,.058,.058,.032);
    for(const face of [-1,1]){
      const z=8.6+face*.08;
      box(gold,-3.6+k*.26,y,z,.36,.042,.012);
      tri(gold,[-3.6+k*.41,y-.105,z],[-3.6+k*.61,y,z],[-3.6+k*.41,y+.105,z]);
    }
  }
  // The shallow spillway bends into the center of the bridge at x=4.
  // Flush edges keep the existing walkable approach clear.
  const spill=(t,side,h)=>[4-1.92*t*t,h,13.91+2.86*t+side*t*.22].map((n,i)=>i===0?n+side*(.85-.41*t):n)
  for(let j=0;j<12;j++){
    const a=j/12,b=(j+1)/12
    cells=water
    waterQuad(spill(a,-1,.044),spill(b,-1,.044),spill(b,1,.044),spill(a,1,.044),0x128bb1,0x37b9bb)
    cells=solid
    for(const k of [-1,1])beam(j%3?0xd5c4a6:0xb5a38c,spill(a,k,.057),spill(b,k,.057),.16,.115)
  }
  // Cast bronze lip and a fan of bright falling water.
  const jet=(t,k)=>[1.64+.62*t+k*(.105+.08*t),.91+.58*t-1.43*t*t,17.16-.71*t+k*.068]
  beam(0xb37729,[1.48,.87,17.42],jet(0,0),.56,.37)
  beam(0xffce64,[1.58,.9,17.23],jet(0,0),.61,.41)
  for(const k of [-1,0,1]){
    for(let j=0;j<9;j++)beam(j===8?0xe2ffff:k?0x65d8ec:0xa4efff,jet(j/9,k),jet((j+1)/9,k),.143+.007*j)
    shape(gem,0xd7ffff,...jet(1,k),.26,.11,.21)
  }
  // Split limestone courses join the gate, exchange and arena.
  const decorationSeed=seed;
  seed=907121;
  cells=terrain;
  const paving=[0xc5bba2,0xd9cdb0,0xbcb29b,0xd5c3a5,0xd4c7af];
  function slab(tint,x,z,w,d,y){
    const l=x-w/2,u=x+w/2,b=z-d/2,f=z+d/2;
    quad(tint,[l,y,b],[l,y,f],[u,y,f],[u,y,b]);
  }
  function footprint(x,z,w,d,y){
    for(let i=1;i>=0;i--){
      const a=w+i*.13,b=d+i*.11;
      slab(i?0x947650:0x705036,x,z,a*2,b*2,y-i*.003);
    }
  }
  slab(0x928975,0,8,3.76,16,.001);
  for(let j=0;j<32;j++){
    const z=.25+j*.5;
    const offsets=j%2?[-1.61,-1.13,-.36,.44,1.14,1.61]:[-1.61,-.81,.02,.84,1.61];
    for(let i=1;i<offsets.length;i++){
      const a=offsets[i-1],b=offsets[i],x=(a+b)/2;
      const cut=r(.045,.115),tint=pick(paving);
      const corners=[[a+cut,-.241],[b-cut,-.241],[b-.012,-.16],[b-.012,.163],
        [b-cut,.24],[a+cut*.67,.24],[a+.013,.169],[a+.013,-.18]];
      for(let k=0;k<8;k++){
        const [u,v]=corners[k],[m,n]=corners[(k+1)%8];
        tri(tint,[x,.008,z],[m,.007,z+n],[u,.007,z+v]);
      }
      slab(0xede1c4,x,z-.226,b-a-2*cut,.028,.01);
      if(rand()<.28)slab(0xaba08d,x+.09,z+.15,.16,.038,.011);
    }
    for(const side of [-1,1]){
      if(side<0&&j>=12&&j<20)continue;
      slab(j%2?0x928879:0xada18c,side*1.747,z,.237,.487,.012);
      slab(0xe6d6b7,side*1.64,z,.035,.492,.015);
    }
  }
  slab(0xa39a84,-3.96,8,4.72,4,.012);
  for(let i=0;i<5;i++)for(let j=0;j<8;j++)slab(pick(paving),-5.86+i*.905,6.25+j*.5,.893,.489,.016);
  footprint(-17,16,6.16,4.56,.016);
  for(const side of [-1,1]){
    footprint(side*18,67,.46,.43,.015);
    for(const z of [4.4,11.4])footprint(side<0?-78.4:141.4,z,2.95,3.06,.005);
  }
  cells=solid;
  function flowerBox(x,y,z,n){
    const w=n*.19;
    box(wood,x,y+.14,z,w,.28,.4);
    box(0xc78040,x,y+.27,z,w+.07,.081,.46);
    box(0x4a3024,x,y+.315,z,w-.04,.021,.34);
    for(const k of [-1,1])box(iron,x+k*(w*.5-.09),y+.14,z,.058,.28,.413);
    for(let i=0;i<n;i++){
      const u=x-w*.5+.095+i*.19,v=z+r(-.1,.1),h=y+r(.39,.59);
      shape(gem,pick([0x3c772c,0x6b9c23,0x91b933]),u,y+.39,v,.19,.155,.173);
      shape(gem,pick([0xf84753,0xffd444,0xffece0,0xdf4482]),u,h,v,.102,.112,.097);
      shape(chip,0xffc326,u,h+.089,v,.054,.052,.054);
    }
  }

  for(const x of [-21,-19,19,21])flowerBox(x,0,76.52,7);
  cells=terrain;
  paveSquare({slab,tri,quad,paving,pick,river});
  cells=solid;
  const shells=[];
  function shell(site){
    bank=site?{p:[],c:[],main:[],fine:[],site}:null;
    if(site)solid.set(site.id,bank);
  }
  buildSquare({shell,box,beam,post,tri,quad,shape,gem,chip,lantern,flowerBox,wood,oak,gold,iron,pick});
  function section(name,duelWall=false){
    bank={p:[],c:[],main:[],fine:[],duelWall,rampart:name};
    solid.set(name,bank);
    if(name.includes('North sluice'))for(const y of [.44,1.44]){
      box(wood,8.665,y,.2,.33,.21,.18);
      box(wood,11.12,y,.2,.24,.21,.18);
    }
  }
  // The northern rampart straddles the terrain seam. Keep its complete exterior face.
  pilot=true;
  buildRamparts({box,tri,quad,post,section});
  pilot=false;
  bank=null;
  seed=decorationSeed;
  // West market. Keep the approach and the entire trading floor level.
  {
    const jade=0x087778, silk=0xffe6a6, plum=0x6b275e, slate=0x26394a;
    cells=terrain;
    // A broad limestone court. Mosaic bands lie above the paving, below feet.
    const cx=-50.5,cz=15;
    slab(0x9d927e,cx,cz,45,30,.004);
    for(let j=0;j<30;j++)for(let i=0;i<36;i++)
      slab(pick(paving),-73+(i+.5)*1.25,j+.5,1.239,.989,.009);
    // The western arena exit crosses the concourse at grade.
    slab(0x9d927e,-27,22,2.05,4,.015);
    for(let i=0;i<3;i++)for(let j=0;j<6;j++)
      slab(paving[(i+j)%paving.length],-28+(i+.5)*2/3,20+(j+.5)*2/3,.65,.65,.023);
    for(const side of [-1,1]){
      slab(jade,-27,22+side*1.91,2,.15,.026);
      slab(gold,-27,22+side*1.91,2,.042,.029);
    }
    for(const k of [-1,1]){
      slab(jade,cx,cz+k*13.77,43,.52,.014);
      slab(jade,cx+k*21.25,cz,.52,27.9,.015);
      slab(gold,cx,cz+k*13.77,43,.095,.016);
      slab(gold,cx+k*21.25,cz,.095,27.9,.017);
      for(const t of [-1,1]){
        slab(0x967451,cx,cz+k*7+t*1.77,44,.22,.018);
        slab(silk,cx,cz+k*7+t*1.77,44,.057,.02);
        slab(0x967451,cx+k*11.5+t*1.77,cz,.21,27,.018);
      }
    }
    function seal(x,z,radius,tint,large){
      const count=large?32:24;
      const pt=(i,q,y)=>[x+radius*q*Math.cos(i*tau/count),y,z+radius*q*Math.sin(i*tau/count)];
      for(let i=0;i<count;i++){
        const band=(c,a,b,y)=>quad(c,pt(i,a,y),pt(i+1,a,y),pt(i+1,b,y),pt(i,b,y));
        band(slate,.001,1,.022);
        band(gold,.956,.983,.024);
        band(tint,.716,.931,.025);
        band(silk,.675,.7,.026);
        tri(i%2?silk:gold,pt(i,.744,.028),pt(i+1,.744,.028),pt(i+.5,.891,.028));
        tri(i%2?0xcc8d39:gold,pt(i,.31,.031),pt(i+1,.31,.031),pt(i+(i%2?0:1),.652,.031));
        band(tint,.001,.34,.034);
        band(gold,.287,.307,.036);
      }
    }
    seal(cx,cz,3.65,jade,true);
    const trades=[[-39,8,0xad3835],[-39,22,0x345895],[-62,8,0x437336],[-62,22,0x873969]];
    for(const [x,z,tint] of trades)seal(x,z,2.45,tint,false);
    cells=solid;
    // Vaulted galleries border the south and west, clear of the trading floor.
    function gallery(x,z,turn,index){
      const tint=index%2?jade:plum;
      const at=(a,y,b)=>turn?[x+b,y,z+a]:[x+a,y,z-b];
      const stone=(c,a,y,b,w,h,d)=>box(c,...at(a,y,b),turn?d:w,h,turn?w:d);
      stone(0x846557,0,1.98,-2.57,5,4,.29);
      stone(0xead0a1,0,2.33,-2.39,4.83,2.89,.15);
      stone(wood,0,3.92,-1.12,5,.36,3.21);
      stone(0xa84731,0,4.28,-1.12,5,.41,3.59);
      stone(0x83452e,0,4.63,-1.12,5,.31,2.27);
      stone(gold,0,4.85,-1.12,5,.13,.37);
      for(const k of [-1,1]){
        stone(0x77625e,k*2.33,.33,0,.58,.66,.58);
        stone(0xdac29e,k*2.33,2.08,0,.36,3.13,.36);
        stone(0xaf8668,k*2.33,3.38,0,.68,.29,.63);
        beam(0xedcc95,at(k*2.36,2.6,0),at(k*1.15,3.73,0),.31);
      }
      for(let i=-3;i<=3;i++){
        const a=i*.56,c=i%2?tint:silk;
        quad(c,at(a-.28,3.6,-2.38),at(a+.28,3.6,-2.38),at(a+.28,2.83,.21),at(a-.28,2.83,.21));
        tri(c,at(a-.28,2.83,.21),at(a+.28,2.83,.21),at(a,2.42,.21));
      }
      stone(oak,0,.53,-1.28,4,1.06,1.23);
      stone(wood,0,1.08,-1.28,4.21,.12,1.39);
      for(let j=0;j<11;j++)shape(gem,pick([0xb53722,0x97b425,0xe99e20]),...at(r(-1.7,1.7),1.26,r(-1.5,-.93)),.22,.19,.2);
      lantern(...at(0,2.32,-.38),.94);
    }
    for(let i=0;i<9;i++)gallery(-70.5+5*i,30.61,false,i);
    for(let i=0;i<6;i++)gallery(-73.62,2.5+5*i,true,i);
    // Turret roofs mark the ends of the galleries above the crowd.
    for(const [x,z] of [[-74.44,31.48],[-74.44,-.6],[-29.5,31.59]]){
      post(0x88614a,x,2.61,z,1.35,5.22,1,8);
      post(0xe7c79b,x,5.55,z,1.39,1.57,1,8);
      for(let i=0;i<8;i++){
        const a=i*tau/8;
        box(0x573a30,x+1.285*Math.sin(a),5.54,z+1.285*Math.cos(a),.41,1.19,.14,a);
        box(0xffbf48,x+1.36*Math.sin(a),5.56,z+1.36*Math.cos(a),.252,.91,.066,a);
      }
      post(gold,x,6.33,z,1.66,.17,1,8);
      post(0x164b56,x,6.86,z,1.96,1.03,.588,8);
      post(0x177675,x,7.89,z,1.34,1.14,.39,8);
      post(0x184c55,x,8.98,z,.67,1.19,0,8);
      shape(gem,gold,x,9.59,z,.165,.276,.165);
    }
    // The northern colonnade rests just outside the plaza boundary.
    for(let i=0;i<10;i++){
      const x=-73+5*i;
      post(0x947059,x,.31,-.51,.47,.62);
      post(0xd7b994,x,2.28,-.51,.312,3.82);
      post(0xac866b,x,4.09,-.51,.49,.38);
      lantern(x,4.82,-.51,1.26);
      if(i===9)break;
      box(wood,x+2.5,3.86,-.51,5,.27,.55);
      for(const k of [-1,1])beam(0xb48964,[x+2.5+k*2.47,2.78,-.51],[x+2.5+k*1.37,3.84,-.51],.22);
      const tint=i%2?jade:plum;
      box(tint,x+2.5,3.19,-.45,1.72,1.48,.09);
      tri(tint,[x+1.64,2.46,-.45],[x+3.36,2.46,-.45],[x+2.5,1.71,-.45]);
      shape(gem,gold,x+2.5,2.97,-.38,.53,.63,.086);
    }
    function booth(x,z,jade){
      cells=terrain;
      footprint(x,z,1.45,.89,.052);
      cells=solid;
      box(wood,x,.49,z,2.6,.98,1.44);
      box(oak,x,1,z,2.72,.12,1.53);
      for(const a of [-1,1]){
        box(jade,x,.53,z+a*.73,2.32,.67,.055);
        for(const y of [.18,.87])box(gold,x,y,z+a*.77,2.44,.063,.044);
        for(const b of [-1,1]){
          post(wood,x+1.19*b,1.23,z+a*.61,.078,2.46);
          post(gold,x+1.19*b,2.14,z+a*.61,.1,.12);
        }
        for(let i=-4;i<=4;i++){
          const c=i%2?silk:jade,u=x+i*.342;
          box(c,u,2.66,z+a*.51,.344,.084,1.18,0,0,a*.51);
          box(c,u,2.28,z+a*1.01,.344,.22,.064);
          tri(c,[u-.171,2.18,z+a*1.01],[u+.171,2.18,z+a*1.01],[u,2.01,z+a*1.01]);
        }
        lantern(x+a,1.84,z-0.550,.58);
        for(let j=0;j<3;j++)post(gold,x+a*(.59+.16*j),1.06,z-0.370+j*.11,.1,.055*(j+1),1,10);
      }
      // Merchant's ledger, gilded strongbox and ribbon-bound contracts.
      box(plum,x,1.073,z,.67,.025,1.58);
      for(const k of [-1,1]){
        box(plum,x,.67,z+k*.793,.67,.82,.034);
        box(gold,x,.305,z+k*.816,.67,.048,.019);
        shape(gem,gold,x,.67,z+k*.821,.235,.25,.037);
        shape(gem,jade,x,.67,z+k*.848,.137,.154,.028);
        for(let i=0;i<3;i++)box(0xab7038,x+.47+i*.215,.51,z+k*.758,.195,.57,.034);
      }
      box(0x562e24,x-.7,1.232,z+0.180,.79,.34,.57);
      box(0xbb6328,x-.7,1.4,z+0.180,.82,.085,.59);
      box(wood,x-.7,1.55,z+0.450,.8,.29,.064,0,0,.18);
      for(const i of [-1,1]){
        box(gold,x-.7+i*.27,1.25,z+0.180,.084,.374,.596);
        box(gold,x-.7+i*.27,1.558,z+0.450,.084,.31,.084,0,0,.18);
      }
      box(gold,x-.7,1.34,z-0.140,.15,.164,.04);
      for(let i=0;i<6;i++)for(let j=0;j<3;j++){
        const h=.04+.032*((i+j*2)%4);
        post(j%2?0xffdb55:gold,x-1+i*.12,1.443+h*.5,z+0.035+j*.12,.071,h,1,8);
      }
      for(let i=0;i<3;i++){
        const u=x+.67+i*.159;
        beam(silk,[u,1.148,z-0.010],[u,1.148,z+0.530],.141);
        beam(0xbf2538,[u,1.148,z+0.170],[u,1.148,z+0.250],.15);
        shape(gem,0xeaae45,u,1.231,z+0.200,.055,.035,.055);
      }
      box(0x60332c,x,1.121,z-0.180,.57,.061,.39);
      for(const k of [-1,1]){
        box(silk,x+k*.133,1.162,z-0.180,.254,.031,.36,0,k*.084);
        for(let j=0;j<4;j++)box(0xad7951,x+k*.13,1.184,z-0.280+j*.055,.165,.009,.012,0,k*.084);
      }
      box(gold,x,2.98,z,3.24,.09,.1);
      // Suspended weighing pans above the striped canopy.
      post(gold,x,3.36,z,.054,.88);
      box(gold,x,3.68,z,1.57,.072,.08);
      shape(gem,gold,x,3.86,z,.145,.21,.145);
      for(const a of [-1,1]){
        const u=x+a*.68;
        for(const b of [-1,1])beam(gold,[u,3.68,z],[u+b*.27,3.24,z],.027);
        post(gold,u,3.17,z,.106,.145,2.76,10);
      }
    }
    booth(cx,cz,jade);
    for(const trade of trades)booth(...trade);
  }
  // Heraldic standards flank the open south road.
  for(const k of [-1,1]){
    const x=k*18,z=67;
    post(iron,x,.25,z,.4,.5);
    post(wood,x,2.13,z,.119,3.29);
    post(gold,x,3.93,z,.17,.4,0);
    box(gold,x,3.53,z,1.49,.09,.1);
    const tint=k<0?0x077c81:0xa91c38;
    box(tint,x,2.52,z,1.22,1.95,.09);
    tri(tint,[x-.61,1.55,z],[x+.61,1.55,z],[x,1.09,z]);
    for(const f of [-1,1])for(const d of [-1,1]){
      const pt=(t,u)=>[x+d*t+u,2.52+t*1.22-d*u*.82,z+f*(.085+d*.021)];
      beam(0xffedcb,pt(-.23,0),pt(.42,0),.088,.036);
      beam(gold,pt(-.24,-.16),pt(-.24,.16),.061,.047);
      beam(gold,pt(-.24,0),pt(-.42,0),.056,.04);
    }
    lantern(x,1.04,z-.33,.8);
  }
  // Town bank. Build the coffer in its own local frame, then turn it towards the square.
  {
    bank={p:[],c:[],main:[],fine:[],coffer:true};
    const gilt=0xffca46, brass=0xcc7a21, dark=0x412023, bronze=0x96501c;
    const plank=[0x853619,0x9c4622,0x79311c,0xa24b24];
    box(0x635951,0,.071,.05,2.55,.18,1.78);
    box(0xa59986,0,.19,.05,2.44,.105,1.72);
    for(const k of [-1,1])for(const j of [-1,1]){
      box(bronze,.835*k,.303,.45*j,.29,.14,.27);
      box(gilt,.835*k,.36,.45*j,.31,.07,.29);
    }
    box(dark,0,.783,0,1.95,.816,1.11);
    for(let i=0;i<4;i++)box(plank[i],0,.493+i*.19,0,1.98,.18,1.145);
    for(const y of [.43,1.095,1.21]){
      box(bronze,0,y,0,2.045,.108,1.213);
      box(gilt,0,y+.023,0,2.067,.053,1.225);
    }
    function arch(x,w,radius,colors){
      const pt=(i,k)=>[x+k*w/2,1.185+radius*Math.sin(i*Math.PI/10),radius*Math.cos(i*Math.PI/10)];
      for(let i=0;i<10;i++){
        const c=colors[i%colors.length];
        quad(c,pt(i,-1),pt(i,1),pt(i+1,1),pt(i+1,-1));
        for(const k of [-1,1]){
          const center=[x+k*w/2,1.185,0];
          if(w>1)tri(c,center,pt(i,k),pt(i+1,k));
          else{
            const inner=p=>[p[0],1.185+(p[1]-1.185)*.915,p[2]*.915];
            quad(brass,pt(i,k),pt(i+1,k),inner(pt(i+1,k)),inner(pt(i,k)));
          }
        }
      }
    }
    arch(0,1.98,.558,plank);
    for(const x of [-.948,-.54,.54,.948]){
      const w=Math.abs(x)>.8?.145:.116;
      arch(x,w,.595,[gilt]);
      box(brass,x,.799,0,w,.79,1.201);
      box(gilt,x,.8,0,w*.65,.79,1.226);
      for(const face of [-1,1])for(const y of [.54,.93,1.34])
        shape(gem,bronze,x,y,face*(y>1.25?.573:.617),.041,.041,.029);
    }
    arch(0,.132,.592,[brass]);
    for(const k of [-1,1]){
      box(brass,k*.995,.757,0,.068,.29,.43);
      box(dark,k*1.038,.764,0,.045,.147,.31);
      box(gilt,k*1.066,.752,0,.05,.064,.37);
      for(const j of [-1,1])box(brass,.957*k,.798,.546*j,.132,.79,.132,Math.PI/4);
    }
    // Raised diamond escutcheon and recessed keyhole.
    box(dark,0,1.095,.623,.551,.551,.054,0,Math.PI/4);
    box(brass,0,1.095,.66,.5,.5,.055,0,Math.PI/4);
    box(gilt,0,1.095,.691,.412,.412,.04,0,Math.PI/4);
    shape(gem,0x24131a,0,1.139,.723,.083,.083,.023);
    tri(0x24131a,[-.066,.95,.724],[.066,.95,.724],[0,1.156,.724]);
    for(const [x,z,n] of [[-.94,.758,6],[-.69,.796,4],[.77,.76,7],[1.019,.753,3],[.52,.776,2]]){
      for(let i=0;i<n;i++){
        post(brass,x,.261+i*.044,z,.119,.042,1,12);
        post(0xffdc57,x,.275+i*.044,z,.12,.021,1,12);
      }
    }
    for(const k of [-1,1])for(let i=0;i<3;i++)
      shape(rock,stones[i+1],k*(1.36+i*.067),.046,-.68+i*.52,.19,.12,.23,i*.8);
    const c=Math.cos(-.38),s=Math.sin(-.38);
    for(let i=0;i<bank.p.length;i+=3){
      const x=bank.p[i],z=bank.p[i+2];
      bank.p[i]=3.75+x*c+z*s;
      bank.p[i+2]=3.65-x*s+z*c;
    }
  }
  solid.set('bank',bank);bank=null;
  yield
  lanternLight(scene,lanterns,0xffc65b)
  const updateInstances=buildInstances(scene,{tri,quad,box,beam,post,shape,rock,gem,chip,r,pick,
    layer(name){cells=name==='light'?light:terrain}
  });
  cells=water;
  detail=false;
  // Share the world draw calls, lighting and distance culling with the pilot.
  pilot=true;
  const pilotGroundCells=new Map(),pilotTerrain=[];
  summitRoster()
  cells=solid;
  buildIceWall({tri,quad,box,post,beam,section,ground:districtGround});
  buildNorthArt({tri,quad,box,post,beam,section,ground:pilotTravel});
  bank=null;
  yield
  addPilotArt({
    shape,post,beam,tri,quad,rock,gem,chip,waterQuad,
    layer(name,fine=false){cells=name==='ground'?pilotGroundCells:name==='water'?water:name==='solid'?solid:terrain;detail=fine},
    batchAt(x,z){select(x,z);return batch}
  });
  yield
  // The diagonal river cuts across the coarse ground triangles here. Stitch
  // its exact wet edge to the dry grade without changing the walkable mesh.
  cells=terrain;detail=false;
  for(const side of [-1,1]){
    let prior;
    for(let z=-30;z<=-10;z+=.25){
      const {x,radius,y}=pilotRiver(z),edge=x+side*radius;
      const at=(d,h)=>[edge+side*d,h,z];
      const width=.45+.075*Math.sin(z*2.4+side);
      const row=[at(-.07,y-.04),at(.08,y+.045),at(width,y+.14),
        at(1.5,Math.min(y+.19,districtGround(edge+side*1.5,z)-.06))];
      if(prior)for(let j=0;j<3;j++){
        const tint=[0x5a5146,0x887455,0x94855c][j];
        const [left,right]=side===1?[j,j+1]:[j+1,j];
        quad(tint,prior[left],row[left],row[right],prior[right]);
      }
      prior=row;
    }
  }
  const districts=addDistricts(scene,districtGround);
  yield
  const sanctuaries=createRiftKit(scene,districtGround)
  buildSouthRifts(sanctuaries)
  buildNorthRifts(sanctuaries)
  districts.meshes.push(...sanctuaries.finish())
  const pilotDistrict=pilotDistrictData.districts[5]
  const grove=addPlanting(scene,{district:pilotDistrict.district,survey:{
    planting:[...pilotDistrict.survey.planting,...willows]
  }},districtGround)
  const townGrove=addPlanting(scene,{district:'Valley',survey:{planting:
    [...canopyTrees,...alders,...gateGroves].map(([x,z,h,autumn,zone])=>({
      x,z,height_target:h,radius:h*.29,biome:zone==='frost'?'frost':autumn?'clay':
        ['pine','moor','clay'].includes(zone)?zone:'scrub'
    }))}},()=>0)
  yield
  const updateLand=addLandDetail(scene)
  // Pick the actual stair and seating surfaces before the terrain below them.
  for(const m of districts.groups.find(g=>g.name==='Dusk Fen').children){
    if(!m.name.startsWith('District sites '))continue
    const b=m.geometry.boundingBox
    if(b.max.x>=-406&&b.min.x<=-260&&b.max.z>=-660&&b.min.z<=-540)pilotTerrain.push(m)
  }
  const firstSite=scene.children.length;
  pilotTerrain.push(...addPilotSites(scene),...towerPicks());
  // Widow Glen's static path and decoration batches sit outside the terrain
  // chunks. Keep stairs, pick surfaces and the grotto cutaway independent.
  const siteDetail=scene.children.slice(firstSite).filter(m=>m.name==='detail'||m.name==='path');
  for(const mesh of siteDetail)mesh.geometry.computeBoundingBox();
  yield
  const luminous=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
  // Cells let camera and shadow frusta skip distant scenery.
  const chunks=[];
  const material=new THREE.MeshLambertMaterial({flatShading:true,vertexColors:true,side:THREE.DoubleSide});
  const castleStone=material.clone();castleStone.fog=false;
  const cofferFade=material.clone();
  Object.assign(cofferFade,{transparent:true,opacity:.14,depthWrite:false,side:THREE.FrontSide});
  const groundMaterial=finishLand(material.clone())
  // Give coplanar trail stones priority over the snow without moving collision surfaces.
  groundMaterial.polygonOffset=true
  groundMaterial.polygonOffsetFactor=0
  groundMaterial.polygonOffsetUnits=4
  groundMaterial.clippingPlanes=material.clippingPlanes
  for(const cells of [terrain,solid,light,originalTrees,water,outerGround,pilotGroundCells]){
    const groups=new Map();
    for(const cell of cells.values()){
      yield
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(cell.p,3));
      g.setAttribute('color',new THREE.Float32BufferAttribute(cell.c,3));
      g.setIndex(cell.main.concat(cell.fine));
      g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
      const mesh=new THREE.Mesh(g,cells===water?waves.material:cells===light?luminous:material);
      if(cells===outerGround)mesh.material=groundMaterial;
      if(cells===pilotGroundCells){mesh.material=groundMaterial;mesh.name='Wilderness terrain';pilotTerrain.push(mesh)}
      if(cell.site)shells.push({mesh,site:cell.site});
      if(cell.coffer){mesh.name='Alderwatch bank';mesh.userData.coffer=true}
      if(cell.rampart&&!cell.rampart.startsWith('North landscape')&&!cell.rampart.includes('River causeway')){
        mesh.name=cell.rampart;
        if(!cell.duelWall&&g.boundingBox.min.z<3&&g.boundingBox.max.z> -3&&g.boundingBox.min.x<13&&g.boundingBox.max.x> -13)mesh.userData.gateBay=true;
        if(cell.duelWall===true)mesh.material=castleStone;
        if(cell.duelWall===true)mesh.userData.cutBox=g.boundingBox.clone().expandByScalar(.35);
      }
      mesh.userData.classicTree=cells===originalTrees;mesh.castShadow=cells===solid||cells===originalTrees;mesh.receiveShadow=true;
      mesh.matrixAutoUpdate=false;
      mesh.matrixWorldAutoUpdate=false;
      // Only attach nearby chunks. Hidden meshes still cost a scene traversal.
      const box=g.boundingBox;
      const chunk={mesh,main:cell.main.length,land:cells===outerGround||cells===terrain||cells===water||cells===pilotGroundCells,large:!!cell.rampart||box.max.y-box.min.y>9};
      if((cells===terrain||cells===outerGround||cells===solid||cells===light)&&
          !cell.site&&!cell.rampart&&!cell.coffer&&!box.isEmpty()){
        const key=Math.floor((box.min.x+box.max.x)/176)+','+Math.floor((box.min.z+box.max.z)/176);
        if(!groups.has(key))groups.set(key,[]);
        groups.get(key).push(chunk);
      }else chunks.push(chunk);
    }
    for(const group of groups.values()){
      yield
      chunks.push(group.length===1?group[0]:combineScenery(group));
    }
    cells.clear();
  }
  let finish,enhanced=false,ultraTrees=false;
  const setTrial=(on,replaceTrees=on)=>{
    ultraTrees=replaceTrees;
    if(on===enhanced)return;
    enhanced=on;
    if(on&&!finish){finish=landscapeFinish(material);contacts.apply(finish.surface)}
    for(const {mesh} of chunks)if(mesh.material!==groundMaterial&&mesh.material!==luminous&&mesh.material!==waves.material)mesh.material=on?finish.surface:material;
  };
  const frustum=new THREE.Frustum(),vp=new THREE.Matrix4();
  const obstruction=new THREE.Raycaster(),sight=obstruction.ray,hits=[];
  // A close orbit beside the river can put a tower across one side of
  // the lens even with a clear center ray. Test the actual stone surface.
  const lens=new THREE.Raycaster(),sample=new THREE.Vector2();
  lens.far=3.6;
  function clipsGate(mesh,camera){
    if(mesh.geometry.boundingBox.distanceToPoint(camera.position)>lens.far)return false;
    for(const u of [0,-.54,.54]){
      lens.setFromCamera(sample.set(u,0),camera);
      hits.length=0;
      mesh.raycast(lens,hits);
      if(hits.length)return true;
    }
    return false;
  }
  // Fade the coffer only if it crosses the actual line from the player to the lens.
  // Keep the base, bank label and click target in place when viewed from behind.
  const chestRay=new THREE.Raycaster();
  function cofferBlocks(mesh,camera,feet){
    for(const height of [.64,1.28]){
      chestRay.ray.origin.copy(feet).y+=height;
      const direction=chestRay.ray.direction.subVectors(camera.position,chestRay.ray.origin);
      chestRay.far=direction.length();
      direction.normalize();
      if(!chestRay.ray.intersectsBox(mesh.geometry.boundingBox))continue;
      hits.length=0;
      mesh.raycast(chestRay,hits);
      if(hits.length)return true;
    }
    return false;
  }
  // Visible gate masonry only. Test the drawn surfaces so openings in the
  // portcullis, disappearing cutaways and sight through windows still work.
  const gateFaces=[],tagRay=new THREE.Raycaster(),tagHits=[];
  function behindGate(point,base,height){
    if(!gateFaces.length)return false;
    const {origin,direction}=tagRay.ray;
    for(const fraction of [.82,.4]){
      direction.set(point.x,base+height*fraction,point.z).sub(origin);
      tagRay.far=direction.length()-.04;
      direction.normalize();
      let covered=false;
      for(const mesh of gateFaces){
        const box=mesh.geometry.boundingBox;
        if(box.distanceToPoint(origin)>tagRay.far||!tagRay.ray.intersectsBox(box))continue;
        tagHits.length=0;
        mesh.raycast(tagRay,tagHits);
        if(tagHits.length){covered=true;break}
      }
      if(!covered)return false;
    }
    return true;
  }
  let near=[],lastScoped=false,lastCompact=false,lastX=Infinity,lastY=Infinity,lastZ=Infinity;
  return {shells,canopyTrees,pilotTerrain,setTrial,behindGate,get surface(){return enhanced?finish.surface:material},update(t,hero,camera,quality="high",scoped=false){
    waves.time.value=t;
    if(enhanced)finish.time.value=t;
    if(hero){
      updateInstances(t,hero,camera);

      const dungeon=dungeonAt(hero.x)
      const compact=!!camera?.userData?.softwareWorld&&!scoped&&!dungeon
      const reach=dungeon?312:compact?84:156,castleReach=compact?106:530,terrainReach=scoped?1900:reach;
      if(camera)frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));

      updateLand(hero,camera,quality)
      townGrove.cutaway(hero.x,hero.z,camera,(hero.towerY??hero.shortcutY??pilotTravel(hero.x,hero.z,hero.upper)??0)+1,frustum)
      grove.cutaway(hero.x,hero.z,camera,(hero.towerY??hero.shortcutY??pilotTravel(hero.x,hero.z,hero.upper)??0)+1,frustum)
      districts.cull(hero.x,hero.z,reach,camera,hero.towerY??hero.shortcutY??pilotTravel(hero.x,hero.z,hero.upper),camera&&frustum);
      const detail=compact?32:reach;
      const scenery=(quality==='low'?57:quality==='medium'?92:156)*(dungeon?2:1);
      // The south watchtower can hide both the town roofs and their approach.
      const bellYard=hero.x>=23&&hero.x<=68&&hero.z>=22&&hero.z<=56
      v.set(hero.x,(bellYard?hero.shortcutY:null)??hero.galleryY??pilotTravel(hero.x,hero.z,hero.upper)??0,hero.z);
      if(camera){
        sight.origin.copy(v).y+=1.2;
        sight.direction.subVectors(camera.position,sight.origin);
        obstruction.far=sight.direction.length();
        sight.direction.normalize();
      }
      // A 12-unit margin keeps all visible cells in the list between refreshes.
      if(compact!==lastCompact||scoped!==lastScoped||(hero.x-lastX)**2+(v.y-lastY)**2+(hero.z-lastZ)**2>100){
        lastCompact=compact;lastScoped=scoped;lastX=hero.x;lastY=v.y;lastZ=hero.z;
        // Use horizontal bounds so a player on a peak still sees the valley.
        // Scoped views use the same extended reach as the terrain below them.
        for(const mesh of siteDetail){
          const {min,max}=mesh.geometry.boundingBox;
          const dx=Math.max(min.x-v.x,0,v.x-max.x),dz=Math.max(min.z-v.z,0,v.z-max.z);
          mesh.visible=dx*dx+dz*dz<(terrainReach+12)**2;
        }
        near=chunks.filter(({mesh,land,large})=>{
          const box=mesh.geometry.boundingBox,start=dungeon?5000+400*dungeon.index:0
          const include=(!dungeon||box.max.x>=start&&box.min.x<start+400)&&box.distanceToPoint(v)<(mesh.userData.cutBox?castleReach:land||large?terrainReach:reach)+12;
          if(include&&!mesh.parent)scene.add(mesh);
          else if(!include&&mesh.parent)mesh.removeFromParent();
          return include;
        });
      }
      gateFaces.length=0;
      if(camera)tagRay.ray.origin.copy(camera.position);
      for(const chunk of near){
        if(chunk.parts){
          updateScenery(chunk,v,detail,terrainReach,scenery,camera&&frustum);
          continue;
        }
        const {mesh,main,land,large}=chunk;
        const box=mesh.geometry.boundingBox;
        const distance=box.distanceToPoint(v);
        // Keep ground cover through the visible range. Keep nearby
        // off-camera buildings in the sun pass so their shadows stay intact.
        mesh.geometry.setDrawRange(0,distance<detail?mesh.geometry.index.count:main);
        mesh.visible=!(ultraTrees&&mesh.userData.classicTree)&&distance<(mesh.userData.cutBox?castleReach:land||large?terrainReach:scenery)&&
          (!camera||(mesh.castShadow&&distance<32)||frustum.intersectsBox(box));
        if(mesh.visible&&mesh.userData.coffer){
          const blocked=camera&&distance<obstruction.far&&cofferBlocks(mesh,camera,v);
          mesh.material=blocked?cofferFade:enhanced?finish.surface:material;
        }
        if(mesh.visible&&camera&&mesh.userData.gateBay&&clipsGate(mesh,camera))mesh.visible=false;
        const cut=mesh.userData.cutBox;
        // A distant orbit can look through the north sluice or watchtower
        // well beyond the lens probes. Cast only as far as the tracked actor.
        const gate=mesh.userData.gateBay&&distance<=obstruction.far;
        const castle=cut&&(bellYard||Math.abs(hero.x)<WALL_X&&hero.z>=72&&hero.z<=WALL_END);
        if(mesh.visible&&camera&&(gate||castle)&&sight.intersectsBox(cut||box)){
          hits.length=0;
          mesh.raycast(obstruction,hits);
          if(hits.length)mesh.visible=false;
        }
        if(camera&&mesh.visible&&mesh.userData.gateBay&&distance<54)gateFaces.push(mesh);
      }
    }
    fires.forEach((f,i)=>{f.scale.y=1.67+.34*Math.sin(15*t+i);f.rotation.z=.18*Math.sin(8*t+i)})}};
}





