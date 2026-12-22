// Riverbank willow. Both levels share the same bent scaffold, crown arches
// and pendant lengths so the silhouette stays put as the camera approaches.
const {sin,cos,min,max,PI}=Math
const tau=2*PI
const sub=(p,q)=>[p[0]-q[0],p[1]-q[1],p[2]-q[2]]
const shift=(p,d,k)=>[p[0]+d[0]*k,p[1]+d[1]*k,p[2]+d[2]*k]
const mix=(p,q,t)=>shift(p,sub(q,p),t)
const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u]
const unit=p=>{const d=Math.hypot(...p)||1;return p.map(v=>v/d)}
const radial=a=>[cos(a),0,sin(a)]
const up=[0,1,0]
const bark=[0x322526,0x4c362c,0x664836,0x805f40,0xa08252]
const moss=[0x444627,0x64652d,0x8a8a3d,0xb6a74d]
const leaves=[0x163c32,0x21523a,0x356a39,0x528742,0x75a741,0x9abd4c,0xc3d765,0xe1e990]
const branch=[
  // Trunk attachment, elbow, arch, lateral crown radius, curtain length.
  [1,[ .24,.414, .016],[ .58,.593, .16],.335,.386],
  [2,[-.32,.486, .167],[-.53,.686, .29],.346,.421],
  [2,[-.15,.506,-.178],[-.42,.635,-.418],.369,.385],
  [3,[ .369,.584,-.194],[ .55,.714,-.332],.336,.478],
  [3,[ .18,.638, .301],[ .227,.741, .538],.365,.407],
  [3,[ .052,.638,-.382],[ .069,.779,-.54],.336,.432],
  [4,[-.208,.726, .118],[-.236,.816, .307],.388,.458],
  [4,[ .236,.767,-.008],[ .312,.825, .021],.394,.433],
  [4,[-.078,.801,-.119],[-.086,.888,-.123],.369,.365]
]
export function willow(tree,district,{ground,triangle},detailed=false){
  const {x,z,radius:r,height_target:h}=tree
  const y=ground(x,z)??tree.ground_Y??0
  let seed=(Math.imul(Math.round(x*2),73856093)^Math.imul(Math.round(z*2),19349663)^0x3c3ef)>>>0
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const yaw=tree.yaw??random()*tau,ca=cos(yaw),sa=sin(yaw)
  const bend=.88+.23*random(),wind=.022+.019*random()
  function locate(u,v,w){
    return [x+r*(ca*u-sa*w),y+h*v,z+r*(sa*u+ca*w)]
  }
  // Fold the outermost tips back inside the survey footprint. The canopy
  // hangs beyond its branch ends, especially on the windward side.
  function fit(p){
    const u=p[0]-x,w=p[2]-z,d=u*u+w*w
    if(d<=r*r)return p
    const k=r/Math.sqrt(d)
    return [x+u*k,p[1],z+w*k]
  }
  const tri=(a,b,c,col)=>triangle(fit(a),fit(b),fit(c),col)
  const quad=(a,b,c,d,col,lit=col)=>{tri(a,b,c,col);tri(c,d,a,lit)}
  const green=n=>leaves[max(0,min(leaves.length-1,Math.round(n)))]
  const stem=[locate(0,-.037,0),locate(.016,.106,-.014),
    locate(-.058*bend,.296,.024),locate(.064*bend,.459,-.014),locate(.014,.646,-.039)]

  function wood(points,widths,n,twist){
    let last,side
    for(let j=0;j<points.length;j++){
      const p=points[j],t=unit(sub(points[min(j+1,points.length-1)],points[max(0,j-1)]))
      side=unit(cross(t,side?cross(side,t):Math.abs(t[1])>.91?[1,0,0]:up))
      const across=cross(t,side),ring=[]
      for(let i=0;i<n;i++){
        const a=tau*i/n+twist+j*.245,d=r*widths[j]*(i%2?.9:1.078)
        ring.push(shift(shift(p,side,d*cos(a)),across,d*sin(a)))
      }
      if(last)for(let i=0;i<n;i++){
        const k=(i+1)%n,shade=(i*7+2)%4
        quad(last[i],last[k],ring[k],ring[i],bark[shade],bark[shade+1])
      }
      last=ring
    }
  }

  wood(stem,[.191,.137,.106,.081,.045],detailed?13:5,yaw)
  // Root ridges settle against the sampled bank. Keep their ends near the
  // trunk elevation when a query hits a separate bridge or cliff surface.
  const bank=p=>{p[1]=max(y-.23*r,min(y+.095*r,ground(p[0],p[2])??y))-.035;return p}
  for(let i=0;i<7;i++){
    const a=yaw+i*tau/7+.24*random(),out=radial(a),s=radial(a+PI*.5)
    const base=locate(0,0,0),heel=shift(shift(base,out,.083*r),up,.25*r)
    const joint=shift(shift(base,out,.217*r),up,.068*r)
    const tip=bank(shift(base,radial(a+.285*random()),r*(.347+.154*random())))
    if(detailed){
      const knee=shift(mix(joint,tip,.64),s,.03*r)
      wood([heel,joint,knee,tip],[.087,.056,.032,.009],6,a)
      const toe=bank(shift(shift(knee,s,-.083*r),out,.099*r))
      wood([joint,shift(knee,s,-.052*r),toe],[.038,.021,.006],4,a)
      for(let k=0;k<7;k++){
        const d=radial(a+k*2.4),root=bank(shift(tip,s,.075*r*sin(k)))
        const head=shift(shift(root,d,r*.063),up,r*(.098+.043*cos(i+k)))
        const mid=shift(mix(root,head,.41),up,r*.022)
        const side=radial(a+k*2.4+PI*.5)
        quad(root,shift(mid,side,r*.013),head,shift(mid,side,-r*.019),moss[k%4],moss[(k+1)%4])
      }
    }else{
      const l=bank(shift(joint,s,.051*r)),q=bank(shift(joint,s,-.051*r))
      tri(l,heel,tip,bark[2]);tri(tip,heel,q,bark[1]);tri(q,heel,l,bark[0])
    }
  }
  // A drooping branchlet carries alternating lance-shaped leaves. The
  // distance mesh keeps a folded, tapering strand along the same arc.
  function tassel(start,a,length,width,tone,phase,small=false){
    const out=radial(a),side=radial(a+.5*PI)
    function spine(t){
      const q=shift(start,up,-length*t)
      const bow=.037*sin(t*PI)+wind*t*t
      return shift(shift(q,out,r*bow),side,r*.022*sin(t*5+phase)*t)
    }
    if(!detailed){
      const mid=shift(spine(.39),side,-width*.79),edge=shift(spine(.24),side,width*.48)
      tri(start,mid,edge,green(tone+.28))
      tri(mid,spine(1),edge,green(tone+1))
      return
    }
    let prev=start,edge=shift(start,side,width*.23)
    const n=small?6:9
    for(let k=1;k<=n;k++){
      const t=k/n,p=spine(t),w=width*(1-.62*t)
      const rim=shift(p,side,w*.22)
      quad(prev,p,rim,edge,green(tone-.53+t))
      const swing=radial(a+(k%2?1:-1)*(1.28+.65*sin(phase+k)))
      const end=shift(shift(p,swing,w*(1.28+.44*cos(phase+2*k))),up,-length*.062)
      const rib=shift(mix(prev,end,.49),swing,w*.36)
      const crease=shift(rib,cross(swing,up),w*.275)
      const shade=tone+t+sin(phase+k)*.65
      quad(prev,crease,end,shift(rib,swing,-w*.47),green(shade+.61),green(shade-.12))
      prev=p;edge=rim
    }
  }
  for(let j=0;j<branch.length;j++){
    const [joint,b,e,span,drop]=branch[j],fork=locate(...b),head=locate(...e)
    const phase=random()*tau,level=1.9+(e[1]-.59)*6.7+random()*.49
    const width=span*r,top=shift(head,up,h*(j===8?.112:.097))
    const shoulder=shift(mix(fork,head,.63),up,.014*h)
    if(detailed)wood([stem[joint],fork,shoulder,head],[.059,.042,.026,.012],6,phase)
    else wood([stem[joint],fork,head],[.058,.035,.01],3,phase)
    const count=detailed?10:5,fringe=[],ridge=[]
    for(let i=0;i<count;i++){
      const k=i*5/count,a=phase+k*tau/5
      const out=radial(a),s=radial(a+PI*.5)
      const wave=sin(phase+4*k),reach=width*(.83+.115*wave)
      const rim=shift(shift(head,out,reach),up,h*(-.026+.026*cos(k*5+phase)))
      const cap=shift(shift(head,out,reach*.686),up,h*(.052+.016*wave))
      fringe.push(rim);ridge.push(cap)
      const length=h*drop*(.76+.204*cos(k*3+phase))
      const shade=level+.6*wave
      tassel(rim,a,length,width*(detailed?.156:.205),shade,phase+k)
      if(detailed){
        const second=shift(shift(rim,s,width*.153),up,h*.022)
        tassel(second,a+.36,length*(.72+.15*wave),width*.126,shade+.73,phase-k,true)
        const vein=shift(mix(head,cap,.69),up,.015*h)
        wood([head,vein,rim],[.015,.011,.004],3,a)
        for(const sign of [-1,1]){
          const bud=shift(cap,s,width*.16*sign)
          const tip=shift(shift(rim,out,width*.164),up,-width*(.31+.145*sign*wave))
          const middle=shift(mix(bud,tip,.42),out,width*.15)
          const left=shift(middle,s,width*.136),right=shift(middle,s,-width*.121)
          tri(bud,left,middle,green(shade+1));tri(middle,right,bud,green(shade+.41))
          tri(left,tip,middle,green(shade+.23));tri(middle,tip,right,green(shade-.21))
        }
      }
    }
    const pit=shift(head,up,-h*.056)
    for(let i=0;i<count;i++){
      const k=(i+1)%count,p=fringe[i],q=fringe[k],shade=level+cos(phase+3*i)*.58
      tri(p,q,pit,green(shade-1.26))
      const a=ridge[i],b=ridge[k]
      quad(p,a,b,q,green(shade+.34),green(shade-.2))
      tri(a,top,b,green(shade+1.67))
      if(!detailed){
        const bottom=shift(mix(p,q,.55),up,-h*(.085+.076*sin(phase+i)**2))
        tri(p,q,bottom,green(shade-.1))
      }
    }
  }
}
