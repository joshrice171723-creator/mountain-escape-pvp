// Icefall beacon. The south landing opens onto the eighth-flight gallery.
export const stairs = Object.freeze({
  xMin:-155.4, xMax:-152.2, zNorth:-1055.4, zSouth:-1049.04,
  startLane:'west', startDirection:'north', flights:8, padY:6.25, deckY:27.05,
  innerWidth:10.8, innerDepth:10.8
})

const granite=[0x71839a,0x8291a6,0x6b788b,0x8f9cb0,0x66738a,0x99a7b4]
const frost=0xd6e6f4, snow=0xf0f6ff, slate=0x46546a, iron=0x354052
const pine=0x604337, copper=0xc38b45, cord=0xb78956, blue=0x214c83
const ivory=[0xb8a68e,0xd7c5a5,0xeee0c9,0xc5b59c]
const sides=[-1,1]
const ribCount=6
const ribZ=(n,b,i)=>n+.2+i*(b-n-.4)/(ribCount-1)

export function siteTop(p,x,z){
  const [w,n,e,b]=p.bounds_XZ
  if(x<w||x>e||z<n||z>b)return -Infinity
  if(p.kind==='tower'){
    if(z>=b-p.thickness&&Math.abs(x-p.opening_XZ[0])<=p.face_cut_width/2)return -Infinity
    return Math.min(x-w,e-x,z-n,b-z)<=p.thickness?p.top_Y:-Infinity
  }
  if(p.kind==='shed'){
    if(Math.min(x-w,e-x)>.4)return -Infinity
    for(let i=0;i<ribCount;i++)if(Math.abs(z-ribZ(n,b,i))<=.2)return p.pad_Y+3.6
    return -Infinity
  }
  // Only the downhill corners need guards. Keep the far lip open on axis.
  if(p.kind==='deck'){
    const side=Math.min(x-w,e-x)
    if(side<=.4&&z<=n+.4)return p.top_Y
    if(side<=.4&&z<=n+4||side<=4&&z<=n+.4)return p.pad_Y+1.1
  }
  return -Infinity
}

function brazier(x,y,z,{box,beam,triangle}){
  // A trough sits inside the thickness of the north wall, beyond the curb.
  box(x,y+.21,z,2.5,.42,.42,iron)
  box(x,y+.41,z,2.54,.08,.47,copper)
  for(let j=-4;j<=4;j++){
    const u=x+j*.262
    beam([u,y+.22,z-.12],[u,y+.52,z-.2],.03,iron)
    const tip=[u+.08,y+(j===0?1.2:.76+.11*((j+6)%4)),z]
    for(const side of sides){
      triangle([u-.16,y+.45,z+side*.16],[u+.16,y+.45,z+side*.16],tip,0xff771e)
      triangle([u-.13,y+.45,z+side*.17],[u+.12,y+.45,z+side*.17],[u-.03,y+.75,z+side*.12],0xffda66)
    }
  }
}

function beacon(p,kit){
  const {box,beam,triangle}=kit
  const [w,n,e,b]=p.bounds_XZ, [gate]=p.opening_XZ
  const t=p.thickness, half=p.face_cut_width/2, base=p.pad_Y-.8
  const lintel=p.pad_Y+p.clear_height, deck=stairs.deckY
  for(let face=0;face<4;face++){
    const side=face>=2, fixed=[n+t/2,b-t/2,w+t/2,e-t/2][face]
    const lo=side?n+t:w,hi=side?b-t:e
    function block(a,c,low,high,depth,color){
      const u=(a+c)/2
      box(side?fixed:u,(low+high)/2,side?u:fixed,side?depth:c-a,high-low,side?c-a:depth,color)
    }
    function course(a,c,low,high,row){
      block(a,c,low,high,.42,slate)
      const count=Math.ceil((c-a)/1.62)+row%2, size=(c-a)/count
      for(let i=0;i<count;i++){
        const start=a+size*i
        block(start+.012,start+size-.012,low+.014,high-.014,.5+.018*((i+row)%3),granite[(i*5+row+face)%6])
      }
    }
    for(let row=0;row<27;row++){
      const low=base+row*.8, high=low+.8
      if(face===1&&row<6){
        course(lo,gate-half,low,high,row)
        course(gate+half,hi,low,high,row)
      }else course(lo,hi,low,high,row)
    }
    for(const y of [lintel+.16,deck-10.4,deck-5.2,deck-.36]){
      block(lo,hi,y-.15,y+.11,.57,slate)
      block(lo,hi,y+.11,y+.15,.59,frost)
    }
    for(const u of [lo+.33,hi-.33]){
      block(u-.3,u+.3,base,deck,.6,granite[2])
      for(let i=0;i<4;i++)block(u-.31,u+.31,deck-5.2*i-.52,deck-5.2*i-.43,.6,copper)
    }
    // Leave the middle of the north curb for the beacon basket.
    block(lo,hi,deck,deck+.37,.58,slate)
    for(let i=0;i<10;i++){
      if(face===0&&(i===4||i===5))continue
      const a=lo+i*(hi-lo)/10,c=lo+(i+1)*(hi-lo)/10
      block(a+.018,c-.018,deck+.37,p.top_Y-.09,.55,granite[(i+face)%6])
      block(a,c,p.top_Y-.09,p.top_Y,.6,snow)
    }
  }
  brazier(gate,deck,n+.29,kit)
  // Pointed brass trim and a pair of blue, forked ice-star standards.
  for(const sign of sides){
    const x=gate+sign*(half+1.56), z=b-.027
    beam([gate+sign*half,lintel+.09,b-.11],[gate,lintel+1.85,b-.11],.098,copper)
    box(x,lintel+.5,b-.08,1.57,.1,.14,copper)
    box(x,lintel-1.05,z,1.23,3.08,.016,blue)
    triangle([x-.615,lintel-2.58,z],[x+.615,lintel-2.58,z],[x+sign*.49,lintel-3.1,z],blue)
    for(let i=0;i<3;i++){
      const a=i*Math.PI/3,u=.48*Math.sin(a),v=.59*Math.cos(a)
      beam([x-u,lintel-.92-v,b-.012],[x+u,lintel-.92+v,b-.012],.012,snow)
    }
  }
}

