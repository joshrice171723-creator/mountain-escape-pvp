import {keepDeck} from './blackpine-deck.js'
import * as T from 'three'
import {deck} from './entry-layout.js'
import {entrySurface} from './entry-surfaces.js'

// Clip the floor triangles to the walkable islands. Trace their boundary
// once to build the stone fascia, the metal lip and the shadow beneath.
export function entryDeck(root,p){
 const top=[],uv=[],edge=[],colors=[],wear=[]
 const keep=p.index===4
 // Traffic forks around the monument. Mottled dampness collects where
 // the masonry drops away. All values are in local deck coordinates.
 function patina(x,z){
   const a=Math.abs(x),r=Math.hypot(x-p.cx,z-p.cz)
   const dist=deck(p,x,z),rim=T.MathUtils.smoothstep(dist,.03,2.6)
   const stain=.5+.24*Math.sin(.66*x+.37*z)+.26*Math.cos(.82*z-.21*x)
   const fork=5.73*Math.exp(-((z+15)**2)/80)
   const worn=Math.exp(-((a-fork)**2)*.32)+.79*Math.exp(-((r-6.1)**2)*.58)
   const damp=(1-rim)*(.32+.27*stain)
   const light=.82+.16*stain+.087*worn-damp-.22*Math.exp(-((r-4.4)**2))
   wear.push(light*(1-.14*damp)+.035*worn,light,light*(1-.065*worn))
 }
 const dark=new T.Color(p.dark),trim=new T.Color(p.metal),stone=new T.Color(p.stone)
 const pt=(x,z)=>[x,z,deck(p,x,z)]
 function rim(a,b,y,h,c,d){
   for(const [v,k,col] of [[a,y,c],[a,h,d],[b,h,d],[b,h,d],[b,y,c],[a,y,c]]){
     edge.push(v[0],k,v[1]);col.toArray(colors,colors.length)
   }
 }
 function face(...abc){
   const polygon=[],ends=[]
   let a=abc[2]
   for(const b of abc){
     if((a[2]>0)!==(b[2]>0)){
       const t=a[2]/(a[2]-b[2]),v=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
       polygon.push(v);ends.push(v)
     }
     if(b[2]>0)polygon.push(b)
     a=b
   }
   if(ends.length){
     const [a,b]=ends
     if(keep){
       // Fit individual coping stones to the sampled perimeter. Ignore
       // zero-length spans where two triangles meet exactly on a corner.
       const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)
       if(len>.085){
         const midX=(a[0]+b[0])/2,midZ=(a[1]+b[1])/2
         const bevel=deck(p,midX-dz*.1/len,midZ+dx*.1/len)>0?1:-1
         const point=(v,u,h)=>[a[0]+(dx*v-dz*u*bevel)/len,h,a[1]+(dz*v+dx*u*bevel)/len]
         const light=.84+.16*Math.sin(midZ*7.71+midX*3.87)
         const cap=new T.Color(0x737571).multiplyScalar(light)
         const lip=new T.Color(0x494e51).multiplyScalar(light)
         const quad=(l,r,c,d,col)=>{
           for(const v of [l,r,c,c,d,l]){edge.push(...v);col.toArray(colors,colors.length)}
         }
         const a1=point(.011,-.04,.037),b1=point(len-.011,-.04,.037)
         const a2=point(.011,.29,.047),b2=point(len-.011,.29,.047)
         quad(a1,b1,b2,a2,cap)
         quad(a1,b1,point(len-.011,-.06,-.18),point(.011,-.06,-.18),lip)
         quad(a2,b2,point(len-.011,.34,.001),point(.011,.34,.001),lip)
       }
       rim(a,b,.014,-.09,stone,stone)
       rim(a,b,-.09,-.18,dark,stone)
       rim(a,b,-.18,-1.21,stone,dark)
     }else{
       rim(a,b,.016,-.18,trim,trim);rim(a,b,-.18,-.92,stone,dark)
       rim(a,b,-.92,-1.04,trim,dark);rim(a,b,-1.04,-5,dark,dark)
     }
   }
   for(let i=2;i<polygon.length;i++)for(const [x,z] of [polygon[0],polygon[i-1],polygon[i]]){
     if(keep)patina(x,z)
     top.push(x,0,z);uv.push(...(p.index===4?[(x+p.x)/11,-(z+p.z)/11]:[.5+x/50,.5-z/54]))
   }
 }
 for(let x=-25;x<25;x++)for(let z=-27;z<27;z++){
   const a=pt(x,z),b=pt(x,z+1),c=pt(x+1,z+1),d=pt(x+1,z)
   face(a,b,c);face(a,c,d)
 }
 function part(vertices,attr,buffer,size,mat){
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
   geo.setAttribute(attr,new T.Float32BufferAttribute(buffer,size))
   if(keep&&vertices===top){
     geo.setAttribute('color',new T.Float32BufferAttribute(wear,3))
     mat.vertexColors=true
   }
   geo.computeVertexNormals()
   const m=new T.Mesh(geo,mat);m.receiveShadow=true;root.add(m)
 }
 const surface=p.index===4?new T.MeshStandardMaterial({
   map:keepDeck(1),roughness:.55,metalness:.04,color:0xc6dfea,bumpScale:.085
 }):entrySurface(T,p)
 if(p.index===4)surface.bumpMap=surface.map
 part(top,'uv',uv,2,surface)
 part(edge,'color',colors,3,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}))
 // The keep sits on a recessed cobbled drain. Extend beneath the wall
 // foundations so oblique views cannot see the sky under the towers.
 if(p.index===4){
   const bed=new T.PlaneGeometry(58,62,58,62)
   bed.rotateX(-Math.PI/2)
   const {position,uv}=bed.attributes,tint=[]
   for(let i=0;i<position.count;i++){
     const x=position.getX(i),z=position.getZ(i)
     const dist=Math.min(-deck(p,x,z),25-Math.abs(x),27-Math.abs(z))
     const light=.14+.48*T.MathUtils.smoothstep(dist,0,2.3)
     const damp=.94+.06*Math.sin(x*1.31+Math.sin(z*.84))
     position.setY(i,-.86+.036*Math.sin(.92*x)*Math.sin(1.3*z))
     uv.setXY(i,(x+p.x)/7.2,-(z+p.z)/7.2)
     tint.push(light*.67*damp,light*.78*damp,light*.71*damp)
   }
   bed.setAttribute('color',new T.Float32BufferAttribute(tint,3))
   bed.computeVertexNormals()
   const drain=new T.Mesh(bed,new T.MeshStandardMaterial({
     vertexColors:true,map:surface.map,bumpMap:surface.map,bumpScale:.09,roughness:.68
   }))
   drain.receiveShadow=true
   root.add(drain)
   return {surface,update(){}}
 }
 // Below the walkways, deep starlight, molten slag, marsh water, mill
 // races, snow and chasms give each arrival its own light and depth.
 const [base,highlight,depth]=[
   [0x080622,0x5c3f9e,4],[0x971804,0xffbc24,1.9],[0x10281f,0x778c42,.6],
   [0x06324a,0x38bfc1,1.15],[0x19151c,0x4e4334,3],[0x041734,0x148ad7,4],
   [0x170c29,0x843e83,2.8],null,[0x8d0e03,0xff7814,2.4]
 ][p.index]
 const basin=new T.PlaneGeometry(50,54,75,80)
 const tint=[],v=basin.attributes.position,c=new T.Color(base),l=new T.Color(highlight)
 for(let i=0;i<v.count;i++){
   const x=v.getX(i),z=v.getY(i)
   const ripple=Math.sin(.66*x+Math.sin(z*1.5))*.36+.34*Math.sin(z*1.3-x*.41)+.3*Math.sin(x*1.6+z*.8)
   v.setZ(i,.1*ripple)
   c.clone().lerp(l,Math.pow(.5+.5*ripple,2)).toArray(tint,3*i)
 }
 basin.setAttribute('color',new T.Float32BufferAttribute(tint,3))
 const water=new T.Mesh(basin,new T.MeshBasicMaterial({vertexColors:true}))
 water.rotation.x=-Math.PI/2;water.position.y=-depth;root.add(water)
 const dots=[]
 for(let i=1;i<=470;i++){
   const x=24*Math.sin(i*56.43),z=26*Math.cos(i*31.86)
   if(deck(p,x,z)<-.35)dots.push(x,Math.min(.6,-depth+.16+depth*(i%37)/36),z)
 }
 const motes=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(dots,3)),
    new T.PointsMaterial({color:p.glow,size:.092,transparent:true,opacity:.87,depthWrite:false}))
 root.add(motes)
 return {surface,update(t){motes.position.y=.13*Math.sin(t*1.4);water.position.y=-depth+.04*Math.sin(t)}}
}

