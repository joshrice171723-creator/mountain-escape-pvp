import * as T from 'three'
import {combineKit} from './combine-kit.js'
import {makeDragonsteelCape} from './dragonsteel-preview.js'

// The sculpt uses Alderwatch's bind-pose units. Each attachment is batched
// separately so the original hand, knee, ankle and mantle joints stay free.
export function makeRubyKit(){
  const {PI,sin,cos,abs,pow}=Math
  const garnet=0x830c22, red=0xb40e24, vermilion=0xdf2033, wine=0x580c1e, seam=0x320a17
  const cloth=0x271b24, hide=0x40242c, ink=0x110911, gold=0xf4a345, bronze=0xa34b1c, gilt=0xffd078
  const palette=new Map()
  function group(parent,x=0,y=0,z=0){
    const obj=new T.Group()
    obj.position.set(x,y,z)
    parent?.add(obj)
    return obj
  }
  function mesh(p,geo,c){
    if(!palette.has(c))palette.set(c,new T.MeshBasicMaterial({color:c}))
    const m=new T.Mesh(geo,palette.get(c))
    p.add(m)
    return m
  }
  function surface(p,c,v,idx,flat=false){
    let g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(v.flat(),3))
    g.setIndex(idx)
    if(flat)g=g.toNonIndexed()
    g.computeVertexNormals()
    return mesh(p,g,c)
  }
  function oval(p,c,x,y,z,w,h,d,n=14){
    const m=mesh(p,new T.SphereGeometry(1,n,10),c)
    m.scale.set(w,h,d)
    m.position.set(x,y,z)
    return m
  }
  function loft(p,c,rows,n=24){
    const v=[],idx=[]
    for(const [y,w,d,dip=0,z=0,x=0,tilt=0] of rows){
      for(let j=0;j<n;j++){
        const a=2*PI*j/n,u=sin(a),i=v.length,k=i-j+(j+1)%n
        v.push([x+w*u,y-dip*(1-abs(u))+tilt*u,z+d*cos(a)])
        if(i>=n)idx.push(i-n,k-n,i,i,k-n,k)
      }
    }
    // Split cap normals from the wall. A shared fan on a deep bevel
    // otherwise produces a pinched highlight across the front of the plate.
    const first=v.length,last=first+n
    v.push(...v.slice(0,n),...v.slice(-n))
    for(let i=1;i<n-1;i++)idx.push(first,first+i+1,first+i,last,last+i,last+i+1)
    return surface(p,c,v,idx)
  }
  function shadeRows(m,tones,n=24){
    const c=m.material.color,values=[]
    for(const t of [...tones,tones[0]*.44,tones.at(-1)*.84])
      for(let j=0;j<n;j++)values.push(c.r*t,c.g*t,c.b*t)
    m.geometry.setAttribute('color',new T.Float32BufferAttribute(values,3))
    return m
  }
  // Rolled edges catch the key light and turn bronze on the underside.
  function band(p,y,w,d,dip=0,h=6,z=0){
    loft(p,bronze,[[y-1,w-1,d-1,dip,z],[y+.9,w,d,dip,z]])
    shadeRows(loft(p,gold,[[y,w-1,d-1,dip,z],[y+1.3,w,d,dip,z],[y+h-1,w,d,dip,z],[y+h,w-1.5,d-1.5,dip,z]]),[.36,.72,1.3,1.55])
  }
  function sweep(p,c,pts,r,n=8,steps=2){
    const v=[],idx=[],curve=new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a)))
    const count=steps*(pts.length-1),frames=curve.computeFrenetFrames(count,false)
    for(let i=0;i<=count;i++){
      const t=i/count,center=curve.getPointAt(t)
      const u=i/steps,k=Math.min(pts.length-2,Math.floor(u))
      const radius=typeof r==='number'?r:T.MathUtils.lerp(r[k],r[k+1],u-k)
      for(let j=0;j<n;j++){
        const a=j*2*PI/n,b=i*n+j,next=i*n+(j+1)%n
        v.push(center.clone().addScaledVector(frames.normals[i],radius*cos(a)).addScaledVector(frames.binormals[i],radius*sin(a)).toArray())
        if(i)idx.push(b-n,next-n,b,b,next-n,next)
      }
    }
    return surface(p,c,v,idx)
  }
  function facets(p,c,ring,peak){
    const n=ring.length,idx=[]
    for(let j=0;j<n;j++)idx.push(j,(j+1)%n,n)
    return surface(p,c,[...ring,peak],idx,true)
  }
  function tint(m,levels){
    const c=m.material.color,colors=[]
    for(const light of levels)colors.push(c.r*light,c.g*light,c.b*light)
    m.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  }
  function gem(p,x,y,z,w,h,d,large=false){
    const outer=[[0,h],[-w,0],[0,-h],[w,0]]
    const ring=(scale,depth)=>outer.map(([u,v])=>[x+u*scale,y+v*scale,z+depth])
    const rim=(a,b,c)=>{
      const idx=[]
      for(let j=0;j<4;j++){
        const k=(j+1)%4
        idx.push(j,k,j+4,j+4,k,k+4)
      }
      surface(p,c,[...a,...b],idx,true)
    }
    const wall=ring(.99,-d*.58),lip=ring(1,0),edge=ring(.94,d*.22),inset=ring(.76,d*.24)
    facets(p,bronze,wall,[x,y,z-d*.7])
    rim(wall,lip,bronze)
    rim(lip,edge,gilt)
    rim(edge,inset,gold)
    rim(inset,ring(.735,d*.1),bronze)
    const stone=ring(.74,d*.12),peak=[x-w*.045,y+h*.06,z+d]
    const colors=large?[0xb41028,0x73051b,0x5d071c,0xa10921]:[0xff3536,0xb7061c,0x82071a,0xe4111c]
    for(let i=0;i<4;i++){
      const face=surface(p,colors[i],[stone[i],stone[(i+1)%4],peak],[0,1,2])
      tint(face,[.58,.79,i===0?1.74:1.19])
    }
    const highlight=stone[0].map((a,j)=>a*.94+stone[1][j]*.06)
    surface(p,large?0xe25555:0xffbd81,[stone[0],highlight,peak],[0,1,2])
    const gleam=group(p,...peak)
    for(const [width,height] of [[.045,.13],[.115,.028]])
      facets(gleam,0xffcb86,[[0,h*height,-d*.1],[-w*width,0,-d*.1],[0,-h*height,-d*.1],[w*width,0,-d*.1]],[0,0,.35])
  }
  function scale(p,x,y,z,w,h,d,c,angle=0){
    const q=group(p,x,y,z)
    q.rotation.y=angle
    const rim=[[0,h*.84,0],[-w*.87,h*.36,0],[-w,h*.02,d*.31],[-w*.82,-h*.33,d*.52],
      [0,-h,d],[w*.82,-h*.33,d*.52],[w,h*.02,d*.31],[w*.87,h*.36,0]]
    const center=[0,-h*.075,d*1.58]
    const inset=rim.map(([a,b,e])=>[a*.91,b*.93,e+1.08])
    const base=rim.map(([a,b,e])=>[a*1.025,b-2.2,e-2.1])
    const closed=r=>[...r,r[0]]
    strip(q,seam,closed(base),closed(rim),true)
    strip(q,garnet,closed(rim),closed(inset),true)
    const plate=facets(q,c,inset,center)
    const weights=[.38,.52,.78,.89,.67,.56,.51,.46]
    tint(plate,weights.flatMap((light,i)=>[light,weights[(i+1)%8],i<4?1.28:.93]))
    surface(q,c===garnet?red:vermilion,[inset[4],center,[-w*.065,0,d*1.54]],[0,1,2])
  }

  const helm=group(),armor=group(),shoulders=[],gloves=group(),legs=group(),boots=group(),ankle=group(),weapon=group(),cape=group()
  const hips=group(),knee=group(),belt=group()
  // Shape a beveled ribbon from matching edges. Keep the folds crisp where
  // the planes meet so the silhouette and reflections change together.
  function strip(p,c,a,b,flat=false){
    const v=[],f=[]
    for(let i=0;i<a.length;i++){
      const k=v.length
      v.push(a[i],b[i])
      if(i)f.push(k-2,k,k+1,k-2,k+1,k-1)
    }
    return surface(p,c,v,f,flat)
  }
  function trim(p,edge,h,depth){
    const step=(y,z)=>edge.map(([x,b,d])=>[x,b+y,d+z])
    const high=step(h,0),lip=step(h*.64,depth)
    strip(p,bronze,step(-1,-2),edge)
    strip(p,gold,edge,lip,true)
    strip(p,gilt,lip,high,true)
    strip(p,bronze,high,step(h-1,-3))
  }
  // A close skull under an overhanging brow. The narrow jaw is a separate
  // visor, with a black eye recess between the two shells.
  loft(helm,ink,[[-49,23,30,6],[-33,35,40,7],[-9,42,47,5],[20,42,45],[38,34,34]])
  loft(helm,garnet,[[5,48,53,9],[18,49,53,10],[35,45,46,5],[45,37,39,2],[53,23,29],[57,7,11]],32)
  loft(helm,wine,[[-44,30,39,15],[-26,38,45,14],[-14,42,49,10]],32)
  for(const s of [-1,1]){
    const side=group(helm)
    side.scale.x=s
    const brow=[[0,-6,58],[11,-3,55],[25,1,48],[39,5,34],[49,9,13],[50,11,-9]]
    trim(side,brow,5,2.8)
    const chin=[[0,-61,46],[12,-55,42],[23,-48,35],[37,-40,23],[44,-31,-4],[48,-27,-31]]
    const jaw=[[0,-24,55],[13,-21,51],[24,-17,46],[39,-13,30],[46,-12,-3],[48,-10,-33]]
    strip(side,garnet,chin,jaw,true)
    strip(side,seam,chin,chin.map(([x,y,z])=>[x*.91,y+2,z-4]))
    trim(side,jaw.slice(0,3),3.3,2)
    const cheek=[[24,1,47],[39,5,34],[49,9,13],[51,10,-12],[50,1,-35]]
    strip(side,red,cheek,jaw.slice(2).concat([[50,-15,-40]]),true)
    strip(side,wine,[[22,-50,36],[34,-43,28],[44,-34,5],[51,-30,-34]],
      [[24,-32,42],[38,-25,29],[47,-21,4],[48,-16,-34]],true)
    const post=[[21,-50,38],[22,-32,44],[24,-16,48],[23,3,49]]
    strip(side,bronze,post,post.map(([x,y,z])=>[x+4,y+2,z-2]),true)
    strip(side,gold,post,post.map(([x,y,z])=>[x+2.5,y+1,z+1.3]),true)
    sweep(side,gilt,[[21,-49,39],[22,-32,45],[24,-16,49],[23,3,50]],[.2,.56,.87,.3])
    // Radiant irises sit inside the black visor. The marked vertices emit
    // light in the shared finish shader without lighting the helmet exterior.
    const socket=[[3,-7,52],[22,-1,48],[22,-14,47],[4,-20,52]]
    facets(side,0x070308,socket,[13,-11,51])
    const ember=new T.Color(2.2,.038,.001),flame=new T.Color(3.1,.44,.005)
    const core=new T.Color(4.6,1.95,.07)
    facets(side,ember,[[4,-14,54],[22,-3,49],[21,-12,49.5],[11,-17,53]],[13,-10.7,54.8])
    for(const [x,h,w] of [[7,8,1.9],[10,11,2.2],[14,8,2.5],[17,12,1.9],[20,7,1.6]]){
      const z=56-.22*x,y=-15+.32*x
      sweep(side,flame,[[x,y,z],[x-1,y+.52*h,z+.3],[x+1.4,y+h,z]],[w,.74*w,.03],6)
    }
    oval(side,flame,13,-10.8,54,6.6,3.3,1.1,12).rotation.z=.33
    oval(side,core,13,-10.9,54.9,4.9,2.3,.84,12).rotation.z=.33
    facets(side,gold,[[11,-2,56],[16,10,53],[21,0,51]],[16,2,55.5])
    facets(side,red,[[5,0,55],[15,17,52],[19,8,51],[23,3,50]],[12,7,56])
    // Two overlapping temple fins sweep back from the visor to the nape.
    for(let i=0;i<2;i++){
      const q=group(side,0,-i*12,-i*3)
      const tip=[64-i*5,28-i*4,-44]
      const lower=[[35,-10,36],[45,-10,24],[53,-5,6],[59,7,-19],tip]
      const fold=[[37,-4,34],[48,0,21],[55,4,4],[60,12,-18],tip]
      const upper=[[38,3,30],[46,8,15],[52,10,-5],[57,16,-25],tip]
      strip(q,i?wine:garnet,lower,fold)
      strip(q,i?garnet:red,fold,upper)
      strip(q,seam,lower,lower.map(([x,y,z])=>[x-5,y-1,z-2]))
      sweep(q,vermilion,fold,[.15,.68,.81,.6,.04],6)
    }
    // Bronze sockets, tapered ivory horns, and recessed growth rings.
    sweep(side,0x56250f,[[32,31,3],[41,35,3],[50,39,3],[58,42,3]],[23,22,20,18],20)
    sweep(side,bronze,[[37,33,3],[43,36,3],[53,41,3],[58,43,3]],[22,22,20,18],20)
    sweep(side,gold,[[35,32,3],[37,33,3],[39,34,3]],[22.4,23.3,22.4],20)
    sweep(side,gold,[[55,42,3],[57,43,3],[59,44,3]],[19.7,20.2,18],20)
    // Splay out from the sockets, then sweep forward and hook up at the tip.
    oval(side,bronze,49,39,3,11,18.4,18.4,20)
    const horn=[[53,41,3],[69,46,7],[84,42,39],[96,35,66],[107,35,94],
      [114,43,116],[113,59,131],[108,75,136],[103,83,133]]
    sweep(side,0xffe0b3,horn,[18,17.2,15.4,14.2,12.6,11.3,8.7,4.9,.32],20,4)
    for(const [a,b,r] of [[1,2,17.9],[2,3,16],[3,4,14.8],[4,5,13.1],[5,6,11.6]]){
      const start=horn[a],end=horn[b].map((x,j)=>x*.046+start[j]*.954)
      sweep(side,0xdfab7b,[start,end],[r,r-.14],18,1)
    }
    sweep(side,seam,[[16,5,50],[19,22,46],[24,39,35],[24,50,3],[18,45,-28]],[.4,1.2,1.15,.9,.1])
    sweep(side,red,[[17,6,50],[21,22,46],[26,39,34],[26,49,3],[19,44,-28]],[.1,.94,1,.8,.1])
    // Tall, swept blade crest with a thin burnished leading edge.
    const spine=[[0,0,62],[0,16,65],[0,36,60],[0,55,47],[0,73,24],[0,85,-4],[0,90,-34],[0,90,-65]]
    const lip=[[3,0,61],[5,16,64],[5.4,35,59],[4.7,54,46],[3.9,71,23],[2.8,83,-5],[1.6,88,-34],[0,90,-65]]
    const keel=[[8,0,56],[12,15,56],[13,31,50],[12,47,36],[10,60,17],[7,70,-10],[4,80,-36],[0,90,-65]]
    const base=[[9,0,48],[11,12,45],[11,24,38],[10,35,28],[8,41,7],[6,46,-16],[3,68,-39],[0,90,-65]]
    strip(side,vermilion,spine,lip)
    strip(side,red,lip,keel)
    strip(side,wine,keel,base)
    strip(side,seam,base,base.map(([,y,z])=>[0,y-1,z]))
    sweep(side,0xf94642,lip,[.14,.67,.75,.66,.58,.42,.29,.025],6)
    const neck=[[0,-36,-49],[24,-34,-43],[41,-30,-28],[47,-26,-3]]
    const ridge=[[0,-14,-57],[27,-12,-50],[43,-9,-33],[51,-6,-3]]
    strip(side,garnet,neck,ridge)
    const nape=[[0,14,-58],[27,15,-51],[44,16,-34],[52,17,-3]]
    strip(side,garnet,ridge,nape)
    strip(side,wine,nape,[[0,17,-48],[25,18,-41],[39,19,-24],[46,19,-3]])
    sweep(side,wine,ridge,[1.9,1.6,1.1,.1])
  }
  const nasal=[[0,21,65],[-4.7,4,62],[-3.6,-20,57],[-2,-54,48],[0,-62,46],[2,-54,48],[3.6,-20,57],[4.7,4,62]]
  facets(helm,gold,nasal,[0,-10,65])
  sweep(helm,gilt,[[0,21,65],[0,4,66],[0,-10,65],[0,-25,59],[0,-61,46]],[.1,.98,1,.68,.1])

  // Cuirass and gorget. Small lateral scales wrap around the rib cage.
  loft(armor,cloth,[[340,50,37],[361,54,39],[400,49,34],[467,70,40],[503,70,36],[525,48,30],[542,32,29]])
  loft(armor,wine,[[387,51,37],[421,58,40],[457,77,44],[487,83,47],[508,72,35],[516,45,26]])
  for(let i=0;i<5;i++){
    const radius=[53,61,70,78,81][i],depth=[38,41,44,47,47][i]
    for(let j=-3;j<=3;j++){
      if((i===0&&abs(j)>1)||(i===1&&abs(j)>2))continue
      const a=j*.367
      scale(armor,radius*sin(a),412+i*18+abs(j)*6,depth*cos(a)+1,radius*.192,19,8.4,
        [red,garnet,vermilion,red][(i*3+abs(j))%4],a*.84)
    }
  }
  for(const s of [-1,1]){
    const q=group(armor)
    q.scale.x=s
    const edge=[[21,382,35],[28,414,38],[39,437,41],[62,449,33],[77,478,19]]
    sweep(q,bronze,edge,5)
    sweep(q,gold,edge.map(([x,y,z])=>[x,y+1,z+2]),3.2)
    sweep(q,gold,[[0,484,55],[26,494,51],[55,504,38],[77,512,15]],3.7)
    sweep(q,gilt,[[0,487,56],[26,497,51],[55,507,38],[77,515,15]],1.1)
    sweep(q,gold,[[0,486,-49],[35,498,-42],[68,509,-26],[77,512,15]],3.5)
  }
  loft(armor,cloth,[[506,80,49,20],[522,66,44,12],[540,39,34,7]])
  loft(armor,garnet,[[526,47,42,11],[539,44,38,10]])
  band(armor,535,46,40,10,5)
  gem(armor,0,492,57,25,26,13)
  loft(belt,cloth,[[360,57,45,8],[376,55,45,7],[393,54,44,5]])
  for(const h of [360,389])band(belt,h,58,47,h===360?8:5,5)
  gem(belt,0,376,58,22,24,12)
  // A flared upper shell sits over a separate lower bell. The raised wing
  // is a curved, tapered blade with a polished lower edge on either face.
  for(const s of [-1,1]){
    const pad=group(),q=group(pad)
    q.scale.x=s
    shoulders.push(pad)
    for(let layer=0;layer<2;layer++){
      const b=group(q,layer?-2:1,layer?0:-20,0)
      shadeRows(loft(b,layer?red:garnet,[[-16,50,54,9],[-11,51,55,9],[-4,50,54,7],[3,49,53,6],[20,43,47,3],[33,31,35],[40,11,13],[41,1,1]]),
        layer?[.32,.51,.77,1,1.22,.67,.4,.32]:[.72,.9,.69,.26,.16,.12,.1,.1])
      loft(b,seam,[[-19,51,55,10],[-15,52,56,10]])
      band(b,-17,52,56,10,6)
    }
    const spine=[[-45,11,5],[-36,39,10],[-21,52,11],[10,47,10],[34,49,6],[52,59,8]]
    const cap=[],joins=[]
    for(const [x,y,z] of spine){
      const k=cap.length
      cap.push([x,y,-z],[x,y+1,0],[x,y,z])
      if(k)joins.push(k-3,k-2,k,k-2,k+1,k,k-2,k-1,k+2,k-2,k+2,k+1)
    }
    surface(q,red,cap,joins)
    for(const t of [-1,1]){
      const wing=group(q)
      wing.scale.z=t
      const bottom=[[-45,9,36],[-35,28,40],[-16,34,42],[10,35,37],[32,42,26],[52,59,8]]
      const top=spine
      const v=[],idx=[]
      for(let j=0;j<bottom.length;j++){
        const i=j*3,[x,y,z]=bottom[j],[a,b,d]=top[j]
        v.push([x,y,z],[(x+a)/2,(y+b)*.5+3,(z+d)*.55],[a,b,d])
        if(i)idx.push(i-3,i,i+1,i-3,i+1,i-2,i-2,i+1,i+2,i-2,i+2,i-1)
      }
      surface(wing,garnet,v,idx)
      sweep(wing,gold,bottom,[1.8,3.7,3.9,3.3,2.6,.08],8,3)
      sweep(wing,vermilion,top,[1,2,2.5,2,1.2,.08])
      for(const j of [-1,1]){
        scale(wing,j*19,6,45,13,16,5,garnet,j*.47)
        sweep(wing,wine,[[j*8,11,53],[j*16,17,48],[j*20,24,41],[j*23,30,32]],[1.4,1.2,.8,.1])
      }
      gem(wing,1,7,55,14,17,9)
    }
  }
  // One right-handed template is mirrored by the fitter for the other limb.
  loft(gloves,cloth,[[-90,18,19],[-42,21,22],[-8,22,23],[6,17,18]])
  loft(gloves,garnet,[[-86,19,21],[-72,20,22],[-49,25,26],[-24,29,29],[-13,27,26]])
  band(gloves,-86,22,24,3,5)
  band(gloves,-19,30,30,2,5)
  const guard=group(gloves)
  guard.rotation.y=.66
  facets(guard,red,[[-15,-77,17],[-21,-37,24],[-17,-20,25],[1,9,30],[20,-24,23],[16,-68,18],[11,-81,17]],[0,-33,35])
  sweep(guard,gold,[[-13,-79,19],[-14,-49,26],[-18,-23,27],[-6,-12,29],[1,9,30]],[2,2.8,3.2,2,.2])
  sweep(guard,gold,[[14,-79,19],[16,-43,25],[20,-24,25],[11,-9,27],[1,9,30]],[2,2.4,2.4,1.9,.2])
  const bracer=gloves.clone()
  oval(gloves,hide,-1,-108,5,21,26,23)
  for(let i=0;i<4;i++){
    const y=-116+abs(i-1.6)*3,x=i*9-15
    oval(gloves,wine,x,y,19,6.3,13,10,10)
    oval(gloves,hide,x,y-10,11,6.3,8.7,11,10)
    oval(gloves,garnet,x,y+6,23,6.5,7.5,7.8,9)
  }
  oval(gloves,wine,-15,-101,19,9,14,10).rotation.z=.55
  // A fitted gambeson covers the pelvis through the full stride. Give each
  // tasset a short inner edge so the two skirt halves can pass each other.
  shadeRows(loft(hips,cloth,[[-42,22,20],[-31,44,32],[-7,52,35],[17,49,35],[38,44,30]]),[.38,.7,.94,.48,.3])
  for(let i=0;i<4;i++)scale(hips,0,-41+i*17,43+i*2,14+i*2,19,7,i===3?red:garnet)
  shadeRows(loft(legs,cloth,[[-148,22,23],[-126,24,27],[-99,27,29],[-75,30,33],[-57,31,34],[-4,30,34],[23,24,26]]),
    [.38,.62,1.22,.93,.4,.65,.46])
  for(const x of [-17,0,17])sweep(legs,hide,[[x*.69,-133,x?22:27],[x*.83,-102,x?25:29],[x,-57,x?28:34]],.82)
  // The tassets are hanging folded plates. A short return around the outside
  // leaves the inner thighs clear, with no cylindrical lip crossing the crotch.
  const facetsOfSkirt=[
    [-.75,-7,.26],[-.76,-9,.69],[-.71,-10,.91],[-.47,-5,.988],
    [.15,8,1],[.65,6,.845],[.93,2,.56],[1.02,0,.23],
    [1.02,0,-.28],[.86,4,-.65],[.34,7,-.94],[-.38,-3,-.87],[-.65,-6,-.55]
  ]
  for(let i=0;i<5;i++){
    const y=-105+i*24,w=45-i*3.1,d=46-i*1.55,x=4-i
    const p=group(legs,x,y,0)
    const row=(h,spread,lift,relief=1)=>facetsOfSkirt.map(([u,v,z])=>[
      w*u*spread+(u>0?lift*u:0),h+v*relief,z*d*spread])
    const under=row(-3,.95,1),hem=row(-1,1.016,1.4),rim=row(3,1.022,1.6)
    const lip=row(5,1.002,1),base=row(6,1,1),mid=row(17,.933,-1,.85),top=row(37,.779,-4,.56)
    strip(p,seam,under,hem,true)
    strip(p,bronze,hem,row(.2,1.024,1.65),true)
    strip(p,gold,row(.2,1.024,1.65),rim,true)
    strip(p,gilt,rim,lip,true)
    strip(p,garnet,lip,base,true)
    const panel=strip(p,red,base,mid)
    tint(panel,facetsOfSkirt.flatMap(([u])=>[.73+.36*(1-abs(u)),.44+.39*(1-abs(u))]))
    const shade=strip(p,garnet,mid,top)
    tint(shade,facetsOfSkirt.flatMap(([u])=>[.81+.22*(1-abs(u)),.16]))
    strip(p,seam,under,row(-2,.87,0))
    for(const j of [0,facetsOfSkirt.length-1]){
      const edge=[under[j],hem[j],rim[j],base[j],mid[j],top[j]]
      strip(p,bronze,edge,edge.map(([x,y,z])=>[x+2,y,z*.94]),true)
    }
  }
  // Knee cup and articulated diamond. A dark leather sleeve separates it
  // from both the quilted thigh and the flared top of the greave.
  oval(knee,cloth,0,0,0,27,29,28)
  loft(knee,hide,[[-19,28,28],[-14,29,30],[-9,28,29],[8,28,29],[13,29,30],[17,27,28]])
  for(const s of [-1,1]){
    facets(knee,wine,[[0,33,26],[s*24,15,17],[s*31,0,0],[s*23,-17,14],[0,-31,26]],[s*18,0,36])
    sweep(knee,seam,[[0,32,26],[s*22,13,22],[s*30,0,8],[s*22,-14,19],[0,-33,25]],2.7)
    oval(knee,bronze,s*28,0,6,3.5,7.5,7.5,10)
    oval(knee,gold,s*30,0,6,2.2,4.2,4.2,10)
  }
  gem(knee,0,0,35,34,45,18,true)
  loft(boots,cloth,[[-159,19,19],[-137,17,17],[-87,20,20],[-52,24,24],[-17,25,25]])
  shadeRows(loft(boots,garnet,[[-141,23,24,-9],[-132,23,24,-9],[-113,20,21,-6],
    [-83,23,25,-6],[-55,29,30,-4],[-37,28,29],[-30,24,25]]),[.29,.58,.94,1,1.2,.7,.41])
  for(const s of [-1,1]){
    const side=group(boots)
    side.scale.x=s
    const center=[[0,-126,29],[0,-111,26],[0,-87,31],[0,-65,35],[0,-39,35]]
    const bevel=[[13,-132,21],[12,-115,20],[15,-88,23],[19,-64,26],[19,-39,26]]
    const flank=[[19,-134,12],[18,-115,12],[21,-88,14],[26,-64,16],[27,-39,16]]
    strip(side,red,center,bevel)
    strip(side,wine,bevel,flank)
    sweep(side,garnet,bevel,[1.1,.8,1.1,1,.8])
    sweep(side,bronze,[[14,-130,22],[21,-68,24],[26,-54,22],[23,-31,24]],[.2,.8,2.6,3])
    scale(side,13,-48,25,15,24,8,garnet,.35)
  }
  scale(boots,0,-44,33,18,29,8,red)
  band(boots,-141,27,31,-12,7)
  // Low, narrow sabatons with a separate heel, instep, toe cap and three
  // gold ribs that wrap down the front instead of encircling the sole.
  loft(ankle,ink,[[-40,24,49,0,15],[-36,26,50,0,15],[-34,25,49,0,15]])
  shadeRows(loft(ankle,wine,[[-36,24,48,0,15],[-29,24,47,0,15],[-20,21,39,0,11],[-12,20,29,0,4],[2,19,23],[14,17,18]]),
    [.58,.95,.75,.85,.51,.24])
  loft(ankle,hide,[[-39,20,17,0,-17],[-27,21,17,0,-17],[-17,19,16,0,-15]])
  shadeRows(loft(ankle,garnet,[[-35,27,29,0,37],[-28,27,28,0,37],[-21,25,26,0,36],[-15,21,21,0,34],[-10,15,13,0,32],[-8,7,7,0,31]]),
    [.53,.91,1.16,1,.81,.54])
  shadeRows(loft(ankle,red,[[-27,24,24,-7,10],[-17,24,25,-7,10],[-9,22,24,-6,9],[-3,20,23,-5,5],[2,19,20,-3,2]]),
    [.32,.69,.96,.64,.24])
  for(const s of [-1,1]){
    sweep(ankle,gold,[[s*27,-36,34],[s*26,-24,34],[s*20,-14,35],[s*11,-9,35],[0,-6,35]],[1.2,1.8,2.2,2.2,2.5])
    sweep(ankle,gold,[[s*14,-37,62],[s*14,-27,61],[s*13,-20,58],[s*11,-14,52],[s*9,-10,38]],[1.15,1.35,1.5,1.35,1])
  }
  sweep(ankle,bronze,[[0,-37,66],[0,-27,65],[0,-18,61],[0,-12,53],[0,-6,35]],2.7)
  sweep(ankle,gold,[[0,-37,67],[0,-27,66],[0,-18,62],[0,-11,53],[0,-5,35]],2)

  // Fluted sword. Each station defines the swept centerline, outer tooth
  // and thickness. The molten fuller continues up both faces to the point.
  loft(weapon,cloth,[[-62,8,8],[49,8,8]],12)
  for(let i=0;i<10;i++)loft(weapon,hide,[[-54+i*10,8.7,8.7],[-52+i*10,8.7,8.7]],12)
  for(const y of [-56,39])band(weapon,y,11,11,0,8)
  const blade=[[51,0,24,8],[69,0,17,7],[91,-1,16,6],[111,-2,21,7],[113,-2,16,6],
    [132,-3,15,6],[151,-4,21,7],[153,-4,16,6],[173,-5,15,6],[191,-6,21,7],
    [193,-6,16,6],[213,-7,15,6],[232,-8,21,7],[234,-8,16,6],[255,-9,17,6],
    [271,-10,21,7],[286,-11,18,6],[300,-10,13,5],[316,-7,7,3],[333,0,.05,.05]]
  for(const t of [-1,1]){
    const face=group(weapon)
    face.scale.z=t
    for(const s of [-1,1]){
      const edge=group(face)
      edge.scale.x=s
      const contour=[[0,46,2],[15,40,3],[30,43,3],[42,40,1],[50,34,0],[59,30,0],[55,41,1],[45,49,2],[41,61,1],[35,54,2],[22,54,3],[12,62,3],[0,58,3]]
      facets(edge,bronze,contour,[27,48,11])
      sweep(edge,gold,contour.slice(4,12),[.1,.2,2.1,3,1,2,3,.6])
      sweep(edge,gilt,[[9,50,9],[26,49,11],[43,46,6],[59,30,0]],[2,2,1.5,.1])
      const profile=[[0,1.08],[.135,.96],[.245,.88],[.53,.69],[.66,.6],[1,0]]
      const colors=[0xff7321,0xfe390b,0x48212c,bronze,0xfff1cd]
      for(let j=0;j<5;j++){
        const v=[],idx=[]
        for(const [y,x,w,d] of blade){
          const i=v.length
          for(const [a,b] of profile.slice(j,j+2))v.push([x*s+w*a*1.19,y,d*b])
          if(i)idx.push(i-2,i-1,i,i,i-1,i+1)
        }
        surface(edge,colors[j],v,idx,true)
      }
    }
    gem(face,0,51,10,19,22,9)
    gem(face,0,-67,1,14,17,8)
  }
  // Use the original painted wings and dragon, in Alderwatch model units.
  const mantle=makeDragonsteelCape()
  mantle.geometry.scale(300,300,300)
  // Two orthogonal bends let a ripple move down the cloth. Bake the
  // displacements and normals once. Every wearer has independent weights.
  const fabric=mantle.geometry
  fabric.computeBoundingBox() // fit to the resting cut, independent of flutter
  const {position,normal,uv}=fabric.attributes
  fabric.morphTargetsRelative=true
  fabric.morphAttributes.position=[]
  fabric.morphAttributes.normal=[]
  for(const phase of [0,PI/2]){
    const shape=fabric.clone(),p=shape.attributes.position
    for(let i=0;i<p.count;i++){
      const v=1-uv.getY(i),u=uv.getX(i)-.5
      const wave=sin(phase-5*v+1.3*u)*v*v
      p.setZ(i,p.getZ(i)+wave*(29+32*u*u))
      p.setY(i,p.getY(i)-wave*11)
    }
    shape.computeVertexNormals()
    const n=shape.attributes.normal
    for(let i=0;i<p.array.length;i++){
      p.array[i]-=position.array[i]
      n.array[i]-=normal.array[i]
    }
    fabric.morphAttributes.position.push(p)
    fabric.morphAttributes.normal.push(n)
  }
  mantle.updateMorphTargets()
  cape.add(mantle)
  combineKit([bracer,armor,belt,...shoulders,helm,weapon,gloves,hips,legs,knee,boots,ankle])
  palette.forEach(m=>m.dispose())

  // Finish all the solid attachments with a single material. A narrow reflected
  // studio strip travels over the facets even without an environment texture.
  const finish=armor.children[0].material
  const furnace={value:0}
  finish.onBeforeRender=()=>{furnace.value=performance.now()*.001}
  finish.customProgramCacheKey=()=> 'alderwatch-ruby-3'
  finish.onBeforeCompile=shader=>{
    shader.uniforms.rubyClock=furnace
    shader.vertexShader='uniform float rubyClock;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      if(color.r>2.5 && color.r<4.){
        float tongue=smoothstep(-12.,-4.,position.y);
        transformed.x+=tongue*.72*sin(rubyClock*9.+position.x*1.19);
        transformed.y+=tongue*1.26*sin(rubyClock*13.+position.x*.74);
      }
    `)
    shader.fragmentShader='uniform float rubyClock;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      float enamel = smoothstep(.07,.29,vColor.r) * (1.-smoothstep(.04,.2,vColor.g));
      float trim = smoothstep(.05,.28,vColor.g) * (1.-smoothstep(.28,.6,vColor.b));
      float polish = max(enamel,trim);
      roughnessFactor = mix(.70,.34,enamel);
      roughnessFactor = mix(roughnessFactor,.235,trim);
    `).replace('#include <opaque_fragment>',`
      vec3 ray = isOrthographic ? vec3(0.,0.,1.) : normalize(vViewPosition);
      vec3 refl = reflect(-ray,normal);
      float glint = pow(max(0.,dot(refl,normalize(vec3(-.58,.7,.48)))),56.);
      float rim = pow(1.-clamp(dot(normal,ray),0.,1.),3.);
      // Cool sky on the garnet facets, warm light on the raised gold.
      float skyBand=smoothstep(.12,.29,refl.y)*(1.-smoothstep(.29,.48,refl.y));
      outgoingLight += enamel*(vec3(.20,.22,.34)*skyBand*.48+vec3(.43,.09,.075)*rim);
      outgoingLight += trim*(vec3(.84,.59,.25)*rim*.56+vec3(.26,.19,.09)*skyBand);
      outgoingLight += polish*vec3(1.,.78,.54)*glint*.53;
      if(vColor.r>1.8){
        float flutter=.92+.12*sin(rubyClock*11.7+vViewPosition.x*71.)+.09*sin(rubyClock*19.3+vViewPosition.y*96.);
        outgoingLight+=vColor.rgb*flutter;
      }
      if(vColor.r>.34 && vColor.g<.008 && vColor.b<.035)outgoingLight+=vec3(.085,.001,.006);
      if(vColor.r>.975 && vColor.g<.22 && vColor.b<.025){
        outgoingLight+=vColor.g>.09?vec3(3.,.65,.075):vec3(.95,.075,.003);
      }
      if(vColor.r>.99 && vColor.g>.799 && vColor.b>.51)outgoingLight+=vec3(.56,.38,.205);
      #include <opaque_fragment>
    `)
  }
  return {ruby:true,bracer,armor,belt,shoulders,helm,weapon,weaponSize:385,cape,hips,legs,knee,gloves,boots,ankle,part:()=>new T.Group()}
}