function gallery({box,beam}){
  const {xMin:w,xMax:e,zNorth:n,zSouth:b,padY,deckY,flights,innerDepth,innerWidth}=stairs
  const head=n+1.5,foot=b-1.5,mid=(w+e)/2,rise=(deckY-padY)/flights
  function rail(x,z,u,v,y,h=y){
    for(const f of [0,.5,1]){
      const a=x+f*(u-x),c=z+f*(v-z),low=y+f*(h-y)
      box(a,low+.6,c,.1,1.2,.1,iron)
      box(a,low+1.12,c,.13,.1,.13,copper)
    }
    for(const offset of [.54,1.14])beam([x,y+offset,z],[u,h+offset,v],.06,offset>.6?pine:iron)
  }
  for(let i=0;i<flights;i++){
    const north=i%2===0,x=north?w+.75:e-.75
    const from=north?foot:head,to=north?head:foot,y=padY+i*rise,h=y+rise
    for(let j=0;j<12;j++){
      const z=from+(to-from)*(j+.5)/12
      box(x,y+(j+.5)*rise/13,z,1.5,rise/13,.28,granite[(i+j)%6])
    }
    for(const sign of sides)beam([x+sign*.6,y-.1,from],[x+sign*.6,h-.1,to],.1,iron)
    box(mid,h-.125,north?head-.75:foot+.75,e-w,.25,1.5,granite[3])
    rail(mid,from,mid,to,y,h)
    if(!north)rail(e,from,e,to,y,h)
    if(i<flights-1){
      rail(e,north?n:foot,e,north?head:b,h)
      if(!north)rail(w,b,e,b,h)
    }
  }
  rail(w,foot,mid,foot,deckY)
  rail(e,n,e,foot,deckY)
  const east=w+innerWidth,south=n+innerDepth
  for(let j=0;j<12;j++)
    box((e+east)/2,deckY-.125,n+(j+.5)*innerDepth/12,east-e,.25,innerDepth/12,granite[(j+2)%6])
  box(mid,deckY-.125,(b+south)/2,e-w,.25,south-b,granite[1])
  for(let j=0;j<5;j++)box((east+e)/2,deckY-.41,n+1.1+j*2.15,east-e,.32,.3,pine)
}

function shelter(p,{box,beam,triangle}){
  const [w,n,e,b]=p.bounds_XZ,mid=(w+e)/2,base=p.pad_Y,top=p.top_Y
  const arc=(sign,z,i)=>{
    const a=i*Math.PI/14
    return [mid+sign*7.8*Math.cos(a),base+3.42+4.38*Math.sin(a),z]
  }
  beam([mid,top-.21,n+.18],[mid,top-.21,b-.18],.16,pine)
  for(let i=0;i<ribCount;i++){
    const z=ribZ(n,b,i)
    for(const sign of sides){
      const x=mid+sign*7.8
      box(x,base+.21,z,.4,1.22,.4,slate)
      beam([x,base+.63,z],arc(sign,z,0),.184,ivory[1])
      for(const y of [.82,1,3.26,3.4])box(x,base+y,z,.395,.085,.395,cord)
      for(let k=0;k<7;k++){
        const a=arc(sign,z,k),c=arc(sign,z,k+1)
        beam(a,c,.184-k*.009,ivory[(i+k)%4])
        if(i===ribCount-1)continue
        const next=ribZ(n,b,i+1)
        const u=arc(sign,next,k),v=arc(sign,next,k+1)
        const lower=([x,y,z])=>[x,y-.2,z]
        // Stretched hide with snow above and a timber-colored underside.
        triangle(a,c,u,k<2?blue:frost)
        triangle(c,v,u,k<2?blue:snow)
        triangle(lower(a),lower(u),lower(c),pine)
        triangle(lower(c),lower(u),lower(v),pine)
      }
    }
    for(const off of [-.08,.08])box(mid,top-.2,z+off,.39,.4,.07,cord)
  }
}

function shelf(p,{box,beam}){
  const [w,n,e,b]=p.bounds_XZ,y=p.pad_Y
  box((w+e)/2,y-.34,(n+b)/2,e-w,.32,b-n,slate)
  for(let i=0;i<10;i++)for(let j=0;j<6;j++)
    box(w+1+2*i,y-.09,n+1+2*j,1.996,.18,1.996,granite[(i+3*j)%6])
  for(const side of sides){
    const x=side<0?w+.2:e-.2
    box(x,y+1.5,n+.2,.4,3,.4,slate)
    for(const h of [1.12,2.48,2.78])box(x,y+h,n+.2,.4,.1,.4,copper)
    for(const [u,v] of [[x-side*3.72,n+.2],[x,n+3.92]]){
      box(u,y+.55,v,.16,1.1,.16,pine)
      for(const h of [.49,1.03])beam([x,y+h,n+.2],[u,y+h,v],.07,iron)
    }
  }
}

export function buildSites(d,kit){
  const [tower,ribs,apron]=d.survey.construction.structures
  beacon(tower,kit)
  gallery(kit)
  shelter(ribs,kit)
  shelf(apron,kit)
}

