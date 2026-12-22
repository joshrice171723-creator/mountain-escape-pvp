const finishes=[
  null,
  {stone:0x60717a,dark:0x26383e,trim:0xb4b6ad,metal:0x947654,glow:0xffb451,tint:0xc6dfea,wet:0x354f50,oak:0x614634},
  {stone:0x826149,dark:0x392a26,trim:0xb45b46,metal:0x68686a,glow:0xffc580,tint:0xffc38a,wet:0x493933,oak:0xab7844},
  {stone:0x393a46,dark:0x191a25,trim:0xe2bc72,metal:0xb18744,glow:0xffda87,tint:0xb9b6c9,wet:0x262732,oak:0x554032}
]
export const keepFinish=floor=>finishes[floor]

// Local Z is outboard. Reuse the wall's instance buffers and camera cut.
export function keepWall(add,p,w,seed,floor,passage,jamb=false){
  const box=(...args)=>add('box',...args)
  const dressed=(...args)=>add('dressed',...args)
  const h=(passage?4.8:5.55)+.18*(seed%3)
  const ruined=w>4.6&&seed%5===1
  const stone=[0,0xabb8bd,0xc5ab91,0x858695][floor]
  const edge=[0,0x83949c,0xa48b72,0x696976][floor]
  // Leave enough reveal in front of the masonry for the projecting piers.
  add('ashlar',stone,0,h/2-.12,1.81,w,h+.24,1.8)
  // A narrow return closes the void between two perpendicular piers.
  for(const side of [-1,1])box(p.dark,side*(w/2-.11),h/2,.54,.22,h,1.06)
  add('ashlar',floor===2?0xa68369:0x84898c,0,.29,.79,w,.58,.52)
  box(edge,0,.64,.74,w,.13,.68)
  if(!jamb){
    box(p.dark,0,h-.36,.83,w,.23,.32)
    box(edge,0,h-.19,.76,w,.13,.54)
  }
  if(w<2.8){
    box(p.stone,0,h+.06,1.72,w,.21,2.37)
    return
  }
  for(const side of [-1,1]){
    const x=side*(w/2-.41)
    // Battered foot, stepped shaft and corbel below the coping.
    dressed(stone,x,h*.49,.68,.62,h*.98,.91)
    for(const y of [1.19,h-1.04])box(p.dark,x,y,.52,.66,.094,.69)
    box(p.metal,x,h-1.08,.16,.21,.19,.10)
    dressed(edge,x,.43,.56,.81,.86,1.03)
    box(edge,x,.92,.55,.78,.17,.99)
    box(edge,x,h-.72,.61,.72,.2,.93)
    box(p.stone,x,h-.43,.56,.77,.36,1)
    box(edge,x,h-.18,.56,.81,.16,1.03)
    box(p.stone,x,h+.37,1.13,.74,.68,1.39)
    box(edge,x,h+.76,1.13,.81,.13,1.52)
    const broken=ruined&&side===1
    const tiles=Math.ceil(w/2.8),width=w/(2*tiles)
    for(let j=0;j<tiles;j++){
      const high=broken&&j===0
      box(j%2?p.stone:edge,side*(j+.5)*width,h+.055-(high?.08:0),1.58,width-.036,.21,2.56,high?-.069:0)
    }
  }
  // A solid reveal at the two threshold corners keeps the hall's gate
  // timbers from projecting through a grille or a window.
  if(jamb){
    // The gate is seen nearly edge-on. Carry the projecting face down to
    // its footing and up to a continuous lintel, including the end stones.
    const count=Math.max(2,Math.round(w/1.75)),span=(w-1.6)/count
    const ash=0x898e89
    for(const y of [.34,h-.28]){
      for(let j=0;j<count;j++){
        const x=(j-(count-1)/2)*span
        dressed(j%2?ash:stone,x,y,.58,span-.018,.67,1.13)
      }
    }
    box(p.dark,0,.69,.55,w-1.58,.085,1.09)
    box(p.dark,0,h-.65,.55,w-1.58,.12,1.09)
    box(edge,0,h+.06,.32,w-.06,.2,.6)
    for(let j=0;j<count;j++){
      const x=(j-(count-1)/2)*span
      dressed(j%2?stone:edge,x,(h+.08)/2,.53,span-.03,h-1.32,.87)
      for(const y of [1.1,h-1.06]){
        box(p.dark,x,y,.073,span,.19,.105)
        box(p.metal,x,y,.003,.125,.13,.074)
      }
    }
    return
  }
  // Lancet surrounds. The two raking stones meet above a recessed slit.
  const wide=w>=5.3
  // Adjacent bays often share the same seed modulo three. Break the rhythm
  // with recessed prison grilles, timber braces and command hangings.
  const motif=Math.imul(seed^seed>>>5,1597334677)>>>29
  const panel=wide&&motif<4
  const paired=wide&&!panel&&motif!==4
  if(panel){
    const oak=0x694633,iron=0x282529
    if(floor===1){
      const span=w*.54
      box(0x161921,0,2.55,.86,span,2.3,.16)
      for(const side of [-1,1]){
        dressed(stone,side*(span/2+.12),2.53,.69,.25,2.72,.48)
        box(edge,0,2.55+side*1.25,.66,span+.72,.24,.52)
        box(p.dark,0,2.55+side*1.4,.69,span+.88,.08,.56)
        for(const end of [-1,1])box(p.metal,end*(span/2+.12),2.55+side*1.25,.35,.27,.23,.12)
        box(p.metal,0,2.55+side*.64,.48,span+.12,.1,.12)
      }
      for(let i=-4;i<=4;i++)box(iron,i*span/9,2.55,.59,.09,2.3,.13)
      if(motif%2)for(const side of [-1,1])
        box(oak,0,2.51+side*.32,.31,span+.36,.21,.12,side*.21)
    }else if(floor===2){
      const width=w-1.74,dy=h-2.33
      for(const side of [-1,1]){
        box(oak,0,1.26+(side+1)*dy/2,.58,width,.34,.45)
        box(oak,side*width*.24,1.26+dy/2,.61,.36,Math.hypot(width*.48,dy),.37,side*Math.atan2(width*.48,dy))
        for(const sign of [-1,1])box(iron,sign*(width*.5-.3),1.26+(side+1)*dy/2,.32,.32,.4,.12)
      }
    }else{
      box(p.metal,0,h-.84,.56,3.65,.12,.3)
      for(let i=-2;i<=2;i++)
        box(i%2?0x74202c:0x941e31,i*.52,h-2.27+.08*Math.abs(i),.61,.52,2.81-.16*Math.abs(i),.18)
      for(const side of [-1,1]){
        box(p.trim,side*.26,h-2.23,.46,.15,1.12,.13,side*.53)
        box(p.metal,side*1.25,h-2.09,.46,.08,2.43,.1)
      }
    }
  }
  for(const x of panel?[]:paired?[-w*.209,w*.209]:[0]){
    const sill=h*.3,top=h-.94,r=Math.min(.57,(w-1.8)*.35)
    const y=top-r*1.38
    box(0x15171e,x,(sill+y)/2,.85,r*1.78,y-sill,.19)
    box(p.metal,x,(sill+y)/2,.728,.24,y-sill,.106)
    box(p.glow,x,(sill+y)/2,.661,.09,y-sill-.14,.044)
    for(const s of [-1,1]){
      dressed(stone,x+s*r,(sill+y)/2,.74,.17,y-sill,.36)
      box(edge,x+s*r*.5,y+r*.68,.74,.18,r*1.76,.36,s*.632)
      box(p.stone,x+s*r,y,.7,.25,.17,.43)
    }
    box(p.metal,x,top,.69,.23,.29,.45)
    box(p.dark,x,sill-.17,.69,2*r+.23,.11,.43)
    box(edge,x,sill,.64,2*r+.39,.2,.57)
  }
  if(paired||panel&&floor===2){
    box(p.metal,0,2.12,.78,.26,1.12,.34)
    box(p.dark,0,1.94,.48,.18,.19,.71)
    add('drum',p.metal,0,2.14,.32,.24,.28,.24)
    add('gem',p.glow,0,2.53,.32,.19,.43,.19)
    add('gem',0xffe2a0,.035,2.46,.19,.11,.24,.1)
  }
  if(ruined){
    for(let j=-1;j<=1;j++)
      add('rock',j?p.stone:edge,j*.39,h+.24,1.33+j*.33,.33,.28,.45)
    box(p.oak,.06,h+.47,1.5,2.26,.22,.31,-.23)
  }else if(floor===2&&paired){
    box(p.oak,0,h-.57,.49,1.22,.15,.23)
    for(let i=-1;i<=1;i++)box(i?0x8f3f37:p.trim,i*.31,h-1.13,.53,.3,i?1.05:1.29,.1)
  }
}
