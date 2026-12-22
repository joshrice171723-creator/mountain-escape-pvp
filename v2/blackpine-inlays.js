// The keep has three level decks. Paint directly into the existing shadow
// buffer, beneath the warning discs (+.09). No new materials or point lights.
import {Color} from 'three'
import {undergroundHeight} from './dungeon-height.js'

const sides=[-1,1]
const iron=0x211f28,bronze=0x996435,gold=0xe8ba70,ivory=0xffe6b8
const tau=2*Math.PI

function painter(points,colors,{x,z}){
  const y=undergroundHeight(x,z)+.026,tint=new Color()
  function polygon(color,opacity,...corners){
    tint.setHex(color)
    for(let i=2;i<corners.length;i++)for(const [u,v,weight=1] of [corners[0],corners[i-1],corners[i]]){
      points.push(x+u,y,z+v)
      colors.push(tint.r,tint.g,tint.b,opacity*weight)
    }
  }
  function bar(color,opacity,u,v,w,h,angle=0){
    const c=Math.cos(angle),s=Math.sin(angle)
    const corner=(i,j)=>[u+(c*w*i-s*h*j)/2,v+(s*w*i+c*h*j)/2]
    polygon(color,opacity,corner(-1,-1),corner(1,-1),corner(1,1),corner(-1,1))
  }
  function rim(color,opacity,u,v,rx,rz,width,n=16,start=0,end=tau){
    const at=(i,d)=>[u+(rx-d)*Math.cos(i),v+(rz-d)*Math.sin(i)]
    for(let i=0;i<n;i++){
      const a=start+(end-start)*i/n,b=start+(end-start)*(i+1)/n
      polygon(color,opacity,at(a,0),at(b,0),at(b,width),at(a,width))
    }
  }
  // Feather a local reflection or contact shadow into the existing wash.
  function pool(color,opacity,u,v,w,h){
    const edge=i=>[u+w*Math.cos(tau*i/16),v+h*Math.sin(tau*i/16),0]
    for(let i=0;i<16;i++)polygon(color,opacity,[u,v],edge(i),edge(i+1))
  }
  return {polygon,bar,rim,pool}
}

// A scuffed oak hatch, a broken chain and prisoners' chalk tallies.
function cells({bar,rim,pool}){
  pool(0x0c0c12,.68,0,0,4.6,3.9)
  bar(iron,.58,0,0,4.96,4.96)
  for(let i=-3;i<=3;i++){
    bar(i%2?0x4c362b:0x6c4730,.72,i*.65,0,.61,4.52)
    bar(0xc69460,.57,i*.65-.26,0,.04,4.44)
  }
  for(const s of sides){
    bar(iron,.95,0,s*1.91,4.72,.4)
    for(let i=-3;i<=3;i++)bar(gold,.79,i*.64,s*1.91,.12,.12,.78)
    for(let i=0;i<5;i++){
      const u=s*(2.51+i*.89),v=s*.14*Math.sin(i*1.64)
      const r=i%2?.19:.38
      rim(iron,.94,u,v,.67,r,.14,12)
      rim(0xa3a6a3,.92,u,v-.04,.64,r-.02,.065,12)
    }
    rim(iron,.93,s*7.1,0,.99,.96,.28,15,.46+(s<0?Math.PI:0),tau-.46+(s<0?Math.PI:0))
    rim(gold,.86,s*7.1,0,.93,.9,.08,15,.46+(s<0?Math.PI:0),tau-.46+(s<0?Math.PI:0))
    for(let j=0;j<2;j++){
      const x=s*(3.53+j*2.15),z=s*(2.3+j*.32)
      for(let i=0;i<4;i++){
        const u=x+(i-1.5)*.34,v=z+.07*Math.cos(i+j)
        bar(0xe6ead7,.61,u,v,.078,1.1+i*.05,.09*i-.16)
        bar(0xe6ead7,.29,u+.022,v+.1,.109,.74,.09*i-.14)
      }
      bar(0xe6ead7,.75,x,z,1.9,.087,-.6*s)
    }
  }
  pool(0xffb64d,.21,0,0,3.76,3.53)
}

