// Flint Ridge. Local Y is measured from each finished pad, positive Z faces south.
const basalt=[0x343342,0x464455,0x504955,0x625667,0x524b52]
const iron=0x302d37, copper=0xb36a40, brass=0xe6aa61, ember=0xff6a21
const wood=0x70432d, sides=[-1,1]
const roofY=x=>12-5*(x/12)**2
const posts=[-3.25,0,3.25]
const sacks=[[4.8,-1.35],[4.8,0],[4.8,1.35]]

export function siteTop(p,x,z){
  const [w,n,e,b]=p.bounds_XZ
  if(x<w||x>e||z<n||z>b)return -Infinity
  const u=x-(w+e)/2,v=z-(n+b)/2,a=Math.abs(u),t=p.thickness
  if(p.kind==='shed'){
    if(Math.abs(a-5.75)<=.25 && posts.some(k=>Math.abs(v-k)<=.25))return p.pad_Y+3.3
    for(const [sx,sz] of sacks){
      if(((u-sx)/.58)**2+((v-sz)/.62)**2<=1)return p.pad_Y+1.2
    }
    return -Infinity
  }
  const south=z>b-t&&Math.abs(x-p.opening_XZ[0])>p.face_cut_width/2
  const north=z<n+t&&Math.abs(x-p.exit_XZ[0])>p.clear_width/2
  if(x>w+t&&x<e-t&&!south&&!north)return -Infinity
  return p.kind==='room'?p.pad_Y+roofY(a):p.top_Y
}

export function buildSites(d,kit){
  for(const p of d.survey.construction.structures){
    const [w,n,e,b]=p.bounds_XZ,x=(w+e)/2,z=(n+b)/2
    const point=([u,h,v])=>[x+u,p.pad_Y+h,z+v]
    const box=(u,h,v,...rest)=>kit.box(...point([u,h,v]),...rest)
    const beam=(a,b,...rest)=>kit.beam(point(a),point(b),...rest)
    const rock=(u,h,v,...rest)=>kit.rock(...point([u,h,v]),...rest)
    function quad(a,b,c,d,color){
      kit.triangle(point(a),point(b),point(c),color)
      kit.triangle(point(a),point(c),point(d),color)
    }
    if(p.kind==='room')kiln(p,box,beam,quad)
    if(p.kind==='yard')basin(box)
    if(p.kind==='shed')shed(box,beam,rock,quad)
  }
}

// A continuous firebrick soffit and a banded basalt shell follow the same vault.
function kiln(p,box,beam,quad){
  for(let i=0;i<24;i++){
    const a=i-12,b=a+1,y=roofY(a),h=roofY(b)
    for(const drop of [0,.4]){
      quad([a,y-drop,-10],[b,h-drop,-10],[b,h-drop,10],[a,y-drop,10],
        drop?0x974a32:basalt[i%5])
    }
    for(const s of sides){
      const v=s*10
      quad([a,y,v],[b,h,v],[b,h-.4,v],[a,y-.4,v],copper)
    }
    for(const v of [-8,-4,0,4,8]){
      beam([a,y-.48,v],[b,h-.48,v],.14,i%4===0?copper:iron)
    }
  }
  for(const s of sides){
    // The east firebox is set into the wall. Its grate stays inside the masonry.
    box(s*11.8,3.2,0,.4,7.6,18,iron)
    for(let j=0;j<9;j++){
      if(s===1&&j>=3&&j<=5)continue
      box(s*11.3,3.2,(j-4)*2,.6,7.6,2,basalt[(j+2)%5])
    }
    box(s*11.3,5.4,0,.6,3.2,6,basalt[2])
    box(s*11.45,7.16,0,.9,.32,18,basalt[1])
    for(const z of [-8,-4,0,4,8]){
      box(s*11.5,6.68,z,1,.42,.44,copper)
    }
    const gap=(s>0?p.face_cut_width:p.clear_width)/2
    const face=s*9.5
    // A segmental arch starts above the four-unit clear rectangle.
    for(let i=0;i<16;i++){
      const a=gap*(i/8-1),b=gap*((i+1)/8-1)
      const arch=x=>4.15+2.9*Math.sqrt(Math.max(0,1-(x/gap)**2))
      for(const v of [s*9,s*10]){
        quad([a,arch(a),v],[b,arch(b),v],[b,roofY(b)-.4,v],[a,roofY(a)-.4,v],basalt[1])
        const front=v-s*.24
        if(Math.abs(v)===10)beam([a,arch(a)+.27,front],[b,arch(b)+.27,front],.23,i%2?brass:copper)
      }
      quad([a,arch(a),s*9],[b,arch(b),s*9],[b,arch(b),s*10],[a,arch(a),s*10],0xa15339)
    }
    for(const side of sides){
      for(let i=0;i<8;i++){
        const width=(12-gap)/8,a=gap+i*width,b=a+width
        const h=roofY(b)-.4
        box(side*(a+b)/2,(h-.6)/2,face-s*.024,width,h+.6,.952,basalt[(i+2)%5])
        for(const v of [s*9,s*10]){
          quad([side*a,h,v],[side*b,h,v],[side*b,roofY(b)-.4,v],[side*a,roofY(a)-.4,v],basalt[(i+2)%5])
        }
        for(const y of [1.1,6.1])box(side*(a+b)/2,y,s*9.967,width,.28,.03,copper)
      }
      // Inset gate straps and hot iron studs sit outside the measured cut.
      for(const offset of [.36,3.3]){
        const u=side*(gap+offset)
        box(u,3.65,s*9.975,.48,6.9,.03,iron)
        for(const y of [.8,2.3,3.8,5.3,6.8])box(u,y,s*9.995,.19,.19,.01,brass)
      }
    }
  }
  box(11.52,1.9,0,.13,3.8,6,0x972718)
  for(let i=0;i<13;i++){
    const z=(i-6)*.44,h=1.9+.83*Math.sin(i*7.81)
    box(11.39,h/2,z,.14,h,.42,ember)
    box(11.27,h*.27,z,.12,h*.54,.39,0xffce55)
    box(11.09,1.9,z,.18,3.8,.1,iron)
  }
  for(const h of [.28,3.52])box(11.1,h,0,.2,.28,6,copper)
}

