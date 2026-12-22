// The visible rail sits on the exact five-cell barrier. Horizontal trim and
// bright caps distinguish shoot-through edges from opaque cover at a glance.
export function coverArt(place,p,t){
  const {x,z,w,d}=t,{stone,trim,metal,glow,dark,index}=p
  // Keep pack screens separate from the boss's destructible ribs and pillars.
  const kind=t.roomCover&&t.kind==='Screen'?({5:'Ice rib',6:'Pillar'})[index]??t.kind:t.kind
  const post=(u,v,c,y,r,h)=>place('drum',c,x+u,y,z+v,r,h,r)
  if(kind==='Rail'){
    if(index===4)return // Blackpine's posts and rails form one assembly.
    const upright=d>w,wood=index===2?0x815530:index===3?0x604131:metal
    for(let j=-2;j<=2;j++){
      const u=upright?0:j,v=upright?j:0
      post(u,v,wood,.33,.16,.66)
      post(u,v,trim,.63,.2,.09)
      if(t.roomCover&&index===5)place('gem',stone,x+u,.327,z+v,.392,.39,.392,.065*j)
      if(t.roomCover&&index===8)place('rock',dark,x+u,.28,z+v,.388,.342,.388)
      if(index===2)place('rock',0xaf7929,x+u,.3,z+v,.22,.31,.22)
    }
    for(const y of [.23,.72])place('box',wood,x,y,z,upright?.35:5,.16,upright?5:.35)
    const local=(shape,col,a,y,b,w,h,r,roll=0)=>place(shape,col,x+(upright?-b:a),y,z+(upright?a:b),w,h,r,roll,upright?-Math.PI/2:0)
    // Seal the rail with a contrasting top edge and use the local material
    // for the infill. Nothing rises above the projectile corridor.
    local('box',trim,0,.807,0,4.93,.032,.105)
    for(let i=-2;i<=2;i++){
      const side=i%2?-1:1
      if(index===0||index===5){
        local('gem',index===0?0x846db8:0x83cde3,i,.455,.04,.286,.35,.29,.21*side)
        local('gem',glow,i,.489,-.18,.11,.183,.102)
      }else if(index===2){
        local('rock',0x547338,i,.559,.042,.31,.115,.278)
        local('box',0x7f4e32,i+.22,.43,-.106,.118,.67,.14,.62*side)
      }else if(index===3||index===1){
        local('box',index===3?0xd2a56e:0xb6703a,i,.461,0,.184,.625,.369)
        for(const s of [-1,1])local('gem',trim,i,.495,s*.202,.087,.088,.053)
      }else{
        local('box',dark,i,.463,0,.35,.354,.345,Math.PI/4)
        for(const s of [-1,1])local('gem',glow,i,.477,s*.192,.096,.157,.075)
      }
    }
    return
  }
  if(kind==='Screen'&&(index===4||index===8)){
    // Three contiguous sections share the gameplay footprint. Each section
    // remains independently removable by the camera, including its supports.
    for(let j=-1;j<=1;j++){
      const u=x+j
      const box=(c,l,y,v,a,b,e,roll=0,pitch=0)=>place('box',c,u+l,y,z+v,a,b,e,roll,0,pitch)
      if(index===4){
        // Pavises with a raised central shield, sloping shoulders and oak stays.
        const top=j?2.47:3.13,oak=0x653822,face=j?0x712635:0xa02b32
        box(oak,0,.13,0,1,.26,3)
        box(dark,0,1.03,.26,1,2.06,1.2)
        box(oak,0,top/2,.94,1,top,.32)
        box(face,0,top*.52,1.125,.91,top*.89,.08)
        for(const s of [-1,1]){
          box(metal,s*.445,top*.5,1.19,.09,top,.12)
          box(trim,s*.208,top+.1,1.07,.49,.12,.42,-s*.48)
          box(face,s*.19,top-.012,1.06,.38,.23,.24)
          box(metal,s*.154,top*.56,1.21,.084,.86,.06,-s*.36)
        }
        for(const y of [.36,top-.31])box(metal,0,y,1.2,.94,.105,.15)
        place('rock',metal,u,top*.54,z+1.29,.236,.236,.19)
        place('gem',trim,u,top*.54,z+1.45,.105,.13,.048)
        // Splayed timber brace with iron ferrules and a rear cross tie.
        box(oak,0,1.19,-.36,.28,2.88,.26,0,.67)
        for(const s of [-1,1])box(metal,0,1.19+s*.79,-.36+s*.63,.32,.19,.31,0,.67)
        box(metal,0,.49,-1.04,1,.17,.18)
      }else{
        // Cooled basalt encloses the hot seam. Opposite faces break at
        // different heights, with the tallest blade away from the centre.
        const phase=Math.abs(Math.round(x*3+z*5))%3
        const high=[2.64,3.57,2.19][(j+1+phase)%3]
        box(0x30232b,0,.16,0,1,.32,3)
        box(0x302631,0,.98,0,1,1.96,1.92)
        for(const s of [-1,1]){
          const h=high*(s>0?.83:.72)
          place('rock',s>0?0x48343b:0x352c37,u,h*.47,z+s*.79,.5,h*.61,.7)
          place('gem',s>0?0x594047:0x443641,u,h*.79,z+s*.69,.49,h*.46,.65)
          place('gem',glow,u+s*.14,h*.44,z+s*1.39,.055,h*.31,.085,-s*.19)
          place('rock',0x564049,u-s*.19,.38,z+s*1.13,.29,.51,.36)
        }
        place('rock',0x493b44,u,high*.57,z,.5,high*.47,.82)
        place('gem',0x372935,u,high*.83,z,.5,high*.32,.72)
        place('gem',0xc04b26,u+.14,high*.84,z+.31,.15,high*.21,.17)
      }
    }
    return
  }
  if(kind==='Corner'){
    for(let i=0;i<6;i++)place('box',i%2?stone:dark,x,.23+i*.46,z,.95,.455,.95,0,i%2?.045:0)
    post(0,0,metal,2.8,.5,.12)
    post(0,0,glow,2.93,.38,.14)
  }else if(kind==='Ice rib'){
    for(let i=-1;i<=1;i++){
      const h=4-.54*Math.abs(i)
      place('gem',i?stone:trim,x+i*.86,h*.44,z,.65,h*.56,1.28,-i*.16)
      place('gem',glow,x+i*.86,h*.44,z+.94,.18,h*.24,.23,-i*.16)
    }
  }else if(kind==='Pillar'){
    for(let i=0;i<9;i++)post(0,0,i===4?metal:i%2?stone:dark,.21+.44*i,i===0||i===8?1.49:1.17,.43)
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4
      place('gem',glow,x+1.15*Math.sin(a),2,z+1.15*Math.cos(a),.11,.4,.11)
    }
  }else{
    for(let j=-1;j<=1;j++){
      place('box',stone,x+j,.96,z,.985,1.92,2.96)
      place('box',dark,x+j,2.7,z,.985,1.55,2.79)
      for(const k of [-1,1]){
        place('box',metal,x+j,1.93,z+k*1.42,.13,3.7,.14)
        place('gem',glow,x+j,2.59,z+k*1.47,.15,.28,.09)
      }
    }
    for(const y of [.23,1.87,3.55,3.88])place('box',y===3.88?trim:metal,x,y,z,3,.24,3)
  }
}

