import {inRift} from './rift-clearance.js'
import {region} from './navigation.js'
import {OLD_NORTH,ICE_END,FIRE_MID,northBlocked} from './north-land.js'
import pilotData from './pilot-data.json' with {type:'json'}
import {Color,Vector3} from 'three'
import {laneAt,ascents,pilotBounds,inPilot,pilotMesh,pilotGround,pilotWet,pilotTrees,pilotPonds,pilotRiver,pilotLanes} from './pilot-ground.js'

const [west,north,east,south]=pilotBounds
const {min,max,abs,sin,cos,PI}=Math
const tau=2*PI
const clamp=v=>max(0,min(1,v))
export {inPilot as insidePilot}

// Split a legacy face at each border. Emit the outside pieces once and
// pass the remaining polygon to the next plane. This also works for the
// old mountain strips that begin outside but cross both district edges.
const borders=[[0,west,1],[0,east,-1],[2,north,1],[2,south,-1]]
export function outsidePilot(a,b,c,emit){
  if(max(a[0],b[0],c[0])<=west||min(a[0],b[0],c[0])>=east||
    max(a[2],b[2],c[2])<=north||min(a[2],b[2],c[2])>=south)return emit(a,b,c)
  if(inPilot(a[0],a[2])&&inPilot(b[0],b[2])&&inPilot(c[0],c[2]))return
  let polygon=[a,b,c]
  for(const [axis,limit,side] of borders){
    const remain=[],outer=[]
    let start=polygon.at(-1),d=(start[axis]-limit)*side
    for(const end of polygon){
      const e=(end[axis]-limit)*side
      if(d*e<0){
        const t=d/(d-e),cut=start.map((v,i)=>i===axis?limit:v+t*(end[i]-v))
        remain.push(cut);outer.push(cut)
      }
      if(e>=0)remain.push(end)
      if(e<=0)outer.push(end)
      start=end;d=e
    }
    for(let i=2;i<outer.length;i++)emit(outer[0],outer[i-1],outer[i])
    if(remain.length<3)return
    polygon=remain
  }
}