function basin(box){
  for(const s of sides){
    for(let i=0;i<10;i++){
      const u=s*(1.875+.75*i)
      for(const end of sides){
        box(u,.15,end*3.8,.75,1.3,.4,basalt[(i+1)%5])
        box(u,.9,end*3.8,.745,.2,.4,i%3?0x94858a:copper)
      }
    }
    for(let i=0;i<9;i++){
      box(s*8.8,.15,(i-4)*.8,.4,1.3,.8,basalt[i%5])
      box(s*8.8,.9,(i-4)*.8,.4,.2,.795,0x94858a)
    }
    // Flush cooling tiles flank the dry grating. P24 is a separate pond.
    for(let i=0;i<10;i++){
      box(s*5.05,-.048,(i-4.5)*.72,7.1,.12,.72,[0x277887,0x318f97,0x3b9daa][i%3])
      for(const x of [2.1,7.7])box(s*x,.001,(i-4.5)*.72,.12,.03,.52,0x96e2ce)
    }
    box(s*1.44,-.061,0,.12,.15,8,copper)
    box(s*.68,-.061,0,.12,.15,8,iron)
  }
  box(0,-.034,0,2.76,.08,8,0x193f4c)
  for(let i=0;i<32;i++)box(0,-.022,(i-15.5)*.25,2.76,.08,.15,i%4?iron:0x625b59)
}

function shed(box,beam,rock,quad){
  for(const s of sides){
    const u=s*5.75
    box(u,3.15,0,.25,.3,7,wood)
    for(const v of posts){
      box(u,.05,v,.5,.9,.5,basalt[3])
      box(u,1.85,v,.25,2.9,.25,wood)
      for(const y of [.55,2.91])box(u,y,v,.31,.15,.31,iron)
      beam([u,2.35,v],[s*4.5,3.56,v],.105,wood)
      beam([0,4.65,v],[u,3.26,v],.12,wood)
    }
    for(let i=0;i<20;i++){
      const a=i*.35-3.5,b=a+.35
      for(const h of [0,.2]){
        quad([0,5-h,a],[s*6,3.55-h,a],[s*6,3.55-h,b],[0,5-h,b],
          [0x93623d,0xb58152,0x976c4e,0x81553b][i%4])
      }
      quad([s*6,3.55,a],[s*6,3.35,a],[s*6,3.35,b],[s*6,3.55,b],wood)
    }
    for(const v of [-3.5,3.5]){
      quad([0,5,v],[s*6,3.55,v],[s*6,3.35,v],[0,4.8,v],copper)
    }
  }
  for(const [x,z] of sacks){
    rock(x,.55,z,.58,.63,.62,0xbd9662)
    rock(x,1.05,z,.21,.15,.24,0x986944)
    box(x,.98,z,.34,.09,.37,wood)
  }
}
