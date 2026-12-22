import {instanceFlights,batchPigments} from './arena-batches.js'
import {addGalleries} from './arena-gallery.js'
import * as THREE from 'three'
import {OBSTACLES} from './duel-venue.js'
// All construction is relative to the venue's centre. The floor, field trim
// and stands share a material, but only the raised geometry casts shadows.
export function addArena(scene,{flights=instanceFlights,pigments=batchPigments}={}){
  const root=new THREE.Group()
  root.name='Alderwatch • Grand arena'
  // The sand centre moves from z104 to z168. Keep elevations unchanged.
  root.position.set(0,0,156)
  root.scale.set(2,1,2)
  root.rotation.y=Math.PI
  const floor={p:[],c:[]},structures={p:[],c:[]}
  let batch=floor,seed=36142
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const pick=a=>a[Math.floor(rand()*a.length)]
  const tau=Math.PI*2,stone=0xbba88f,cream=0xf8db9c,pale=0xffedc3,base=0x736276
  const teal=0x087c82,jade=0x15afaa,ruby=0xb3203e,wine=0x701a35,brass=0xe6a241,gold=0xffcf62
  const ink=0x373548,wood=0x794734,sand=0xe7b569
  const color=new THREE.Color()
  let ox=0,oz=0,cs=1,sn=0
  function frame(x=0,z=0,angle=0){
    ox=x;oz=z;cs=Math.cos(angle);sn=Math.sin(angle)
  }
  function vertex([x,y,z]){
    batch.p.push(ox+cs*x-sn*z,y,oz+sn*x+cs*z)
    batch.c.push(color.r,color.g,color.b)
  }
  function tri(c,a,b,d){color.set(c);vertex(a);vertex(b);vertex(d)}
  function quad(c,a,b,d,e){tri(c,a,b,d);tri(c,a,d,e)}
  function tile(c,x,z,w,d,y){
    const l=x-w/2,r=x+w/2,b=z-d/2,f=z+d/2
    quad(c,[l,y,b],[l,y,f],[r,y,f],[r,y,b])
  }
  // Open bottoms cut hidden faces out of the masonry and spectator benches.
  function block(c,x,y,z,w,h,d){
    const l=x-w/2,r=x+w/2,b=z-d/2,f=z+d/2,t=y+h
    tile(c,x,z,w,d,t)
    quad(c,[l,y,f],[r,y,f],[r,t,f],[l,t,f])
    quad(c,[r,y,b],[l,y,b],[l,t,b],[r,t,b])
    quad(c,[l,y,b],[l,y,f],[l,t,f],[l,t,b])
    quad(c,[r,y,f],[r,y,b],[r,t,b],[r,t,f])
  }
  const polar=(x,z,r,a,y)=>[x+Math.sin(a)*r,y,z+Math.cos(a)*r]
  function drum(c,x,y,z,bottom,top,height,n=8){
    for(let i=0;i<n;i++){
      const a=i*tau/n,b=(i+1)*tau/n
      const p=polar(x,z,bottom,a,y),q=polar(x,z,bottom,b,y),r=polar(x,z,top,b,y+height)
      if(!top)tri(c,p,q,r)
      else{
        const s=polar(x,z,top,a,y+height)
        quad(c,p,q,r,s)
        tri(c,[x,y+height,z],s,r)
      }
    }
  }
  function ring(c,x,z,inner,outer,y,n=48){
    for(let i=0;i<n;i++){
      const a=i*tau/n,b=(i+1)*tau/n
      quad(c,polar(x,z,inner,a,y),polar(x,z,outer,a,y),polar(x,z,outer,b,y),polar(x,z,inner,b,y))
    }
  }
  function star(c,x,z,r,w,y,n,angle=0){
    for(let i=0;i<n;i++){
      const a=angle+i*tau/n
      quad(c,[x,y,z],polar(x,z,w,a-Math.PI/n,y),polar(x,z,r,a,y),polar(x,z,w,a+Math.PI/n,y))
    }
  }
  function pennant(x,y,z,tint,scale){
    const p=(u,v)=>[x+u*scale,y+v*scale,z]
    block(wood,x,y-2.25*scale,z-.058,.083,2.39*scale,.083)
    drum(gold,x,y+.12*scale,z-.058,.104*scale,0,.24*scale,5)
    block(brass,x,y-.03*scale,z,.99*scale,.066*scale,.09)
    quad(tint,p(-.4,-.03),p(.4,-.03),p(.4,-.94),p(-.4,-.94))
    tri(tint,p(-.4,-.94),p(.4,-.94),p(0,-1.32))
    for(const s of [-1,1]){
      const at=(a,b)=>[x+a*scale,y+b*scale,z+s*.009]
      // The short horizontal axis compensates for the venue's plan scale.
      const ray=i=>{
        const a=i*Math.PI/12,r=i%2?.145:i%4?.305:.39
        return at(Math.cos(a)*r*.51,-.575+Math.sin(a)*r)
      }
      for(let i=0;i<24;i++)tri(i%2?gold:pale,ray(i),ray(i+1),at(0,-.575))
      for(const k of [-1,1])
        quad(brass,at(.354*k,-.04),at(.374*k,-.04),at(.374*k,-.935),at(.354*k,-.95))
    }
  }
  // Staggered limestone pavers, interrupted by turquoise navigation bands.
  tile(base,0,0,66,66,-.059)
  for(let j=-24;j<24;j++)for(let i=-16;i<16;i++){
    const x=i*1.9+(j%2)*.95,z=(j+.5)*1.25
    if(Math.abs(x)<20.98&&Math.abs(z+6)<17.25)continue
    tile(pick([0xc8b59d,0xd4c0a6,0xc5b5a0,0xd1baa0,0xd6c4ac]),x,z,1.876,1.225,-.043)
  }
  // One unbroken field, level with the surrounding promenade. Its painted
  // edge is the playable boundary. No rails impede an approach from the lobby.
  // The root turns through pi. Local positive X is the west (blue) start.
  const westCourt=0x234883,eastCourt=0x8d2939
  const courtSand=0xe1bb8a,courtIron=0x38333a
  frame(0,-6)
  tile(ink,0,0,45.24,37.24,-.035)
  tile(brass,0,0,45.06,37.06,-.032)
  tile(ink,0,0,44.84,36.84,-.029)
  // Sand uses continuous vertex colour across the triangles. Compacted
  // paths circle the cover, with a cooler shadow at each foundation.
  const footings=OBSTACLES.map(o=>[-o.x/2,(168-o.z)/2,o.w/4,o.d/4])
  const warmSand=new THREE.Color(courtSand),hardSand=new THREE.Color(0xb08865)
  function sandyVertex(p){
    const [x,,z,wear]=p
    color.copy(warmSand).lerp(hardSand,Math.round(wear*24)/24)
    vertex([x,-.024,z])
  }
  let prevRow
  for(let j=0;j<=36;j++){
    const row=[]
    for(let i=0;i<=44;i++){
      const x=i-22+(i===0||i===44?0:(rand()-.5)*.39)
      const z=j-18+(j===0||j===36?0:(rand()-.5)*.39)
      let wear=.036+rand()*.182+.044*Math.sin(x*.84+Math.sin(z))
      for(const [u,v,hw,hd] of footings){
        const dist=Math.hypot(Math.max(0,Math.abs(x-u)-hw),Math.max(0,Math.abs(z-v)-hd))
        if(dist<2.35)wear+=.67*Math.exp(-dist*2.47)+.169*Math.exp(-((dist-1.29)**2)*3.7)
      }
      row.push([x,-.024,z,Math.min(.93,wear)])
      if(!i||!j)continue
      for(const point of [prevRow[i-1],row[i-1],row[i],prevRow[i-1],row[i],prevRow[i]])sandyVertex(point)
    }
    prevRow=row
  }
  for(let i=0;i<1170;i++){
    const x=(rand()-.5)*43.5,z=(rand()-.5)*35.6,r=.024+rand()**2*.183
    const tint=pick([0xc69a70,0xf1cc96,0xd5aa78,0xb48864])
    tri(tint,[x-r,-.018,z],[x,-.018,z+r*.49],[x+r,-.018,z-.028])
    if(i%4===0)tri(0xf2ce9e,[x-r,-.017,z],[x,-.017,z-r*.37],[x+r,-.017,z-.028])
  }
  // Sparse heel scuffs in short arcs. Keep the open lanes quiet for markers.
  for(let i=0;i<124;i++){
    const x=(rand()-.5)*41.9,z=(rand()-.5)*33.7,a=rand()*tau
    if(x*x+z*z<7)continue
    const mark=(u,v)=>[x+u*Math.cos(a)-v*Math.sin(a),-.016,z+v*Math.cos(a)+u*Math.sin(a)]
    for(let k=0;k<3;k++){
      const d=.22*k
      quad(0xc19a73,mark(d,d*d*.21),mark(d+.17,d*d*.21+.034),
        mark(d+.16,d*d*.21+.067),mark(d+.019,d*d*.21+.044))
    }
  }
  for(const s of [-1,1]){
    const tint=s===1?westCourt:eastCourt
    tile(tint,s*22.21,0,.36,36.78,-.022)
    tile(pale,s*21.95,0,.1,36,-.015)
    for(const k of [-1,1]){
      tile(tint,s*11,k*18.21,21.98,.36,-.022)
      tile(pale,s*11,k*17.95,22,.1,-.015)
      // Gilded turn markers in the four corners.
      for(let j=0;j<3;j++){
        const x=s*(21.16-j*.41),z=k*(17.16-j*.41)
        tri(tint,[x,-.01,z],[x-s*1.18,-.01,z],[x,-.01,z-k*1.18])
        tri(courtSand,[x-s*.147,-.008,z-k*.147],[x-s*1.17,-.008,z-k*.147],[x-s*.147,-.008,z-k*1.17])
      }
      for(let j=0;j<9;j++)star(gold,s*(1+2.38*j),k*18.2,.143,.049,-.012,4)
    }
    for(let j=-7;j<=7;j++)star(gold,s*22.2,2.31*j,.14,.045,-.012,4)
    for(let i=0;i<3;i++){
      const x=s*(19.8-.64*i)
      for(const k of [-1,1])quad(i===0?tint:cream,[x,-.006,k*1.1],[x-s*.61,-.006,0],[x-s*.3,-.006,0],[x+s*.31,-.006,k*1.1])
    }
  }
  // Flush bronze escutcheon. Outer radius 4.36 world units, clear of cover.
  ring(0x987053,0,0,.001,2.18,-.012,56)
  ring(0x514039,0,0,.001,2.105,-.009,56)
  ring(0xb17a38,0,0,1.884,2.04,-.006,56)
  ring(0xf4cc79,0,0,1.87,1.921,-.004,56)
  ring(0xd8a656,0,0,2.014,2.054,-.002,56)
  for(let i=0;i<16;i++){
    const a=i*tau/16
    star(0xffda88,Math.sin(a)*1.962,Math.cos(a)*1.962,.057,.036,.001,4,a)
  }
  for(const s of [-1,1]){
    const pt=(u,v,y)=>[s*(u+v)*.707,y+(s<0?.012:0),(u-v)*.707]
    const strip=(c,l,r,start,end,y)=>quad(c,pt(l,start,y),pt(r,start,y),pt(r,end,y),pt(l,end,y))
    strip(ink,-.204,.204,-.91,1.19,.003)
    tri(ink,pt(-.204,1.18,.003),pt(.204,1.18,.003),pt(0,1.73,.003))
    for(const k of [-1,1]){
      const steel=k<0?0xffdf8c:0xc48537
      strip(steel,0,k*.149,-.79,1.16,.006)
      tri(steel,pt(0,1.16,.006),pt(k*.149,1.16,.006),pt(0,1.579,.006))
    }
    strip(0x995a28,-.104,.104,-1.502,-.79,.007)
    strip(gold,-.438,.438,-.914,-.751,.009)
    strip(gold,-.176,.176,-1.572,-1.394,.009)
  }
  frame()
  batch=structures
  for(const s of [-1,1])for(const z of [-24.54,12.54]){
    block(base,s*22.54,-.05,z,.66,.56,.66)
    block(cream,s*22.54,.51,z,.72,.122,.72)
    pennant(s*22.54,2.96,z,s>0?westCourt:eastCourt,1.1)
  }
  // Use the same full-size footprint as pathfinding. Each foundation fills
  // the blocked area. Profiles stay low enough to see a distant opponent.
  function brokenPillar(x,r,tint){
    drum(base,x,.198,0,r,r,.141,10)
    drum(cream,x,.339,0,r*.93,r*.82,.108,10)
    drum(0xb18a54,x,.446,0,r*.816,r*.816,.113,10)
    drum(tint,x,.489,0,r*.825,r*.825,.032,10)
    const edge=i=>{
      const a=i*tau/10
      return [x+Math.sin(a)*r*.78,.945+.159*Math.cos(a+.68)+(i%10%3)*.034,Math.cos(a)*r*.78]
    }
    for(let i=0;i<10;i++){
      const a=edge(i),b=edge(i+1)
      quad(i%2?0xc6ab88:0xb29b84,[a[0],.559,a[2]],[b[0],.559,b[2]],b,a)
      tri(i%2?0xe1c492:0xf4d6a3,a,b,[x,.858,0])
    }
  }
  function crates(w,d){
    block(0x48332a,0,-.03,0,w,.164,d)
    const count=Math.max(1,Math.round(w/1.52)),size=w/count
    for(let i=0;i<count;i++){
      const x=(i+.5)*size-w/2,h=i%2?.878:1.04
      block(0x4a3025,x,.12,0,size-.04,h-.12,d-.06)
      for(let j=0;j<5;j++){
        const u=x+size*((j+.5)/5-.5)
        block(j%2?0x965832:0x815032,u,.149,0,size*.186,h-.131,d-.042)
      }
      for(const k of [-1,1]){
        const u=x+k*size*.343
        block(courtIron,u,.106,0,.119,h-.043,d)
        block(0x76604c,u,h+.063,0,.063,.012,d-.027)
        for(const n of [-1,1]){
          const z=n*(d*.5-.014)
          for(const y of [.176,h-.098])block(0xc59b5c,u,y,z,.052,.053,.036)
          block(courtIron,x,h-.161,z,size-.056,.091,.034)
        }
      }
      block(0x644129,x,h+.021,0,size-.12,.021,d-.1)
      star(0xe0ac54,x,0,.343,.091,h+.046,8)
      for(const n of [-1,1]){
        block(courtIron,x,h-.297,n*(d*.5-.016),.21,.227,.031)
        block(brass,x,h-.241,n*(d*.5-.007),.094,.109,.021)
      }
    }
  }
  function rampart(w,d,tint){
    block(base,0,-.03,0,w,.246,d)
    block(0x766457,0,.21,0,w-.077,.491,d-.126)
    const count=Math.round(w/1.26),size=(w-.118)/count
    for(let i=0;i<count;i++){
      const x=size*(i-(count-1)*.5),h=rand()*.072+.742
      block(pick([stone,0xa28d7b,0xb8a28d,0xcdad84]),x,.217,0,size-.019,h-.214,d-.081)
      block(0x91785d,x,h-.103,0,size-.015,.101,d-.037)
      // Shallow gilt relief faces both approaches, completely inside the footing.
      for(const n of [-1,1]){
        const z=n*(d*.5-.018)
        block(0x87705a,x,.274,z,size-.154,.035,.023)
        if(i===Math.floor(count/2)){
          for(let ray=0;ray<12;ray++){
            const a=tau*ray/12
            const pt=(r,t)=>[x+Math.cos(t)*r,.468+Math.sin(t)*r,n*(d*.5-.002)]
            tri(0xdaa34e,pt(.042,a-.33),pt(ray%2?.127:.184,a),pt(.042,a+.33))
          }
        }
      }
      block(cream,x,h,0,size-.021,.116,d-.012)
      if(i!==0&&i!==count-1)continue
      block(base,x,h+.115,0,size-.114,.16,d-.181)
      block(brass,x,h+.271,0,size-.066,.079,d-.123)
      star(tint,x,0,.372,.128,h+.354,8)
    }
  }
  for(const ob of OBSTACLES){
    const w=ob.w/2,d=ob.d/2,x=-ob.x/2,z=(156-ob.z)/2,tint=x===0?(z< -6?eastCourt:westCourt):x>0?westCourt:eastCourt
    frame(x,z,d>w?Math.PI/2:0)
    const long=Math.max(w,d),short=Math.min(w,d)
    if(long/short<1.2){
      block(base,0,-.03,0,long,.237,short)
      brokenPillar(0,short*.48,tint)
    }else if(long<3.8)crates(long,short)
    else if(short>2.3){
      block(base,0,-.03,0,long,.237,short)
      block(stone,0,.195,0,long-.075,.158,short-.134)
      block(0x93724f,0,.351,0,long-.051,.112,short-.082)
      block(cream,0,.463,0,long-.06,.092,short-.069)
      for(const s of [-1,1])brokenPillar(s*(long*.5-short*.49),short*.444,tint)
      star(tint,0,0,.67,.239,.559,8)
    }else rampart(long,short,tint)
  }
  frame()
  batch=floor
  // Continue the approach to the original gate and practice posts at z72-80.
  tile(base,0,37.5,66,9,-.059)
  for(let j=0;j<10;j++)for(let i=-16;i<16;i++)
    tile(pick([stone,0xd4c0a6,0xc5b5a0,0xd1baa0]),(i+.5)*1.9,30.6+j*1.2,1.877,1.177,-.043)
  tile(wine,0,34,3.5,16,-.012)
  tile(ruby,0,34,3.13,16,-.01)
  for(const s of [-1,1])tile(gold,s*1.41,34,.075,16,-.008)
  for(const z of [28,32,36]){
    star(gold,0,z,.97,.45,-.004,8)
    star(wine,0,z,.59,.26,-.002,8)
  }
  // Inlaid paired chevrons point toward the ring, outside the combat field.
  for(const s of [-1,1])for(const z of [26,30,34,38,40]){
    const p=(x,d)=>[s*x,-.005,z+d]
    quad(brass,p(.4,-.52),p(1.19,.04),p(1.19,.26),p(.4,-.3))
  }
  // The arrival plaza remains entirely open around the inn sign, bank and gate.
  tile(wine,0,19.3,3.5,13.4,-.012)
  tile(ruby,0,19.3,3.13,13.4,-.01)
  for(const s of [-1,1])tile(gold,s*1.41,19.3,.075,13.4,-.008)
  for(const x of [-16,16]){
    tile(wine,x,19.3,2.16,13.4,-.012)
    for(const s of [-1,1])tile(brass,x+s*.94,19.3,.077,13.4,-.009)
  }
  for(const x of [-16,0,16]){
    const z=17,r=x?2.16:3.42
    ring(ink,x,z,.001,r,-.005)
    ring(brass,x,z,r*.923,r*.974,-.002)
    ring(teal,x,z,r*.766,r*.894,.001)
    ring(cream,x,z,r*.725,r*.749,.001)
    for(let j=0;j<24;j++){
      const a=j*tau/24
      star(j%3?jade:gold,x+Math.sin(a)*r*.83,z+Math.cos(a)*r*.83,r*.058,r*.022,.004,4,a)
    }
    star(brass,x,z,r*.7,r*.355,.003,12)
    star(gold,x,z,r*.614,r*.316,.005,12)
    star(wine,x,z,r*.384,r*.24,.007,6)
    star(pale,x,z,r*.267,r*.112,.009,6)
  }
  // Matching service mosaics. The trader stands on the eastern medallion.
  frame(0,29)
  const mosaicStart=floor.p.length
  for(const x of [-6,6]){
    ring(ink,x,19,.001,1.82,-.022)
    ring(brass,x,19,1.62,1.74,-.018)
    ring(teal,x,19,.001,1.51,-.018)
    star(jade,x,19,1.43,.74,-.014,8)
    star(cream,x,19,.75,.29,-.01,4)
  }
  // Compress the service props around the original entrance, z79.
  function serviceScale(layer,start){
    for(let i=start;i<layer.p.length;i+=3){
      layer.p[i]*=.5
      layer.p[i+2]=(layer.p[i+2]+29)*.5
    }
  }
  serviceScale(floor,mosaicStart)
  batch=structures
  const cofferStart=structures.p.length
  // The bank coffer faces the arrival carpet. Curved staves and brass hoops
  // share the rails' material and don't require another draw call.
  frame(-6,48,-Math.PI/2)
  block(base,0,-.025,0,2.68,.195,1.85)
  block(stone,0,.17,0,2.54,.125,1.74)
  const chestStart=structures.p.length/3
  block(0x401c1d,0,.295,0,2.01,.881,1.15)
  for(let j=0;j<4;j++)block(j%2?0x954422:0xaa582a,0,.338+j*.2,0,2.04,.191,1.172)
  for(const y of [.34,1.071])block(brass,0,y,0,2.13,.118,1.249)
  for(const y of [.403,1.152])block(gold,0,y,0,2.154,.045,1.273)
  const lid=(x,w,r,hoop)=>{
    const pt=(k,j)=>[x+k*w*.5,1.19+Math.sin(j*Math.PI/10)*r,Math.cos(j*Math.PI/10)*r]
    for(let j=0;j<10;j++){
      quad(hoop?gold:j%2?0x974624:0xb76129,pt(-1,j),pt(1,j),pt(1,j+1),pt(-1,j+1))
      for(const k of [-1,1])tri(hoop?brass:wood,[x+k*w*.5,1.19,0],pt(k,j),pt(k,j+1))
    }
  }
  lid(0,2.057,.575,false)
  for(const x of [-.984,-.544,.544,.984]){
    lid(x,.143,.632,true)
    block(brass,x,.44,0,.152,.679,1.22)
    block(gold,x,.44,0,.088,.68,1.244)
    for(const s of [-1,1])for(const y of [.566,.977,1.354])block(0x754025,x,y,s*.627,.045,.048,.033)
  }
  for(const s of [-1,1]){
    for(const [c,r,d] of [[ink,.365,.664],[brass,.316,.684],[gold,.245,.706]]){
      const b=s*d
      quad(c,[0,1.088+r,b],[r,1.088,b],[0,1.088-r,b],[-r,1.088,b])
    }
    block(ink,0,.982,s*.723,.059,.16,.04)
    block(ink,0,1.086,s*.723,.113,.107,.045)
  }
  for(let i=0;i<3;i++)for(let j=0;j<[3,6,4][i];j++)
    drum(j%2?brass:gold,-.79+i*.252,.295+.04*j,.746,.118,.116,.041,9)
  serviceScale(structures,cofferStart)
  const material=new THREE.MeshLambertMaterial({flatShading:true,vertexColors:true,side:THREE.DoubleSide})
  let masonry
  for(const layer of [floor,structures]){
    const geo=new THREE.BufferGeometry()
    geo.setAttribute('position',new THREE.Float32BufferAttribute(layer.p,3))
    geo.setAttribute('color',new THREE.Float32BufferAttribute(layer.c,3))
    geo.computeVertexNormals();geo.computeBoundingSphere()
    const mesh=new THREE.Mesh(geo,material)
    mesh.name=layer===floor?'Shared field and concourses':'Arena masonry and cover'
    mesh.receiveShadow=true;mesh.castShadow=layer===structures
    if(layer===structures)masonry=mesh
    root.add(mesh)
  }
  addGalleries(root,material,{frame,block,quad,tri,tile,drum,pennant,ring,star,
    begin(){batch={p:[],c:[]}},finish(){return batch}})
  flights(root)
  pigments(root,material)
  // The coffer ends the masonry batch. Limit the draw range only when
  // its lid or body blocks the actor. Keep the pedestal and floor visible.
  const geometry=masonry.geometry,vertices=geometry.attributes.position
  const bounds=new THREE.Box3(),point=new THREE.Vector3()
  for(let i=chestStart;i<vertices.count;i++)bounds.expandByPoint(point.fromBufferAttribute(vertices,i))
  bounds.applyMatrix4(masonry.matrixWorld)
  const cutaway=root.userData.cutaway,ray=new THREE.Raycaster(),hits=[]
  root.userData.cutaway=(x,z,camera,height=0,scoped=false)=>{
    cutaway(x,z,camera,height,scoped)
    geometry.setDrawRange(0,Infinity)
    const eye=camera.position
    point.set(x,height+1.12,z).sub(eye)
    ray.far=point.length()-.12
    if(ray.far<=0||bounds.distanceToPoint(eye)>ray.far)return
    ray.set(eye,point.normalize())
    if(!ray.ray.intersectsBox(bounds))return
    geometry.setDrawRange(chestStart,Infinity)
    hits.length=0
    masonry.raycast(ray,hits)
    geometry.setDrawRange(0,hits.length?chestStart:Infinity)
  }
  scene.add(root)
  return root
}
