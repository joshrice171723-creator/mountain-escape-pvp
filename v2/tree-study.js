// Approved close-range trees. Coordinates in the
// branch sketches are fractions of the survey radius and crown height.
const {cos,sin,sqrt,abs,min,max,PI}=Math, tau=2*PI, up=[0,1,0]
const add=(p,q)=>[p[0]+q[0],p[1]+q[1],p[2]+q[2]]
const diff=(p,q)=>[p[0]-q[0],p[1]-q[1],p[2]-q[2]]
const mul=(p,k)=>[p[0]*k,p[1]*k,p[2]*k]
const move=(p,v,k)=>add(p,mul(v,k))
const lerp=(a,b,t)=>move(a,diff(b,a),t)
const dir=a=>[cos(a),0,sin(a)]
const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u]
const unit=v=>mul(v,1/(Math.hypot(...v)||1))
function tint(a,b,t){
  let c=0
  for(const shift of [0,8,16]){
    const u=a>>shift&255,v=b>>shift&255
    c|=Math.round(u+(v-u)*min(1,max(0,t)))<<shift
  }
  return c
}
const palette={
  pine:{bark:[0x361f21,0x613830,0x935433,0xc7824c],leaf:[0x102e32,0x15473c,0x226448,0x408649,0x76ab4b,0xb6d668]},
  frost:{bark:[0x211f2d,0x443945,0x6c5b59,0x98786a],leaf:[0x0d2639,0x103b4b,0x185162,0x2d7282,0x599ba1,0x93ced0]},
  scrub:{bark:[0x322125,0x59372c,0x845638,0xb78851],leaf:[0x223225,0x354b23,0x527323,0x82a62e,0xb7cb44,0xe8de6d]},
  moor:{bark:[0x27202e,0x49303c,0x714545,0xab715b],leaf:[0x281c3b,0x432a56,0x65366f,0x914783,0xc56f99,0xf2acc0]},
  clay:{bark:[0x291a22,0x4a2828,0x733c32,0xa35b3b],leaf:[0x541a27,0x88232a,0xbc3021,0xe44f1c,0xff8c23,0xffcc50]}
}
const snow=[0x6687ad,0x96bbd9,0xc1dded,0xe7f6ff,0xfffeff]
export function plant(tree,district,{ground,triangle},distant=false){
  const {biome:id,x=0,z=0,radius:r,height_target:h}=tree
  const {bark,leaf}=palette[id],frost=id==='frost',moor=id==='moor',clay=id==='clay'
  const conifer=frost||id==='pine',y=ground(x,z)??tree.ground_Y??0
  let seed=(Math.imul(73471,Math.round(x*2))^Math.imul(8837,Math.round(z*2))^id.charCodeAt(1)*941)>>>0
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const range=(a,b)=>a+rand()*(b-a)
  const pick=a=>a[Math.floor(rand()*a.length)]
  const sketches=[],P=(u,v,w)=>[u*r,v*h,w*r]
  const tri=(a,b,c,col)=>sketches.push([a,b,c,col])
  const quad=(a,b,c,d,col,lit=col)=>{tri(a,b,c,col);tri(c,d,a,lit)}
  function tone(colors,k){
    const f=min(colors.length-1,max(0,k)),i=Math.floor(f)
    return tint(colors[i],colors[min(i+1,colors.length-1)],f-i)
  }

  // Cut tapered fissures directly into the lower stem faces. All vertices
  // stay inside the old triangle, preserving the surveyed collision profile.
  function fissure(a,b,c,base,i,j){
    const start=lerp(lerp(a,b,.31),c,.035)
    const shoulder=lerp(lerp(a,b,.72),c,.18)
    const tip=lerp(lerp(a,b,.57),c,.54+.21*sin(i*3+j))
    const seam=lerp(start,shoulder,.53)
    const lichen=frost?0x91aaa8:moor?0x95627f:clay?0xcc783d:0x899347
    const edge=(i+j)%4===0?tint(lichen,bark[2],.32):bark[3]
    tri(a,b,start,base)
    tri(b,shoulder,start,base)
    tri(b,c,shoulder,base)
    tri(c,tip,shoulder,base)
    tri(c,a,tip,base)
    tri(a,start,tip,base)
    tri(start,seam,tip,bark[0])
    tri(seam,shoulder,tip,edge)
  }

  // Sweep fluted bark ribs through each elbow. Transport the local frame
  // between joints so a branch can curl back without twisting inside out.
  function wood(path,widths,n=5,root=false){
    let side,prev
    const phase=range(0,tau),ribs=Array.from({length:n},()=>range(.83,1.12))
    // Sample every rib before simplifying so the seeded crown never moves.
    if(distant){
      if(widths[0]<.02||root&&widths[0]<.04)return
      n=min(n,root||n<=4?3:5)
    }
    for(let j=0;j<path.length;j++){
      const p=path[j],t=unit(diff(path[min(path.length-1,j+1)],path[max(0,j-1)]))
      side=unit(cross(t,side?cross(side,t):abs(t[1])>.92?[0,0,1]:up))
      const normal=cross(t,side),ring=[]
      for(let i=0;i<n;i++){
        const a=phase+i*tau/n+j*.105
        const offset=add(mul(side,cos(a)),mul(normal,sin(a)))
        if(root)offset[1]*=1.28
        ring.push(move(p,offset,widths[j]*r*ribs[i]))
      }
      if(prev)for(let i=0;i<n;i++){
        const k=(i+1)%n
        const shade=.48+(ribs[i]-.83)*4.2+(i%2)*.47+(root?.18:.04)*j
        const base=tone(bark,shade-(root?.31:0)),rim=tone(bark,shade+.23)
        if(!distant&&n>=11&&j<=3){
          fissure(prev[i],prev[k],ring[k],base,i,j)
          tri(ring[k],ring[i],prev[i],rim)
        }else quad(prev[i],prev[k],ring[k],ring[i],base,rim)
      }
      prev=ring
    }
    const end=path.at(-1)
    if(widths.at(-1)>.013)for(let i=0;i<n;i++)tri(prev[i],prev[(i+1)%n],end,bark[2])
  }
  function limb(points,n=6){
    const path=points.map(v=>P(...v))
    wood(path,points.map(v=>v[3]),n)
    return path.at(-1)
  }
  // A crease, two unequal shoulders and a bent tip leave a distinct leaf
  // silhouette at the edge of a spray.
  function blade(base,end,side,width,col,crease=.34){
    const mid=lerp(base,end,.51),rib=move(mid,up,width*crease)
    const a=move(mid,side,width),b=move(lerp(base,end,.61),side,-width*.82)
    if(distant){
      // Keep the tip and both shoulders without the interior crease.
      tri(a,end,b,col)
      return
    }
    const dark=tint(col,leaf[0],.21)
    tri(base,a,rib,col);tri(a,end,rib,col)
    tri(base,rib,b,dark);tri(b,rib,end,dark)
  }
  function jewel(p,w,length,c,d=c){
    if(distant)return
    const top=move(p,up,w*.7),end=move(p,up,-length)
    for(let i=0;i<4;i++){
      const a=move(p,dir(i*PI/2),w),b=move(p,dir((i+1)*PI/2),w)
      tri(b,a,top,i%2?c:d);tri(a,b,end,i%2?d:c)
    }
  }
  function roots(){
    const base=conifer?.116:moor?.167:.155
    for(let i=0;i<8;i++){
      const a=i*tau/8+range(-.22,.22),l=range(.31,.55),hook=range(-.35,.35)
      const start=move([0,base*r*1.46,0],dir(a),base*r*.33)
      const heel=move([0,.072*r,0],dir(a),base*r*1.11)
      const knee=move([0,.022*r,0],dir(a+hook),l*.69*r)
      const tip=move([0,-.018*r,0],dir(a+hook*.67),l*r)
      wood([start,heel,knee,tip],[base*.52,base*.46,.034,.008],6,true)
      const fork=move(knee,dir(a+1.2),r*.09);fork[1]=.006*r
      wood([lerp(heel,knee,.56),fork,move(move(fork,dir(a+1),r*.083),up,-r*.02)],[.031,.02,.003],4,true)
      if(i%2===0)continue
      for(let j=0;j<3;j++){
        const point=move([0,.004*r,0],dir(a+.42+j*.12),r*range(.22,.42))
        for(let k=0;k<6;k++){
          const f=dir(a+k*2.4)
          const end=move(move(point,f,r*range(.034,.09)),up,r*range(.052,.143))
          blade(point,end,cross(f,up),r*.019,frost?pick(snow):pick([0x51612b,0x7b902e,0xb6a841,0x84923a]))
        }
      }
    }
  }
  // Each evergreen limb carries a fan of swept, forked needle sprays.
  // Their cross sections sag at the margins and curl up at the growing tip.
  function spray(base,axis,length,width,shade,loaded){
    const side=unit(cross(axis,up))
    const center=move(lerp(base,move(base,axis,length),.56),up,-length*(frost?.092:.042))
    const tip=move(move(base,axis,length),up,length*(frost?.014:.13))
    const rim=[],crest=[]
    for(let i=0;i<4;i++){
      const t=[0,.31,.68,.92][i],size=[.16,.86,1,.42][i]*width
      const p=move(lerp(base,tip,t),up,-length*sin(t*PI)*(frost?.12:.088))
      const left=move(move(p,side,-size*range(.8,1.15)),up,-size*.38)
      const right=move(move(p,side,size*range(.8,1.15)),up,-size*.44)
      const spine=move(p,up,size*.62)
      rim.push([left,spine,right])
      if(loaded)crest.push([move(left,up,size*.34),move(spine,up,size*.47),move(right,up,size*.32)])
    }
    const under=move(center,up,-width*.74)
    if(distant){
      // Collapse each spray to its widest cross section and original tip.
      const [left,spine,right]=(loaded?crest:rim)[2]
      const light=loaded?snow[3]:tone(leaf,shade+1.05)
      const mid=loaded?snow[2]:tone(leaf,shade+.48)
      const dark=tone(leaf,shade-.85)
      tri(base,left,spine,light);tri(base,spine,right,mid)
      tri(left,tip,spine,light);tri(spine,tip,right,mid)
      tri(base,under,left,dark);tri(base,right,under,dark)
      tri(left,under,tip,dark);tri(tip,under,right,dark)
      if(loaded)for(let i=0;i<3;i++)rand() // snow tint samples
    }else for(let i=0;i<3;i++){
      const [l,p,q]=rim[i],[L,P,Q]=rim[i+1]
      const toneA=shade+.31*i
      for(const [a,b] of [[l,L],[Q,q]])tri(a,b,under,tone(leaf,shade-1))
      if(loaded){
        const [a,b,c]=crest[i],[A,B,C]=crest[i+1]
        quad(a,A,B,b,tone(snow,2+i*.49),snow[3])
        quad(b,B,C,c,snow[2],tone(snow,1.8+rand()))
        quad(l,L,A,a,snow[1],snow[2]);quad(c,C,Q,q,snow[1],snow[0])
        if(i===2){
          tri(a,b,c,snow[2])
          quad(A,B,P,L,snow[2]);quad(B,C,Q,P,snow[1])
        }
      }else{
        quad(l,L,P,p,tone(leaf,toneA+.53),tone(leaf,toneA))
        quad(p,P,Q,q,tone(leaf,toneA-.25),tone(leaf,toneA+.11))
      }
    }
    const [left,ridge,right]=rim[3]
    if(!distant){
      tri(left,tip,ridge,tone(leaf,shade+1.25));tri(ridge,tip,right,tone(leaf,shade+.82))
      tri(left,under,tip,tone(leaf,shade));tri(tip,under,right,tone(leaf,shade-.21))
    }
    for(const s of [-1,1])for(let i=1;i<=2;i++){
      const p=rim[i][s<0?0:2]
      const end=move(move(move(p,axis,length*range(.21,.39)),side,s*width*range(.29,.75)),up,width*range(-.61,.14))
      blade(lerp(p,rim[i][1],.35),end,side,width*.36,tone(leaf,shade+range(-.1,.91)))
    }
    if(loaded&&rand()<.18)jewel(left,.012*r,r*range(.058,.149),0xd6f1ff,0x83b3d2)
  }
  function evergreen(){
    const stem=frost?[[0,-.026,0,.162],[-.015,.085,.012,.106],[.022,.247,0,.081],[.058,.4,-.01,.062],[.04,.65,.01,.043],[-.025,.81,.02,.024],[-.06,.965,0,.007]]:
      [[0,-.026,0,.17],[.016,.075,0,.113],[-.026,.23,-.023,.082],[-.046,.386,0,.07],[.005,.59,.03,.05],[.074,.766,.012,.031],[.054,.941,0,.009]]
    limb(stem,11)
    function axisAt(v){
      const i=stem.findIndex(p=>p[1]>=v),lo=stem[i-1],hi=stem[i]
      return lerp(P(...lo),P(...hi),(v-lo[1])/(hi[1]-lo[1]))
    }
    const count=frost?33:35
    for(let j=0;j<count;j++){
      const f=j/(count-1),v=(frost?.24:.31)+f*(frost?.694:.619)
      const origin=axisAt(v),a=j*2.39996+range(-.19,.19),out=dir(a)
      const span=r*(.93-.71*f**1.31)*range(.86,1.11)
      const swoop=span*(frost?-.24:-.11),curl=span*(.12+.61*f**3)
      const middle=move(move(origin,dir(a+.085),span*.42),up,swoop*.78+curl*.25)
      const elbow=move(move(origin,dir(a-.035),span*.73),up,swoop+curl*.55)
      const end=move(move(origin,out,span*.92),up,swoop+curl)
      const w=.025-.018*f
      wood([origin,middle,elbow,end],[w,w*.71,w*.38,.0028],4)
      const shade=(frost?.91:1.12)+f*2.29+range(-.32,.36)+.42*cos(a-.7)
      const fans=f>.77?2:3
      for(let k=0;k<fans;k++)for(const s of [-1,1]){
        const t=(k+range(.3,.76))/fans
        const base=t<.52?lerp(origin,middle,t/.52):lerp(middle,elbow,(t-.52)/.48)
        const direction=move(dir(a+s*(1.04-.53*t)),up,(frost?-.15:.08)+.53*f**2+range(-.15,.14))
        spray(base,direction,span*(.55-.14*t),span*(.163-.045*t),shade+t*.63,frost&&rand()<.9)
      }
      spray(lerp(middle,elbow,.33),move(out,up,.15+f*.6),span*.57,span*.168,shade+.5,frost)
      if(j<13&&j%3===0)for(let i=0;i<3;i++){
        const p=move(lerp(middle,elbow,.38+i*.22),dir(a+i*1.8),.031*r)
        jewel(p,.024*r,.076*r,0xa66731,0x683c29)
      }
    }
    // A split rising leader, with short shoots beneath the spear.
    for(let i=0;i<9;i++){
      const v=.837+i*.011
      spray(axisAt(v),move(mul(dir(2.4*i),.52),up,1.12),r*(.29-.009*i),r*.074,3.72,frost)
    }
  }
  // Hand-drawn scaffolds. Crown marks specify the endpoint, lateral spread,
  // vertical reach and the local color shift of each fan.
  const sketch={
    scrub:[
      [[0,-.025,0,.217],[-.04,.1,-.013,.153],[.035,.237,.009,.129],[.01,.335,-.03,.113],[-.115,.47,.012,.084],[-.065,.596,.08,.066],[-.157,.745,.046,.037],[-.094,.846,.008,.016]],
      [[.014,.285,0,.095],[.215,.398,.025,.079],[.344,.45,.006,.062],[.368,.61,-.071,.044],[.49,.732,-.075,.016]],
      [[-.042,.374,-.009,.082],[-.216,.407,.02,.068],[-.442,.483,.083,.052],[-.553,.61,.163,.034],[-.635,.66,.241,.015]],
      [[-.441,.48,.078,.044],[-.611,.506,-.095,.031],[-.635,.601,-.23,.016]],
      [[.331,.443,.006,.045],[.512,.489,.148,.035],[.684,.59,.24,.018]],
      [[-.086,.547,.063,.046],[.032,.61,.262,.036],[.098,.694,.5,.016]],
      [[-.092,.585,.035,.038],[-.243,.664,-.213,.029],[-.34,.766,-.38,.016]],
      [[.202,.392,.021,.058],[.242,.51,-.31,.035],[.398,.63,-.504,.014]],
      [[-.177,.398,.01,.046],[-.251,.453,.258,.035],[-.331,.586,.531,.016]]
    ],
    clay:[
      [[0,-.025,0,.166],[.02,.073,.015,.112],[-.062,.203,.027,.08],[.043,.348,.014,.068],[.119,.526,-.057,.052],[.079,.68,-.055,.038],[.178,.83,-.038,.024],[.131,.91,.013,.009]],
      [[.041,.35,.018,.052],[-.154,.446,-.019,.047],[-.305,.601,.018,.033],[-.469,.677,.033,.025],[-.501,.774,.038,.01]],
      [[-.152,.446,-.018,.037],[-.34,.483,.188,.029],[-.532,.514,.238,.022],[-.701,.603,.266,.009]],
      [[-.291,.594,.029,.022],[-.351,.678,-.221,.018],[-.294,.773,-.368,.009]],
      [[.094,.473,-.03,.047],[.299,.545,.012,.035],[.381,.682,.129,.028],[.607,.78,.129,.009]],
      [[.29,.54,.006,.032],[.471,.574,-.186,.027],[.626,.653,-.318,.01]],
      [[.037,.339,.014,.042],[.201,.406,.234,.033],[.447,.469,.327,.021],[.635,.557,.391,.01]],
      [[.091,.605,-.047,.029],[-.031,.708,.179,.025],[-.092,.777,.369,.01]],
      [[.007,.327,.015,.028],[-.066,.45,-.258,.019],[.03,.594,-.48,.009]]
    ],
    moor:[
      [[0,-.032,0,.212],[-.062,.089,-.008,.156],[-.189,.182,.037,.128],[-.224,.307,.031,.105],[-.205,.378,-.018,.096],[-.04,.5,-.038,.078],[.218,.579,.019,.059],[.387,.682,.012,.037],[.696,.746,.032,.014]],
      [[-.214,.355,-.011,.079],[-.338,.5,-.021,.061],[-.281,.645,.032,.051],[-.114,.739,.057,.036],[.04,.849,.012,.018]],
      [[-.333,.507,-.026,.048],[-.473,.527,.101,.036],[-.621,.66,.159,.014]],
      [[-.22,.32,.027,.066],[.007,.377,.104,.052],[.218,.408,.21,.039],[.445,.502,.342,.026],[.71,.516,.353,.014]],
      [[-.039,.505,-.034,.04],[.024,.58,-.288,.028],[.258,.702,-.448,.013]],
      [[-.272,.649,.036,.033],[-.264,.725,-.218,.024],[-.178,.79,-.416,.012]],
      [[.217,.581,.014,.038],[.298,.667,.265,.03],[.452,.709,.438,.012]],
      [[-.224,.343,.015,.052],[-.292,.43,.241,.038],[-.254,.593,.427,.014]],
      [[-.107,.748,.048,.026],[.094,.806,.192,.019],[.298,.88,.249,.008]]
    ]
  }
  function pendant(p,length,shade){
    let prev=p
    for(let i=1;i<=6;i++){
      const q=add(p,[length*(i*.031+.037*sin(i)), -length*i/6, length*.048*sin(i*.8)])
      const side=dir(i*2.4)
      const tip=move(move(q,side,length*.086),up,-length*.08)
      blade(prev,tip,cross(side,up),length*(.068-i*.006),tone(leaf,shade+i*.31))
      blade(prev,q,side,length*.035,tone(leaf,shade-.5))
      prev=q
    }
  }
  function tuft(p,a,size,depth,shade){
    const ring=[],cap=[],n=8
    const bottom=move(p,up,-depth*.39)
    const peak=move(move(p,up,depth*.91),dir(moor?0:a),size*(moor?.61:.23))
    for(let i=0;i<n;i++){
      const out=dir(a+tau*i/n)
      const edge=move(move(p,out,size*range(.72,1.13)),up,depth*range(-.23,.24))
      const shoulder=move(move(lerp(p,peak,.57),out,size*range(.37,.79)),up,depth*range(-.14,.18))
      ring.push(edge);cap.push(shoulder)
    }
    for(let i=0;i<n;i++){
      const k=(i+1)%n,b=ring[i],c=ring[k],q=cap[i],s=cap[k]
      const hue=shade+range(-.34,.48)
      tri(b,c,bottom,tone(leaf,hue-1.44))
      if(distant)tri(b,peak,c,tone(leaf,hue+.24))
      else{
        quad(b,q,s,c,tone(leaf,hue+.14),tone(leaf,hue-.55))
        tri(q,peak,s,tone(leaf,hue+.92))
      }
      const out=dir(a+tau*i/n),side=cross(out,up)
      const start=lerp(b,q,.49)
      for(let j=-1;j<=1;j++){
        const turn=move(out,side,.66*j)
        const end=move(move(b,turn,size*range(.18,.44)),up,-depth*range(.08,.46))
        if(moor)end[0]+=.27*size
        blade(start,end,side,size*(clay?.12:.16),tone(leaf,hue+range(-.35,.71)))
      }
      if(i%2===0){
        const bud=move(move(q,out,size*.35),up,depth*.4)
        blade(lerp(peak,q,.62),bud,side,size*.16,tone(leaf,hue+1.19))
        blade(lerp(peak,q,.62),move(bud,side,size*.33),side,size*.099,tone(leaf,hue+.86))
      }
      if(moor&&i%3===0&&rand()<.63)pendant(b,r*range(.15,.49),shade-1.2)
      if(!moor&&!clay&&rand()<.085)jewel(b,r*.014,r*.033,0xd5972f,0x875125)
    }
  }
  function broadleaf(){
    for(const [j,points] of sketch[id].entries()){
      const tip=limb(points,j===0?12:j<4?8:6)
      const base=P(...points.at(-2)),phase=range(0,tau)
      const height=tip[1]/h,width=(j===0?.41:.34)*r*range(.91,1.11)
      const shade=1.72+(height-.49)*4.1+range(-.29,.31)
      const count=clay?7:8
      for(let k=0;k<count;k++){
        const a=phase+k*2.39996,reach=k===0?.08:range(.44,.84)
        const outer=move(tip,dir(a),width*reach)
        outer[1]+=width*(k===0?.39:range(-.18,.23))
        if(moor)outer[0]+=width*.22
        const joint=lerp(base,tip,range(.33,.92))
        const elbow=move(lerp(joint,outer,.61),up,-.087*width)
        wood([joint,elbow,outer],[.014,.009,.003],4)
        const bud=move(move(elbow,dir(a+.73),.27*width),up,.23*width)
        wood([elbow,bud],[.006,.001],3)
        const size=width*range(.41,.64)*(clay?.9:1)
        const depth=size*(clay?.71:moor?.73:1.1)
        tuft(outer,a,size,depth,shade+range(-.43,.51)+(k===0?.78:.49*cos(a-.7)))
      }
    }
  }

  roots()
  if(conifer)evergreen()
  else broadleaf()
  // Fit each finished silhouette once, preserving all shared edges.
  let radius=0,height=0
  for(const [a,b,c] of sketches)for(const p of [a,b,c]){
    radius=max(radius,Math.hypot(p[0],p[2]));height=max(height,p[1])
  }
  const scale=r/radius,rise=h/height
  const toWorld=([u,v,w])=>[x+u*scale,y+v*rise,z+w*scale]
  for(const [a,b,c,col] of sketches)triangle(toWorld(a),toWorld(b),toWorld(c),col)
}