// Use the navigation buffers directly. Duplicate a vertex only at a draw
// cell boundary. Do not resample the grade or change a single diagonal.
function buildGround({layer,batchAt,quad}){
  const {positions:p,indices}=pilotMesh()
  const slopes=new Float32Array(p.length/3),a=new Vector3(),b=new Vector3(),c=new Vector3()
  for(let i=0;i<indices.length;i+=3){
    const u=indices[i],v=indices[i+1],w=indices[i+2]
    a.fromArray(p,u*3);b.fromArray(p,v*3);c.fromArray(p,w*3)
    const n=b.sub(a).cross(c.sub(a)).normalize()
    const steep=clamp((.94-abs(n.y))*3.1)
    slopes[u]=max(slopes[u],steep);slopes[v]=max(slopes[v],steep);slopes[w]=max(slopes[w],steep)
  }
  const moss=new Color(0x66813a),grass=new Color(0xb0ab49),shade=new Color(0x516736)
  const bank=new Color(0xb99868),slate=new Color(0x65555a),copper=new Color(0xb96643)
  const sun=new Color(0xdf9464),summit=new Color(0xd1b691),color=new Color(),rock=new Color()
  const heath=new Color(0x775578),fen=new Color(0x48635d),shale=new Color(0x51485b)
  const ice=new Color(0x749abe),snow=new Color(0xe2eefb),pine=new Color(0x3b6241)
  const duff=new Color(0x405b32),dust=new Color(0xb58655),bog=new Color(0x525963)
  const sandstone=new Color(0xbc663d),tundra=new Color(0xdde8f6)
  const basalt=new Color(0x29232d),cinder=new Color(0x6d3930),ash=new Color(0x827572)
  const trailTone={pine:new Color(0x99774c),moor:new Color(0x938178),clay:new Color(0xcc8856),frost:new Color(0x94abc7)}
  function paint(x,y,z,slope){
    if(z<ICE_END){
      const veins=.5+.24*sin(.16*x+.24*z+.23*y)+.21*cos(.051*x-.119*z)+.09*sin(.67*y+.24*z)
      const talc=clamp(.4+.37*sin(.047*x+.078*z)+.21*cos(.25*x-.096*z)-.6*slope)
      return color.copy(basalt).lerp(cinder,clamp(veins)*.68).lerp(ash,talc*.77)
        .multiplyScalar(.91+.10*sin(1.86*x+.53*y+1.14*z)+.12*cos(.74*x+.47*z))
    }
    const patch=.5+.23*sin(x*.17-z*.15)+.17*cos(z*.42+x*.12)+.1*sin(z*1.1+x*.4)
    const dry=clamp((x-165)/96+patch*.38),strata=.5+.5*sin(y*1.65+sin(.22*x)+cos(.21*z))
    color.copy(moss).lerp(grass,clamp(.62*patch+.38*dry)).lerp(shade,clamp((8-y)*.06))
    if(pilotWet(x,z,1.35))color.lerp(bank,pilotWet(x,z,.35)?.91:.48)
    rock.copy(slate).lerp(copper,.18+.6*dry).lerp(sun,strata*.33)
    color.lerp(rock,slope).lerp(summit,clamp((y-48)*.065)*.68)
    const frost=clamp((-z-870+y*.86+patch*26)/76)
    const moor=clamp((-z-506+patch*36)/70)*clamp((42-x)/95)
    const wood=clamp((-z-85)/90)*clamp((-x+45)/165)*(1-moor)
    if(wood)color.lerp(pine,wood*(1-slope)*(.24+.35*patch))
    if(moor)color.lerp(rock.copy(fen).lerp(heath,clamp(1.6*patch-.17)).lerp(shale,slope),moor*.82)
    if(frost)color.lerp(rock.copy(ice).lerp(snow,clamp(1.12-slope+.24*patch-.22*strata)),frost*.96)
    if(x>135&&x<246&&z< -783&&z> -966&&y>14){
      const bands=.5+.23*sin(x*.47+y*.21-z*.29)+.27*cos(y*1.14+z*.28)
      const shadow=clamp((slope-.36)*1.65)
      color.lerp(rock.copy(shale).lerp(slate,bands),shadow*(.42+.46*bands))
      color.lerp(ice,clamp((y-62)/35)*(.1+.24*bands))
      color.multiplyScalar(.92+.12*bands+.075*sin(x*.72+z*.58+sin(z*.4)))
    }
    const biome=region(x,z)
    if(biome==='pine')color.lerp(duff,(1-slope)*(.38+.3*patch))
    if(biome==='clay')color.lerp(sandstone,.36+.27*slope)
    if(biome==='moor')color.lerp(bog,(1-slope)*.39)
    if(biome==='frost')color.lerp(tundra,(1-slope)*.7)
    const lane=laneAt(x,z,1.35)
    if(lane&&!lane.lane.crossing_type&&Math.abs(y-lane.y)<.56){
      const fringe=.19*sin(.86*x+.33*z)+.11*cos(.75*z-.32*x)
      const blend=clamp(.52-.56*lane.edge+fringe)
      // Break up the circular end of each painted approach. The last
      // wheel tracks become scattered grit before meeting the open pad.
      let worn=blend*blend*(3-2*blend)
      if(lane.lane.base||lane.lane.name==='Main approach'||lane.lane.name==='Flank'){
        const end=lane.lane.points_XZY.at(-1)
        const dx=x-end[0],dz=z-end[1],r=lane.lane.width*.5
        if(dx*dx+dz*dz<(r+1.35)**2){
          const grit=.5+.27*sin(2.15*x+z)+.23*cos(1.81*z-.47*x)
          worn*=.48+.38*grit+.14*clamp((dx*dx+dz*dz)/(r*r))
        }
      }
      const offset=Math.abs(lane.edge+lane.lane.width*.5)
      const rut=Math.exp(-((offset-.23*lane.lane.width)**2)/.22)
      color.lerp(trailTone[biome]??dust,worn*.89)
      color.multiplyScalar(1+worn*(.045+.048*sin(x*1.8-z*2.1)-.16*rut))
    }
    return color.multiplyScalar(.92+.11*patch+.055*sin(x*5.45+z*9.75))
  }
  layer('ground')
  // pilotMesh emits row-major quads with corners k, k+1 and k+cols.
  // Only two rows can be live. Keep a distinct remap per destination cell
  // because a seam vertex can have different local indices in adjacent cells.
  const slots=2*(indices[2]-indices[0])
  const chunks=new Map()
  let previousCell,remap
  for(let i=0;i<indices.length;i+=3){
    const start=indices[i]*3,cell=batchAt(p[start],p[start+2])
    if(cell!==previousCell){
      previousCell=cell
      remap=chunks.get(cell)
      if(!remap){
        remap=new Uint32Array(2*slots)
        chunks.set(cell,remap)
      }
    }
    for(let j=i;j<i+3;j++){
      const id=indices[j],k=id*3,slot=id%slots
      // Zero means unused. The source ID invalidates an older row on reuse.
      let index=remap[slot+slots]
      if(remap[slot]!==id+1){
        index=cell.p.length/3
        remap[slot]=id+1
        remap[slot+slots]=index
        const x=p[k],y=p[k+1],z=p[k+2],rgb=paint(x,y,z,slopes[id])
        cell.p.push(x,y,z);cell.c.push(rgb.r,rgb.g,rgb.b)
      }
      cell.main.push(index)
    }
  }
  // Seal the small vertical offset between the old ground paint and the
  // finished grade. Keep the vertical faces out of targeting raycasts.
  layer('terrain')
  for(const [axis,limit] of borders){
    const edge=[]
    for(let i=0;i<p.length;i+=3)if(abs(p[i+axis]-limit)<.0001)edge.push([p[i],p[i+1],p[i+2]])
    edge.sort((u,v)=>u[2-axis]-v[2-axis])
    for(let j=1;j<edge.length;j++){
      const u=edge[j-1],v=edge[j]
      if(u[2-axis]===v[2-axis])continue
      quad(0x736053,u,v,[v[0],-.16,v[2]],[u[0],-.16,u[2]])
    }
  }
}

