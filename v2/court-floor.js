export const poolRadius=Math.sqrt(36+2*(23.28**2-36)),courtRise=24.3/12,courtSteps=6
const da=Math.PI/48
// Extend the west stands, keeping the east gate and the two neighboring districts clear.
export const courtX=x=>x<-354?(x+354)*.5-354:x
export const courtPoint=(r,a,y)=>{
  const x=-320+r*Math.cos(a)
  return [x+Math.min(0,x+354),y,-600+r*Math.sin(a)]
}
export function courtWater(x,z){
  const dx=x+320,dz=z+600
  if(Math.abs(dz)<=2||Math.abs(dx)>poolRadius||Math.abs(dz)>poolRadius)return false
  const a=Math.atan2(dz,dx)
  const edge=(r,d)=>r*Math.cos(d/2)/Math.cos(a-(Math.floor(a/d)+.5)*d)
  const radius=Math.hypot(dx,dz)
  return radius>edge(6,da*2)&&radius<edge(poolRadius,da)
}
export const courtBay=i=>i<2||i>=94?null:{angle:(i+.5)*da,stair:i%12===5||i%12===6}
const bays=Array.from({length:96},(_,i)=>courtBay(i))
export function inCourt(x,z){return (courtX(x)+320)**2+(z+600)**2<=60.1**2}
// Project onto the chord so tread boundaries agree with the rendered triangles.
export function courtFloor(x,z){
  const dx=courtX(x)+320,dz=z+600
  if(Math.abs(dx)>60.1||Math.abs(dz)>60.1)return null
  const i=Math.floor((Math.atan2(dz,dx)/da+96)%96),b=bays[i]
  if(!b)return dx*dx+dz*dz<=3600?6:null
  const r=(dx*Math.cos(b.angle)+dz*Math.sin(b.angle))/Math.cos(da/2)
  if(r>60)return null
  if(r<34)return 6
  const steps=b.stair?courtSteps:1
  return 6+Math.min(12,(Math.floor((r-34)*steps/2)+1)/steps)*courtRise
}
export function courtCover(x,z){
  const dx=courtX(x)+320,dz=z+600
  if(Math.abs(dx)>61||Math.abs(dz)>61)return -Infinity
  if(dx>=57.4&&dx<=60.6&&Math.abs(dz)>=7.7&&Math.abs(dz)<=10.3)return 16
  const i=Math.floor((Math.atan2(dz,dx)/da+96)%96),b=bays[i]
  if(!b)return -Infinity
  const c=Math.cos(b.angle),s=Math.sin(b.angle),r=dx*c+dz*s,t=Math.abs(dz*c-dx*s)
  if(i%12===2&&Math.abs(r-45)<=.55&&t<=1.2)return 6+6*courtRise+2.6
  if(i%4===0&&Math.abs(r-59.55)<=.54&&t<=.74)return 6+12*courtRise+(i%16===0?3.45:.75+i%3*.82)
  return -Infinity
}
export function courtNodes(){
  const nodes=[]
  function at(r,i){const [x,,z]=courtPoint(r,i*da,0);nodes.push([x,z])}
  for(let i=0;i<96;i+=2){
    at(33.18,i)
    at(64,i)
    if(i>2&&i<94)for(let j=0;j<12;j++)at(35.91+2*j,i)
  }
  for(let i=0;i<=60;i+=10)at(i,0)
  return nodes
}