// Worn rails, iron bolt heads and a timber wheel. The brake sits across
// the eastern passage, so its grooves run perpendicular to the cart's.
function winch({bar,rim,pool},brake){
  pool(0x160e14,.75,0,0,5.8,5.8)
  const along=(u,v,color,alpha,w,h)=>brake?bar(color,alpha,v,u,h,w):bar(color,alpha,u,v,w,h)
  for(const side of sides){
    const x=side*1.87
    for(let i=-5;i<=5;i++){
      const z=i*1.82,fade=1-.14*Math.abs(i)
      along(x,z,iron,.91*fade,.51,1.8)
      along(x-side*.13,z,0xc39666,.85*fade,.086,1.78)
      along(x,z,bronze,.73*fade,.15,1.63)
      along(x,z-.8,iron,.84*fade,.67,.24)
      along(x,z-.8,ivory,.82*fade,.12,.12)
    }
  }
  for(let i=0;i<12;i++){
    const a=tau*i/12,c=Math.cos(a),s=Math.sin(a)
    bar(iron,.85,c*2.3,s*2.3,1.83,.38,a)
    bar(bronze,.97,c*2.3,s*2.3,1.78,.21,a)
    bar(gold,.72,c*2.3,s*2.3,1.72,.056,a)
  }
  rim(iron,.95,0,0,3.55,3.55,.57,24)
  rim(bronze,.94,0,0,3.43,3.43,.36,24)
  rim(gold,.94,0,0,3.32,3.32,.12,24)
  if(brake)for(const s of sides){
    bar(iron,.98,s*3.56,0,1.16,2.45)
    bar(0xb88048,.9,s*3.56,0,.78,2.08)
    for(const v of sides)bar(ivory,.81,s*3.56,v*.65,.24,.24,.78)
  }
  pool(0xffb147,.19,0,0,4,4)
}

// Recessed brass steps narrow into the landing on the ascending side.
// Dark returns and lighter nosings give the reverse flight a different read.
function landing({bar,polygon,pool},up){
  pool(iron,.66,0,0,4.59,5.48)
  for(const s of sides){
    const metal=up?gold:0xa1beca
    for(let i=0;i<5;i++){
      const z=s*(1.86+i*.67),w=up?3.2+.51*i:5.22-.51*i
      bar(iron,.72,0,z,w,.65)
      bar(up?0xb1895f:0x748390,.63,0,z,w-.24,.43)
      bar(metal,.92,0,z+s*(up?.22:-.22),w-.2,.085)
      for(const side of sides)bar(iron,.82,side*(w/2-.32),z,.12,.12,.785)
    }
    polygon(iron,.7,[s*1.81,-1.48],[s*3.29,-1.99],[s*3.29,1.99],[s*1.81,1.48])
    for(let i=-1;i<=1;i++)bar(metal,.88,s*2.52,i*.74,.4,.4,.785)
  }
  pool(up?0xffd782:0x92bae6,.17,0,0,4.66,4.32)
}

