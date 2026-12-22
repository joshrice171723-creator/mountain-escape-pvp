// Physical scale of the processional nave is 50 by 70 world units.
export function pavement(root,T,entry=false){
 const canvas=document.createElement('canvas'),u=entry?30:42
 canvas.width=50*u;canvas.height=70*u
 const g=canvas.getContext('2d');g.scale(u,u);g.translate(25,35)
 let seed=791;const r=()=>((seed=seed*16807%2147483647)/2147483647),tau=2*Math.PI
 const path=(p,fill,stroke,w=.03)=>{
 g.beginPath();p.forEach(([x,y])=>g.lineTo(x,y));g.closePath()
 if(fill){g.fillStyle=fill;g.fill()}
 if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke()}}
 function line(x,y,a,b,col,w=.024){g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.lineWidth=w;g.strokeStyle=col;g.stroke()}
 function circle(x,y,rad,col,w){g.beginPath();g.arc(x,y,rad,0,tau);g.strokeStyle=col;g.lineWidth=w;g.stroke()}
 function wash(x,z,rad,rgb,alpha=1){
 const a=g.createRadialGradient(x,z,0,x,z,rad);a.addColorStop(0,'rgba('+rgb+','+alpha+')');a.addColorStop(1,'rgba('+rgb+',0)')
 g.fillStyle=a;g.fillRect(x-rad,z-rad,2*rad,2*rad)}
 function flag(x,y,w,h,l){
 let j=()=>.015+r()*.035,k=()=>r()**4*.32+.024
 const a=x+w,b=y+h,q=k(),v=k(),z=k(),o=k(),p=[[x+q,y+j()],[a-v,y+j()],[a-j(),y+v],[a-j(),b-o],[a-o,b-j()],[x+z,b-j()],[x+j(),b-z],[x+j(),y+q]]
 let tint=32+r()*18
 const c=g.createLinearGradient(x,y,a,b)
 c.addColorStop(0,'hsl('+tint+' 10% '+(l+3)+'%)');c.addColorStop(1,'hsl('+tint+' 10% '+(l-3)+'%)')
 path(p,c,'#39392e',.019);line(...p[0],...p[1],'#eee2be77',.04);line(...p[6],...p[7],'#ded7ae77',.032)
 if(r()<.17){let xx=x+w*r(),yy=y
 for(let i=0;i<6;i++){let nx=xx+(r()-.46)*.45,ny=yy+h/6;line(xx,yy,nx,ny,'#38373199',.026);xx=nx;yy=ny}}
 }
 g.fillStyle='#47453c';g.fillRect(-25,-35,50,70)
 for(let i=0;i<40;i++){let x=-25,y=-35+1.75*i
 while(x<25){let w=1.45+1.35*r();flag(x,y,w,1.75,47+8*r());x+=w}}
 for(let s of [-1,1]){
 g.save();g.scale(s,1)
 for(let x of [6.3,13,19]){for(let i=-35;i<35;i++){
 g.fillStyle=r()<.19?'#555d4e':'#666f5b';g.fillRect(x,i,.95,.96);g.strokeStyle='#373c32';g.lineWidth=.04;g.strokeRect(x,i,.98,.98)}
 for(let f of [0,.97])line(x+f,-35,x+f,35,'#cab374',.065)}
 for(let i=-32;i<=32;i+=2)path([[6.8,i-.34],[7.08,i],[6.8,i+.34],[6.52,i]],null,'#bea16a',.065)
 for(let z of [-14,14]){for(let v of [-1,1]){for(let x=7.3;x<25;x+=1){g.fillStyle='#465549';g.fillRect(x,z+v*2,.94,v*.6)}line(7.3,z+v*2,25,z+v*2,'#c1a266',.07)}}
 g.restore()}
 function seal(x,z,size,count){
 g.save();g.translate(x,z);g.scale(size,size)
 for(let j=0;j<count;j++){
 g.rotate(tau/count)
 const pts=[[.02,-.77],[.02,-1],[.16,-.988],[.114,-.765]]
 path(pts,j%2?'#536256':'#4a5145','#383727',.008)
 path([[.05,-.93],[.085,-.955],[.109,-.915],[.078,-.805]],'#c9ab6b')
 }
 for(let rad of [.755,.784,.977,1,1.035])circle(0,0,rad,'#c5ac77',.009)
 g.restore()}
 seal(0,0,6.8,40)
 for(let z of [-16,17,29]){seal(0,z,2.8,40);for(let j=0;j<8;j++){g.save();g.translate(0,z);g.rotate(tau*j/8);path([[0,0],[-.34,-.65],[0,-1.99],[.34,-.65]],'#606b58','#cdb27a',.06);g.restore()}}
 for(let i=0;i<2500;i++)wash(r()*50-25,r()*70-35,.24+r()**3*2.5,r()>.5?'52,47,38':'191,166,120',r()*.27)
 for(let i=0;i<210;i++){let x=(r()-.5)*49,z=(r()-.5)*69
 if(Math.abs(x)<8&&r()<.75)continue
 for(let k=0;k<28;k++){let a=r()*tau,b=r()**2*1.4;wash(x+b*Math.sin(a),z+b*Math.cos(a),.08+r()*.46,'55,68,29',r()*.42)}}
 for(let i=0;i<14500;i++){let x=r()*50-25,z=r()*70-35;g.fillStyle=r()<.55?'#46392c6c':'#f3e3c34d';g.fillRect(x,z,r()*.09,r()*.06)}
 for(let s of [-1,1])for(let z=-26;z<=26;z+=13){wash(s*16,z,3.6,'8,12,11',.85)}
 wash(0,0,8,'6,10,8',.95)
 for(let i=0;i<40;i++){for(let s of [-1,1])wash(s*25,i*1.8-35,5,'9,13,13',.46)}
 for(let [x,z,w] of [[-14,-22,4],[13,20,4],[-7,3,2.4],[10,-11,2.5],[-14,6,2.5],[5,25,2]]){
 for(let i=0;i<100;i++){
 const a=r()*tau,dist=r()*w;wash(x+Math.sin(a)*dist,z+Math.cos(a)*dist,.4+r()*1.2,'59,49,31',r()*.35)}}
 for(let [x,z,size] of [[-12,-22,3],[-8,-20,2.2],[14,19,2.6],[-5,9,1.45],[6,-6,1.1]]){
 let pts=[]
 for(let i=0;i<26;i++){let a=tau*i/26,d=(.56+r()*.51)*size;pts.push([x+d*Math.sin(a),z+d*Math.cos(a)])}
 path(pts,'#544d39','#332a1c',.12)
 for(let i=0;i<300;i++){let a=r()*tau,d=r()*size*.95;g.fillStyle=i%2?'#b49a6655':'#180d0c59';g.fillRect(x+d*Math.sin(a),z+d*Math.cos(a),r()*.15,r()*.11)}
 for(let i=0;i<6;i++){let a=r()*tau,xx=x+Math.sin(a)*size*.59,zz=z+Math.cos(a)*size*.59;for(let j=0;j<9;j++){let nx=xx+Math.sin(a)*.36+r()*.31-.15,nz=zz+Math.cos(a)*.36+r()*.31-.15;line(xx,zz,nx,nz,'#231e18bd',.068-j*.006);xx=nx;zz=nz}}}
 const im=g.getImageData(0,0,canvas.width,canvas.height)
 for(let j=0;j<im.data.length;j+=4){let v=(r()-.5)*25;for(let i=0;i<3;i++)im.data[i+j]+=v}
 g.putImageData(im,0,0)
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8
 const floor=new T.Mesh(new T.PlaneGeometry(50,70),new T.MeshStandardMaterial({map:tex,bumpMap:tex,bumpScale:.09,roughness:.93}))
 floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;root.add(floor);return floor
}
