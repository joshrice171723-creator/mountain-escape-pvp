import {yardSigns,keepProp,keepFurniture} from "./blackpine-props.js"
// Local +Z points away from the playable floor. All tall scenery stays outboard.
// Small repeating fixtures light passages. Large silhouettes identify encounters.
export function decorateBay(add,p,w,room,i,floor,x,z){
  const {index,stone,trim,dark,metal,glow}=p
  if(index===4&&room&&i===0&&w>=5&&["Pack","Objective","Mini-boss","Boss"].includes(room.kind))return keepFurniture(add,p,room.label,w)
  const box=(...args)=>add('box',...args)
  const gem=(...args)=>add('gem',...args)
  const rock=(...args)=>add('rock',...args)
  const ring=(c,l,y,v,r)=>add('ring',c,l,y,v,r,r,r)
  const drum=(c,l,y,v,r,h)=>add('drum',c,l,y,v,r,h,r)
  const sides=[-1,1],seed=Math.abs(Math.floor(x*43+z*7+floor*31))
  const elite=room?.kind==='Boss'||room?.kind==='Mini-boss'
  const high=room&&(elite||i%2===0)&&w>4.2
  const h=elite?7.5:high?5.6:room?3.4:1.35
  const pier=(l,y)=>{
    box(dark,l,y/2,.85,.8,y,1.35)
    for(const k of [.23,y-.42,y+.04])box(k===y-.42?metal:stone,l,k,.85,1.06,.31,1.53)
    box(glow,l,y*.66,.14,.16,y*.29,.075)
  }
  if(w<1.5){box(stone,0,.24,.39,w,.48,.72);return}
  if(index===2||index===5||index===8){
    // Broken banks of roots, blue ice or columnar basalt.
    for(let j=0;j<4;j++){
      const l=w*((j+.5)/4-.5),rise=h*(.36+.19*((seed+j*3)%4))
      if(index===8){
        drum(j%2?dark:stone,l,rise*.5,1.34,w*.155,rise)
        drum(metal,l,rise+.09,1.34,w*.153,.18)
        drum(glow,l,rise+.19,1.34,w*.108,.035)
      }else{
        rock(j%2?stone:dark,l,.21,1.48,w*.17,1+rise*.25,1.36)
        if(index===5)gem(j%2?trim:metal,l,rise*.31,1.62,w*.16,rise*.72,.94,(j-1.5)*.105)
      }
    }
  }else{
    const wall=index===3?.64:high?h*.54:1.13
    box(dark,0,wall*.5,.84,w,wall,1.42)
    const courses=high?3:1
    for(let j=0;j<courses;j++)for(const side of sides){
      box((j+seed+(side===1?1:0))%3?stone:dark,side*w*.247,wall*(j+.5)/courses,.18,w*.486,wall/courses-.05,.27)
    }
    box(metal,0,wall+.08,.75,w,.17,1.37)
    if((index===0||index===6)&&w>3){
      // Polished coping stones between the lanterns. Let the gold key show
      // through the joints instead of one unbroken pale strip.
      const n=Math.ceil(w/1.58),span=w/n
      for(let j=0;j<n;j++)box((j+seed)%3?stone:0x706887,(j+.5)*span-w/2,wall+.212,.75,span-.034,.122,1.39)
      box(trim,0,wall+.176,.092,w,.077,.098)
    }else box(trim,0,wall+.21,.75,w,.12,1.41)
    if(w>3)pier(-w/2+.6,high?h:wall+.43)
  }
  if(!high){
    if(w<3)return
    if(index===2){
      for(const s of sides)rock(s>0?0x496533:0x778949,s*.65,1.28,1.29,1.04,.73,.95)
      gem(glow,0,1.9,1.12,.21,.54,.21)
    }else if(index===3){
      for(const s of sides)box(0x653921,s*(w*.5-.36),1.1,.64,.35,2.2,.46)
      for(const y of [1.35,1.79])box(0x976446,0,y,.64,w,.16,.24)
    }else if(index!==5&&index!==8){
      box(dark,0,1.83,.69,.69,1.14,.72)
      box(glow,0,1.95,.3,.33,.55,.08)
      box(metal,0,2.47,.69,.93,.2,.94)
    }
    return
  }
  const r=Math.min(w*.29,2.2),c=h*.69
  if(![2,5,8].includes(index))pier(w/2-.6,h)
  switch(index){
    case 0: // Graduated azimuth rings with a suspended star and an eccentric moon.
      ring(metal,0,c,1.09,r)
      ring(trim,0,c,1.04,r*.72)
      gem(glow,0,c,1,.42,1.12,.42)
      for(let j=0;j<12;j++){
        const a=j*Math.PI/6
        box(j%3?trim:glow,r*Math.cos(a),c+r*Math.sin(a),.82,.39,.11,.16,a)
      }
      gem(trim,r*.52,c+r*.52,.87,.27,.27,.27)
      break
    case 1: // Hoods, fireboxes, iron grilles and riveted flues.
      box(dark,0,c,1,r*1.8,r*1.62,1.4)
      box(glow,0,c-.31,.25,r*1.46,r*.97,.14)
      for(let j=-3;j<=3;j++)box(dark,j*r*.21,c-.31,.13,.12,r*1.12,.12)
      for(let j=0;j<4;j++)box(j%2?metal:stone,0,c+.83+j*.36,1,r*(2-j*.3),.36,1.78)
      for(const s of sides){
        drum(dark,s*r*.42,c+2.64,1,.39,2.1)
        for(const y of [2.2,3.38])drum(metal,s*r*.42,c+y,1,.46,.21)
      }
      break
    case 2: // Forked trunks, thorn spurs and luminous seed pods.
      for(const s of sides){
        box(0x63412d,s*.77,c*.57,1.67,.74,c*1.27,.83,-s*.31)
        box(0x856443,s*1.57,c*1.18,1.66,.38,c*.73,.54,s*.36)
        for(let j=0;j<3;j++){
          rock([0x365440,0x567530,0x81964c][j],s*(.55+j*.76),c+1.52-j*.42,2.14,1.46,1.24,1.44)
          gem(glow,s*(.52+j*.68),c+.32-j*.54,.84,.13,.33,.14)
          gem(trim,s*(1.12+j*.33),c*.48+j*.52,1.42,.16,.64,.16,-s*.91)
        }
      }
      break
    case 3: // Paddle wheels and timber lock braces.
      for(const s of sides)box(0x764729,s*r*.61,c*.47,1.73,.37,c*1.2,.55,-s*.37)
      ring(0x874924,0,c,1.07,r)
      for(let j=0;j<10;j++){
        const a=j*Math.PI/5
        box(0xbc844c,r*.51*Math.cos(a),c+r*.51*Math.sin(a),1.05,r,.16,.24,a)
        box(metal,r*Math.cos(a),c+r*Math.sin(a),1.05,.32,.71,1.65,a)
      }
      ring(trim,0,c,.58,.52)
      gem(glow,0,c,.54,.29,.29,.29)
      break
    case 4: // Crenellated galleries and split pennants.
      box(stone,0,c,1,w,h*.57,1.42)
      for(let j=-2;j<=2;j++)box(dark,j*w*.2,h+.23,1,w*.13,.92,1.42)
      box(metal,0,h-.57,.24,w,.2,.32)
      for(const s of sides){
        box(elite?0x782031:0x263857,s*.66,c-.27,.13,1.28,4.28,.13)
        box(trim,s*1.22,c-.27,.05,.09,4.24,.06)
        box(metal,s*.32,c,.046,.18,1.46,.07,-s*.52)
      }
      gem(glow,0,c+.93,.17,.24,.44,.13)
      break
    case 5: // Open glacial ribs and a frozen choir of descending chimes.
      for(const s of sides)gem(trim,s*1.47,c,1.46,.54,c*.98,1.08,s*.31)
      for(let j=-2;j<=2;j++){
        const len=2.5-Math.abs(j)*.61
        gem(j?metal:glow,j*.47,c+1.12-len*.5,1.4,.22,len,.3)
      }
      break
    case 6: // Pointed tracery framing a hanging bronze bell.
      for(const s of sides)box(trim,s*r*.51,h-.17,.83,r*1.35,.31,.46,-s*.69)
      drum(dark,0,h-.23,.91,.09,2.3)
      for(const [y,rad,height] of [[.64,.49,.31],[.15,.79,.69],[-.42,.92,.51],[-.8,1.13,.24]])
        drum(metal,0,c+y,1.32,rad,height)
      drum(trim,0,c-.93,1.32,1.19,.12)
      gem(glow,0,c-1.26,1.34,.34,.57,.34)
      break
    case 8: // Fractured crown, hot seams and obsidian prongs.
      for(let j=-2;j<=2;j++){
        const y=c+(j%2?1.66:.45)
        gem(dark,j*.89,y,1.53,.81,2.74,.81,-j*.23)
        gem(glow,j*.89,y,.77,.14,1.79,.14,-j*.23)
      }
      ring(metal,0,c,.48,r*.74)
      gem(glow,0,c,.39,.46,1.34,.28)
      break
  }
}

