import {shaftOres} from './shaft-ores.js'

// Keep mineral detail local to each deposit. Transport routes belong to the gallery.
const strata={
  ironOre:[0x553b32,0xa45b3c,0xed9958,3],
  coal:[0x353136,0x1e1e28,0x878398,5],
  mithrilOre:[0x394256,0x5477ad,0x93c4ff,4],
  adamantOre:[0x344941,0x498877,0x94d398,3],
  runiteOre:[0x324752,0x4895a7,0x91ebee,5],
  wyrmOre:[0x512e32,0xa6433b,0xff8051,4],
  obsidianShard:[0x312735,0x533858,0xc28dcc,6]
}

export function mineSeams({tri,layer}){
  layer('base')
  for(const [,x,z,ore] of shaftOres){
    const [rock,vein,edge,count]=strata[ore]??strata.ironOre
    const angle=x*.73+z*.39
    const polar=(a,r,y)=>[x+Math.cos(a)*r,y,z+Math.sin(a)*r]
    const rim=Array.from({length:10},(_,i)=>polar(angle+i*Math.PI/5,1.22+.19*Math.sin(i*4+x),.015))
    for(let i=0;i<10;i++)tri(i%3?rock:0x413936,[x,.035,z],rim[(i+1)%10],rim[i])
    for(let i=0;i<count;i++){
      const a=angle+i*2*Math.PI/count+.17*Math.sin(z+i)
      const tip=polar(a+.13,1.22+.16*Math.cos(x+i),.041)
      const heel=polar(a-.2,.31,.042)
      const left=polar(a+.23,.93,.05),right=polar(a-.14,.79,.048)
      const ridge=polar(a,.78,.123)
      tri(vein,heel,left,ridge)
      tri(edge,ridge,left,tip)
      tri(rock,heel,ridge,right)
      tri(vein,right,ridge,tip)
      // A low fractured lip exposes the material outside the harvestable rock.
      const split=polar(a+.29,1.12,.058)
      tri(vein,left,split,tip)
      tri(rock,split,polar(a+.4,1.33,.023),tip)
      // A splinter broken off along the grain.
      tri(edge,polar(a+.45,.93,.051),polar(a+.55,1.09,.069),polar(a+.42,1.31,.039))
    }
  }

}
