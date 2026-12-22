// Room-local workstations leave a broad cross through each encounter.
const rooms=[
  [7990,-124,[...[-1,1].flatMap(s=>[-1,1].map(t=>[s*26.5,t*13,3.7,11,'crypt'])),[9,-11,6,2.5,'niche'],[-9,12,6,2.5,'niche'],[10,12,4,2.5,'niche'],[-15,-5,3,3,'offering'],[15,-5,3,3,'offering']]],
  [7867,-99,[[-9,-11,4,3,'chest'],[8,11,4,3,'chest'],[-9,11,3,3,'plinth'],[-5,-6,2.6,2.6,'plinth'],[13,5,2.5,2.5,'plinth']]],
  [7875,-229,[[-7,6,6,2.5,'breach'],[8,7,7,2.5,'breach'],[9,-10,6,2.6,'rack'],[-9,14,6,2.6,'rack']]],
  [8115,-330,[[17,-10,4,8,'store'],[-17,-9,4,9,'store'],[16,11,4,7,'store'],[-16,10,3,7,'store'],[-8,-15,8,1.6,'screen'],[9,-11,7,1.6,'screen'],[9,9,6,1.6,'screen'],[8,-7,5,3,'goods'],[-9,-5,5,3,'goods'],[9,13,6,3,'goods']]]
]
export const westBlocks=rooms.flatMap(([cx,cz,items])=>items.map(([u,v,w,d,type])=>({x:cx+u,z:cz+v,w,d,type})))

