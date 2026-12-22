import {vaultRooms} from './layout.js'
const flats=[...vaultRooms,{x:8114,z:-115.5,w:76,d:88}]
const depths=[3,5,9,12,16,8,12,9,0]
// Keep each chamber level and blend only in the corridors between them.
export function vaultHeight(x,z){
  if(x>=7982&&x<=7998&&z<=-346&&z>=-370)return -12
  let total=0,sum=0
  for(let i=0;i<flats.length;i++){
    const r=flats[i],dx=Math.max(0,Math.abs(x-r.x)-r.w/2),dz=Math.max(0,Math.abs(z-r.z)-r.d/2)
    const d=dx*dx+dz*dz
    if(!d)return -depths[i]
    const weight=1/d**1.5
    total+=weight;sum-=depths[i]*weight
  }
  return sum/total
}
