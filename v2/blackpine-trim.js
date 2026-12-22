import * as T from 'three'

// An eight-sided section gives the stone arrises a lit face without a bevel
// modifier on every instance. Crop one neutral slab out of the wall atlas.
export function cutStone(){
  const verts=[],uv=[]
  const rim=[[-.4,-.5],[.4,-.5],[.5,-.4],[.5,.4],[.4,.5],[-.4,.5],[-.5,.4],[-.5,-.4]]
  const vertex=(i,y,u,v)=>{
    const [x,z]=rim[i%8]
    verts.push(x,y,z)
    uv.push(.11+.29*u,.04+.84*v)
  }
  for(let i=0;i<8;i++){
    const j=i+1
    vertex(i,-.5,0,0);vertex(i,.5,0,1);vertex(j,.5,1,1)
    vertex(i,-.5,0,0);vertex(j,.5,1,1);vertex(j,-.5,1,0)
  }
  for(const y of [-.5,.5])for(let i=1;i<7;i++){
    for(const j of y>0?[0,i+1,i]:[0,i,i+1])vertex(j,y,rim[j][0]+.5,rim[j][1]+.5)
  }
  const mesh=new T.BufferGeometry()
  mesh.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  mesh.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  mesh.computeVertexNormals()
  return mesh
}

// Soft rectangular contact falloff follows the base, including when a
// foreground shield section cuts away. No extra draw call or collision face.
export function contactSkirt(points,colors,x,y,z,rx,rz,falloff,yaw=0){
  const c=Math.cos(yaw),s=Math.sin(yaw)
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]]
  for(let i=0;i<4;i++){
    for(const k of [0,2,3,0,3,1]){
      const [u,v]=corners[(i+(k>>1))%4],f=k%2
      const along=u*(rx+f*falloff),across=v*(rz+f*falloff)
      points.push(x+along*c+across*s,y+.014,z-along*s+across*c)
      colors.push(.007,.006,.012,f?0:.59)
    }
  }
}

// Two softly feathered planes per aperture, sharing the existing floor wash.
// Restrict the footprint to the edge and avoid the main movement lane.
export function slitLight(points,colors,x,y,z,dx,dz,warm){
  const color=warm?[1,.52,.16]:[.66,.81,1]
  const grid=rows=>{
    const vertex=(r,i)=>{
      const [d,h,half,opacity]=rows[r]
      const side=(i-1)*half+d*.17
      points.push(x+dz*side-dx*d,y+h,z-dx*side-dz*d)
      colors.push(...color,i===1?opacity:0)
    }
    for(let n=0;n<rows.length-1;n++)for(let i=0;i<2;i++){
      vertex(n,i);vertex(n+1,i);vertex(n,i+1)
      vertex(n+1,i);vertex(n+1,i+1);vertex(n,i+1)
    }
  }
  grid([[-.46,3.04,.095,.095],[.6,2.16,.37,.067],[1.94,.83,.62,.025],[2.8,.04,.78,0]])
  grid([[.25,.018,.12,0],[1.51,.018,.35,.052],[2.31,.018,.59,.105],[3.48,.018,.76,0]])
}