// Recessed passage beds sit behind the collision curb and use the same
// cutaway as the existing bays. Only inlaid wear crosses onto the walk.
export function passageBay(add,p,w,seed,i){
  const {index,trim,stone,dark,metal,glow}=p
  const bed=[0x201f36,0x36272b,0x28312a,0x203737,0x312d35,0x263a56,0x282039,null,0x332225][index]
  const box=(...parts)=>add('box',...parts)
  const post=(c,x,y,z,r,h)=>add('drum',c,x,y,z,r,h,r)
  const h=4.2+(seed%7)*.26
  box(bed,0,1.7,2.78,w+.025,7.8,1.35)
  box(dark,0,h-.26,2.33,w+.04,.46,1.16)
  if(w<3)return
  const left=-w/2+.43
  box(stone,left,h*.46,1.68,.81,h*1.13,1.14)
  for(const y of [.38,h-.49])box(metal,left,y,1.66,.96,.21,1.38)
  box(trim,0,1.4,2.04,w,.13,.18)
  // Break long runs with a recessed shrine or machine. Use a mixed
  // coordinate hash so evenly spaced sections do not repeat in lockstep.
  const pattern=(Math.imul(seed+17*i,0x9e3779b1)>>>28)
  // Frame the recessed instruments. Each stone return meets
  // its pillar and the back course inside the same camera-cut group.
  if((index===0||index===6)&&w>=4.5){
    const span=w*.381,spring=3.56,rise=1.49+.19*(pattern%3)
    const arch=i=>[span*Math.cos(i*Math.PI/9),spring+rise*Math.sin(i*Math.PI/9)]
    for(let i=0;i<9;i++){
      const [a,b]=arch(i),[c,d]=arch(i+1)
      const key=i===4
      box(key?metal:i%2?stone:trim,(a+c)/2,(b+d)/2,1.89,
        Math.hypot(c-a,d-b)+.015,key?.43:.25,key?.92:.63,Math.atan2(d-b,c-a))
    }
    for(const sign of [-1,1]){
      post(stone,sign*span,1.8,1.87,.24,3.6)
      box(metal,sign*span,spring,1.85,.65,.15,.77)
    }
    add('gem',glow,0,spring+rise,1.43,.119,.195,.081)
  }
  // Break up the rectangular crown where the player looks down over it.
  if(index===2||index===5||index===8){
    for(let j=0;j<3;j++){
      const lift=.38+((seed+3*j)%7)*.083
      add(index===5?'gem':'rock',j===1?stone:dark,(j-1)*w*.3,5.38,2.77,w*.17,lift,.61)
    }
  }else{
    const span=w/3
    for(let j=-1;j<=1;j++){
      const cap=(j+pattern)%3===0
      box(cap?stone:bed,j*span,5.61,2.78,span-.045,cap?.32:.144,1.39)
      if(cap)box(metal,j*span,5.59,2.78,.168,.188,1.46)
    }
  }
  if(w>=4 && pattern<6){
    passageRelief(add,p,w,h,pattern)
  }else if(index===2||index===5||index===8){
    for(const s of [-1,1]){
      const rise=h*(.54+((seed+3*s)%6)*.07)
      add('rock',index===2?0x463528:stone,s*w*.22,.36,2.06,w*.28,rise*.61,1.48)
      if(index===2){
        box(0x795435,s*.93,rise*.62,1.98,.44,rise*1.38,.57,-s*.47)
        add('rock',s>0?0x6b7d40:0x395437,s*1.37,rise+.43,2.1,1.51,1.27,1.18)
        add('gem',0xe6a444,s*.74,rise*.65,.72,.21,.52,.19)
      }else if(index===5){
        add('gem',trim,s*1.3,rise*.83,1.57,.31,1.87,.49,-s*.51)
        add('gem',0x639ab2,s*.67,rise+.72,1.77,.61,1.54,.6,s*.32)
      }else{
        post(dark,s*w*.22,rise*.5,1.92,.78,rise)
        post(0xb65431,s*w*.22,rise+.06,1.92,.74,.12)
        add('rock',dark,s*1.2,rise+.44,2.02,.63,.69,.64)
      }
    }
  }else if(index===1||index===3){
    const oak=index===3?0x9a6136:metal
    for(const side of [-1,1]){
      box(oak,side*w*.205,h*.54,1.91,.24,h*.97,.26,side*.58)
      box(stone,side*w*.29,1.97,1.64,.44,3.95,.41)
    }
    add('ring',metal,0,2.84,1.58,.81,.81,.81)
    box(trim,0,2.82,1.56,1.33,.11,.13,.46)
  }else{
    const color=index===0?0x434a8a:index===4?0x8f2438:0x73295c
    box(color,0,h*.6,1.93,w*.35,h*.69,.14)
    box(metal,0,h-.12,1.86,w*.49,.16,.22)
    for(const side of [-1,1])box(trim,side*w*.154,h*.6,1.83,.065,h*.68,.07)
    if(index===4){
      for(const side of [-1,1])box(0xbfc8ce,0,h*.64,1.79,.1,1.45,.11,side*.68)
    }else if(index===6){
      post(metal,0,h*.58,1.51,.38,.79)
      post(trim,0,h*.5,1.51,.52,.12)
    }else{
      add('ring',trim,0,h*.64,1.77,.64,.64,.64)
      add('gem',glow,0,h*.64,1.7,.17,.48,.14)
    }
  }
  if((seed+i)%3===1){
    box(metal,left,2.21,1.02,.54,.67,.65)
    box(glow,left,2.21,.665,.32,.44,.065)
  }
}