function waterways({layer,waterQuad,tri,shape,chip,post,quad},random){
  // Shallow jade shelves surround a blue channel. Keep the ford visible.
  layer('water')
  let last
  const bands=[-1,-.85,-.56,.56,.85,1]
  for(let z=OLD_NORTH;z<=south;z+=.5){
    const {x,radius,y}=pilotRiver(z)
    const row=bands.map(t=>{
      const u=max(west,min(east,x+t*radius))
      const fade=clamp(min(u-west,east-u,z-OLD_NORTH,south-z)/2)
      return [u,.039+(y-.039)*fade,z]
    })
    if(last){
      const deep=abs(z+234)<3.1?0x479d9e:0x166389
      const shades=[0x87d4c6,0x41adb0,deep,deep,0x41adb0,0x87d4c6]
      for(let j=0;j<5;j++){
        if(last[j][0]===last[j+1][0]&&row[j][0]===row[j+1][0])continue
        waterQuad(last[j],row[j],row[j+1],last[j+1],shades[j],shades[j+1])
      }
    }
    last=row
  }
  for(const {x,z,width_X,depth_Z,clip_min_Z:clip,water_Y:y} of pilotData.districts[5].survey.construction.water.ponds){
    const rx=width_X*.5,rz=depth_Z*.5
    // P23 ends at a straight retaining wall. Shorten every concentric
    // ring along those rays, preserving radial order at the cut.
    function at(i,t){
      const angle=i*tau/72,dz=rz*sin(angle)
      if(clip!=null&&z+dz<clip)t*=(clip-z)/dz
      return [x+rx*cos(angle)*t,y,z+dz*t]
    }
    layer('water')
    for(let i=0;i<72;i++){
      const a=at(i,1),b=at(i+1,1),u=at(i,.83),v=at(i+1,.83)
      waterQuad(a,b,v,u,0x71c7b1,0x288e9c)
      waterQuad(u,v,at(i+1,.5),at(i,.5),0x288e9c,0x18587e)
      tri(0x18587e,at(i,.5),at(i+1,.5),[x,y,z])
    }
    layer('terrain')
    for(let i=0;i<72;i++){
      const a=at(i,1),b=at(i+1,1),u=(a[0]+b[0])*.5,v=(a[2]+b[2])*.5
      const cut=clip!=null&&v<=clip+.01
      const scale=.95/Math.hypot(u-x,v-z)
      const outer=pilotGround(u+(u-x)*scale,v+(v-z)*scale)
      if(!cut&&abs(outer-y)<.55)continue
      // A stone face sits just inside the graded lip. Its cap follows
      // the rim, including the straight edge on the north side of P23.
      const rim=(point,d,h)=>[point[0]+(point[0]-x)*scale*d,y+h,point[2]+(point[2]-z)*scale*d]
      const stone=i%3===0?0x867065:i%3===1?0x9d846e:0x74625b
      quad(stone,rim(a,-.04,-.16),rim(b,-.04,-.16),rim(b,-.04,.238),rim(a,-.04,.238))
      quad(0xb69a7b,rim(a,-.04,.238),rim(b,-.04,.238),rim(b,.26,.245),rim(a,.26,.245))
      quad(stone,rim(a,.26,.245),rim(b,.26,.245),rim(b,.26,-.3),rim(a,.26,-.3))
    }
    layer('terrain',true)
    for(let i=0;i<72;i++){
      const [u,,v]=at(i,.96)
      if(abs(v-z)<1.9||random()>.36)continue
      for(let j=0;j<7;j++){
        const dx=(random()-.5)*.58,dz=(random()-.5)*.58,h=.18+random()*.52
        tri(j%2?0x6c8134:0xa4a847,[u+dx-.05,y-.06,v+dz],[u+dx+.05,y-.06,v+dz],[u+dx*1.5,y+h,v+dz*1.4])
        if(j===0)post(0x95532d,u+dx*1.5,y+h,v+dz*1.4,.042,.18,.84,5)
      }
      if(i%2)shape(chip,0xdbdfad,u,y+.017,v,.14,.022,.22,i)
    }
  }
}

