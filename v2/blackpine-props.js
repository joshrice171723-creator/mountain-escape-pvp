// These sit outside the drill yard. Keep the north and east bridges open.
export function yardSigns({x,z}){
  return [[-19,15,-1,'cart'],[-19,-9,-1,'cells'],[19,-5,1,'ring']].map(([l,v,dx,prop])=>
    ({x:x+l,z:z+v,dx,dz:0,u:z+v,prop}))
}

export function keepProp(add,p,prop){
  const {stone,dark,metal,trim,glow}=p
  const oak=0x85503a,cut=0xd49b60,iron=0x302733
  const box=(...a)=>add('box',...a)
  const hoop=(c,x,y,z,r)=>add('ring',c,x,y,z,r,r,r)
  const sides=[-1,1]
  add('ashlar',0x828785,0,.36,2.5,9,2.94,4.5)
  for(let j=-3;j<=3;j++){
    add('dressed',j%2?0xaaa699:0x9c9e98,j*1.34,2,2.5,1.326,.36,4.7)
    add('dressed',0x838887,j*1.28,.18,.31,1.26,.51,.43)
  }
  for(const s of sides){
    add('dressed',0xa4a4a1,s*4.06,1.02,.36,.74,1.72,.65)
    box(metal,s*4.06,1.44,.036,.26,.26,.065)
  }
  if(prop==='cells'){
    for(const s of sides)add('dressed',0xb9c0bd,3.6*s,4,2.6,1.3,4,4)
    box(iron,0,4,3,6,4,2)
    for(let i=-5;i<=5;i++)box(metal,i*.5,4,.9,.14,3.8,.2)
    for(const y of [3,5])box(iron,0,y,.8,6,.19,.2)
    for(const side of sides){
      box(iron,side*3.6,5.64,2.6,1.39,.16,4.12)
      box(metal,side*3.6,3.35,.49,.38,.48,.18)
    }
    for(let i=-3;i<=3;i++)box(i%2?stone:dark,i*1.23,6,2.5,1.21,.54,4.3)
    box(trim,0,5.63,.42,6.3,.13,.18)
    box(0x874535,0,8,2.6,3.5,3.6,3.1)
    box(0xa8553c,-.66,11.1,2.6,2.6,3.6,2.65,.37)
    for(const [x,y,a] of [[0,9,0],[-1.2,12.6,.37],[-1.38,13,.37]])
      box(iron,x,y,2.6,3.5,.34,3.5,a)
    for(let i=-1;i<=1;i++)box(glow,i*.78,7.8,1,.36,1.35,.16)
    return
  }
  const cart=prop==='cart',top=cart?9:11
  for(const s of sides){
    box(oak,s*3.8,top/2,2.8,.65,top,.82)
    box(cut,s*3,top-1,2.76,.43,2.65,.51,-s*.75)
    for(const y of [2.5,top-2,top])box(iron,s*3.8,y,2.8,.86,.48,1)
  }
  box(oak,0,top,2.8,9,.68,.86)
  if(!cart){
    for(let i=0;i<4;i++)hoop(metal,0,top-i*.46,2.42,.34)
    hoop(iron,0,6.5,2.4,2.99)
    hoop(metal,0,6.5,2.4,2.68)
    hoop(trim,0,6.5,2.23,2.84)
    for(const s of sides)box(0xa12c39,s*3.8,6.25,2.24,.72,5.4,.18)
    return
  }
  // One chain snapped. Tilt the entire axle and shield together.
  for(let i=0;i<6;i++)hoop(iron,1.8,9-i*.36,2.3,.26)
  for(let i=0;i<3;i++)hoop(iron,-1.8,9-i*.36,2.3,.26)
  const part=(c,x,y,z,w,h,d,a=0)=>box(c,x*.98-y*.2,5.5+y*.98+x*.2,z,w,h,d,a+.2)
  part(iron,0,-1.4,2.4,5.7,.39,1.2)
  for(let i=-4;i<=4;i++){
    const h=i===-3?1.53:i===-2?2.11:3.25
    part(i%2?oak:cut,i*.55,h/2-1.45,2.4,.53,h,.43)
  }
  for(const s of sides){
    part(metal,s*1.56,0,2.12,.23,3.1,.18)
    const x=s*1.74+.37,y=3.68+s*.35
    hoop(iron,x,y,1.97,.93)
    for(let j=0;j<4;j++)box(oak,x,y,1.97,.13,1.78,.15,j*.785+.2)
    hoop(trim,x,y,1.87,.24)
  }
  for(const [x,y] of [[-.9,-.3],[.1,.93],[.85,.2],[2,-.61]]){
    part(iron,x,y,1.44,.1,.1,1.54)
    part(0xc44130,x,y,.67,.38,.13,.48,.55)
  }
  for(let i=0;i<3;i++)part(cut,-1.8+i*.2,.22,2.45,.14,1+i*.27,.24,.34-i*.27)
}

// Furnish one short bay per exposed stretch. Keep the silhouette below the gallery.
export function keepFurniture(add,p,label,w){
  const {dark,metal,stone,trim}=p,oak=0x71402b
  const b=(...args)=>add('box',...args)
  b(dark,0,.59,1.55,w,1.2,2.72)
  b(stone,0,1.27,1.55,w,.22,2.85)
  if(/Cell rats|Release captive/.test(label)){
    b(dark,0,2.84,2.69,4,3,.34)
    b(0xac8747,0,1.56,1.82,3,.34,1)
    for(let i=-4;i<=4;i++)b(metal,i*.47,2.84,.53,.11,3,.13)
    for(const y of [2,4.36])b(metal,0,y,.52,4.18,.2,.22)
    b(trim,.4,2.55,.39,.38,.44,.18)
  }else if(/Pine sentries/.test(label)){
    for(const s of [-1,1])b(oak,1.9*s,2.5,1.64,.28,2.5,1.86)
    for(const y of [1.68,3.05]){
      b(oak,0,y,1.63,3.8,.27,1.78)
      b(0x8b3934,0,y+.21,1.63,3.5,.22,1.66)
      b(0xd3b790,-1.24,y+.42,1.63,.76,.24,1.38)
    }
  }else if(/Iron wardens|Gaoler/.test(label)){
    for(const y of [1.62,3.12])b(oak,0,y,1.76,4,.29,.61)
    for(let i=-2;i<=2;i++){
      b(metal,i*.72,2.85,1.42,.13,2.86,.13)
      add('gem',trim,i*.72,4.32,1.42,.23,.51,.18)
    }
  }else if(/Marshal|Captain/.test(label)){
    b(oak,0,1.98,1.63,3.89,1.2,1.88)
    b(0xdab577,0,2.61,1.63,3.36,.07,1.62)
    for(let i=-2;i<=2;i++)add('drum',i<0?metal:0xa9272f,i*.53,2.8,1.52+i%2*.43,.15,.37,.15)
  }else{
    b(oak,0,1.92,1.65,3.94,1.06,1.86)
    b(metal,0,2.52,1.65,4.16,.21,2.02)
    for(let i=-2;i<=2;i++)b(trim,1,2.78+i*.075,1.6+i*.21,1.8,.12,.15)
    b(dark,-1,2.98,1.69,.77,.7,.76)
    b(metal,-1,3.41,1.69,1.54,.29,.87)
  }
}