// The front lip hides the bottom 1.4 units. Keep the relief above it
// and inside the parent bay so it follows the same camera cutaway.
function passageRelief(add,p,w,h,pattern){
  const {index,trim,stone,dark,metal,glow}=p
  const box=(...args)=>add('box',...args)
  const gem=(...args)=>add('gem',...args)
  const ring=(color,x,y,z,r)=>add('ring',color,x,y,z,r,r,r)
  const y=h*.59+.39,span=Math.min(1.45,w*.27),sign=pattern%2?1:-1
  const sides=[-1,1]
  // Offset masonry joints and alternate weathered faces behind the motif.
  for(let j=0;j<3;j++){
    const seam=sign*(j===1?-.18:.08)*w
    for(const s of sides){
      const edge=s*(w*.5-.48)
      box((j+s+pattern)%3?dark:stone,(edge+seam)/2,1.47+(j+.5)*(h-1.47)/3,2.03,
        Math.abs(edge-seam)-.045,(h-1.47)/3-.045,.22)
    }
  }
  switch(index){
    case 0: // An eclipse with an offset crescent and brass rays.
      ring(trim,0,y,1.65,span*.81)
      add('rock',metal,0,y,1.61,.73,.73,.18)
      add('rock',dark,sign*.21,y+.12,1.38,.65,.65,.17)
      for(const s of sides)gem(glow,s*span,y,1.54,.35,.12,.13)
      break
    case 1: // A bank of stepped furnace vents.
      for(let j=-1;j<=1;j++){
        const rise=1.14+(1+j*sign)*.45
        box(metal,j*.71,1.54+rise/2,1.63,.67,rise,.52)
        box(glow,j*.71,1.54+rise/2,1.34,.34,rise-.31,.07)
        box(trim,j*.71,1.54+rise,1.59,.74,.17,.69)
      }
      break
    case 2: // Roots arch around a hanging fruit cluster.
      for(const s of sides){
        box(0x795435,s*.65,y+.21,1.52,.34,2.14,.41,s*.71)
        add('rock',s>0?0x6b7d40:0x395437,s*.56,y+.94,1.58,.84,.55,.59)
      }
      for(let j=-1;j<=1;j++)gem(j?trim:glow,j*.34,y+.14+j*sign*.22,1.38,.19,.49,.21)
      break
    case 3: // Sluice boards and a pegged crank.
      for(let j=-2;j<=2;j++)box(j%2?0x9a6136:0x653921,j*.5,y,1.73,.47,2.32,.25)
      for(const s of sides)box(metal,0,y+s*.83,1.49,2.77,.18,.25)
      ring(trim,0,y,1.25,.59)
      box(metal,0,y,1.22,1.46,.16,.18,sign*.61)
      box(trim,sign*.53,y+.37,1.02,.17,.17,.47)
      break
    case 4: // A shield between two spearheads.
      gem(0x8f2438,0,y,1.48,.89,1.24,.28)
      gem(trim,0,y,1.21,.49,.77,.16)
      for(const s of sides){
        box(metal,s*span,y,1.62,.13,2.48,.14)
        gem(trim,s*span,y+1.07,1.6,.21,.47,.17)
      }
      break
    case 5: // Icicles below a fractured ledge.
      box(stone,0,h-.42,1.55,span*2.38,.41,.84)
      for(let j=-2;j<=2;j++){
        const len=.53+((j+pattern+4)%5)*.18
        gem(j%2?trim:0x639ab2,j*.46,h-.55-len,1.54,.27,len,.34,j*.068)
      }
      break
    case 6: // Three lancet windows.
      for(let j=-1;j<=1;j++){
        const rise=j?.91:1.39
        gem(trim,j*.71,y,1.72,.39,rise,.16)
        gem(j?0x73295c:glow,j*.71,y,1.56,.29,rise*.81,.13)
      }
      break
    case 8: // Broken lava seams between slabs of black glass.
      for(let j=-2;j<=2;j++){
        const rise=1.09+((j+pattern+3)%4)*.39
        gem(j%2?0xb65431:dark,j*.51,1.69+rise*.36,1.53,.42,rise*.76,.47,sign*.26)
      }
      gem(glow,0,y,1.04,.13,.72,.13,sign*.26)
      break
  }
}