// Fill the gap between the exact river edge and the diagonal terrain mesh.
// The outer lip dies into dry ground. Keep intersecting ponds open.
function riverBanks({layer,quad}){
  layer('terrain')
  for(const side of [-1,1]){
    let last
    for(let z=OLD_NORTH;z<=-30;z+=.5){
      const {x,y:surface,radius}=pilotRiver(z),edge=x+side*radius
      const y=.039+(surface-.039)*clamp((z-OLD_NORTH)/2)
      const at=(offset,h)=>[edge+side*offset,h,z]
      const foot=pilotGround(edge,z)
      if(!Number.isFinite(foot)||pilotWet(edge+side*.33,z)){last=null;continue}
      const rim=.24+.06*sin(z*1.19+side)+.04*cos(x*.76)
      const outer=pilotGround(edge+side*1.45,z)
      if(!Number.isFinite(outer)){last=null;continue}
      const row=[at(-.07,y-.035),at(rim,y+.085),at(1.45,min(outer-.05,y+.19))]
      if(last&&(foot<y+.07||last.low)){
        const wet=z< -904?0x566a7c:z< -500?0x64565b:0x755638
        const dry=z< -904?0xafbcca:z< -500?0x877777:0xaa875c
        for(let j=0;j<2;j++){
          const a=side>0?j:j+1,b=side>0?j+1:j
          quad(j?dry:wet,last.row[a],row[a],row[b],last.row[b])
        }
      }
      last={low:foot<y+.07,row}
    }
  }
}

// Short spillways follow surveyed rock faces. The source tucks into the
// cliff and the fan ends below the existing pond. No new walkable surfaces.
function spillways({layer,waterQuad}){
  layer('water')
  for(const [px,pz,dx,dz,run,half] of [
    [231,-265,-1,0,3,1.34],[158,-387,0,-1,2,.89],
    [-129,-747,-1,0,4,1.19],[-348,-946,0,-1,2.75,1.43]
  ]){
    const pond=pilotPonds.find(p=>p.x===px&&p.z===pz)
    const x=px+dx*pond.width_X/2,z=pz+dz*pond.depth_Z/2,y=pond.water_Y
    const cold=z< -900
    const tones=cold?[0x68a6c8,0x8ad1de,0xd7f6fd,0xa3dcec]:
      [0x286f8c,0x44a5bc,0xb2e6df,0x6ebfca]
    const at=(d,u,h)=>[x+d*dx+u*dz,h,z+d*dz-u*dx]
    let prior
    for(let step=0;step<=12;step++){
      const t=step/12,d=run*(1-t)
      const row=[]
      for(let i=0;i<=8;i++){
        const k=i/4-1,u=k*half*(.74+.26*t)+.045*sin(i*3.7+t*6)
        const [a,,b]=at(d,u,0)
        const h=pilotGround(a,b)+(step?.06:-.21)
        const lip=step?.1+.18*sin(t*Math.PI)+.046*cos(i*2+t*5):0
        row.push(at(d-lip,u,h))
      }
      if(prior)for(let i=0;i<8;i++){
        const tone=j=>tones[step===1||step===12?2:(j*3+(j>>1))%4]
        waterQuad(prior[i],row[i],row[i+1],prior[i+1],tone(i),tone(i+1))
      }
      prior=row
    }
    for(let i=0;i<8;i++){
      const fan=j=>at(-.42-.17*cos(j*2.11),(j/4-1)*half*1.18,y+.06+.08*sin(j*4)**2)
      const toe=j=>at(-1.06-.25*sin(j*3.5),(j/4-1)*half*1.36,y-.045)
      waterQuad(prior[i],fan(i),fan(i+1),prior[i+1],tones[3],tones[2])
      waterQuad(fan(i),toe(i),toe(i+1),fan(i+1),tones[2],tones[1])
    }
  }
}

