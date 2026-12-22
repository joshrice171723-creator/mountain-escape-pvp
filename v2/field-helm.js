import {highHelm} from './high-helm.js'
import {BufferGeometry,Color,DoubleSide,Float32BufferAttribute,Mesh,MeshStandardMaterial} from 'three'
import {armorFinish} from './armor-finish.js'

// One shared mesh per finish and cut. Coordinates are relative to Alderwatch's
// Head bone, with the eyes at +36 and the chin at -8. Never rescale to a chest.
const cache=new Map()
const steel=new MeshStandardMaterial({vertexColors:true,roughness:.44,metalness:.22,side:DoubleSide})
export function fieldHelm(item){
  const {key,shape,palette,trim,edge}=armorFinish(item)
  if(cache.has(key))return cache.get(key).clone()
  const open=shape==='medHelm',full=shape==='fullHelm'
  const positions=[],colors=[],indices=[]
  function point([x,y,z],color){
    const i=positions.length/3
    positions.push(x,y,z)
    colors.push(...new Color(color).toArray())
    return i
  }
  // Smooth across a sheet. Each separate sheet has a hard folded edge.
  function sheet(rows,tints){
    let prev
    for(const [i,row] of rows.entries()){
      const ids=row.map(p=>point(p,tints[i]))
      if(prev)for(let j=1;j<ids.length;j++)
        indices.push(prev[j-1],prev[j],ids[j],prev[j-1],ids[j],ids[j-1])
      prev=ids
    }
  }
  const builder={tier:item.tier,open,full,point,sheet,indices,palette,trim,edge}
  if(item.tier>=8)highHelm(builder)
  else lowerHelm(builder)
  const geo=new BufferGeometry()
  geo.setAttribute('position',new Float32BufferAttribute(positions,3))
  geo.setAttribute('color',new Float32BufferAttribute(colors,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const mesh=new Mesh(geo,steel)
  mesh.name='Alderwatch helm'
  cache.set(key,mesh)
  return mesh.clone()
}

function lowerHelm({open,full,sheet,palette,trim,edge}){
  const [deep,shade,plate,light]=palette
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
  const offset=([x,y,z],a,b,c)=>[x+a,y+b,z+c]
  const dark=0x070611
  for(const side of [-1,1]){
    const fold=(rows,tints)=>sheet(rows.map(row=>row.map(([x,y,z])=>[side*x,y,z])),tints)
    const panel=(a,b,c=plate,d=c)=>fold([a,b],[c,d])
    const bend=(a,b,t)=>a.map((p,i)=>mix(p,b[i],t))
    const move=(row,...v)=>row.map(p=>offset(p,...v))
    // The angular shell slopes into the eye slit and steps down at the nape.
    const brow=[[0,43,63],[41,56,33],[47,52,14],[45,48,-29],[29,41,-50],[0,36,-55]]
    const shoulder=[[0,85,51],[35,86,28],[41,87,15],[41,87,-31],[26,82,-45],[0,83,-49]]
    const roof=[[0,97,30],[29,95,21],[32,96,13],[32,96,-27],[25,94,-37],[0,96,-41]]
    for(let i=0;i<5;i++){
      const pair=row=>row.slice(i,i+2)
      panel(pair(brow),pair(shoulder),i===1||i===3?shade:plate,i===0?plate:light)
      panel(pair(shoulder),pair(roof),plate,light)
    }
    panel(roof.slice(1,5),[roof[0],[0,100,15],[0,101,-25],roof[5]],plate,light)
    // The visor has a bevelled brow and a single uninterrupted eye opening.
    const upper=brow.slice(0,2),lip=[[0,22,64],[39,35,32]]
    panel(upper,move(upper,0,-3,-5),light,deep)
    panel(upper,move(upper,0,5,0.5),shade,light)
    const chin=[[0,-21,46],[35,-4,26]],heel=[[0,-24,38],[34,-8,18]]
    if(open){
      // Fold the temples inward and narrow the bridge below the brow.
      // Leave the mouth and both eyes clear of the nose guard.
      const nose=[[0,17,54],[4,19,51]],bridge=[[0,46,64],[6,47,58]]
      panel(nose,bridge,plate,light)
      panel([nose[1],bridge[1]],[[4,18,47],[6,46,49]],shade,deep)
      panel([chin[1],lip[1]],[[18,-11,39],[29,33,36]],plate,light)
      panel([lip[1],upper[1]],[[29,33,36],[30,52,41]],shade,plate)
      panel([[18,-11,39],[29,33,36]],[[21,-10,39],[32,33,36]],trim,edge)
    }else{
      panel(move(upper,0,1,-4),move(lip,0,-1,-4),dark)
      panel(lip,move(lip,0,1,-6),light,shade)
      // Vented face guard. Each window has a lining and four visible cut edges.
      const top=bend(lip,chin,.14),bottom=bend(lip,chin,.80)
      panel(top,lip,plate,light)
      panel(chin,bottom,shade,plate)
      const cuts=[0,.13,.25,.39,.51,.65,.77,1]
      for(let i=1;i<cuts.length;i++){
        const slice=row=>[mix(...row,cuts[i-1]),mix(...row,cuts[i])]
        const a=slice(bottom),b=slice(top)
        if(i%2)panel(a,b,plate,plate)
        else{
          const low=move(a,0,0,-4),high=move(b,0,0,-4)
          panel(low,high,dark)
          panel(a,low,light,shade)
          panel(b,high,shade,deep)
          for(const j of [0,1])panel([a[j],b[j]],[low[j],high[j]],shade,deep)
        }
      }
      panel(heel,chin,deep,trim)
    }
    // Canted cheek guard cuts inward around the jaw. The lower side is
    // folded back over the throat, leaving no gap at the shoulder.
    const hinge=[48,35,-5],jaw=[41,-11,-14]
    panel([chin[1],jaw],[lip[1],hinge],shade,plate)
    panel([upper[1],brow[2]],[lip[1],hinge],shade,plate)
    panel([heel[1],jaw],[chin[1],[39,-6,-13]],trim,edge)
    panel([jaw,hinge],[[38,-9,-24],[45,44,-14]],shade,plate)
    panel([hinge,[45,44,-14]],[brow[2],brow[3]],plate)
    // Overlapping rear flanges. V-shaped trim echoes the brow.
    const neck=[[37,-12,-19],[43,-13,-36],[28,-16,-57],[0,-21,-64]]
    const back=[[45,51,-12],...brow.slice(3)]
    for(let i=0;i<2;i++){
      const row=bend(back,neck,.50+i*.50),start=bend(back,neck,i*.5)
      const base=i?move(start,-2,0,5):start
      for(let j=0;j<3;j++){
        const pair=list=>list.slice(j,j+2)
        const a=pair(row),b=pair(base)
        panel(a,b,j===1?shade:plate,shade)
        panel(a,move(bend(a,b,.10),.4,0,-.6),i?trim:shade,i?edge:light)
      }
    }
    panel([[39,-10,-9],[46,35,-8]],[[46,-6,-7],[51,35,0]],deep,shade)
    const pin=(x,r)=>Array.from({length:9},(_,i)=>[x,42+r*Math.cos(i*Math.PI/4),5+r*Math.sin(i*Math.PI/4)])
    fold([pin(43,10),pin(49,9),pin(51,6),pin(53,.1)],[shade,plate,trim,edge])
    // Thick, sharply swept forged spine. The high step is visible from above.
    const spine=[[0,47,62],[0,84,52],[0,96,32],[0,103,-30],[0,95,-44],[0,70,-52],[0,36,-56]]
    const blade=[[0,50,65],[0,85,56],[0,108,36],[0,122,-44],[0,112,-58],[0,73,-57],[0,39,-58]]
    // The full helm keeps the raised crest. Standard and medium cuts
    // have a lower spine with the same roof and brow.
    if(!full)for(let i=2;i<=4;i++)blade[i]=mix(spine[i],blade[i],.48)
    const root=spine.map(([,y,z])=>[9,y-5,z*.85])
    const wall=blade.map(([,y,z])=>[5,y-4,z*.96])
    for(let i=0;i<spine.length-1;i++){
      const pair=list=>list.slice(i,i+2)
      panel(pair(root),pair(wall),deep,trim)
      panel(pair(wall),pair(blade),trim,edge)
    }
  }
}