// Align the four long arena approaches with their defensive stations. Thin
// floor inlays leave mechanically significant warning colors unobstructed.
export function arenaTracks(place,p,center,fixtures){
  const {x,z}=center
  for(const t of fixtures){
    const dx=t.x-x,dz=t.z-z,r=Math.hypot(dx,dz),yaw=Math.atan2(dx,dz)
    const s=Math.sin(yaw),c=Math.cos(yaw)
    for(let k=11;k<r-3;k+=3){
      for(const side of [-1,1]){
        const u=x+s*k+side*c*.45,v=z+c*k-side*s*.45
        place('box',p.metal,u,.035,v,.08,.025,2.4,0,yaw)
        if(k%2)place('box',p.trim,u,.05,v,.23,.015,.23,0,yaw+.785)
      }
    }
    for(let j=0;j<4;j++){
      const a=j*Math.PI/2
      for(const side of [-1,1])place('box',p.trim,t.x+Math.sin(a)*2.6+Math.cos(a)*side*1.8,.038,
        t.z+Math.cos(a)*2.6-Math.sin(a)*side*1.8,1.62,.021,.18,0,a)
    }
  }
}

export function trainingFixture(place,p,t){
  const {x,z,name}=t,{metal,dark,trim,glow}=p
  const beam=(c,u,y,v,w,h,d,roll=0,yaw=0)=>place('box',c,x+u,y,z+v,w,h,d,roll,yaw)
  const wood=0x814825
  if(name==='Fish pool'){
    place('drum',0x3f89ad,x,.113,z,1.14,.034,1.14)
    for(let k=0;k<3;k++)place('ring',trim,x+.22,.14,z+.17,.2+.26*k,.2+.26*k,.2+.26*k,0,0,Math.PI/2)
  }else if(name==='Resonator'||name==='Prism'){
    for(const k of [-1,1]){
      beam(metal,k*.66,.8,0,.18,1.48,.22)
      place('gem',trim,x+k*.66,1.58,z,.16,.25,.18)
    }
    beam(dark,0,.22,0,1.5,.18,.28)
    place('gem',glow,x,.94,z,.42,.76,.42)
  }else if(/wheel/i.test(name)){
    for(let k=0;k<4;k++)beam(metal,0,.9,0,1.47,.08,.11,k*Math.PI/4)
    place('ring',trim,x,.9,z,.76,.76,.76)
    for(const k of [-1,1])beam(dark,k*.61,.5,-.17,.19,.95,.21)
  }else if(name==='Resin press'){
    for(const k of [-1,1])beam(wood,k*.76,.86,0,.22,1.52,.26)
    for(const h of [.21,.83,1.52])beam(h===.83?metal:wood,0,h,0,1.82,.19,.49)
    for(let i=0;i<5;i++)beam(i%2?trim:metal,0,.95+i*.11,0,.19,.1,.2)
    place('gem',0xe8941f,x,.56,z+.19,.32,.31,.24)
  }else if(name==='Bait chest'||name==='Chute'){
    beam(dark,0,.4,0,1.55,.61,1.05)
    for(const k of [-1,1])beam(metal,k*.62,.43,0,.13,.69,1.13)
    beam(trim,0,.74,0,1.5,.1,1.06)
    beam(name==='Chute'?glow:wood,0,.81,0,1.19,.075,.75)
  }else if(/latch/.test(name)){
    for(const k of [-1,1])beam(wood,k*.65,.66,0,.22,1.16,.22)
    for(const h of [.31,.59,.87])beam(wood,0,h,0,1.6,.14,.15)
    beam(metal,0,.86,.13,1.21,.12,.14,.22)
    for(const side of [-1,1]){
      beam(trim,side*.29,1.23,0,.115,.71,.12,-side*.42)
      beam(trim,side*.56,1.39,0,.11,.44,.11,-side*1.03)
    }
  }
}
