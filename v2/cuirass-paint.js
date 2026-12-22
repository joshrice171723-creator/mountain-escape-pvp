import {BufferAttribute} from 'three'

// The Studio export samples a front illustration once per triangle. Its slots
// cross plate seams and repeat on the back. Cut the paint in model space once
// when loading the cuirass, before fitting it to any tier or shoulder joint.
export function paintCuirass(position,normal,indices,helmet=false){
  const vertices=[],normals=[],slots=[],faces=[]
  const steel=0,gold=1,leather=3,bevel=5
  function emit(poly,slot){
    const start=slots.length
    for(const [x,y,z,nx,ny,nz] of poly){
      vertices.push(x,y,z);normals.push(nx,ny,nz);slots.push(slot)
    }
    for(let i=2;i<poly.length;i++)faces.push(start,start+i-1,start+i)
  }
  // Adjacent materials share the exact cut and interpolated surface normals.
  function split(poly,distance){
    const inside=[],outside=[]
    let a=poly.at(-1),da=distance(...a)
    for(const b of poly){
      const db=distance(...b)
      if(da*db<0){
        const t=da/(da-db),v=a.map((x,i)=>x+t*(b[i]-x))
        inside.push(v);outside.push(v)
      }
      if(db>=0)inside.push(b)
      if(db<=0)outside.push(b)
      a=b;da=db
    }
    return [inside,outside]
  }
  function paint(poly,regions){
    let remaining=[poly]
    for(const [slot,...planes] of regions){
      const next=[]
      for(let patch of remaining){
        // Avoid dividing faces that lie completely beyond any one edge.
        if(planes.some(plane=>patch.every(v=>plane(...v)<=0))){next.push(patch);continue}
        for(const plane of planes){
          const [inside,outside]=split(patch,plane)
          if(outside.length>=3)next.push(outside)
          patch=inside
          if(patch.length<3)break
        }
        if(patch.length>=3)emit(patch,slot)
      }
      remaining=next
    }
    for(const patch of remaining)emit(patch,steel)
  }
  const regions=[-1,1].map(s=>helmet?[
    // Preserve the sculpt. Clip continuous trim strips across triangle boundaries.
    [2,(x,y,z)=>y-.676+.08*Math.max(0,-z)],
    [gold,(x,y)=>.054+.048*s*x-y],
    [gold,(x,y,z)=>z-.034,x=>.014-s*x,(x,y)=>y-.07,(x,y)=>.557-y],
    [gold,(x,y,z)=>z-.012,(x,y)=>y-.437-.15*s*x,(x,y)=>.464+.15*s*x-y],
    [4,(x,y,z)=>z-.061,(x,y)=>y-.36-.17*s*x,(x,y)=>.437+.15*s*x-y],
    [gold,(x,y,z)=>z-.046,(x,y)=>y-.341-.17*s*x,(x,y)=>.36+.17*s*x-y],
    [gold,(x,y,z)=>z-.16,(x,y)=>y-.441-1.1*s*x,(x,y)=>.535-1.1*s*x-y]
  ]:[
    // Buckle, leather belt, and narrow rolled edge along the skirt.
    [gold,(x,y,z)=>z-.23,x=>.083-s*x,(x,y)=>y-.201,(x,y)=>.299-y],
    [leather,(x,y)=>y-.215,(x,y)=>.287-y],
    [gold,(x,y)=>.023+.21*s*x-y],
    // A continuous folded edge runs from the V-neck across each pauldron.
    [gold,x=>.232-s*x,(x,y)=>y-.31*s*x-.722,(x,y)=>.748+.31*s*x-y],
    [gold,x=>s*x-.232,(x,y)=>y+.32*s*x-.868,(x,y)=>.894-y-.32*s*x],
    // Match the raised central badge and its polished inset.
    [bevel,(x,y,z)=>z-.24,(x,y)=>y-.498-1.34*s*x,(x,y)=>.613-1.34*s*x-y],
    [gold,(x,y,z)=>z-.235,(x,y)=>y-.45-1.33*s*x,(x,y)=>.66-1.33*s*x-y]
  ])
  for(let i=0;i<indices.length;i+=3){
    const tri=[]
    for(let k=0;k<3;k++){
      const j=indices[i+k]
      tri.push([position.getX(j),position.getY(j),position.getZ(j),normal.getX(j),normal.getY(j),normal.getZ(j)])
    }
    const [right,left]=split(tri,x=>x)
    if(right.length>=3)paint(right,regions[1])
    if(left.length>=3)paint(left,regions[0])
  }
  return {
    position:new BufferAttribute(new Float32Array(vertices),3),
    normal:new BufferAttribute(new Float32Array(normals),3),
    _slot:new BufferAttribute(new Uint8Array(slots),1),
    indices:Uint16Array.from(faces)
  }
}
