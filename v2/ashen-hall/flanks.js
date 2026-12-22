import {flanks} from './layout.js'
export function furnish(put,flush){
 const oak=0x623d2a,gold=0xb9904f,red=0x883329,iron=0x484948
 const lamp=(x,y,z,c)=>{
   put('pillar',gold,x,y,z,.8,.35,.8)
   for(let i=-1;i<=1;i++)put('gem',c,x+.18*i,y+.75,z,.34,1.4-.6*Math.abs(i),.34,0,.22*i,true)
 }
 for(const {x,z} of flanks){
  if(x===7896){
   for(let j=-3;j<=3;j++){
    put('block',oak,x+2,2.4,z+j,.51,4.8,.98)
    for(let k=0;k<3;k++){
      put('block',gold,x+1.4,k*1.35+.4,z+j,1.21,.14,1)
      for(let t=0;t<3;t++)put('block',t===1?0xffd45c:0xba8231,x+1.3,k*1.35+.59+.25*t,z+j,.88,.23,.86)
    }
   }
   for(let k=-2;k<=2;k++){
     put('block',oak,x-1,.8,z+k,2,1.6,.98)
     put('block',gold,x-1,1.66,z+k,2.15,.14,1)
     for(let i=0;i<8;i++)put('pillar',0xf5c14d,x-1+Math.sin(i)*.7,1.79+i*.034,z+k+Math.cos(i)*.34,.28,.12+i*.06,.28)
   }
   for(const s of [-1,1])lamp(x-1,2.3,z+2.55*s,0xffac32)
  }else{
   const side=x<7875?1:-1
   for(let j=-2;j<=2;j++){
    const h=3.2+Math.sin(j*2+z)
    put('block',oak,x+j,.71,z,.93,1.33,.52)
    put('pillar',iron,x+j,h/2,z,.16,h,.16,0,.07*j)
    put('gem',gold,x+j,h,z,.44,.91,.38)
    if((j+z)%2)continue
    put('gem',red,x+j,1.52,z+.48,1.53,2.35,.51)
    put('hoop',gold,x+j,1.6,z+.58,1.13,1.47,1)
    put('gem',gold,x+j,1.58,z+.82,.42,.74,.22)
   }
   lamp(x+side*1.7,1.57,z+1,0xff8c2e)
  }
 }
 for(const side of [-1,1]){
   for(let k=0;k<21;k++){
     const x=8122+side*(3.2+Math.max(0,k-7)*.97),z=-219+6+k*.92
     put('block',k%5===0?0x5b5d53:0x344343,x,.05,z,1.07,.12,1.42,k<8?0:side*.8)
     if(k!==14&&k!==5)put('block',0x62ebed,x,.127,z,.19,.04,1.44,k<8?0:side*.8,0,true)
     if(k%5===0)for(let j=0;j<8;j++)put('chip',0x828377,x+Math.cos(j)*.93,.11,z+Math.sin(j),.47,.27,.48,j)
   }
   for(const j of [0,1,2]){
     const x=8115+side*(5+j*3)
     lamp(x,5.2,-365,0xffbc58)
     put('block',oak,x,4.42,-365,.55,1.55,.55)
   }
 }
 flush()
}
export const accents=[
 [7875,-229,[-14,6,-26],[14,6,-26],[-15,3,12],[15,3,12]],
 [8115,-330,[-10,7,-29],[10,7,-29],[-15,1.95,-9,0xffb66a,.32],[14,1.95,11,0xffb66a,.32]],
 [7878,-328,[14,4,6,0xffca78,.33],[16,4,10,0xffca78,.28],[0,4,11,0x83ffdb,.48],[0,5,-1,0xffce77,.55]],
 [8122,-219,[-4,1.4,10,0x48efff],[4,1.4,10,0x48efff],[-10,1.4,19,0x48efff],[10,1.4,19,0x48efff]]
]