// A unique destination at the north end of each training route. These
// silhouettes replace two regular wall bays, entirely outside the walk.
export function trainingLandmark(add,p){
  const {index,stone,metal,dark,trim,glow}=p
  const box=(...a)=>add('box',...a),ring=(c,x,y,z,r)=>add('ring',c,x,y,z,r,r,r)
  const gold=0xdca558,oak=0x785033
  box(dark,0,3.4,3.4,13,10,1.45)
  for(const y of [.48,1.1,8.25])box(y===1.1?metal:stone,0,y,2.12,13,.49,3.72)
  for(const s of [-1,1]){
    box(index===3?oak:stone,s*5.73,4.49,1.3,1.18,8.85,1.56)
    for(const y of [1.54,7.59,8.64])box(metal,s*5.73,y,1.3,1.45,.31,1.84)
    add('gem',glow,s*5.73,8.91,1.3,.42,.78,.47)
  }
  if(index===0){
    ring(metal,0,5.34,2,3.72)
    ring(trim,0,5.34,2,3.25)
    for(const s of [-1,1]){
      box(gold,s*1.32,5.77,1.1,.42,4.24,.49)
      box(trim,s*.69,3.44,1.1,1.81,.43,.45,-s*.54)
      add('gem',glow,s*1.32,8.31,1.1,.44,1.13,.41)
    }
    box(gold,0,2.24,1.1,.44,1.89,.49)
    add('gem',0x9baff4,0,5.72,1.16,.81,1.87,.67)
  }else if(index===1){
    for(let i=-2;i<=2;i++){
      const h=5.34-Math.abs(i)*.83
      box(metal,2*i,4.32,1.84,1.65,h,.91)
      box(glow,2*i,4.08,1.36,1.24,h-.84,.13)
      for(let j=-1;j<=1;j++)box(dark,2*i+j*.45,4.17,1.22,.14,h-.42,.23)
      box(stone,2*i,4.43+h/2,1.83,1.88,.38,1.21)
    }
    for(const s of [-1,1])box(trim,s*.7,4.42,.5,.21,6.07,.22,s*.43)
    ring(gold,0,5.93,.46,.37)
  }else if(index===2){
    for(const s of [-1,1]){
      box(oak,s*2.89,4.16,1.9,1.29,8.76,1.14,-s*.31)
      for(let j=0;j<3;j++){
        const x=s*(.74+j*1.28),y=3.85+j*1.43
        box(trim,x,y,1.01,.41,2.37,.49,-s*.76)
        box(trim,x-s*.38,y+.68,1.04,.27,1.86,.39,s*.14)
        add('rock',j%2?0x456342:0x648044,x,8.63-j*.54,2.16,2.06,1.6,1.45)
      }
      box(oak,s*2.1,1.52,.73,3.97,.65,1.2,s*.082)
    }
    for(let j=0;j<4;j++)add('gem',0xe89822,0,2.21+j*.81,.88,.26,.54,.24)
  }else{
    ring(oak,0,5,1.56,3.78)
    ring(metal,0,5,1.25,3.14)
    for(let j=0;j<12;j++){
      const a=j*Math.PI/6
      box(oak,1.81*Math.sin(a),5+1.81*Math.cos(a),1.46,.28,3.73,.34,-a)
      box(0x548682,3.72*Math.sin(a),5+3.72*Math.cos(a),1.35,1.38,.53,1.34,-a)
    }
    ring(gold,0,5,.85,.89)
    add('gem',glow,0,5,.83,.55,.57,.47)
  }
}

