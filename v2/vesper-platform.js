import * as T from 'three'
import {elevation} from './passes.js'
import {vesperLift} from './vesper-ground.js'
import {PENTAGON,PRISON_CENTER} from './prison-site.js'

// Batch the entire sanctuary into a single static draw. Local coordinates
// keep the fine joints and engraved lines stable this far north.
export function makeVesperPlatform(group){
  const origin=PRISON_CENTER, positions=[], colors=[], ink=new T.Color()
  const surface=(x,z)=>elevation(origin.x+x,origin.z+z)+vesperLift(origin.x+x,origin.z+z)+.035
  const point=(x,z,dy=0)=>[x,surface(x,z)+dy,z]
  const pt=(r,a,dy=0)=>point(r*Math.cos(a),r*Math.sin(a),dy)
  // Split long inlay edges so the compass follows the sloping valley floor.
  let engraving=false
  function tri(a,b,c,color){
    if(engraving){
      const length=(p,q)=>(p[0]-q[0])**2+(p[2]-q[2])**2
      const ab=length(a,b),bc=length(b,c),ca=length(c,a)
      if(Math.max(ab,bc,ca)>.86){
        if(bc>ab&&bc>=ca)[a,b,c]=[b,c,a]
        else if(ca>ab&&ca>bc)[a,b,c]=[c,a,b]
        const offset=p=>p[1]-surface(p[0],p[2])
        const m=point((a[0]+b[0])/2,(a[2]+b[2])/2,(offset(a)+offset(b))/2)
        tri(a,m,c,color)
        tri(m,b,c,color)
        return
      }
    }
    positions.push(...a,...b,...c)
    ink.setHex(color)
    for(let i=0;i<3;i++)colors.push(ink.r,ink.g,ink.b)
  }
  function quad(a,b,c,d,color){tri(a,b,c,color);tri(a,c,d,color)}

  function stone() {
    const tau = 2 * Math.PI;
    const field = [0x776f70,0x908782,0x767986,0x9a8f87,0x81797a,0x898388];
    const border = [0xaba3a3,0xa0999e,0xb2aaab,0xa9a3a8,0xaaa0a2];
    const courses = [.82,1.78,2.83,3.92,5.04,5.52,6.65,7.77,8.86,9.48,10.62,11.76,12.82,13.5];
    const center = pt(0,0,-.029);
    for (let i=0; i<160; i++) {
      const a=tau*i/160, b=tau*(i+1)/160;
      tri(center,pt(.82,a,-.029),pt(.82,b,-.029),0x47444f);
      for(let j=1;j<courses.length;j++){
        const lo=courses[j-1],hi=courses[j]
        quad(pt(lo,a,-.029),pt(lo,b,-.029),pt(hi,b,-.029),pt(hi,a,-.029),0x47444f)
      }
      tri(pt(0,0),pt(.81,a),pt(.81,b),0x827d88);
    }
    let seed=1743;
    const wear=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
    for (let row=1; row<courses.length; row++) {
      const inner=courses[row-1], outer=courses[row];
      const trim=row===5 || row===9 || row===13;
      const palette=trim ? border : field;
      const count=Math.max(8,Math.round(tau*(outer+inner)*.5/(trim?1.44:1.84)));
      const step=tau/count, offset=step*wear();
      const pieces=Math.max(2,Math.ceil(64/count));
      for (let i=0; i<count; i++) {
        const tone=palette[Math.floor(wear()*palette.length)];
        const y=-.006*wear(), cut=.026+.022*wear();
        const start=offset+i*step;
        const edge=trim?0xc4babb:0x96939e;
        const shade=trim?0x756e78:0x575560;
        function section(t) {
          const angle=start+t*step;
          const inset=t===0?1:t===1?-1:0;
          return [
            pt(inner+.007,angle+inset*.008/inner,-.027),
            pt(inner+cut,angle+inset*cut/inner,y),
            pt(outer-cut,angle+inset*cut/outer,y),
            pt(outer-.007,angle+inset*.008/outer,-.027)
          ];
        }
        let s=section(0);
        quad(...s,shade);
        for (let j=1;j<=pieces;j++) {
          const n=section(j/pieces);
          quad(s[0],s[1],n[1],n[0],shade);
          quad(s[1],s[2],n[2],n[1],tone);
          quad(s[2],s[3],n[3],n[2],edge);
          s=n;
        }
        quad(...s,edge);
        // Flaked edges and branching hairline fractures on exposed flagstones.
        if(row>2 && !trim && wear()<.39){
          const a=start+.36*step, R=outer-cut
          const chip=(x,z)=>pt(R-z,a+x/R,y+.006)
          tri(chip(-.16,0),chip(.13,0),chip(.05,.108),0x615c5e)
          tri(chip(-.16,0),chip(.05,.108),chip(-.055,.094),0xb3a49a)
          if(wear()<.64){
            const k=.23+wear()*.21
            quad(chip(.036,.07),chip(.077,.07),chip(-.08,k),chip(-.11,k),0x544e56)
            tri(chip(-.11,k),chip(-.076,k-.03),chip(.07,k+.23),0x544e56)
            tri(chip(-.105,k),chip(-.085,k-.044),chip(-.29,k+.03),0x605a5d)
          }
        }
      }
    }
  }

  function stairs(){
    const lift=r=>{const u=(15.5-r)/2;return .72*u*u*(3-2*u)}
    const stone=[0x99938d,0x89878a,0xa09a91,0x908e91,0x928b85]
    const axes=PENTAGON.map(p=>Math.atan2(p.z-PRISON_CENTER.z,p.x-PRISON_CENTER.x)).sort((a,b)=>a-b)
    function block(r,R,a,b,i,flight){
      const h=lift(r)+.012, p=(s,t,d=0)=>pt(s,t,h-lift(s)+d)
      const A=p(r,a),B=p(r,b),C=p(R,b),D=p(R,a)
      const E=p(R+.014,b,-.033),F=p(R+.014,a,-.033)
      quad(A,B,C,D,flight?0xaaa198:stone[i%5])
      quad(D,C,E,F,flight?0xd0bda5:0xbcb2a5)
      quad(F,E,pt(R+.014,b,-.065),pt(R+.014,a,-.065),0x56545a)
      for(const t of [a,b])quad(p(r,t),p(R,t),pt(R,t,-.065),pt(r,t,-.065),0x504d52)
    }
    for(let k=0;k<5;k++){
      const axis=axes[k], start=axis+.144,end=(axes[k+1]??axes[0]+2*Math.PI)-.144
      for(let j=0;j<4;j++){
        const r=13.5+j*.5
        const n=11+j%2
        for(let i=0;i<n;i++){
          const w=(end-start)/n,a=start+i*w
          block(r,r+.486,a+.00075,a+w-.00075,i*7+j*3+k,false)
        }
        for(let i=0;i<3;i++){
          const a=axis-.105+i*.07
          block(r,r+.486,a+.00055,a+.06945,i,true)
        }
      }
      for(const side of [-1,1]){
        const a=axis+side*.1245
        const cheek=(r,w,d=0)=>pt(r,a+w,.15+d)
        for(let j=0;j<4;j++){
          const r=13.5+j*.5,R=r+.5
          quad(cheek(r,-.0195),cheek(r,.0195),cheek(R,.0195),cheek(R,-.0195),0x888389)
          for(const w of [-.0195,.0195]){
            quad(cheek(r,w),cheek(R,w),pt(R,a+w,-.06),pt(r,a+w,-.06),0x605e65)
          }
        }
        for(const r of [13.5,15.5])quad(cheek(r,-.0195),cheek(r,.0195),pt(r,a+.0195,-.06),pt(r,a-.0195,-.06),0x565359)
        for(const [s,d,c] of [[1,.02,0xf4b34a],[.62,.034,0x305877]]){
          const l=cheek(14.5,-.015*s,d),h=cheek(14.5,.015*s,d)
          tri(l,cheek(14.5-.4*s,0,d),h,c)
          tri(l,h,cheek(14.5+.4*s,0,d),s===1?0xca812c:0x497894)
        }
      }
    }
  }
  function ring(){
    const tau=Math.PI*2
    const seats=PENTAGON.map(p=>{
      const x=p.x-PRISON_CENTER.x,z=p.z-PRISON_CENTER.z
      return {a:Math.atan2(z,x),r:Math.hypot(x,z)}
    })
    const rows=[15.5,16,16.87,17.78,18.7,19.62,20.55,21.4,22]
    const slate=[0x766f69,0x90867b,0x79767a,0x888483,0x94897c,0x69696b]
    const rim=[0xa29a90,0x938d87,0x99958f,0x9e958b,0x928f8e,0x958e84]
    let seed=172
    function pick(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
    for(let j=0;j<rows.length-1;j++){
      const lo=rows[j]+.023,hi=rows[j+1]-.023,r=(lo+hi)/2
      const edge=j===0||j===7
      const count=Math.round(tau*r/(edge?1.22:1.52)),step=tau/count
      // Leave a circular opening at each seat. Include the inward sag of the chord.
      const gaps=seats.map(s=>{
        const t=Math.min(hi,Math.max(lo-.025,Math.sqrt(Math.max(0,s.r*s.r-3.48**2))))
        return {a:s.a,w:Math.acos(Math.min(1,(t*t+s.r*s.r-3.48**2)/(2*t*s.r)))}
      })
      for(let i=0;i<count;i++){
        const mid=(i+.5*(j%2))*step
        let a=mid-step/2+.023/r,b=mid+step/2-.023/r,path=false
        for(const g of gaps){
          const d=g.a+tau*Math.round((mid-g.a)/tau)
          if(Math.abs(mid-d)*r<1.05)path=true
          if(!g.w)continue
          if(mid<d)b=Math.min(b,d-g.w)
          else a=Math.max(a,d+g.w)
        }
        if((b-a)*r<.17)continue
        const palette=edge||path?rim:slate
        const color=palette[Math.floor(pick()*palette.length)]
        const y=-pick()*.009
        const p=pt(lo,a,y),q=pt(hi,a,y),u=pt(hi,b,y),v=pt(lo,b,y)
        quad(p,q,u,v,color)
        quad(q,pt(hi,a,-.034),pt(hi,b,-.034),u,0x514f4c)
        quad(p,pt(lo,a,-.034),pt(hi,a,-.034),q,0x555252)
        if(edge||path)quad(p,pt(lo+.045,a,y),pt(lo+.045,b,y),v,0xb4aa9c)
        if(!edge&&!path&&pick()<.32){
          const width=(b-a)*(.35+.45*pick())
          tri(pt(hi,a,.006),pt(hi,a+width,.006),pt(hi-.16,a+width*.48,.006),0x656735)
          tri(pt(lo,a,.006),pt(lo+.28,a,.006),pt(lo+.08,a+.12/r,.006),0x79783c)
          const m=a+(b-a)*(.2+.6*pick())
          for(let n=0;n<4;n++){
            const k=m+(pick()-.5)*.31/r
            tri(pt(hi-.028,k-.05/r,.006),pt(hi+.046,k+.05/r,.006),
                pt(hi-.04-pick()*.17,k+(pick()-.5)*.31/r,.012+pick()*.037),
                n%2?0x747e41:0x606e39)
          }
        }
      }
    }
  }
  function plinth(){
    const caps=[0x918e91,0x88878c,0x999395,0x85848a,0x948e8d]
    const walls=[0x585965,0x666571,0x61616b,0x535766,0x656370]
    for(const mage of PENTAGON){
      const x=mage.x-PRISON_CENTER.x,z=mage.z-PRISON_CENTER.z
      const yaw=Math.atan2(-z,-x), step=Math.PI/12
      const polar=(a,r,h=0)=>point(x+r*Math.cos(yaw+a),z+r*Math.sin(yaw+a),h)
      for(let i=-12;i<12;i++){
        const a=i*step,b=a+step,k=(i+12)%5
        const band=(r,h,s,j,color,l=a,u=b)=>
          quad(polar(l,r,h),polar(u,r,h),polar(u,s,j),polar(l,s,j),color)
        tri(point(x,z),polar(a,1.68),polar(b,1.68),0x646779)
        band(1.68,0,1.74,.009,0xeab75b)
        band(1.74,.009,2.1,-.022,0x484856)
        band(1.745,.01,2.06,.008,caps[k],a+.005,b-.005)
        band(2.06,.008,2.1,-.022,0xb2a69a,a+.005,b-.005)
        if(i%3===1||i%3===-2)band(1.81,.019,2,.019,0xe2ac57,a+.105,b-.105)
        if(i>=-1&&i<1)continue
        // Separate the pale coping, indigo recess and battered foundation.
        band(2.1,-.022,2.18,.036,0xe9b460)
        band(2.18,.036,2.34,.124,caps[k])
        band(2.34,.124,2.4,.105,0xc3b6a4)
        band(2.4,.105,2.41,-.014,0x514959)
        band(2.41,-.014,2.5,.024,0x343a51)
        band(2.5,.024,3.12,.053,walls[k])
        band(3.12,.053,3.25,.099,0x837975)
        band(3.25,.099,3.43,-.04,0x554e51)
        band(2.18,.043,2.34,.131,0x534c4b,a,a+.012)
        band(2.5,.034,3.12,.066,0x34303b,a,a+.012)
        if((i+12)%4===1){
          const m=a+step/2
          const facet=(r,h,t)=>polar(m+t,r,h)
          for(const sign of [-1,1]){
            const t=sign*.14
            quad(facet(2.33,.15,t),facet(3.37,.12,t),facet(3.37,-.03,t),facet(2.33,-.025,t),0x454550)
            quad(facet(2.33,.15,t),facet(3.37,.12,t),facet(3.37,.16,0),facet(2.33,.19,0),sign>0?0x88818a:0x716e7b)
          }
          quad(facet(3.37,.12,-.14),facet(3.37,.12,.14),facet(3.37,-.04,.14),facet(3.37,-.04,-.14),0x534d54)
          // Use the actual buttress plane here, not the smooth terrain beneath it.
          function enamel(v,t,h){
            const upper=facet(2.33,.19,t),lower=facet(3.37,.16,t)
            return upper.map((u,k)=>u+(lower[k]-u)*v+(k===1?h:0))
          }
          for(const [size,h,color] of [[1,.025,0xffc763],[.65,.042,0x265693]]){
            const top=enamel(.5-.39*size,0,h),bottom=enamel(.5+.39*size,0,h)
            for(const sign of [-1,1])tri(top,enamel(.5,sign*.11*size,h),bottom,sign>0?color:size===1?0xbb7635:0x57b9da)
          }
        }
      }
      // Follow the ground beneath each tread while preserving a level nose.
      for(let i=0;i<5;i++){
        const r=2.08+i*.27,s=r+.27
        const p=(d,t,h)=>polar(t*step,d,h)
        const edge=t=>{
          const back=p(r,t,.028),front=p(s,t,.028),lip=[...front]
          lip[1]=back[1]
          return [back,lip,front]
        }
        const [a,b,c]=edge(-1),[d,e,f]=edge(1)
        quad(a,d,e,b,caps[i])
        const nose=(p,q)=>p.map((v,k)=>v*.84+q[k]*.16+(k===1?.008:0))
        quad(nose(b,a),nose(e,d),nose(e,e),nose(b,b),0xcebdac)
        quad(b,e,f,c,0x555667)
        tri(a,b,c,0x484953);tri(d,e,f,0x484953)
        for(const t of [-1,1]){
          const u=t*1.3
          quad(p(r,t,.12),p(s,t,.12),p(s,u,.12),p(r,u,.12),0x979293)
          for(const side of [t,u])quad(p(r,side,.12),p(s,side,.12),p(s,side,-.04),p(r,side,-.04),0x595967)
          if(i===4)quad(p(s,t,.12),p(s,u,.12),p(s,u,-.04),p(s,t,-.04),0x615f68)
        }
      }
    }
  }

  function gold(){
    const turn = Math.PI*2, brass=0xc58b42, sun=0xffcd71, bronze=0x84502d, slate=0x33485b;
    function band(r,w,h,color,n=96){
      for(let i=0;i<n;i++){
        const a=turn*i/n,b=turn*(i+1)/n;
        quad(pt(r,a,h),pt(r+w,a,h),pt(r+w,b,h),pt(r,b,h),color);
      }
    }
    // The dark cut beneath each lip keeps the brass readable on light stone.
    for(const r of [1.7,5.65,8.04,8.94,12.49]){
      const w=r===8.94?.18:.105;
      band(r-.055,w+.11,.009,bronze,r<2?32:96);
      band(r,w,.013,r===8.04?brass:sun,r<2?32:96);
    }
    band(8.15,.79,.01,slate);
    function jewel(a,r,back,tip,w,h,palette){
      const center=pt(r,a,h+.002), corners=[pt(r-back,a,h),pt(r,a-w/r,h),pt(r+tip,a,h),pt(r,a+w/r,h)];
      for(let j=0;j<4;j++)tri(center,corners[j],corners[(j+1)%4],palette[j]);
    }
    const rim=[brass,0xffdb88,sun,0xb47632], blue=[0x509cd2,0xa4edff,0x66cafa,0x3266a1];
    for(let i=0;i<16;i++){
      const a=i*turn/16;
      if(i%2===0){
        const tip=i%4===0?2.42:1.91;
        jewel(a,8.65,1.62,tip,.86,.017,[bronze,bronze,bronze,bronze]);
        jewel(a,8.65,1.48,tip-.14,.78,.021,rim);
        jewel(a,8.65,.99,tip*.58,.54,.025,[slate,slate,slate,slate]);
        jewel(a,8.65,.64,.82,.36,.03,blue);
      }
      jewel(a,12.54,.55,.79,.33,.017,rim);
      jewel(a,12.54,.29,.35,.18,.022,i%2?blue:[slate,slate,slate,slate]);
      const r=i%2?4.45:6.91;
      tri(pt(1.79,a-.175,.017),pt(r,a,.017),pt(1.79,a,.019),brass);
      tri(pt(1.79,a+.175,.017),pt(r,a,.017),pt(1.79,a,.019),bronze);
    }
    // Eight constellations of tiny lozenges and split chevrons.
    for(let i=0;i<64;i++){
      if(i%8===0)continue;
      const a=turn*i/64;
      if(i%2)jewel(a,8.54,.14,.14,.095,.016,rim);
      else for(const sign of [-1,1]){
        const b=a+sign*.026;
        quad(pt(8.29,a,.016),pt(8.41,a,.016),pt(8.77,b,.016),pt(8.65,b,.016),0xd4b77e);
      }
    }
    for(let i=0;i<8;i++)jewel(turn*i/8,.82,.81,.83,.29,.022,rim);
  }

  stone()
  stairs()
  ring()
  plinth()
  engraving=true
  gold()
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({
    vertexColors:true,side:T.DoubleSide,roughness:.79,metalness:.14
  }))
  mesh.position.set(origin.x,0,origin.z)
  mesh.name='Vesper • Sun compass and five ward platforms'
  mesh.receiveShadow=true
  group.add(mesh)
}

