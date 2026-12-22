// The broken astrolabe. Stationary instruments, nested rotating meridians
// and a clustered crystal suspended above a stepped star chart.
export function orrery(root,T,p){
 const tau=Math.PI*2, moving=[], mats=new Map()
 function add(to,geo,c,x,y,z){
   if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,metalness:c===p.metal?.48:.13,roughness:.45,emissive:c===p.glow?c:0,emissiveIntensity:1.35}))
   const m=new T.Mesh(geo,mats.get(c));m.position.set(x,y,z);to.add(m);return m
 }
 const drum=(r,h,y,col,n=32)=>add(root,new T.CylinderGeometry(r,r+.04,h,n),col,0,y,0)
 const hoop=(g,r,b,c)=>add(g,new T.TorusGeometry(r,b,7,64),c,0,0,0)
 const box=new T.BoxGeometry(1,1,1)
 const chunk=(g,x,y,z,w,h,d,c)=>{let a=add(g,box,c,x,y,z);a.scale.set(w,h,d);return a}
 for(const [i,r] of [4.3,4,3.72,3.51].entries()){
   drum(r,.26,.14+i*.26,i%2?p.stone:p.dark,24)
   drum(r+.035,.043,.245+i*.26,p.metal,24)
 }
 drum(3.27,.06,1.05,0x16132d,48)
 for(const r of [1,1.25,2.8,3.18]){let a=hoop(root,r,.034,r===1?p.glow:p.metal);a.rotation.x=Math.PI/2;a.position.y=1.105}
 for(let i=0;i<48;i++){
   let a=i*tau/48,x=Math.cos(a),z=Math.sin(a)
   chunk(root,x*2.99,1.11,z*2.99,.14,.045,.045,i%4?p.metal:p.glow).rotation.y=-a
   if(i%6)continue
   const g=new T.Group();root.add(g);g.rotation.y=a
   chunk(g,0,1.15,2,.18,.04,1.4,p.metal)
   const h=i%12?1.64:2.35
   for(let [y,r,b,col] of [[1.09,.47,.3,p.metal],[1.18+h/2,.32,h,p.dark],[1.1+h,.44,.18,p.metal]]){
    add(g,new T.CylinderGeometry(r*.87,r,b,8),col,0,y,3.48)}
   for(let side of [-1,1])chunk(g,side*.19,1.13+h/2,3.73,.052,h,.12,p.metal)
   let point=add(g,new T.OctahedronGeometry(.29),p.glow,0,1.48+h,3.48);point.scale.y=1.8
 }
 for(let i=0;i<3;i++){
   const g=new T.Group(),r=3.4-i*.55;g.position.y=5.26;root.add(g);moving.push(g)
   g.rotation.x=.43+i*.75;g.rotation.z=i*.79
   hoop(g,r,.102,p.metal);hoop(g,r-.22,.034,i===1?p.glow:p.trim)
   for(let j=0;j<36;j++){
     let a=j*tau/36,x=(r-.1)*Math.cos(a),y=(r-.1)*Math.sin(a)
     chunk(g,x,y,0,.28,j%3?.055:.105,.11,j%6?p.metal:p.glow).rotation.z=a
     if(j%12===0){
       add(g,new T.SphereGeometry(.26,12,8),p.stone,x,y,0)
       const gem=hoop(g,.35,.035,p.metal);gem.position.set(x,y,0)
     }
   }
 }
 const core=new T.Group();core.position.y=5.25;root.add(core)
 for(let j=0;j<9;j++){
   const a=j*tau/8,r=j===8?0:1.35
   const shard=add(core,new T.OctahedronGeometry(j===8?1:.28),j===8?0x8056f2:p.glow,r*Math.cos(a),Math.sin(a*3)*.53,r*Math.sin(a))
   shard.scale.y=j===8?2.04:2.35;shard.rotation.z=.22
   if(j===8){let cage=new T.LineSegments(new T.EdgesGeometry(shard.geometry),new T.LineBasicMaterial({color:0xbffbff}));shard.add(cage)}
 }
 return t=>{core.rotation.y=t*.53;core.position.y=5.25+.23*Math.sin(t*1.25);moving.forEach((g,i)=>g.rotation.y=(i%2?-1:1)*(.45+i+t*.145))}
}