// Two torn swallowtails identify the captains. The marshal's command
// carpet carries a drum and crossed sticks, far from the return lift.
function standard({bar,polygon,rim,pool},floor){
  const marshal=floor===3
  const cloth=[null,0x24444b,0x6b2233,0x242741][floor]
  const piping=[null,0xb7cbc6,0xe4b26e,0xf4ca76][floor]
  const hem=marshal?4.18:3.32
  bar(0x0c0c10,.52,0,0,2*hem+.15,11.79)
  bar(cloth,.77,0,0,2*hem,11.6)
  for(const s of sides){
    const x=s*(hem-.4)
    bar(iron,.8,x,0,.64,11.6)
    for(const edge of sides)bar(piping,.87,x+edge*.24,0,.08,11.6)
    for(let i=-6;i<=6;i++)bar(piping,.81,x,i*.89,.23,.23,.785)
    bar(piping,.86,0,s*5.53,hem*2,.13)
    bar(piping,.7,0,s*5.24,hem*2,.058)
    if(marshal){
      for(let j=-12;j<=12;j++){
        const length=.48+.18*Math.cos(j*17)
        bar(j%3?bronze:gold,.86,j*.32,s*(5.78+length/2),.19,length)
      }
    }else{
      for(const side of sides){
        const tip=side*(hem-.81),end=s*(side===s?8.6:7.81)
        polygon(cloth,.82,[0,s*5.8],[side*hem,s*5.8],[tip,end])
        polygon(piping,.83,[side*hem,s*5.8],[side*(hem-.2),s*5.8],[tip,end])
        // Uneven splits and strips of the surviving selvedge.
        polygon(iron,.71,[side*1.36,s*5.8],[side*1.74,s*5.8],[tip,end])
        for(let k=0;k<3;k++){
          const edge=5.8+(Math.abs(end)-5.8)*(.31+k*.17)
          polygon(0x17131b,.68,[side*(1.5+.41*k),s*edge],[tip*.94,s*(edge+.22)],[tip*.84,s*5.8,0])
        }
      }
    }
  }
  if(marshal){
    // Rope tensioners, struck head and a polished lower rim.
    bar(iron,.86,0,0,5.66,3.42)
    for(let i=-3;i<=3;i++){
      bar(i%2?0x73492a:0x805835,.89,i*.76,.14,.72,2.81)
      bar(gold,.89,i*.76,0,.105,2.98,i%2?.246:-.246)
    }
    for(const z of [-1.58,1.53])bar(piping,.95,0,z,5.74,.27)
    rim(piping,.94,0,-1.6,2.87,.89,.18,24)
    for(const s of sides){
      bar(gold,.96,s*1.12,-3.6,.18,3.12,-s*.66)
      bar(ivory,.93,s*.21,-2.43,.46,.46,.785)
      // Curved laurel sprigs below the drum.
      rim(gold,.74,0,2.37,2.47,1.97,.074,10,s>0?.17:Math.PI/2,s>0?Math.PI/2:Math.PI-.17)
      for(let i=0;i<5;i++){
        const a=.29+i*.245,u=s*2.47*Math.cos(a),v=2.37+1.97*Math.sin(a)
        for(const j of sides)
          polygon(piping,.82,[u,v],[u+s*.32,v-.13],[u+s*(.26+j*.32),v-.57],[u+j*s*.16,v-.28])
      }
    }
  }else if(floor===1){
    // Match the barred gate on the gaoler's wall sconces.
    for(let i=-2;i<=2;i++){
      const x=i*.91
      bar(piping,.8,x,-.38,.21,5.75)
      polygon(piping,.86,[x-.36,2.42],[x+.36,2.42],[x,3.31])
    }
    for(const z of [-2.56,-.72,1.37])bar(piping,.84,0,z,4.83,.24)
  }else{
    for(const s of sides){
      bar(piping,.91,0,0,.21,7.64,s*.53)
      const x=s*1.95
      polygon(piping,.93,[x,-4.42],[x-.52,-2.98],[x+.52,-2.98])
      for(let i=0;i<3;i++)bar(piping,.86,s*(1.43+i*.21),2.48+i*.35,.97,.22,-s*.68)
    }
  }
  // Weather the weave across the embroidery as well as the cloth. Small
  // irregular folds catch light on one side and shadow the neighbouring weft.
  for(let i=0;i<62;i++){
    const z=(i+.5)*11.6/62-5.8,x=.79*hem*Math.sin(i*3.1+floor)
    const len=Math.min(hem-Math.abs(x),.95+.52*Math.cos(i*41))
    bar(i%3?0x130d1c:0xc09668,.22,x,z,len*1.9,.021+.014*Math.sin(i))
  }
  for(let i=0;i<7;i++){
    const z=-4.89+i*1.48+.34*Math.cos(i*3.42),x=(i%2?-1:1)*hem
    const tip=[-x*.58,z+.82*Math.sin(8.7*i),0]
    polygon(0x120d1c,.56,[x,z],[x,z+.46,0],tip)
    polygon(0xceaa86,.21,[x,z-.19,0],[x,z],tip)
  }
  pool(0x1d1122,.36,-hem*.43,2.46,hem*.77,3.54)
  pool(0x180c15,.41,hem*.35,-3,hem*.73,2.72)
}