function groves({layer,shape,tri,chip},random){
  // Tree bodies share the district cutaway renderer. Keep ground scatter here.
  for(const tree of pilotTrees.slice(0,pilotData.districts[5].survey.planting.length)){
    const {x,z,trunkRadius:t,biome}=tree
    const phase=random()*tau

    // Keep the original scatter sequence for chips and the adjoining meadow.
    const draws=biome==='pine'?70:biome==='clay'?17:16
    for(let i=0;i<draws;i++)random()
    if(inRift(x,z,17))continue
    layer('terrain',true)
    for(let j=0;j<11;j++){
      const a=phase+j*2.4,d=t+.25+random()*1.17,u=x+cos(a)*d,v=z+sin(a)*d
      const ground=pilotGround(u,v)
      if(ground==null||pilotWet(u,v))continue
      const size=.09+random()*.18
      shape(chip,j%3?0x768839:0x92816b,u,ground+.034,v,size,.47*size,.7*size,a)
    }
  }
}

// Group flower spires, folded leaves and grass into small swathes. Lift
// only the tip off the terrain and keep the whole travel width clear.
function meadow({layer,tri,shape,chip,gem},random){
  layer('terrain',true)
  const greens=[0x4e742e,0x749333,0x9aac3d,0xc5bf47]
  function clump(x,z,size,flowers){
    const y=pilotGround(x,z)
    if(y==null||z<ICE_END||pilotWet(x,z,.27))return
    const phase=random()*tau
    for(let i=0;i<7;i++){
      const a=phase+i*2.4,dx=cos(a)*size,dz=sin(a)*size
      const foot=[x+dx*.13,y-.042,z+dz*.13],tip=[x+dx*.93,y+size*(.43+random()),z+dz*.93]
      const mid=[x+dx*.49,y+size*.61,z+dz*.49]
      for(const k of [-1,1]){
        const edge=[mid[0]-k*dz*.14,mid[1]-.055,mid[2]+k*dx*.14]
        tri(greens[k<0?0:1],foot,mid,edge)
        tri(greens[k<0?2:3],mid,edge,tip)
      }
    }
    if(!flowers)return
    for(let j=0;j<3;j++){
      const a=phase+j*2.1,u=x+size*.5*cos(a),v=z+size*.5*sin(a),h=size*(1.1+random()*.75)
      tri(0x53752d,[u-.032,y-.03,v],[u+.032,y-.03,v],[u,y+h,v+.012])
      if(flowers===1){
        for(let k=0;k<4;k++)shape(chip,[0x644292,0x9054c6,0xad74df,0xe2b8ff][k],
          u,y+h*.75+k*.073,v,.077-k*.008,.084,.073-k*.008,a)
      }else{
        for(let k=0;k<5;k++){
          const t=a+k*tau/5
          const edge=(angle,r)=>[u+r*cos(angle),y+h+.026,v+r*sin(angle)]
          tri(flowers===2?0xfff8db:0xf48f29,[u,y+h,v],edge(t-.57,.107),edge(t+.57,.107))
        }
        shape(gem,0xffbe31,u,y+h+.023,v,.038,.028,.038)
      }
    }
  }
  for(const {name,width,points_XZY:points} of pilotLanes){
    if(!points||!Number.isFinite(width)||name==='Crownspan')continue
    for(let j=1;j<points.length;j++){
      const [x,z,y]=points[j-1],[u,v]=points[j],dx=u-x,dz=v-z,d=Math.hypot(dx,dz)
      if(d<.25||abs((pilotGround(x,z)??-100)-y)>.6)continue
      for(let t=random()*2;t<d;t+=1.4+random()*2.8){
        const offset=(random()<.5?-1:1)*(width*.5+.56+random()*1.8)
        clump(x+(dx*t-dz*offset)/d,z+(dz*t+dx*offset)/d,.18+random()*.21,
          random()<.3?1+Math.floor(random()*3):0)
      }
    }
  }
}

