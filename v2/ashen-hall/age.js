// Break the axial symmetry with deposits below the damaged western bay.
export function age(root,T){
 let seed=27371
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const rock=new T.DodecahedronGeometry(1),tile=new T.BoxGeometry(1,1,1),mats=new Map()
 function add(geo,col,x,y,z,w,h,d,angle=0){
 if(!mats.has(col))mats.set(col,new T.MeshStandardMaterial({color:col}))
 const m=new T.Mesh(geo,mats.get(col));m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.y=angle;root.add(m);return m}
 const lime=[0x888675,0x68695b,0xaa9b7e,0x675d4c,0x545a51]
 for(let [x,z,r] of [[-12,-24,3.5],[-8,-21,2],[17,17,2.8],[12,20,2.4],[-14,4,2.6],[6,-7,1.8],[9,9,1.7],[-6,2,1.25],[-3,26,1.8],[3,22,1.3]]){
 for(let i=0;i<55;i++){
 let a=rand()*6.28,d=rand()*r,h=(.034+rand()**4*.27)*(1-d/r*.7)
 const m=add(rock,lime[i%5],x+Math.sin(a)*d,.026,z+Math.cos(a)*d,h*1.65,h*.75,h,a);m.rotation.x=rand()*.45}
 }
 for(let [x,z,r] of [[-12,-22,3.5],[-8,-20,2.2],[14,19,2.7],[-5,9,1.5],[6,-6,1.1]]){
 for(let j=0;j<11;j++){
 let a=rand()*6.28,dist=r*rand(),b=.18+rand()*.34
 let m=add(new T.CylinderGeometry(b,b,.11,3+(j%3)),lime[j%5],x+Math.sin(a)*dist,.04,z+Math.cos(a)*dist,1.6,1,1,a)
 m.rotation.x=rand()*.34;m.rotation.z=rand()*.33}}
 for(let i=0;i<6;i++){let m=add(new T.CylinderGeometry(.79,.8,1.28,10),lime[i%5],-16+i*1.09,.78,-23+i*.91,1,1,1,-.7);m.rotation.x=1.57+(rand()-.5)*.16;m.rotation.y=0;m.rotation.z=-.83}
 for(let x of [-1,1])for(let z of [-14,14]){
 // Bronze-bound gates with a different tally seal on each arm.
 if(x>0){const end=x*35.6
 for(let i=-7;i<=7;i++){let h=3.23+Math.sqrt(13.55-(i*.48)**2)
 add(tile,i%2?0x422e26:0x55382c,end,h/2,z+i*.48,.38,h,.456)}
 for(let k of [1,3,4.8]){add(tile,0x856544,end-x*.25,k,z,.18,.24,6.66)
 for(let i=-4;i<=4;i++)add(rock,0xf5bd6c,end-x*.37,k,z+i*.74,.1,.1,.1)}
 for(let i of [-3.4,-.11,.11,3.4])add(tile,0x30281e,end-.31*x,2.65,z+i,.18,5.3,.16)
 const rune=add(new T.TorusGeometry(1.15,.109,6,24),0xc19553,end-.55*x,3,z,1,1,1,Math.PI/2)
 for(let d of [-1,1]){let seal=add(tile,0xcfa055,end-.51*x,3,z,.17,.142,2.5);seal.rotation.x=d*.785}
 const crystal=add(new T.OctahedronGeometry(),0x83ffd0,end-.64*x,3,z,.31,.74,.38)
 crystal.material.emissive.setHex(0x46deaf)}
 for(let j of [2.2,7.4,11.9])for(let side of [-1,1]){
 let cx=x*(25+j),cz=z+side*3.62
 add(tile,0x394539,cx,2.82,cz,.75,5.64,.58)
 for(let k of [.52,4.9,5.5])add(tile,0x968866,cx,k,cz,.95,.28,.8)
 for(let k=0;k<7;k++){let a=(k+.5)*Math.PI/14;let m=add(tile,0x536359,cx,3.2+3.55*Math.sin(a),z+side*3.55*Math.cos(a),.77,.46,.82);m.rotation.x=side*(Math.PI/2-a)}
 }
 for(let side of [-1,1])for(let j=0;j<9;j++)for(let k=0;k<5;k++){
 add(tile,[0x404b42,0x505d53,0x454c48][(rand()*3)|0],x*(25.75+1.43*j+.22*(k%2)),.51+k*1.04,z+side*3.98,1.38,1,.24+rand()*.09)}
 }
 for(let [x,z] of [[-23.9,-26],[-24,5.5],[24,24],[24,-7],[-24,31],[23,-29]]){
 for(let n=0;n<11;n++){let len=5+Math.floor(rand()*14),xx=x-Math.sign(x)*rand()*.7,zz=z+rand()*3
 for(let i=0;i<len;i++){let a=i*2.4,s=.14+rand()*.23
 let leaf=add(rock,[0x586938,0x3b5437,0x797636][i%3],xx+.16*Math.sin(a),11.9-i*.26,zz+.15*Math.cos(a),s,.31,.06,a)
 leaf.rotation.z=.67*Math.sin(a)}}}
 for(let i=0;i<26;i++){let y=(i+1)*7/26,z=-22.25-i*.5
 for(let k of [-1,1]){add(tile,0x722f32,k*2.14,y+.016,z,1.43,.026,.49)
 add(tile,0xcca45c,k*2.73,y+.033,z,.074,.014,.495);add(tile,0xcca45c,k*1.57,y+.033,z,.062,.014,.495)
 add(tile,0x692c2f,k*2.14,y-.12,z+.306,1.43,.27,.02)}}
}
