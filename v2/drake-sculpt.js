import * as T from 'three'
import {paintBeast} from './beast-material.js'
import {warningPoseClock} from './moonclaw-art.js'

const V=T.Vector3,vec=p=>new V(...p),tau=2*Math.PI
const palette={
  ice:[0x091c39,0x245280,0x4889b1,0x8ce4ef,0xc5e8ff,0xecffff,0x3effff,0x21436b,0x5bd2e9],
  fire:[0x22121d,0x5a191b,0x993321,0xe36725,0xcf8e4c,0xf9c170,0xffff70,0x481421,0xee5b1b],
  rift:[0x130f22,0x331835,0x78234c,0xcf4a66,0xe89277,0xf79642,0xff873f,0x300f29,0xa32551],
  twin:[0x0b142e,0x183b76,0x356eaa,0x88c7dd,0xbed3d4,0xe2ecdf,0x7effff,0x184066,0x3794b1],
  hydra:[0x1b1229,0x412055,0x813880,0xc078ac,0xd3a99b,0xffce78,0xff83ed,0x331530,0x893454],
  baby:[0x34161b,0x7e2118,0xc6481d,0xf07a32,0xe5a95f,0xffda93,0xffc13e,0x822216,0xf0761d]
}
const paints=new Map(),library=new Map()
function color(hex){
  if(hex.isColor)return hex
  if(!paints.has(hex))paints.set(hex,new T.Color(hex))
  return paints.get(hex)
}
const blend=(a,b,f)=>color(a).clone().lerp(color(b),f)
const scales=paintBeast(new T.MeshStandardMaterial({vertexColors:true,roughness:.59,metalness:.12}),'scale',2.75,.85)
const membrane=paintBeast(new T.MeshStandardMaterial({vertexColors:true,roughness:.68}),'leather',1.6,.6)
const glow=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
function joint(parent,name,x=0,y=0,z=0){
  const o=new T.Group();parent.add(o);o.name=name;o.position.set(x,y,z);return o
}
// Sweep elliptical profiles along a spine. Preserve a separate normal on
// each raised ridge, and use the same tangent frame for the throat scutes.
function clay(group,mat=scales){
  const p=[],n=[],c=[],idx=[]
  function vertex(v,normal,tint,light=1){
    p.push(...v);n.push(...normal)
    const rgb=color(tint)
    c.push(rgb.r*light,rgb.g*light,rgb.b*light)
    return p.length/3-1
  }
  function tri(a,b,d,tint,light=1){
    const normal=new V().crossVectors(b.clone().sub(a),d.clone().sub(a)).normalize()
    idx.push(vertex(a,normal,tint,light),vertex(b,normal,tint,light),vertex(d,normal,tint,light))
  }
  function sweep(path,tint,sides=10,up=new V(1,0,0)){
    let prev,frames=[]
    const pts=path.map(vec)
    for(let i=0;i<path.length;i++){
      const center=pts[i],axis=pts[Math.min(i+1,pts.length-1)].clone().sub(pts[Math.max(0,i-1)]).normalize()
      if(Math.abs(axis.dot(up))>.993)up.set(0,0,1)
      up=up.clone().addScaledVector(axis,-axis.dot(up)).normalize()
      const down=new V().crossVectors(axis,up),[, , ,w,h=w]=path[i],ring=[]
      const at=(a,b,d=0)=>center.clone().addScaledVector(up,a*w).addScaledVector(down,b*h).addScaledVector(axis,d)
      frames.push({at,center,axis,up,down,w,h})
      for(let j=0;j<sides;j++){
        const a=Math.cos(tau*j/sides),b=Math.sin(tau*j/sides)
        const norm=up.clone().multiplyScalar(a*h).addScaledVector(down,b*w).normalize()
        const shade=.91+.17*norm.y+.07*Math.sin(j*17+i*9)
        ring.push(vertex(at(a,b),norm,typeof tint==='function'?tint(i,a,b,j):tint,shade))
      }
      if(prev)for(let j=0;j<sides;j++){
        const k=(j+1)%sides
        idx.push(prev[j],prev[k],ring[j],prev[k],ring[k],ring[j])
      }
      if(i===0||i===path.length-1){
        const tip=vertex(center,axis.clone().multiplyScalar(i?1:-1),typeof tint==='function'?tint(i,0,0,0):tint)
        for(let j=0;j<sides;j++){
          const k=(j+1)%sides
          if(i)idx.push(tip,ring[j],ring[k]);else idx.push(tip,ring[k],ring[j])
        }
      }
      prev=ring
    }
    return frames
  }
  function leaf(root,tip,width,depth,tint,edge){
    const mid=root.clone().lerp(tip,.41),l=mid.clone().sub(width),r=mid.clone().add(width)
    const peak=mid.clone().add(depth)
    tri(root,l,peak,tint,.98);tri(root,peak,r,tint,.72)
    tri(l,tip,peak,edge,.91);tri(peak,tip,r,tint,.86)
    tri(l,root,tip,tint,.62);tri(root,r,tip,tint,.58)
  }
  function finish(){
    const g=new T.BufferGeometry()
    for(const [k,a] of Object.entries({position:p,normal:n,color:c}))g.setAttribute(k,new T.Float32BufferAttribute(a,3))
    g.setIndex(idx);g.userData.finish='wild drake'
    const mesh=new T.Mesh(g,mat);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh)
  }
  return {sweep,leaf,tri,finish}
}
function head(parent,C,side,small){
  const [ink,base,hide,edge,belly,horn,fire]=C
  const {sweep,leaf,finish}=clay(parent),eye=clay(parent,glow)
  const bone=(i)=>[base,edge,blend(horn,ink,.37),horn,horn][i]
  // The snout narrows over the teeth. The cheek forms the hinge of the jaw.
  sweep([[0,.01,-.185,.045,.04],[0,.015,-.113,.128,.128],[0,.018,-.046,.149,.126],[0,.021,.025,.135,.099],
    [0,.004,.107,.101,.07],[0,-.006,.193,.086,.052],[0,-.004,.254,.073,.048],[0,-.032,.291,.041,.028],[0,-.055,.3,.014,.012]],
    (i,a,b)=>b<-.5?ink:b>.66?hide:base,14)
  sweep([[0,-.046,-.075,.081,.055],[0,-.058,.015,.11,.063],[0,-.087,.095,.089,.028],[0,-.12,.22,.057,.018],[0,-.113,.253,.03,.012]],0x421c31)
  sweep([[0,-.048,-.088,.064,.061],[0,-.082,-.018,.116,.062],[0,-.133,.102,.081,.039],[0,-.162,.211,.06,.029],[0,-.144,.265,.024,.018]],
    (i,a,b)=>b<-.19?belly:b>.5?0x672432:hide)
  sweep([[0,-.119,.044,.067,.019],[0,-.127,.122,.054,.019],[0,-.139,.211,.041,.01]],0xa4394d)
  for(const s of [-1,1]){
    // Sockets sit in the skull under a long swept supraorbital ridge.
    sweep([[.133*s,.037,-.046,.007],[.139*s,.035,.006,.013,.03],[.126*s,.029,.046,.012,.022],[.102*s,.023,.096,.002]],ink,8)
    eye.sweep([[.147*s,.046,-.002,.001],[.145*s,.034,.021,.006,.009],[.13*s,.025,.051,.004,.006],[.119*s,.021,.068,.001]],fire,7)
    sweep([[.074*s,.043,.133,.003],[.109*s,.059,.072,.023,.022],[.137*s,.081,-.005,.037,.029],[.149*s,.111,-.103,.027,.033],[.171*s,.156,-.204,.001]],(i,a,b)=>b>.2?edge:hide,8)
    sweep([[.062*s,.059,-.04,.066],[.102*s,.107,-.112,.061],[.135*s,.163,-.221,.044],[.132*s,.207,-.325,.025],[.165*s,.263,-.401,.001]],bone,9)
    sweep([[.106*s,-.014,.046,.036],[.146*s,-.014,-.031,.041],[.188*s,.008,-.118,.03],[.228*s,.062,-.245,.001]],(i,a,b)=>i===3?horn:b>.2?hide:base,8)
    for(let i=0;i<3;i++){
      const y=-.012-.044*i
      leaf(new V(.094*s,y,.04),new V(s*(.24-i*.018),y-.028*i,-.195+.019*i),new V(.018*s,.043,.015),new V(s*.031,.006,0),hide,edge)
    }
    sweep([[.05*s,.016,.196,.004],[.062*s,.018,.229,.012,.011],[.049*s,.021,.255,.002]],ink,7)
    for(let i=0;i<7;i++){
      const z=.064+i*.032,x=s*(.093-i*.005),y=-.037-i*.002
      sweep([[x,y,z,.012],[x,y-.018,z+.004,.009],[x*.96,y-(i===4?.087:.048-.002*i),z-.005,.0004]],horn,5)
      if(i%2===0)sweep([[x*.83,-.105-i*.006,z,.009],[x*.86,-.081-i*.006,z+.006,.0004]],belly,5)
    }
  }
  for(let i=0;i<4;i++){
    const z=.122-i*.067,y=.065+i*.022
    leaf(new V(0,y-.022,z+.042),new V(0,y+.052,z-.089),new V(.047,0,0),new V(0,.028,0),hide,edge)
  }
  sweep([[0,-.153,.186,.024],[0,-.195,.166,.015],[0,-.215,.109,.001]],horn,7)
  finish();eye.finish()
  const socket=joint(parent,side?'sideHead'+side:'head',0,-.09,.294);socket.userData.mouth=true
}
function wing(parent,C,s,fold){
  const [ink,base,hide,edge,belly,horn,fire,dusk,sail]=C
  const {sweep,finish}=clay(parent),web=clay(parent,membrane)
  const pt=(x,y,z)=>new V(s*x,y,z)
  const wrist=pt(.83,1.19-fold,-.28)
  const elbow=pt(.4,.39,-.43)
  const line=(v,r)=>[...v,r]
  sweep([[0,0,0,.119],[s*.24,.209,-.289,.093],line(elbow,.072),[s*.592,.806-fold*.46,-.375,.052],line(wrist,.041)],(i,a,b)=>b>.28?hide:base,11)
  sweep([line(wrist,.056),line(wrist.clone().add(pt(.042,.069,.06)),.031),line(wrist.clone().add(pt(.04,.082,.128)),.014),line(wrist.clone().add(pt(.016,.046,.179)),.001)],(i)=>i?horn:base)
  const tips=[pt(1.58,.39-fold*.62,-1.06),pt(1.395,-.07,-1.23),pt(1.065,-.217,-1.29),pt(.69,-.249,-1.16),pt(.254,-.19,-.892),pt(-.056,-.191,-.563)]
  const rims=tips.map((end,j)=>{
    const rib=[]
    for(let i=0;i<=9;i++){
      const t=i/9,r=Math.sin(t*Math.PI)
      const p=wrist.clone().lerp(end,t).add(pt((.165-.015*j)*r,(j===0?.163:.044)*r,-.041*r))
      rib.push(p)
    }
    sweep(rib.map((p,i)=>line(p,(j===0?.043:.024)*(1-i/10)+.002)),(i,a,b)=>i>7?edge:b>.53?hide:base,7)
    return rib
  })
  // Scalloped trailing edges with tension folds running towards the wrist.
  for(let j=0;j<rims.length;j++){
    let prev
    for(let i=0;i<=9;i++){
      const row=[],t=i/9
      for(let k=0;k<=9;k++){
        const f=k/9,w=Math.sin(f*Math.PI),v=rims[j][i].clone()
        const next=j+1<rims.length?rims[j+1][i]:wrist.clone().lerp(elbow,Math.min(t*1.7,1)).lerp(pt(0,0,0),Math.max(0,(t-.588)/.412))
        v.lerp(next,f).add(pt(-.015*w*t,.15*w*t**4+.014*Math.sin(f*17+j*4)*t**9,.085*w*t+.008*Math.sin(f*15)*t))
        const light=(.21+.76*w**.56)*(.21+.78*t)+.065*Math.sin(f*17+t*4)
        const tone=blend(dusk,sail,Math.max(.02,light))
        row.push({v,tone})
        if(i&&k){
          const a=prev[k-1].v,b=prev[k].v,d=row[k-1].v
          if(i>1)web.tri(a,b,v,prev[k].tone)
          web.tri(a,v,d,tone)
        }
      }
      prev=row
    }
  }
  finish();web.finish()
}
function leg(parent,C,s,front){
  const [ink,base,hide,edge,belly,horn]=C
  const {sweep,leaf,finish}=clay(parent)
  const path=front?[[0,.04,0,.146,.16],[s*.047,-.093,-.047,.156,.176],[s*.099,-.238,-.084,.106,.122],[s*.131,-.331,.002,.122,.116],[s*.152,-.49,.177,.073,.081],[s*.161,-.562,.214,.068,.089]]:
    [[0,.03,0,.154,.194],[s*.072,-.101,.099,.177,.214],[s*.119,-.236,.175,.144,.151],[s*.141,-.354,-.027,.094,.116],[s*.152,-.413,-.115,.079,.076],[s*.142,-.548,-.055,.06,.084]]
  sweep(path,(i,a,b)=>a*s>.12?hide:b<-.4?ink:base,13)
  const [x,y,z]=path.at(-1)
  sweep([[x,y+.038,z-.028,.068],[x,y-.021,z+.029,.106,.08],[x,y-.049,z+.092,.114,.052],[x,y-.071,z+.137,.081,.031]],base)
  for(let j=-1;j<=1;j++){
    const u=x+j*.071,d=z+.154-.025*Math.abs(j)
    sweep([[x+j*.047,y-.043,z+.042,.051],[u,y-.046,d,.049,.048],[u+j*.015,y-.072,d+.051,.034,.032]],hide,8)
    sweep([[u,y-.053,d+.023,.032],[u+j*.014,y-.054,d+.07,.027],[u+j*.026,y-.082,d+.12,.013],[u+j*.028,y-.097,d+.136,.001]],(i)=>i?horn:ink)
  }
  for(let j=0;j<4;j++){
    const [u,v,w,r]=path[j+1]
    leaf(new V(u+s*r*.67,v+.06,w+.04),new V(u+s*r*1.21,v-.085,w-.112),new V(.014*s,-.022,.077),new V(.046*s,.016,0),base,edge)
  }
  finish()
}
function sculpt(key,tier){
  const C=palette[key].slice(),small=key==='baby',triple=key==='hydra',single=!triple&&key!=='twin'
  if(tier)C[5]=tier==='Gold'?0xffbc42:0xbadcff
  const [ink,base,hide,edge,belly,horn]=C
  const root=new T.Group(),body=joint(root,'body')
  const {sweep,leaf,finish}=clay(body)
  sweep([[0,.64,-.828,.128,.114],[0,.655,-.62,.267,.242],[0,.644,-.412,.284,.279],[0,.655,-.164,.255,.25],
    [0,.682,.076,.309,.31],[0,.719,.294,.349,.33],[0,.798,.445,.282,.256],[0,.91,.544,.176,.127]],
    (i,a,b)=>b<-.56?blend(belly,ink,.72):b>.29?hide:base,18)
  for(const s of [-1,1]){
    for(const front of [false,true]){
      const limb=joint(body,'limb'+s+front,s*(front?.242:.228),front?.663:.649,front?.318:-.553)
      leg(limb,C,s,front)
    }
    const sail=joint(body,'sail'+s,s*.207,.843,.09)
    wing(sail,C,s,triple?.32:small?.09:0)
    for(let i=0;i<6;i++){
      const z=.41-.167*i,y=.835-.042*i
      leaf(new V(s*.174,y,z+.099),new V(s*.409,y+.159,z-.246),new V(s*.079,-.096,.03),new V(s*.066,.061,.01),hide,edge)
    }
  }
  // The keels tuck under the neck roots and narrow into the abdomen.
  for(let i=0;i<8;i++){
    const f=i/7,y=.944-.53*f,z=.539+.074*Math.sin(f*3.5)-.165*f**4
    const w=.115+.112*Math.sin(f*3.19)
    sweep([[0,y-.108,z-.05,w*.25,.021],[0,y-.061,z,w*.79,.033],
      [0,y,z,w,.047],[0,y+.045,z-.039,w*.8,.045]],
      (k,a,b)=>blend(base,belly,(.42+.43*(1-Math.abs(a)))*(k===1?.59:1)),12)
  }
  for(const s of [-1,1]){
    sweep([[s*.125,.65,.28,.134],[s*.197,.795,.324,.172],[s*.197,.935,.342,.145],[s*.162,1.045,.334,.06]],(i,a,b)=>a*s>.1?hide:base,12)
    for(let j=0;j<5;j++){
      const f=j/5,x=s*(.148+.125*f),y=.965-.367*f,z=.466-.044*f
      leaf(new V(x*.61,y+.062,z),new V(x+s*.187,y+.053,z-.172),new V(s*.019,-.069,.045),new V(s*.033,0,.055),base,hide)
      leaf(new V(x,y+.055,z-.036),new V(x+s*.18,y+.181,z-.29),new V(s*.061,-.055,.02),new V(s*.045,.025,.012),hide,edge)
    }
  }
  if(tier)for(const s of [-1,1])for(let i=0;i<(tier==='Gold'?4:2);i++){
    const z=.28-i*.15,x=s*.29
    sweep([[x,.854,z,.072],[x+s*.08,1.007,z-.084,.048],[x+s*.18,1.16-i*.05,z-.21,.002]],(i)=>i?horn:base)
  }
  for(let i=0;i<9;i++){
    const f=i/8,z=.189-.97*f,y=.967-.155*f
    sweep([[0,y-.093,z,.056,.085],[0,y+.043,z-.055,.036,.051],[0,y+.152-.05*f,z-.147,.001]],i%2===0?edge:hide,7)
  }
  finish()
  const tail=joint(body,'tail',0,.636,-.594),t=clay(tail)
  const tailPath=[[0,0,0,.22],[-.04,-.06,-.259,.178],[-.13,-.188,-.51,.148],[-.304,-.343,-.713,.118],[-.581,-.446,-.785,.097],[-.862,-.489,-.705,.072],[-1.058,-.53,-.466,.052],[-1.122,-.545,-.146,.04],[-1.063,-.556,.229,.025],[-.906,-.537,.495,.003]]
  t.sweep(tailPath,(i,a,b)=>b>.2?base:hide,12)
  for(let i=1;i<9;i++){
    const [x,y,z,r]=tailPath[i],b=tailPath[i+1]
    t.sweep([[x,y+r*.66,z,r*.38],[(x+b[0])/2,y+r*1.88,(z+b[2])/2,.001]],i%2?edge:hide)
  }
  t.finish()
  for(const s of single?[0]:triple?[-1,0,1]:[-1,1]){
    const neck=joint(body,'neck'+s,s*(triple?.167:.107),.777,.267)
    const height=small?.54:single?.88:triple?(s?.83:1.31):s<0?1.103:.847
    const dx=s*(triple?.512:.326),dz=small?.577:triple&&s?.275:.513
    const path=[]
    for(let i=0;i<=16;i++){
      const f=i/16,k=1-Math.cos(f*Math.PI/2),r=(small?.196:triple?.167:.198)*(1-.5*Math.sin(f*1.86))
      path.push([dx*(f+.22*Math.sin(Math.PI*f)),height*(f+.113*Math.sin(Math.PI*f)),dz*(k+.32*Math.sin(tau*f)),r,r*1.18])
    }
    const h=clay(neck)
    const frames=h.sweep(path,(i,a,b,j)=>b<-.53?blend(belly,base,.34+(i%2)*.095):b<-.25?edge:b>.44?base:hide,16)
    for(let i=2;i<16;i++){
      const {at,up,down,w}=frames[i],prev=frames[i-1]
      const next=frames[i+1]
      for(const sign of [-1,1]){
        const a=at(sign*.71,.58),tip=next.at(sign*1.32,1.16)
        h.leaf(a,tip,down.clone().multiplyScalar(w*.36),up.clone().multiplyScalar(sign*w*.35),i%3?hide:base,edge)
        h.leaf(at(sign*.78,-.36),prev.at(sign*1.1,.196),down.clone().multiplyScalar(w*.38),up.clone().multiplyScalar(sign*w*.21),hide,i%3?base:edge)
      }
      h.leaf(at(0,-.916,.032),prev.at(0,-1.042,-.014),up.clone().multiplyScalar(w*.617),down.clone().multiplyScalar(-.019),blend(belly,base,.18),blend(belly,base,.37))
      if(i%2===0)h.sweep([[...at(0,.8),w*.32],[...at(0,1.38,-.022),w*.245],[...at(0,1.95,-.074),.001]],i>=12?horn:edge)
    }
    h.finish()
    const skull=joint(neck,'skull'+s,dx,height,dz)
    skull.scale.setScalar(small?1.14:triple?.83:single?1.22:.95)
    skull.rotation.set(.133,s*.34,0)
    head(skull,C,s,small)
  }
  return root
}
export function wildDrake(key,tier){
  const id=key+'/'+(tier||'')
  if(!library.has(id))library.set(id,sculpt(key,tier))
  const root=library.get(id).clone(),body=root.children[0],clock=warningPoseClock()
  const j=Object.fromEntries(body.children.map(o=>[o.name,o]))
  const scale=key==='baby'?1.06:key==='twin'?1.04:key==='hydra'?1.045:1
  body.scale.setScalar(scale)
  let walk=0,phase=0
  return {root,authored:true,update({time=0,dt=.016,attack=0,warning,hurt=0,moving,dead,reviewGait}){
    root.visible=!dead
    const hit=Math.sin(Math.PI*clock(attack,warning)),breath=Math.sin(2.23*time)
    walk+=(Number(!!moving)-walk)*(1-Math.exp(-12*dt))
    phase=reviewGait??(phase+dt*walk*7)
    body.position.z=hit*(key==='hydra'?.39:key==='twin'?.372:key==='baby'?.375:.385)
    body.scale.y=scale*(1+.009*breath)
    j.tail.rotation.y=.13*Math.sin(time*1.89)+.15*walk*Math.sin(phase)
    for(const s of [-1,1]){
      j['sail'+s].rotation.set(.05*breath-.14*hit,s*(.083*breath+.15*hit),s*(.056*breath+.09*hit))
      for(const front of [false,true]){
        const a=phase+(s===1!==front?Math.PI:0),o=j['limb'+s+front]
        o.position.y=(front?.663:.649)+.126*walk*Math.max(0,Math.sin(a))
        o.position.z=(front?.318:-.553)+.158*walk*Math.cos(a)
      }
    }
    for(const s of [-1,0,1]){
      const neck=j['neck'+s]
      if(neck)neck.rotation.set(.038*Math.sin(time*2+s)+hit*.317-.105*hurt,.077*Math.sin(time*1.55+s*2),.027*Math.sin(time+s))
    }
  }}
}
