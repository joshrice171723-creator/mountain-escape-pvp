import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Share the static metalwork while keeping each brazier independently cullable.
function brazier(T){
 const parts=[]
 const brass=0xab8049
 function cup(x,z,y,ra,rb,h,col,n=8){
   const geometry=new T.CylinderGeometry(ra,rb,h,n)
   geometry.translate(x,y,z)
   const tint=new T.Color(col),colors=new Float32Array(geometry.attributes.position.count*3)
   for(let i=0;i<colors.length;i+=3)tint.toArray(colors,i)
   geometry.setAttribute('color',new T.BufferAttribute(colors,3))
   parts.push(geometry)
 }
 for(let [y,ra,rb,h,k] of [[.16,.73,.88,.32,0x3d4541],[.4,.45,.68,.16,brass],[1,.32,.45,1.13,0x38423e],[1.55,.39,.42,.19,brass],[1.88,.84,.36,.56,0x624022],[2.14,.86,.86,.13,brass],[2.22,.72,.72,.05,0xf09041]])cup(0,0,y,ra,rb,h,k)
 for(let i=0;i<8;i++){
   const angle=i*Math.PI/4
   cup(.79*Math.sin(angle),.79*Math.cos(angle),2.29,.01,.115,.59,brass,5)
 }
 return new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true}))
}

export function votives(root,T) {
 const group=new T.Group();root.add(group)
 const FX=[], stand=brazier(T),p=(a,b,c,d)=>{a.position.set(b,c,d);group.add(a);return a}
 function light(x,y,z,col,power,rad){let l=new T.PointLight(col,power,rad,2);l.position.set(x,y,z);root.add(l);return l}
 const cvs=document.createElement('canvas');cvs.width=cvs.height=128;let g=cvs.getContext('2d'),a=g.createRadialGradient(64,64,0,64,64,64)
 for(let [s,v] of [[0,1],[.12,.55],[.34,.19],[.64,.066],[1,0]])a.addColorStop(s,'rgba(255,255,255,'+v+')')
 g.fillStyle=a;g.fillRect(0,0,128,128);let glow=new T.CanvasTexture(cvs)
 function flame(x,y,z,col,sz){
 const mat=new T.SpriteMaterial({map:glow,color:col,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.72})
 let s=new T.Sprite(mat);s.position.set(x,y,z);s.scale.setScalar(sz);root.add(s)
 return s}
 for(let s of [-1,1])for(let z of [-16,0,16,29]){
 let x=s*10
 p(stand.clone(),x,0,z)
 for(let i=0;i<8;i++){
 let b=i*Math.PI/4,dx=Math.sin(b),dz=Math.cos(b)
 let fire=p(new T.Mesh(new T.OctahedronGeometry(.31),new T.MeshBasicMaterial({color:i%3?0xffb238:0xfff9b6})),x+.39*dx,2.52,z+.39*dz)
 fire.scale.y=1.6;fire.rotation.z=.36*dx;FX.push(fire)}
 p(new T.Mesh(new T.OctahedronGeometry(.47),new T.MeshBasicMaterial({color:0xfff2a4})),x,2.59,z).scale.y=1.87
 flame(x,2.74,z,0xff8b26,6);light(x,3.2,z,0xffa34b,56,12)}
 for(let s of [-1,1])for(let z of [-14,14]){light(s*27,4,z,0x72ffc8,57,12);light(s*33,3.6,z,0xf7b05a,28,8)}
 light(0,10,-43,0x53ffcb,230,24);flame(0,11.5,-45,0x56ffc9,15)
 light(1,7,5,0xffda95,112,14);light(-2,5,-4,0x47ffd1,90,13)
 for(let x of [-6,6]){light(x,7,-29,0x83ffd4,74,17)}
 let pts=[];for(let i=1;i<1150;i++)pts.push(22*Math.sin(334*i),.5+11*((i*137)%601/601),32*Math.cos(i*1.618))
 let dust=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pts,3)),new T.PointsMaterial({color:0xffffca,size:.047,transparent:true,opacity:.45,depthWrite:false}));root.add(dust)
 return t=>{FX.forEach((a,i)=>a.scale.y=1.36+.45*Math.cos(6*t+i*4.8)+.27*Math.sin(15*t+i));dust.position.y=.36*Math.sin(t*.48)}
}