// Reserve the wall behind the encounter and a return-side beacon at each
// major approach. All local dimensions fit inside a 12 × 6 outboard shelf.
export function chamberSites(d,floor,edges){
  if(d.index<4||d.index===7)return []
  const points=d.points.filter(q=>q.floor===floor),tiles=d.deckTiles.filter(t=>t.floor===floor)
  const rooms=points.filter(q=>q.kind==="Boss"||q.kind==="Mini-boss"||(d.index===4&&q.label==="Cell rats"))
  if(!rooms.length)rooms.push(points.filter(q=>q.kind==='Pack').at(-1))
  const sites=d.index===4&&floor===1?yardSigns(d.room):[]
  for(const q of rooms){
    const room=tiles.find(t=>t.x===q.x&&t.z===q.z)
    const boss=q.kind==='Boss'
    const candidates=[]
    for(const edge of edges){
      const {vertical,side,k,a,b}=edge
      const mid=vertical?q.z:q.x,length=vertical?room.d:room.w
      if(k!==(vertical?q.x:q.z)+side*(vertical?room.w:room.d)/2)continue
      const lo=Math.max(a,mid-length/2),hi=Math.min(b,mid+length/2)
      if(hi-lo<13)continue
      // Put a side beacon close to the opening, never in the opening.
      const u=lo>mid?lo+6.5:hi<mid?hi-6.5:(hi+lo)/2
      const x=vertical?k:u,z=vertical?u:k,dx=vertical?side:0,dz=vertical?0:side
      const cx=x+dx*3.25,cz=z+dz*3.25,rx=vertical?3:6,rz=vertical?6:3
      if(tiles.some(t=>Math.abs(t.x-cx)<rx+t.w/2&&Math.abs(t.z-cz)<rz+t.d/2))continue
      if(points.some(t=>t.kind==='Hazard'&&Math.max(0,Math.abs(t.x-cx)-rx)**2+Math.max(0,Math.abs(t.z-cz)-rz)**2<49))continue
      candidates.push({edge,x,z,dx,dz,u,boss,split:hi-lo<length-.1,north:!vertical&&side<0})
    }
    candidates.sort((a,b)=>Number(b.north)-Number(a.north)||Number(a.split)-Number(b.split))
    const main=candidates[0]
    if(!main)continue
    sites.push(d.index===4&&floor===1?{...main,prop:q.kind==="Pack"?"cells":"ring"}:main)
    if(boss)for(const c of candidates.filter(c=>c!==main&&c.split).slice(0,3))sites.push({...c,beacon:true})
  }
  return sites
}