export function keepInlays(d,floor,points,colors){
  for(const q of d.points){
    if(q.floor!==floor)continue
    const draw=painter(points,colors,q)
    if(q.kind==='Mini-boss'||q.kind==='Boss')standard(draw,floor)
    if(q.label==='Release captive')cells(draw)
    if(q.label==='Shield cart'||q.label==='Cart brake')winch(draw,q.label==='Cart brake')
  }
  for(const gate of d.gates)if(gate.floor===floor&&gate.kind==='stair')
    landing(painter(points,colors,gate),gate.nextFloor>floor)
}

// Keep the feet in the obstacle's own batch, independent of the three
// shield panels the camera may hide. All metalwork stays inside the blocker.
export function keepCover(place,t){
  const {x,z}=t
  if(t.kind==='Screen'){
    for(let i=-2;i<=2;i++)
      place('box',i%2?0x432a23:0x573628,x+i*.54,.029,z,.52,.012,2.72)
    for(const s of sides){
      place('box',0xb4824c,x+s*1.39,.038,z,.17,.024,2.96)
      place('box',0xb4824c,x,.038,z+s*1.39,2.66,.024,.17)
      place('box',0x9f744b,x,.043,z,.12,.012,3.52,0,s*.785)
      for(const j of sides)place('box',0xf0cb89,x+s*1.31,.057,z+j*1.31,.26,.025,.26)
    }
  }
  if(t.kind==='Rail'){
    // Oak and iron crossbars with the marshal's red-and-gold field sign.
    // Turn the whole assembly with the five blocked cells.
    const vertical=t.d>t.w
    const piece=(kind,color,a,y,b,w,h,d,roll=0)=>{
      place(kind,color,x+(vertical?-b:a),y,z+(vertical?a:b),w,h,d,roll,vertical?-Math.PI/2:0)
    }
    for(const y of [.22,.595]){
      piece('box',y>.3?0x844324:0x5b3020,0,y,0,4.25,.175,.235)
      piece('box',y>.3?0xb1753c:0x70412a,0,y+.09,0,4.25,.028,.211)
    }
    piece('box',bronze,0,.714,0,4.06,.045,.149)
    for(let i=-2;i<=2;i++){
      piece('box',iron,i*.84,.4,0,.107,.615,.278)
      piece('box',gold,i*.84,.725,0,.153,.048,.28)
      if(i)piece('box',bronze,i*.84-Math.sign(i)*.41,.407,0,.095,.82,.104,Math.sign(i)*1.09)
    }
    for(const s of sides){
      for(const j of [-2,-1,1,2]){
        for(const y of [.21,.6])piece('gem',gold,j*.84,y,s*.151,.053,.052,.04)
      }
      for(const j of [-1,0,1]){
        const u=j*1.26
        piece('box',iron,u,.429,s*.168,.526,.487,.071)
        piece('box',bronze,u,.431,s*.209,.472,.457,.039)
        piece('box',j?0x822c29:0xb73029,u,.438,s*.236,.409,.417,.036)
        piece('box',j?0x822c29:0xb73029,u,.259,s*.235,.292,.292,.036,Math.PI/4)
        piece('gem',gold,u,.425,s*.278,.128,.183,.076)
        piece('gem',ivory,u,.461,s*.342,.04,.087,.038)
      }
    }
    for(const s of sides){
      const u=x+(vertical?0:s*2.08),v=z+(vertical?s*2.08:0)
      place('dressed',0x958675,u,.12,v,.79,.24,.79)
      place('drum',iron,u,.43,v,.247,.67,.247)
      place('drum',gold,u,.73,v,.32,.13,.32)
      place('drum',0x714127,u,.805,v,.239,.039,.239)
      place('drum',ivory,u,.834,v,.117,.029,.117)
    }
  }
}
