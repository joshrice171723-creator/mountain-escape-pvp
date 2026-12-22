import * as T from 'three'
// One shared mesh per chest. Both faces have a lock for overhead camera angles.
const box=new T.BoxGeometry().toNonIndexed(),vertices=[],colors=[]
function plank(x,y,z,w,h,d,tint){
  const color=new T.Color(tint),p=box.attributes.position
  for(let i=0;i<p.count;i++){
    vertices.push(x+p.getX(i)*w,y+p.getY(i)*h,z+p.getZ(i)*d)
    colors.push(color.r,color.g,color.b)
  }
}
const brass=0xf7b638,iron=0x47241b
plank(0,.31,0,1.19,.54,.79,iron)
for(const y of [.18,.34,.5])plank(0,y,0,1.22,.14,.82,0xa84624)
for(const [y,d] of [[.65,.84],[.76,.73],[.85,.48]]){
  plank(0,y,0,1.25,.115,d,0xc85527)
  for(const x of [-.48,.48])plank(x,y,0,.12,.126,d+.03,brass)
}
for(const x of [-.48,.48])plank(x,.32,0,.11,.52,.85,brass)
for(const y of [.095,.58])plank(0,y,0,1.29,.075,.89,brass)
for(const z of [-.46,.46]){
  plank(0,.49,z,.25,.26,.065,0xffd970)
  plank(0,.48,z,.065,.12,.08,iron)
}
const geometry=new T.BufferGeometry()
geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
geometry.computeVertexNormals()
const material=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.73})
export function lootChest(p){
  const obj=new T.Mesh(geometry,material)
  obj.position.set(p.x,.03,p.z)
  obj.rotation.y=-.35
  return obj
}
