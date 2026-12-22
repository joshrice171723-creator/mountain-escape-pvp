import {BufferAttribute,Color,Vector3,Quaternion,Euler,DoubleSide} from 'three'

// Ridges, sockets and engraving are part of the original draw and follow the
// same joints. Units are local to the sculpt or to the animated rigid part.
const V=Vector3
export function relief(g){
  const pos=[],norm=[],dye=[],bones=[],colors=new Map()
  let joint=0
  const rgb=c=>{
    if(c?.isColor)return c
    if(!colors.has(c))colors.set(c,new Color(c))
    return colors.get(c)
  }
  function vertex(p,n,c,f){
    pos.push(p.x,p.y,p.z);norm.push(n.x,n.y,n.z)
    const v=rgb(c)
    dye.push(v.r*f,v.g*f,v.b*f);bones.push(joint)
  }
  function face(a,b,c,color,shade=1){
    const n=new V().crossVectors(b.clone().sub(a),c.clone().sub(a)).normalize()
    for(const p of [a,b,c])vertex(p,n,color,shade)
  }
  // Use a transported frame so a curved horn has no flips or gaps.
  function sweep(col,path,sides=7){
    let u=new V(1,0,0),last
    const pts=path.map(v=>new V(...v))
    for(let i=0;i<pts.length;i++){
      const p=pts[i],t=pts[Math.min(i+1,pts.length-1)].clone().sub(pts[Math.max(0,i-1)]).normalize()
      if(Math.abs(t.dot(u))>.996)u.set(0,1,0)
      u.addScaledVector(t,-u.dot(t)).normalize()
      const w=new V().crossVectors(t,u),ring=[],r=path[i][3],h=path[i][4]??r
      for(let j=0;j<sides;j++){
        const a=j*2*Math.PI/sides
        ring.push(p.clone().addScaledVector(u,r*Math.cos(a)).addScaledVector(w,h*Math.sin(a)))
      }
      const c=Array.isArray(col)?col[Math.max(0,i-1)%col.length]:col
      for(let j=0;j<sides;j++){
        const k=(j+1)%sides,f=.85+.15*Math.sin((j+.5)*2*Math.PI/sides)
        if(last){
          if(path[i-1][3])face(last[j],last[k],ring[j],c,f)
          if(r)face(last[k],ring[k],ring[j],c,f)
        }else if(r)face(p,ring[k],ring[j],c)
        if(i===pts.length-1&&r)face(p,ring[j],ring[k],c)
      }
      last=ring
    }
  }
  function oval(c,x,y,z,w,h,d,tilt=0,yaw=0,n=9){
    const q=new Quaternion().setFromEuler(new Euler(0,yaw,tilt)),o=new V(x,y,z)
    let last
    for(let i=0;i<=5;i++){
      const a=i*Math.PI/5,r=Math.sin(a),ring=[]
      for(let j=0;j<n;j++){
        const t=j*2*Math.PI/n,v=new V(r*Math.cos(t),-Math.cos(a),r*Math.sin(t))
        ring.push([new V(v.x*w,v.y*h,v.z*d).applyQuaternion(q).add(o),
          new V(v.x/w,v.y/h,v.z/d).normalize().applyQuaternion(q),c,.89+.2*v.y])
      }
      if(last)for(let j=0;j<n;j++){
        const k=(j+1)%n
        if(i>1)for(const v of [last[j],ring[j],last[k]])vertex(...v)
        if(i<5)for(const v of [ring[j],ring[k],last[k]])vertex(...v)
      }
      last=ring
    }
  }
  // A convex, creased plate with a bevel around the perimeter.
  function plate(c,rim,x,y,z,w,h,depth,tilt=0,yaw=0){
    const q=new Quaternion().setFromEuler(new Euler(0,yaw,tilt)),o=new V(x,y,z)
    const point=(a,b,d)=>new V(w*a,h*b,d*depth).applyQuaternion(q).add(o)
    const outline=[[-.48,.32],[0,.5],[.48,.32],[.4,-.13],[0,-.58],[-.4,-.13]]
    const ring=outline.map(([a,b])=>point(a,b,0)),inside=outline.map(([a,b])=>point(a*.81,b*.82,.38))
    const peak=point(0,.09,1)
    for(let j=0;j<6;j++){
      const k=(j+1)%6,f=[1.11,1,.87,.65,.76,.96][j]
      face(ring[k],ring[j],inside[j],rim,f);face(ring[k],inside[j],inside[k],rim,f)
      face(inside[k],inside[j],peak,c,f)
    }
  }
  function finish(mark){
    const start=g.attributes.position.count
    const arrays={position:pos,normal:norm,color:dye}
    if(g.attributes.skinIndex){
      arrays.skinIndex=bones.flatMap(j=>[j,0,0,0])
      arrays.skinWeight=bones.flatMap(()=>[1,0,0,0])
    }
    if(g.attributes.uv)arrays.uv=bones.flatMap(()=>[.3203,.0703])
    for(const [key,values] of Object.entries(arrays)){
      const a=g.attributes[key],len=a.count*a.itemSize,b=new a.array.constructor(len+values.length)
      b.set(a.array);b.set(values,len)
      g.setAttribute(key,new BufferAttribute(b,a.itemSize,a.normalized))
    }
    if(g.index){
      const ind=Array.from(g.index.array)
      for(let i=0;i<bones.length;i++)ind.push(start+i)
      g.setIndex(ind)
    }
    g.computeBoundingBox();g.computeBoundingSphere();g.userData.finish=mark
  }
  return {bone:i=>{joint=i},sweep,plate,oval,finish}
}
