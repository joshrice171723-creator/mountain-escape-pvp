// Reusable faceted parts. Each independently moving assembly is a single draw.
import * as T from 'three'
const cube=new T.BoxGeometry().toNonIndexed(),stone=new T.DodecahedronGeometry(.5),chip=new T.IcosahedronGeometry(.5)
const prism=new T.CylinderGeometry(.5,.5,1,7).toNonIndexed()
const spike=new T.CylinderGeometry(.045,.5,1,6).toNonIndexed()
const ring=new T.TorusGeometry(1,.065,3,16).toNonIndexed()
const smallRing=new T.TorusGeometry(1,.069,3,8).toNonIndexed()
const mat=new T.MeshLambertMaterial({vertexColors:true,flatShading:true})
const lit=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
const up=new T.Vector3(0,1,0),vec=new T.Vector3(),size=new T.Vector3(),rot=new T.Quaternion(),m=new T.Matrix4(),tint=new T.Color()
export function parts(){
  const xyz=[],rgb=[]
  function put(g,c,x,y,z,w,h,d,q){
    tint.set(c)
    m.compose(vec.set(x,y,z),q||rot.identity(),size.set(w,h,d))
    const a=g.attributes.position
    for(let i=0;i<a.count;i++){
      vec.fromBufferAttribute(a,i).applyMatrix4(m)
      xyz.push(vec.x,vec.y,vec.z)
      const l=.94+.095*a.getY(i)
      rgb.push(l*tint.r,l*tint.g,l*tint.b)
    }
  }
  function angles(a=0,b=0,c=0){return rot.setFromEuler(new T.Euler(a,b,c,'YXZ'))}
  function span(g,c,a,b,w,d=w){
    const diff=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),len=diff.length()
    if(len>1e-5)put(g,c,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,w,len,d,rot.setFromUnitVectors(up,diff.normalize()))
  }
  const box=(c,x,y,z,w,h,d,...r)=>put(cube,c,x,y,z,w,h,d,angles(...r))
  const beam=(c,a,b,w,d)=>span(cube,c,a,b,w,d)
  const pipe=(c,a,b,w)=>span(prism,c,a,b,w)
  const rock=(c,x,y,z,w,h,d,...r)=>put(w<1?chip:stone,c,x,y,z,w,h,d,angles(...r))
  const tip=(c,x,y,z,w,h,d,...r)=>put(spike,c,x,y,z,w,h,d,angles(...r))
  function hoop(c,x,y,z,r,axis='x'){
    put(r<.63?smallRing:ring,c,x,y,z,r,r,r,angles(axis==='y'?Math.PI/2:0,axis==='x'?Math.PI/2:0))
  }
  function finish(parent,name,glow=false,x=0,y=0,z=0){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    geo.computeVertexNormals()
    const obj=new T.Mesh(geo,glow?lit:mat)
    obj.name=name;obj.position.set(x,y,z);parent.add(obj)
    return obj
  }
  return {box,beam,pipe,rock,tip,hoop,finish}
}
export function sign(parent,text,x,y,z,w,h,angle=0){
  const c=document.createElement('canvas')
  c.width=512;c.height=Math.round(512*h/w)
  const b=c.getContext('2d')
  b.fillStyle='#1c2630';b.fillRect(0,0,c.width,c.height)
  b.lineWidth=6;b.strokeStyle='#bd803f';b.strokeRect(6,6,500,c.height-12)
  b.textAlign='center';b.textBaseline='middle';b.font='bold '+Math.floor(c.height*.62)+'px Georgia,serif'
  b.fillStyle='#ffdd93';b.fillText(text,256,c.height*.54,461)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,side:T.DoubleSide}))
  mesh.position.set(x,y,z);mesh.rotation.y=angle;parent.add(mesh)
}