export function chamberLandmark(add,p,site){
  if(site.prop)return keepProp(add,p,site.prop)
  const {index,dark,stone,metal,trim,glow}=p
  const scale=site.beacon?.63:site.boss?1:.81
  const part=(shape,c,x,y,z,w,h,d,a=0)=>add(shape,c,x*scale,y*scale,z,w*scale,h*scale,d,a)
  const box=(...args)=>part('box',...args)
  const gem=(...args)=>part('gem',...args)
  const sides=[-1,1]
  box(dark,0,1.25,3,11.4,2.7,5)
  box(stone,0,2.64,3,11.6,.5,5.15)
  box(metal,0,2.97,3,10.95,.19,4.95)
  if(index===4){
    // Marshal's signal keep. Paired merlons and a hanging scarlet standard.
    box(stone,0,7.6,3.42,8.94,9.1,3.7)
    for(const s of sides){
      box(dark,s*4,8.14,2.85,2.02,10.38,3.95)
      for(const y of [4,10,13.43])box(metal,s*4,y,2.85,2.31,.29,4.29)
      for(const i of [-1,1])box(stone,s*4+i*.69,14.1,2.85,.86,1.15,4)
      for(const y of [6.1,8.5,11.55])box(glow,s*4,y,.79,.29,1.13,.1)
      box(trim,s*1.68,7.8,1.14,.17,7.65,.22)
      box(0xad3035,s*.81,7.7,1.36,1.6,7.66,.25)
      box(metal,s*.65,8.1,1.06,.29,3.85,.18,-s*.45)
    }
    box(trim,0,11.69,1.17,5,.25,.54)
    gem(glow,0,9.8,.86,.52,.92,.25)
  }else if(index===5){
    // Choir pipes cut into fan-shaped glacier fins.
    for(let j=-3;j<=3;j++){
      const h=14.9-Math.abs(j)*2.38
      gem(j%2?stone:metal,j*1.24,3+h*.45,3.7,1.15,h*.56,1.52,-j*.047)
      part('drum',dark,j*1.18,3+h*.31,1.65,.78,h*.62,.78)
      for(const y of [3.35,3+h*.62])part('drum',trim,j*1.18,y,1.65,.95,.27,.95)
      gem(glow,j*1.18,3.4+h*.62,1.65,.36,.88,.36)
    }
  }else if(index===6){
    // The Juror's balance. The uneven chains carry two distinct pans.
    box(dark,0,8.45,3.45,2.64,10.92,3.4)
    box(metal,0,12.42,1.86,10.7,.43,.6,.12)
    part('ring',trim,0,13,2.45,2.6,2.6,1)
    gem(glow,0,13,1.47,.68,1.48,.43)
    for(const s of sides){
      const y=7.44+s*.94
      for(const i of [-1,1])box(trim,s*4.02+i*.91,(12.42+s*.48+y)/2,1.85,.095,12.47+s*.48-y,.17)
      part('drum',metal,s*4.02,y,1.85,2.77,.38,2.77)
      gem(glow,s*4.02,y+.78,1.85,.61,1.16,.61)
      box(stone,s*2.17,5.57,3.62,1.62,5.1,2.08)
    }
  }else if(index===8){
    // Cinder crown. A row of hot flues opens above the black furnace.
    for(let i=-2;i<=2;i++){
      const h=8.6+Math.abs(i)*1.59
      part('drum',dark,i*2.03,3+h*.5,3.24,2.14,h,3.35)
      for(const y of [4.92,3+h])part('drum',metal,i*2.03,y,3.24,2.27,.41,3.6)
      gem(glow,i*2.03,h+3.7,3.24,.79,2.14,.86,-i*.12)
      box(glow,i*2.03,7.62,1.46,.39,4.51,.24)
    }
    for(const s of sides)box(trim,s*1.58,8.04,1.12,4.52,.46,.55,s*.74)
  }
}
