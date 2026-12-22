import * as T from 'three'

const lanterns={A:0xffca59,B:0x8ef4ab,C:0x7ee5ff,D:0xff9261,E:0xffe89a,F:0xe29aff,G:0x67ffdb}

// Draw the depth of the descending tracks behind the physical portal throat.
// The opposite end opens onto sky. Both sides use the same clickable plane.
const tunnels=new Map()
function tunnel(exit){
  if(tunnels.has(exit))return tunnels.get(exit)
  const c=document.createElement('canvas')
  c.width=640;c.height=544
  const g=c.getContext('2d')
  const fill=g.createLinearGradient(0,0,0,544)
  fill.addColorStop(0,exit?'#487899':'#120f1b')
  fill.addColorStop(.57,exit?'#e7ffff':'#29263b')
  fill.addColorStop(1,'#382831')
  g.fillStyle=fill;g.fillRect(0,0,640,544)
  function line(color,w,...p){
    g.beginPath();g.moveTo(...p[0])
    for(let k=1;k<p.length;k++)g.lineTo(...p[k])
    g.lineWidth=w;g.strokeStyle=color;g.stroke()
  }
  const at=(d,x,y)=>[320+x*d,(exit?311:254)+y*d]
  for(let k=8;k>=0;k--){
    const u=.75**k
    for(const s of [-1,1]){
      for(let j=0;j<8;j++){
        const y=250-j*67
        line(j%2?'#392831':'#251b29',u*81,at(u,s*(228+j%3*9),y),at(u,s*313,y-13))
      }
      const post=[at(u,s*269,252),at(u,s*245,-184),at(u,0,-206)]
      line('#120f18',62*u,...post);line('#624133',38*u,...post)
      line('#aa7247',5*u,at(u,s*231,-154),at(u,0,-174))
      line('#875338',20*u,at(u,s*251,-56),at(u,s*103,-186))
      if(k%2===0){
        const [x,y]=at(u,s*193,-79)
        g.fillStyle='#ffc76a';g.shadowColor='#ff9e26';g.shadowBlur=38*u
        g.fillRect(x-9*u,y-17*u,18*u,36*u);g.shadowBlur=0
      }
    }
  }
  for(let k=0;k<16;k++){
    let d=.86**k
    line(k%2?'#684131':'#4d3028',d*21,at(d,-305,262),at(d,305,262))
  }
  for(let side of [-1,1])for(let k=0;k<12;k++){
    const d=.8**k
    line('#c69664',d*14,at(d,side*187,300),at(d*.79,side*187,237))
  }
  const t=new T.CanvasTexture(c)
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
  const mat=new T.MeshBasicMaterial({map:t,side:T.DoubleSide})
  tunnels.set(exit,mat)
  return mat
}
const blockShape=new T.BoxGeometry().toNonIndexed()
const rockShape=new T.DodecahedronGeometry(.5)
const pointShape=new T.ConeGeometry(.5,1,6).toNonIndexed()
const stoneMat=new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide})
const litMat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
export function mineMouth(group,gate,ground=()=>0){
  const exit=gate.id.startsWith('mine-out'),key=gate.name.slice(-1)
  const light=lanterns[key]
  const index='AB'.includes(key)?0:'CD'.includes(key)?1:key==='F'?3:2
  const palette=[0x934f34,0x506784,0x785744,0x604475][index]
  const timber=0x79422a,brass=0xcd8b43,steel=0x333243
  const buffers=[{p:[],c:[]},{p:[],c:[]}]
  const v=new T.Vector3(),col=new T.Color(),up=new T.Vector3(0,1,0)
  function add(g,color,x,y,z,w,h,d,q,layer=0){
    const data=buffers[Number(layer)],a=g.attributes.position
    col.set(color)
    for(let n=0;n<a.count;n++){
      v.fromBufferAttribute(a,n);v.set(v.x*w,v.y*h,v.z*d)
      if(q)v.applyQuaternion(q)
      const k=layer?1:.86+.25*v.y/Math.max(h,w,d)
      data.p.push(x+v.x,y+v.y,z+v.z)
      data.c.push(col.r*k,col.g*k,col.b*k)
    }
  }
  const box=(...a)=>add(blockShape,...a)
  function beam(c,a,b,w,d=w,lit=false){
    const delta=new T.Vector3(...b).sub(new T.Vector3(...a))
    const len=delta.length(),q=new T.Quaternion().setFromUnitVectors(up,delta.normalize())
    add(blockShape,c,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,w,len,d,q,lit)
  }
  if(gate.ladder){
    let rim=.15
    if(exit){
      // The arrival is two tiles in front of the foot of the ladder.
      box(timber,0,.07,.54,2.6,.18,.76)
      for(const side of [-1,1]){
        beam(0xbc8050,[side*.48,.1,.54],[side*.48,3.13,-.82],.145)
        for(const y of [.25,2.92])box(steel,side*.48,y,.54-(y-.1)*1.36/3.03,.18,.14,.19)
      }
      for(let i=0;i<9;i++){
        const y=.38+i*.318
        box(0xe5ac68,0,y,.54-(y-.1)*1.36/3.03,.96,.105,.13)
      }
      box(timber,0,3,-.96,1.62,.21,.26)
      box(light,0,3.12,-.96,1.36,.04,.2,null,true)
      beam(0xb78b53,[.71,.10,.54],[.71,3.09,-.82],.055)
    }else{
      // Follow the bank instead of raising the entire shaft to the highest
      // corner. The inner shadow covers the local soil, not a level platform.
      const [stone,earth,edge,wood,trim]=[
        [0x76634a,0x593c29,0x788246,0x834925,0xb98448], // Briar, moss and oak
        [0x506373,0x463733,0x769594,0x603524,0xa45c34], // Wheelshaft, copper
        [0x735341,0x4a3225,0xb38456,0x5b3422,0xc69551], // Ledger, ochre
        [0x51465d,0x352839,0x806993,0x432c32,0xada2be]  // Nightfall, slate
      ][index]
      const face=(tone,a,b,c,d,lit=false)=>{
        const data=buffers[lit?1:0]
        col.set(tone)
        for(const p of [a,b,c,a,c,d]){
          data.p.push(...p)
          data.c.push(col.r,col.g,col.b)
        }
      }
      const bed=(x,z,dy)=>[x,ground(x,z)+dy,z]
      const lip=(x,z)=>Math.max(0,-ground(x,z))*.34+.19
      // The terrain remains walkable. A forced-perspective lining carries
      // the ladder into the dark shaft without cutting the ground mesh.
      const sink=(x,z,r,lift)=>bed(x*r,(z+.26)*r-.26,lift)
      const shaft=(tone,x0,x1,z0,z1,r,R,y)=>{
        face(tone,sink(x0,z0,r,y),sink(x1,z1,r,y),sink(x1,z1,R,y),sink(x0,z0,R,y),true)
      }
      for(let i=-6;i<6;i++)for(let j=-6;j<6;j++){
        const x=i*.2,z=j*.2
        face(0x090911,bed(x,z,.035),bed(x+.2,z,.035),bed(x+.2,z+.2,.035),bed(x,z+.2,.035),true)
      }
      // Receding timber courses catch progressively less light.
      for(let n=0;n<5;n++){
        const r=.74**n,tint=[0x63422f,0x432e26,0x2e2020,0x1e171c,0x14121a][n]
        for(const s of [-1,1]){
          for(let k=-4;k<4;k++){
            const a=k*.29,b=a+.29
            shaft(tint,a,b,s*1.16,s*1.16,r,r*.93,.067)
            shaft(tint,s*1.16,s*1.16,a,b,r,r*.93,.067)
          }
          for(const t of [-1,1])shaft(tint,s*1.16,s*1.02,t*1.02,t*1.16,r*.93,r*.74,.067)
        }
      }
      const rails=[0xb77743,0x8b552f,0x633624,0x492920,0x33211b,0x24181a,0x19131a]
      const rungs=[0xe1a664,0xb87d48,0x8a552f,0x613824,0x48281d,0x34201b,0x211619]
      for(let j=0;j<rails.length;j++){
        const r=.76**j
        for(const s of [-1,1])shaft(rails[j],s*.405,s*.555,1.08,1.08,r,r*.76,.093)
        shaft(rails[j],.78,.84,1.08,1.08,r,r*.76,.098)
        for(let k=-2;k<2;k++)
          shaft(rungs[j],k*.24,(k+1)*.24,1.08,1.08,r*.91,r*.84,.11)
      }
      for(const side of [-1,1]){
        // Chipped stone shoulders taper into the bank. Keep the centre of
        // the approach open and bury both edges of the disturbed earth.
        const course=t=>{
          const z=t*.36,outer=2.03+.19*Math.cos(t*1.68+index+side)-.15*Math.abs(t)/5
          return [bed(side*1.26,z,-.31),bed(side*1.45,z,.13),
            bed(side*(outer-.14),z,.044),bed(side*outer,z,-.13)]
        }
        for(let k=-5;k<5;k++){
          const a=course(k),b=course(k+1)
          for(let n=0;n<3;n++)face(n===1&&k%3===0?stone:earth,a[n],a[n+1],b[n+1],b[n])
        }
        for(let j=0;j<6;j++){
          const z=(j-2.5)*.55,x=side*(1.51+.08*Math.sin(j*3+index))
          const rise=.36+.19*Math.cos(j*1.9+side)+Math.min(.63,lip(x,z)*.55)
          const tilt=new T.Quaternion().setFromEuler(new T.Euler(.11,j*2,.18*side))
          add(rockShape,j%3?stone:edge,x,ground(x,z)-.04,z,.73,rise,.75,tilt)
        }
        // Scribed oak sill. Sink each strip into the bank along its length.
        for(const across of [false,true]){
          const cut=u=>{
            const p=(d,y)=>across?bed(u,side*d,y):bed(side*d,u,y)
            const h=lip(across?u:side*1.31,across?side*1.31:u)
            return [p(1.15,-.36),p(1.15,h-.03),p(1.2,h),p(1.43,h),p(1.47,h-.04),p(1.47,-.36)]
          }
          for(let k=-6;k<6;k++){
            const a=cut(k*.22),b=cut((k+1)*.22)
            for(let n=0;n<5;n++)face([earth,trim,wood,trim,timber][n],a[n],a[n+1],b[n+1],b[n])
            face(earth,a[0],a[5],b[5],b[0])
          }
        }
        for(const end of [-1,1]){
          const x=side*1.31,z=end*1.31,y=ground(x,z)+lip(x,z)
          box(wood,x,y-.29,z,.37,.8,.37)
          box(steel,x,y+.1,z,.4,.115,.4)
          box(trim,x,y+.18,z,.14,.06,.14)
        }
      }
      // Only the two handholds and the top pair of rungs clear the lip.
      // Set the feet independently on steep cross-slopes.
      const stepZ=1.08
      const top=Math.max(ground(-.48,1.25),ground(.48,1.25))+.24
      for(const s of [-1,1]){
        const x=s*.48,foot=ground(x,stepZ)
        beam(0xb17844,[x,foot-.08,stepZ],[x,top+.89,1.27],.155)
        box(steel,x,top+.86,1.27,.186,.1,.19)
        box(steel,x,top+.04,1.18,.2,.15,.34)
        for(let i=0;i<3;i++)box(0xd9a770,x,top+.62+i*.055,1.24,.181,.038,.19)
      }
      for(let i=0;i<2;i++)box(0xe5ac68,0,top+.13+i*.34,1.17+i*.047,.96,.115,.14)
      const peg=ground(.9,1.24)+lip(.9,1.24)
      box(wood,.9,peg+.1,1.24,.14,.53,.14)
      for(let i=0;i<3;i++)box(0xe5be85,.9,peg+.12+i*.065,1.24,.19,.048,.19)
      beam(0xd5aa70,[.9,peg+.2,1.24],bed(.81,1.08,.08),.062)
      // Feather the trodden soil into the original walking surface.
      const track=(k,row)=>{
        const z=1.27+row*.24+.11*Math.sin(k*2+index)*row/7
        const x=k*.24*(1-row*.055)+.1*Math.sin(row*1.35)
        return bed(x,z,row===7||Math.abs(k)===6?-.045:.021)
      }
      for(let j=0;j<7;j++){
        for(let k=-6;k<6;k++){
          face(Math.abs(k)>4||j>=5?stone:earth,track(k,j),track(k+1,j),track(k+1,j+1),track(k,j+1))
        }
      }
      // Two split treads become shorter and lower out on the approach.
      for(let j=0;j<2;j++){
        const z=1.56+j*.39,w=.91-j*.19
        const plank=(x,d,y)=>bed(x,z+d+x*(j?.07:-.03),y)
        for(let k=-4;k<4;k++){
          const a=k*w/4+j*.085,b=(k+1)*w/4+j*.085
          face(j?wood:trim,plank(a,0,.072),plank(b,0,.072),plank(b,.19,.072),plank(a,.19,.072))
          for(const d of [0,.19])face(earth,plank(a,d,.072),plank(b,d,.072),plank(b,d,-.065),plank(a,d,-.065))
        }
        for(const x of [j*.085-w,j*.085+w])
          face(earth,plank(x,0,.072),plank(x,.19,.072),plank(x,.19,-.065),plank(x,0,-.065))
      }
      rim=ground(-1.37,-.83)+lip(-1.37,-.83)
    }
    // One caged lamp marks the way back without a sign over the player.
    box(timber,-1.37,rim+.88,-.83,.19,1.8,.19)
    for(const x of [-1.54,-1.2])for(const z of [-1,-.66])
      box(steel,x,rim+1.94,z,.04,.5,.04)
    box(0xffc36b,-1.37,rim+1.94,-.83,.32,.46,.32,null,true)
    for(const y of [1.7,2.18])box(steel,-1.37,rim+y,-.83,.45,.09,.45)
    add(pointShape,brass,-1.37,rim+2.32,-.83,.54,.24,.54)
    if(exit){
      // Carry three worn brass rungs through the cutaway. This inlay is
      // inside the existing sill target and below the player's ankles.
      const sill=buffers.push({p:[],c:[]})-1
      box(0x4c3020,0,.045,-.22,1.08,.118,.98,null,sill)
      for(const s of [-1,1]){
        box(0xab763d,s*.4,.105,-.22,.08,.04,.84,null,sill)
        box(light,s*.4,.123,-.55,.085,.032,.12,null,sill)
      }
      for(let i=0;i<3;i++)box(i===0?light:0xe5ac68,0,.115,-.48+i*.24,.77,.038,.068,null,sill)
    }
    return finish()
  }
  const field=new T.Mesh(new T.PlaneGeometry(3.86,3.34),tunnel(exit))
  field.position.y=1.66;group.add(field)
  // Continue only the exposed underside of the sill down to sloping ground.
  // Keep the plane above it and the travel path on both sides unchanged.
  if(!exit)for(let i=0;i<32;i++){
    const x=-1.92+i*.12
    const depth=-Math.min(ground(x,0),ground(x+.12,0))
    if(depth>.01)box(i%4?0x53372e:0x624333,x+.06,-.01-depth/2,0,.121,depth+.014,.064)
  }
  // A narrow inlay follows both terrain edges. The whole arrow fits the 1.55 travel radius.
  function approach(side,d){
    const data=buffers[1]
    col.set(light)
    const edge=(k,w)=>{
      const t=k/12,x=d*(.6*t+.022*w),z=side*(.85+.4*t-.033*w)
      return [x,ground(x,z)+.055,z]
    }
    for(let k=0;k<12;k++){
      const a=edge(k,-1),b=edge(k,1),c=edge(k+1,1),e=edge(k+1,-1)
      for(const p of [a,b,c,a,c,e]){
        data.p.push(...p);data.c.push(col.r,col.g,col.b)
      }
    }
  }
  const foot=exit?0:-3.3
  let seed=key.charCodeAt(0)
  const roll=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  for(const s of [-1,1]){
    for(let n=0;n<3;n++)for(let k=0;k<5;k++){
      const y=foot+(k+.42)*(4.5-foot)/5
      add(rockShape,new T.Color(palette).multiplyScalar(.56+roll()*.76),s*(2.84+.31*n),y,.2*(n-1),1.85,1.64-foot*.32,1.96,
        new T.Quaternion().setFromEuler(new T.Euler(.23*roll(),roll()*3,.36*roll())))
    }
    box(timber,s*2.12,(3.6+foot)/2,0,.48,3.6-foot,1.82)
    for(const y of [.3,.73,2.55,3.31])box(steel,s*2.12,y,0,.56,.195,1.94)
    for(let k=0;k<4;k++)box(brass,s*2.12,1.1+.065*k,0,.51,.036,1.86)
  }
  for(let k=-5;k<=5;k++){
    const y=3.98+.84*Math.cos(k*.32)
    add(rockShape,new T.Color(palette).multiplyScalar(.67+roll()*.66),k*.67,y,0,1.62,1.73+roll(),2.34,
      new T.Quaternion().setFromEuler(new T.Euler(.18,k,.15*k)))
  }
  box(timber,0,3.54,0,5.45,.48,2)
  for(const s of [-1,1]){
    for(const x of [-2.04,2.04]){
      const a=Math.sign(x)
      beam(timber,[x,2.17,s*.75],[a*.96,3.43,s*.75],.251)
      for(const y of [.73,2.56,3.34])box(brass,x,y,s*.99,.12,.11,.084)
      for(let k=0;k<5;k++)box(steel,a*1.61,3.46+k*.124,s*1.03,.092,.079,.12)
      const u=a*2.64
      beam(steel,[u,3.5,s*.87],[u,2.76,s*1.01],.071)
      box(0xffc169,u,2.54,s*1.04,.32,.47,.34,null,true)
      for(const y of [2.26,2.82])box(brass,u,y,s*1.04,.47,.11,.48)
      for(const t of [-1,1])box(steel,u+t*.16,2.54,s*1.21,.039,.47,.045)
      if(index===3)for(let k=0;k<3;k++){
        add(pointShape,k===0?light:0x9461c3,a*(3.01+.39*k),1.18,s*.76,.63,3.22-.57*k,.62,
          new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),-a*k*.27))
      }
      if(index===0)for(let k=0;k<7;k++){
        add(rockShape,k%2?0x517241:0x758742,a*(1.28+roll()*1.82),3.89+roll()*.41,s*1.06,.53,.53,.38)
      }
      if(index===1||index===2){
        const point=(k,r)=>[a*2.17+r*Math.cos(k*Math.PI/6),4.18+r*Math.sin(k*Math.PI/6),s*1.22]
        for(let k=0;k<12;k++){
          beam(brass,point(k,.59),point(k+1,.59),.108)
          if(k%2===0)beam(steel,point(k,0),point(k,.73),.114)
        }
        box(light,a*2.17,4.18,s*1.23,.21,.21,.17,null,true)
      }
    }
    for(const d of [-1,1])approach(s,d)
  }
  if(!exit&&'ADEF'.includes(key)){
    // Keep the entire 3.7-unit opening clear. Short, splayed stone cheeks
    // follow the rising bank instead of spanning the floor with a flat step.
    const shade=[0x63392a,0x34485f,0x563e32,0x453851][index]
    const coping=[0xc38a59,0x8ca4b2,0xb8956d,0xa193b7][index]
    const face=(color,a,b,c,d)=>{
      col.set(color)
      for(const p of [a,b,c,a,c,d]){
        buffers[0].p.push(...p)
        buffers[0].c.push(col.r,col.g,col.b)
      }
    }
    // These four mouths sit at integer coordinates on a 1 by .5 ground
    // grid. Split each paving stone at the exact diagonal used by pilotGround.
    // The thin surface layers stay below the original luminous arrow.
    function paving(x0,z0,l,r,near,far,lift,color){
      const corners=[[l,near],[l,far],[r,far],[r,near]]
      const distance=([x,z])=>x-x0-2*(z-z0)
      col.set(color)
      for(const sign of [-1,1]){
        const polygon=[]
        for(let i=0;i<4;i++){
          const a=corners[i],b=corners[(i+1)%4],u=sign*distance(a),v=sign*distance(b)
          if(u>=0)polygon.push(a)
          if(u*v<0){
            const f=u/(u-v)
            polygon.push([a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1])])
          }
        }
        for(let i=2;i<polygon.length;i++){
          for(const [x,z] of [polygon[0],polygon[i-1],polygon[i]]){
            buffers[0].p.push(x,ground(x,z)+lift,z)
            buffers[0].c.push(col.r,col.g,col.b)
          }
        }
      }
    }
    const dressed=[0xab7960,0x748494,0x99765c,0x82738c][index]
    for(let j=0;j<8;j++){
      const z=j*.5,near=z+.021,far=z+.481
      const edge=[1.66,1.72,1.71,1.65,1.62,1.56,1.47,1.26][j]
      for(const side of [-1,1]){
        const outer=side<0?-2:1,inner=side<0?-1:0
        const stone=(cell,a,b,z1,z2,h,tone)=>paving(cell,z,side<0?-b:a,side<0?-a:b,z1,z2,h,tone)
        // Broken end courses merge into earth. Wear stays between the rails.
        stone(inner,.012,.987,near,far,.006,(j+side+1)%3?dressed:palette)
        stone(inner,.012,.987,far-.061,far,.009,j%2?coping:dressed)
        if(j===7&&side<0)continue
        stone(outer,1.012,edge,near,far,.006,j%2?shade:palette)
        if(j<7){
          stone(outer,1.09,1.26,z,z+.5,.01,steel)
          stone(outer,1.12,1.18,z,z+.5,.014,brass)
          stone(outer,1.06,1.3,z+.365,z+.42,.017,shade)
        }
      }
    }
    for(const side of [-1,1]){
      const slope=ground(side*2.14,1.42)
      const height=slope>1.25?.19:.32
      function course(t){
        const z=.76+1.76*t,x=side*(1.94+.36*t*t)
        const rim=ground(x,z)+height*(1-.68*t)
        const outer=x+side*(.52-.13*t)
        const bed=ground(outer,z)
        const lip=Math.min(rim+.1,bed+.15)
        return [[x,ground(x,z)-.26,z],[x,rim-.065,z],[x,rim,z],
          [outer,lip,z],[outer,bed-.28,z]]
      }
      for(let k=0;k<5;k++){
        const a=course(k/5),b=course((k+1)/5)
        for(let j=0;j<4;j++)face([k%2?shade:palette,brass,k%2?coping:palette,shade][j],a[j],b[j],b[j+1],a[j+1])
        if(k===0)face(shade,a[0],a[2],a[3],a[4])
        if(k===4)face(shade,b[0],b[2],b[3],b[4])
      }
    }
  }
  if(exit){
    // Both faces are approaches. Recess the return inside the original throat and
    // carry each cheek into shallow bedrock across the existing stone apron.
    const bands=[0x603927,0x34465c,0x5a4030,0x493451]
    const tint=[0xbf7750,0x839fba,0xb59264,0x9871ac]
    const face=(color,a,b,c)=>{
      col.set(color)
      for(const p of [a,b,c]){
        buffers[0].p.push(...p)
        buffers[0].c.push(col.r,col.g,col.b)
      }
    }
    for(const side of [-1,1]){
      // Dark inner lining and stepped bronze lips give the painted tunnel depth.
      box(bands[index],0,3.36,side*.34,3.74,.19,.56)
      box(brass,0,3.305,side*.56,3.8,.092,.1)
      for(const hand of [-1,1]){
        const pt=(u,h,d)=>[hand*u,h,side*d]
        for(const d of [.25,.65]){
          box(steel,...pt(1.96,1.66,d),.19,3.3,.12)
          box(brass,...pt(1.89,2.21,d),.07,.185,.17)
        }
        const shift=((key.charCodeAt(0)+(side+hand)*2)%5)*.052
        const seam=pt(3.54,1.63+shift,1.23)
        const rim=[pt(2.91,.06,.92),pt(3.93,.06,1.05),pt(4.24,.78,.6),
          pt(3.74,2.88+shift,.83),pt(3.19,3.93,1.04),pt(2.96,2.21,1.04)]
        for(let k=0;k<rim.length;k++)face([bands[index],palette,bands[index],tint[index],palette,bands[index]][k],rim[k],rim[(k+1)%rim.length],seam)
        // Flat talus stops short of the guide rails and does not hide passing feet.
        const edge=[pt(2.08,.047,.87),pt(2.38,.054,2.35+shift),pt(3.21,.05,2.86),
          pt(4.22,.053,1.93),pt(4.98,.054,.61+shift),pt(4.11,.06,.36)]
        const ridge=pt(3.36,.154,1.22)
        for(let k=0;k<edge.length;k++)face(k===2?tint[index]:k%2?bands[index]:palette,edge[k],edge[(k+1)%edge.length],ridge)
      }
    }
  }
  finish()
  function finish(){
    for(const [i,b] of buffers.entries()){
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(b.p,3))
      g.setAttribute('color',new T.Float32BufferAttribute(b.c,3))
      if(!i)g.computeVertexNormals()
      const mesh=new T.Mesh(g,i?litMat:stoneMat)
      if(i===2)mesh.userData.mineSill=true
      group.add(mesh)
    }
  }
}
