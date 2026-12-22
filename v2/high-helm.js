import {Vector3} from 'three'

// Each medium helm carries the metal and a smaller version of the
// signature ornament. Only the Solace veteran piece has the closed mask.
const ornaments={
  8:[[[38,58,19],[63,88,-5],[79,80,-62],13],[[42,43,16],[55,59,-7],[60,57,-46],8]],
  9:[[[38,43,21],[53,71,-5],[49,117,-56],10],[[42,38,14],[54,52,-12],[57,60,-60],8]],
  10:[[[39,52,18],[65,86,3],[54,134,-7],13],[[43,37,11],[56,68,-14],[57,91,-45],8]],
  11:[[[40,48,16],[58,83,9],[68,136,-18],10],[[42,42,12],[61,65,-7],[78,102,-39],9],
    [[42,36,8],[57,50,-12],[74,69,-52],7]],
  12:[[[32,70,22],[46,88,12],[62,116,-8],8],[[38,56,16],[51,67,8],[78,81,-7],8],
    [[44,45,12],[53,46,1],[76,45,-10],7]]
}

export function highHelm({tier,open,point,sheet,indices,palette,trim,edge}){
  const [deep,shade,plate,light]=palette
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
  const offset=([x,y,z],a,b,c)=>[x+a,y+b,z+c]
  const dark=0x040615,gold=open?trim:0xe6a540,glint=open?edge:0xffefae,bronze=open?shade:0x81481f
  for(const side of [-1,1]){
    const fold=(rows,tints)=>sheet(rows.map(row=>row.map(([x,y,z])=>[side*x,y,z])),tints)
    const panel=(a,b,c=plate,d=c)=>fold([a,b],[c,d])
    const tri=(a,b,c,color)=>{
      const vertices=[a,b,c].map(([x,y,z])=>point([side*x,y,z],color))
      indices.push(...vertices)
    }
    const bend=(a,b,t)=>a.map((p,i)=>mix(p,b[i],t))
    const move=(row,...v)=>row.map(p=>offset(p,...v))
    const pair=(row,i)=>row.slice(i,i+2)
    // The shell pitches aft. Deep channels separate its polished flutes.
    const rim=[[0,42,63],[25,52,50],[42,68,26],[48,62,-5],[44,54,-35],[29,51,-48],[0,47,-55]]
    const waist=[[0,82,50],[21,84,43],[36,88,24],[44,83,-6],[38,74,-41],[24,73,-56],[0,76,-61]]
    const top=[[0,111,0],[10,106,-4],[23,102,-9],[29,100,-22],[25,93,-44],[13,91,-56],[0,91,-58]]
    const spine=[[0,111,0],[0,112,-13],[0,115,-29],[0,113,-40],[0,103,-51],[0,96,-57],[0,91,-58]]
    for(let i=0;i<6;i++){
      panel(pair(rim,i),pair(waist,i),i%2?shade:plate,i%2?plate:light)
      panel(pair(waist,i),pair(top,i),i%2?plate:light,i%2?shade:plate)
      if(i===0)tri(top[0],top[1],spine[1],light)
      else if(i===5)tri(top[5],spine[5],top[6],shade)
      else panel(pair(top,i),pair(spine,i),shade,plate)
      if(i===1||i===4){
        const ridge=[rim[i],waist[i],top[i],spine[i]]
        panel(ridge,move(ridge,3,2,i===1?1:-1),bronze,gold)
      }
    }
    // The gold central keel ends at the eye bridge.
    const peak=[[0,open?46:37,open?62:72],[0,82,61],[0,118,4],[0,130,-45],[0,108,-63],[0,71,-64],[0,46,-59]]
    const base=[rim[0],waist[0],top[0],spine[3],top[6],waist[6],rim[6]]
    for(let i=0;i<6;i++){
      const lip=move(pair(peak,i),4,-3,0)
      panel(move(pair(base,i),9,-3,0),lip,i%2?shade:bronze,gold)
      panel(lip,pair(peak,i),gold,glint)
    }
    // Overlapping nape scales step down between the shoulders.
    const nape=[[40,-8,8],[41,-11,-16],[46,-14,-39],[31,-17,-58],[0,-23,-67]]
    const back=rim.slice(2)
    for(let i=0;i<4;i++){
      const a=pair(back,i),b=pair(nape,i)
      for(let j=0;j<3;j++){
        const start=bend(a,b,j/3),end=bend(a,b,(j+1)/3)
        panel(j?move(start,-3,0,4):start,end,i%2?shade:deep,i%2?light:plate)
        panel(end,move(bend(end,start,.14),1,0,-1),bronze,j===2?glint:gold)
      }
    }
    if(open){
      // Join the angled brow to the side plates. The face opening follows
      // the jaw so that neither the beard nor the eyes meet the metal.
      const border=[[29,53,46],[28,29,41],[17,-10,39]]
      const corner=[rim[2],[43,32,25],[33,-9,25]]
      panel(border,corner,plate,shade)
      panel(corner,[rim[3],[48,35,-6],nape[0]],light,plate)
      panel(border,move(border,3,0,1),gold,glint)
      for(let i=0;i<2;i++){
        const brow=pair(rim,i)
        panel(brow,move(brow,0,6,1),gold,glint)
        panel(brow,move(brow,0,-1,-9),shade,deep)
      }
      tri(rim[1],rim[2],border[0],plate)
      const nose=[[0,25,55],[3,26,52]],bridge=[[0,48,63],[6,48,59]]
      panel(nose,bridge,plate,glint)
      panel([nose[1],bridge[1]],[[3,24,48],[6,46,53]],shade,deep)
      // Dragonsteel swept horns, Abyssal fins, Infernal split tines,
      // Celestial feathers and Ancient rays follow their own set colours.
      for(const [base,knee,tip,width] of ornaments[tier]){
        // Build across the direction of the fin so even a lateral ray
        // has width in profile. Seat its root inside the temple plate.
        const axis=new Vector3(...tip).sub(new Vector3(...base)).normalize()
        const across=new Vector3(0,0,1).cross(axis).normalize().multiplyScalar(width)
        const depth=new Vector3().crossVectors(axis,across)
        const section=(center,size)=>[across,depth,across,depth].map((v,i)=>
          new Vector3(...center).addScaledVector(v,i<2?size:-size).toArray())
        const root=section(base,.85),flare=section(knee,1)
        for(let i=0;i<4;i++){
          const j=(i+1)%4
          panel([root[i],root[j]],[flare[i],flare[j]],i%2?shade:plate,i%2?plate:gold)
          tri(tip,flare[j],flare[i],i%2?glint:light)
        }
      }
      continue
    }
    const stamp=[[0,106,29],[10,84,56],[0,59,68]]
    const apex=[0,83,65]
    panel(stamp,bend(stamp,stamp.map(()=>apex),.25),bronze,glint)
    tri(mix(stamp[0],apex,.25),mix(stamp[1],apex,.25),apex,side>0?0x1288a4:0x65e5eb)
    tri(mix(stamp[1],apex,.25),mix(stamp[2],apex,.25),apex,side>0?0x0b3651:0x127196)
    // Black ocular recess, small notched cheek plates and close-fitting beak.
    const lid=rim.slice(0,3),lower=[[0,20,65],[25,30,52],[43,49,26]]
    const chin=[[0,-23,42],[23,-12,35],[40,4,16]]
    for(let i=0;i<2;i++){
      const brow=pair(lid,i),cheek=pair(lower,i),jaw=pair(chin,i)
      panel(move(cheek,0,-2,-4),move(brow,0,2,-4),dark)
      panel(brow,move(brow,0,-3,-6),glint,bronze)
      panel(brow,move(brow,0,6,2),gold,glint)
      panel(cheek,move(cheek,0,0,-7),light,deep)
      panel(jaw,cheek,deep,shade)
      for(let j=0;j<3;j++){
        const a=bend(cheek,jaw,j/3),b=bend(cheek,jaw,(j+.76)/3)
        panel(move(a,0,0,1),move(b,0,0,4),i?shade:plate,i?plate:light)
        panel(move(b,0,0,4),move(b,0,0,1),i?shade:gold,deep)
      }
      panel(jaw,move(bend(jaw,cheek,.09),0,0,3),bronze,gold)
    }
    const beak=[[0,43,70],[0,15,75],[0,-23,45]]
    const cheekEdge=[[5,47,61],[9,17,63],[2,-21,42]]
    panel(beak,cheekEdge,glint,gold)
    panel([lower[2],chin[2]],[rim[3],nape[1]],shade,plate)
    tri(lower[2],rim[2],rim[3],plate)
    tri(chin[2],nape[0],nape[1],trim)
    // Individually folded, tapered flight feathers. Raised leading edges
    // tie each blade into the hinge without a single flat wing silhouette.
    const wing=[
      [[46,55,18],[71,87,8],[82,136,-36],[61,91,-23],[46,60,-12]],
      [[49,43,17],[74,69,-1],[90,111,-56],[66,72,-36],[44,47,-18]],
      [[49,32,13],[72,49,-6],[88,83,-71],[61,49,-39],[45,34,-21]],
      [[46,21,5],[64,30,-11],[77,52,-67],[56,31,-40],[42,22,-23]]
    ]
    for(const [i,[a,b,c,d,e]] of wing.entries()){
      const f=offset(mix(b,d,.46),6,2,9)
      tri(a,b,f,i%2?plate:light)
      tri(b,c,f,i%2?light:glint)
      tri(f,c,d,i%2?shade:plate)
      tri(e,f,d,shade)
      tri(a,f,e,deep)
      const top=[a,b,c],rim=move(top,2,2,1)
      panel(top,rim,bronze,glint)
      panel(rim,move(rim,-3,-3,0),gold,glint)
      panel([a,f,c],move([a,f,c],1,-2,1),bronze,gold)
      const lower=[a,d,c],outer=[offset(a,8,1,2),offset(f,4,-1,-8),c]
      panel(lower,outer,plate,i%2?shade:plate)
      panel(outer,rim,plate,light)
    }
    // Faceted cabochon set into a gilt escutcheon over each temple.
    const jewel=[[52,67,20],[64,43,1],[52,15,10],[44,42,34]]
    const center=[69,42,31]
    for(let j=0;j<4;j++){
      const a=jewel[j],b=jewel[(j+1)%4],c=mix(a,center,.32),d=mix(b,center,.32)
      panel([a,b],[c,d],bronze,glint)
      tri(c,d,center,[0x127196,0x112a4e,0x27aec6,0x8ef1fa][j])
    }
  }
}