export function west(put,lights,silhouette){
  const brass=0xc7944d,gold=0xffcf62,oak=0x794c33,wood=0x543325,ash=0x444944,stone=0x808471
  const black=0x1e2025,ivory=0xdec699,red=0x992f39,amber=0xffae46,purple=0x754470
  const sides=[-1,1],pi=Math.PI
  let seed=2331,x,z
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const add=(shape,c,u,y,v,...args)=>put(shape,c,x+u,y,z+v,...args)
  const box=(...a)=>add('block',...a)
  const pot=(c,u,y,v,r,h,lit=false)=>add('pillar',c,u,y,v,r,h,r,0,0,lit)
  const gem=(c,u,y,v,r,h,lit=false)=>add('gem',c,u,y,v,r,h,r,0,0,lit)
  function lantern(u,y,v){
    pot(black,u,y+.12,v,.8,.24)
    pot(amber,u,y+.54,v,.52,.65,true)
    for(const s of sides)for(const t of sides)box(brass,u+s*.25,y+.54,v+t*.25,.06,.7,.06)
    pot(brass,u,y+.9,v,.78,.13)
    pot(black,u,y+1.02,v,.47,.13)
    add('hoop',brass,u,y+1.2,v,.36,.39,.36)
    lights.push([x+u,y+1.43,z+v,amber])
  }
  function bowl(u,y,v){
    for(let j=0;j<5;j++)pot(j%2?black:brass,u,y+.09+j*.13,v,.73+j*.27,.16)
    pot(amber,u,y+.68,v,1.53,.06,true)
    for(let j=0;j<9;j++){
      const h=.26+rnd()*.7
      gem(j%2?amber:gold,u+.43*Math.cos(j*2),y+.68+h*.35,v+.43*Math.sin(j*2),.31,h,true)
    }
    lights.push([x+u,y+1.7,z+v,amber])
  }
  function crate(u,y,v){
    for(let j=0;j<5;j++)box(j%2?oak:wood,u,y+.14+j*.24,v,1.48,.23,1.19)
    for(const s of sides)box(black,u+s*.54,y+.63,v,.13,1.3,1.27)
    box(brass,u,y+.71,v+.63,.29,.33,.09)
    box(black,u,y+.72,v+.69,.09,.17,.04)
  }
  for(const b of westBlocks){
    x=b.x;z=b.z
    const {w,d,type}=b
    box(ash,0,-.07,0,w+.02,.21,d+.02)
    if(type==='crypt'){
      box(stone,0,.075,0,w,.18,d)
      box(brass,0,.171,0,w,.026,d)
      const done=silhouette?.(x,z,w,d,6.4,'Crypt arcade')
      const s=x<7990?1:-1
      box(black,-s*1.27,3,0,.68,6,10.97)
      for(let j=-1;j<=1;j++){
        const v=j*3.53
        for(let k=0;k<11;k++){
          const a=(k+.5)*pi/11
          box(k===5?brass:k%2?stone:ash,-s*.52,4.18+1.66*Math.sin(a),v+1.66*Math.cos(a),.52,.71,1.31,pi/2,a-pi/2)
        }
        for(const t of sides){
          pot(stone,-s*.38,2.17,v+t*1.66,.57,4.25)
          for(const h of [.31,.58,3.86,4.16])pot(h===3.86?brass:ash,-s*.38,h,v+t*1.66,.73,.22)
        }
        for(const y of [.4,2.22]){
          box(stone,.24*s,y,v,2.78,.43,3.14)
          box(brass,1.65*s,y,v,.09,.14,3.08)
          box(ash,.28*s,y+.52,v,2.38,.67,2.71)
          box(stone,.28*s,y+.91,v,2.56,.14,2.81)
          add('chip',ivory,.65*s,y+1.19,v-.87,.63,.54,.62)
          add('chip',ivory,.65*s,y+1.16,v+.26,.66,.42,1.74)
          for(let i=0;i<5;i++)box(brass,.65*s,y+1.25,v-.32+i*.26,.71,.12,.077)
          gem(gold,1.49*s,y+.56,v,.34,.51)
        }
        gem(amber,-s*.43,4.74,v,.49,1.13,true)
        if(j===0)lights.push([x+s*1.87,4.58,z,amber])
      }
      box(ash,-s*.43,6.12,0,2.09,.36,11.2)
      box(brass,-s*.43,6.31,0,2.22,.12,11.36)
      done?.()
    }else if(type==='store'){
      const s=x<8115?1:-1
      for(const t of sides){
        pot(wood,-s*1.08,2.24,t*(d/2-.26),.3,4.42)
        gem(brass,-s*1.08,4.64,t*(d/2-.26),.44,.76)
        pot(oak,s*1.23,1.59,t*(d/2-.26),.21,3.19)
      }
      for(let i=0;i<16;i++){
          if(z<-330&&s<0&&i>6&&i<12)continue
          const v=(i-7.5)*d/16,c=i%4===0?0xb28564:i%2?(s<0?0x416458:z<-330?0x833025:purple):0x553451
        box(c,0,3.63,v,3.53,.14,d/16+.012,0,-s*.38)
        box(c,1.58*s,2.85,v,.12,.51+rnd()*.42,d/16+.012)
        box(brass,s*1.59,2.59,v,.14,.064,d/16)
      }
      for(let i=-1;i<=1;i++){
        const v=i*1.92
        if(i===1){
          for(const t of sides){
            pot(oak,t*.67,.92,v,1.26,1.79)
            for(const h of [.22,.83,1.6])pot(black,t*.67,h,v,1.35,.14)
          }
        }else{
          crate(-s*.48,.05,v)
          if(i===0)crate(-s*.48,1.32,v)
          for(let k=0;k<6;k++)pot(gold,s*(.61+rnd()*.5),.16,v+rnd()-.5,.26,.25+rnd()*.32)
        }
      }
      lantern(s*1.1,.09,-d/2+.55)
    }else if(type==='niche'){
      const count=w/2
      box(black,0,1.94,-.49,w,3.8,.73)
      for(let j=0;j<=count;j++){
        const u=-w/2+j*2
        pot(stone,u,1.69,-.04,.46,3.31)
        for(const y of [.24,.47,2.71,2.92])pot(y===2.71?brass:ash,u,y,-.04,.61,.17)
        if(j===count)break
        for(let i=0;i<9;i++){
          const a=(i+.5)*pi/9
          box(i===4?brass:i%2?stone:ash,u+1+.95*Math.cos(a),2.67+.95*Math.sin(a),-.02,.38,.46,.69,0,a-pi/2)
        }
        for(const y of [.38,1.61]){
          box(stone,u+1,y,.15,1.72,.18,1.24)
          box(brass,u+1,y,.78,1.59,.074,.05)
          pot(j%2?0x945b42:0x467877,u+1,y+.59,.26,.81,.83)
          for(const h of [.23,.75,.96])pot(brass,u+1,y+h,.26,h===.96?.49:.86,.09)
          gem(gold,u+1,y+.56,.68,.24,.39)
          for(const s of sides)pot(ivory,u+1+s*.57,y+.32,.45,.12,.42)
        }
      }
      box(ash,0,3.97,-.2,w+.27,.32,1.43)
      box(brass,0,4.17,-.2,w+.42,.09,1.52)
      bowl(0,4.22,-.2)
    }else if(type==='offering'){
      for(let i=0;i<5;i++)pot(i%2?stone:ash,0,.13+i*.22,0,2.94-i*.33,.24)
      bowl(0,1.12,0)
    }else if(type==='plinth'){
      for(const [j,r] of [2.46,2.18,1.72,1.68,2.09,2.32].entries())pot(j===4?brass:j%2?stone:ash,0,.15+j*.25,0,r,.26)
      pot(black,0,1.56,0,1.88,.05)
      for(let i=0;i<6;i++)box(brass,rnd()-.5,1.63,rnd()-.5,.17,.09,.39,rnd()*pi)
    }else if(type==='chest'){
      for(const s of sides){
        for(let j=0;j<5;j++){
          if(s<0)box(j%2?oak:wood,0,.19+j*.21,s*.88,3.44,.19,.15)
          else for(const t of sides)box(j%2?oak:wood,t*1.37,.19+j*.21,.88,.72+rnd()*.61,.19,.15,0,t*j*.047)
          box(j%2?wood:oak,s*1.66,.19+j*.21,0,.15,.2,1.69)
        }
        box(black,s*1.12,.61,0,.21,1.17,2.01)
        for(let k=0;k<4;k++)box(k%2?oak:wood,s*.84,1.26+k*.25,-.89,1.68,.24,.22,0,s*.13)
        box(brass,s*1.12,1.62,-.76,.19,1.22,.09,0,s*.13)
      }
      for(let k=0;k<105;k++){
        const t=k/105,side=x<7867?-1:1
        pot(k%4?gold:brass,t*t*side*6+(rnd()-.5)*2,.087+rnd()*.12,1+t*3+rnd()*1.3,.33,.094,k%14===0)
      }
      for(let k=0;k<19;k++)box(k%2?wood:oak,(rnd()-.5)*5,.14+rnd()*.15,1.4+rnd()*2,.13,.14,.48+rnd()*1.63,rnd()*pi)
      box(brass,0,.18,1.99,.48,.58,.13,0,.46)
      box(black,0,.18,2.08,.15,.27,.07)
      for(let j=0;j<38;j++)pot(j%3?gold:brass,rnd()*2.7-1.35,1.05,rnd()*1.39-.69,.29,.11+rnd()*.51)
      for(let j=0;j<9;j++)box(j%2?oak:wood,rnd()*3-1.5,.11+j*.015,1.42+rnd()*1.2,.19,.14,.4+rnd(),rnd()*3)
    }else if(type==='rack'||type==='breach'){
      for(const y of [.62,1.65])box(wood,0,y,-.37,w,.32,.41)
      for(let j=0;j<w;j++){
        const u=j-(w-1)/2,h=type==='rack'?3.3+rnd()*1.44:1.36+rnd()*1.52
        const tilt=type==='rack'?0:(rnd()-.5)*.45
        box(j%2?oak:wood,u,h/2,0,.36,h,.35,0,tilt)
        gem(type==='rack'?stone:oak,u-Math.sin(tilt)*h/2,h+.22,0,.47,.75)
        for(const y of [.61,1.63])add('chip',brass,u,y,.21,.16,.16,.16)
      }
      if(type==='rack'){
        for(let i=-1;i<=1;i++){
          const u=i*1.87
          if(i===(x<7875?1:-1)){
            pot(brass,u,.17,1.85,1.93,.21)
            pot(red,u,.31,1.85,1.73,.16)
            pot(black,u,.45,1.85,.59,.17)
            for(let k=0;k<8;k++)box(oak,u+rnd()*2-1,.12+rnd()*.1,1+rnd()*2,.14,.14,.75+rnd(),rnd()*pi)
            continue
          }
          box(brass,u,1.36,.31,1.72,1.86,.22)
          box(red,u,1.36,.45,1.54,1.71,.11)
          add('hoop',gold,u,1.43,.55,1.18,1.18,.99)
          gem(brass,u,1.43,.59,.65,1.29)
          for(const s of sides)for(const t of sides)gem(ivory,u+s*.61,1.43+t*.63,.54,.11,.15)
        }
      }else for(const s of sides)box(wood,s*w*.24,1.04,.36,.28,w*.52,.28,0,s*1.05)
    }else if(type==='screen'){
      for(const s of sides){
        pot(oak,s*(w/2-.3),1.97,0,.31,3.93)
        gem(brass,s*(w/2-.3),4.15,0,.42,.79)
      }
      box(wood,0,3.55,0,w,.18,.18)
      for(let j=0;j<22;j++){
        const u=(j-10.5)*(w-.6)/22,v=.14*Math.sin(j*1.13),h=2.45+rnd()*.4+.29*Math.cos(j*.58)
        box(j%3?purple:0x533052,u,3.52-h/2,v,(w-.6)/22+.02,h,.08)
        box(brass,u,3.54-h,v+.05,(w-.6)/22,.105,.09)
        if(j%5===1)gem(gold,u,2.8,v+.08,.15,.49)
      }
      lantern(w/2-.64,.04,.58)
    }else{
      for(let j=-1;j<=1;j++)crate(j*1.52,.03,-.61)
      crate(-.76,1.32,-.58)
      for(let i=0;i<7;i++){
        const u=-1.8+i*.49
        add('chip',i%2?0xbc9161:0x996b46,u,.42,.59,.77,.9,.75)
        pot(brass,u,.77,.59,.3,.11)
        gem(ivory,u,.94,.59,.41,.32)
      }
      for(let j=0;j<14;j++)pot(gold,.22+rnd()*1.82,1.42,-.6+rnd()*.78,.27,.18+rnd()*.36)
      lantern(1.92,.04,.76)
    }
  }
  x=7990;z=-124
  for(const s of sides)for(let i=-3;i<=3;i++){
    const u=s*5.22,v=i*3.17
    pot(black,u,.045,v,1.02,.097)
    pot(brass,u,.109,v,.84,.052)
    pot(amber,u,.141,v,.64,.027,true)
    for(let j=-1;j<=1;j++)box(ash,u+j*.18,.167,v,.052,.039,.63)
  }
  x=7867;z=-99
  for(let i=0;i<175;i++){
    const t=i/175,u=-8+17*t+Math.sin(t*8)*2,v=9-16*t+1.7*Math.sin(t*7)
    pot(i%4?gold:brass,u+(rnd()-.5)*1.7,.07+rnd()*.043,v+(rnd()-.5)*1.8,.18+rnd()*.15,.064,i%13===0)
  }
  x=7875;z=-229
  for(const s of sides){
    box(wood,s*5,.17,10,.19,.19,6.4,s*.8)
    for(let i=0;i<12;i++){
      const a=s*.8,v=(i-5.5)*.22+1.42,u=s*(1.21+rnd()*.13)
      box(i%3?red:0x732527,s*5+u*Math.cos(a)+v*Math.sin(a),.096,10-u*Math.sin(a)+v*Math.cos(a),2.51,.08,.235,a)
    }
    for(let j=0;j<14;j++)box(j%2?wood:oak,s*(2+rnd()*2.4),.09+rnd()*.14,5+rnd()*3,.18,.14,.57+rnd()*1.31,rnd()*pi)
  }

  // Rope-wrapped ends mark the crossing. Keep the approach and landing clear.
  x=8107;z=-321
  for(const s of sides){
    const u=s*4.54
    pot(wood,u,1.14,0,.78,2.28)
    for(const y of [.29,.54,1.53,1.74,2.17])pot(y===2.17?brass:ivory,u,y,0,.88,.13)
    lantern(u,2.25,0)
    for(let i=0;i<7;i++)box(wood,s*(1.76+.37*i),.63,0,.33,1.1,.32,0,.08*Math.sin(i))
    for(let i=0;i<5;i++)box(brass,s*(1.76+.5*i),.72,.18,.11,.54,.07,0,s*.45)
  }
  for(let i=0;i<10;i++)box(i%2?oak:wood,0,.014,1.1+i*.34,3.34,.022,.31)
}