// Low, jointed basalt shelves follow each graded spur. Stay within the
// existing slope silhouette so these broken ledges never look like walls.
function basaltShelves({layer,quad,tri}){
  let seed=0xc0a150
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const sides=[0x29262f,0x46363b,0x433942,0x382b34,0x4e393a,0x272532]
  const caps=[0x594c4d,0x6f5650,0x69595d,0x51484f]
  layer('terrain')
  for(let z=north+7;z<ICE_END-7;z+=3.4)for(let x=west+7;x<east-7;x+=3.4){
    const u=x+2.5*rnd(),v=z+2.5*rnd()
    if(min(abs(u),abs(abs(u)-210),abs(v-FIRE_MID))<8||Math.hypot(u,v+1490)<24)continue
    const dx=pilotGround(u+1,v)-pilotGround(u-1,v),dz=pilotGround(u,v+1)-pilotGround(u,v-1)
    if(dx*dx+dz*dz<.91||rnd()<.31)continue
    const angle=Math.atan2(dz,dx),a=angle+.24*rnd()
    const w=.32+.23*rnd()
    for(let k=-2;k<=2;k++){
      const t=k*1.64*w,b=u-t*sin(angle)+.13*rnd(),c=v+t*cos(angle)+.13*rnd()
      if(northBlocked(b,c)||northBlocked(b+2*cos(angle),c+2*sin(angle)))continue
      const h=pilotGround(b,c),rise=(.31+.47*rnd())*(1-.14*abs(k))
      const low=[],top=[],rim=[]
      for(let j=0;j<6;j++){
        const theta=a+j*tau/6,r=w*(.85+.17*rnd()),rx=r*cos(theta),rz=r*sin(theta)
        const y=h+rise+.13*rx-.067*rz
        low.push([b+rx,h-1.28,c+rz])
        rim.push([b+.96*rx,y-.078,c+.96*rz])
        top.push([b+.83*rx,y,c+.83*rz])
      }
      const cap=caps[Math.floor(rnd()*4)]
      for(let j=0;j<6;j++){
        const n=(j+1)%6
        quad(sides[j],low[j],rim[j],rim[n],low[n])
        quad(j%2?0x604944:0x76594e,rim[j],top[j],top[n],rim[n])
        tri(cap,[b,h+rise+.027,c],top[n],top[j])
      }
    }
  }
}

function climbingRopes({layer,beam,post}){
  layer('solid')
  for(const {travel_XZY:path,stations,shortcut_XZY:ends} of ascents){
    const [[x,z],[u,v]]=ends,span=Math.hypot(u-x,v-z)
    const at=([a,b,h],side,rise)=>[a+side*(z-v)/span,h+rise,b+side*(u-x)/span]
    for(const side of [-.49,.49]){
      for(const p of ends){
        const [a,h,b]=at(p,side,0)
        post(0x70442a,a,h+.36,b,.12,1.85,.8,7)
        post(0xeab253,a,h+1.12,b,.14,.18,1,7)
      }
      for(let i=1;i<path.length;i++){
        const a=path[i-1],b=path[i]
        beam(0xae763d,at(a,side,.02),at(b,side,.02),.048)
        beam(0xf6cd75,at(a,side,1.03),at(b,side,1.03),.035)
      }
    }
    let j=1
    for(let d=.22;d<stations.at(-1);d+=.46){
      while(stations[j]<d)j++
      const t=(d-stations[j-1])/(stations[j]-stations[j-1])
      const a=path[j-1],p=a.map((n,k)=>n+(path[j][k]-n)*t)
      beam(0x986239,at(p,-.56,0),at(p,.56,0),.076)
    }
  }
}

export function addPilotArt(draw){
  let seed=0x9e3779b9
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  buildGround(draw)
  waterways(draw,random)
  spillways(draw)
  riverBanks(draw)
  groves(draw,random)
  meadow(draw,random)
  climbingRopes(draw)
  basaltShelves(draw)
  draw.layer('terrain')
}
