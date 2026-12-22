import {fixtures,vaultRooms} from './layout.js'
const hues=[0xffae44,0xffca60,0xff773a,0x65eaff,0xffaa57,0xffcd56,0x94ffd2,0xff7772]
export function aisles(put,lights,flush,silhouette){
  const gold=0xcea65d,iron=0x3f4945,trim=0xb1a688
  for(const r of vaultRooms){
    const i=vaultRooms.indexOf(r),tint=hues[i]
    for(const f of fixtures.filter(f=>f.key===r.key)){
      const {x,z,fire}=f
      const ring=(y,w,h,c)=>put('pillar',c,x,y,z,w,h,w)
      const radius=fire?1.65:3.15
      ring(.15,radius,.34,iron);ring(.37,radius*.94,.16,gold);ring(.59,radius*.84,.31,trim)
      const h=fire?2.4:8.6
      const done=silhouette?.(x,z,radius,radius,h+1.6,fire?'Brazier':'Processional pillar')
      ring(h/2+.21,radius*.54,h-.48,0x697364)
      for(let j=0;j<10;j++){
        const a=j*Math.PI/5,u=Math.sin(a),v=Math.cos(a)
        put('block',j%2?0x465955:trim,x+u*radius*.26,h/2+.3,z+v*radius*.26,.18,h-.75,.17,a)
        put('gem',gold,x+u*radius*.42,h+.17,z+v*radius*.42,.19,fire?.64:1.65,.2)
        if(fire)put('gem',j%3?tint:0xfff5bd,x+u*.36,h+.57,z+v*.36,.39,.98+.63*Math.sin(j*2),.39,a,u*.32,true)
      }
      for(const [y,w,c] of [[1,.69,gold],[h-.55,.68,trim],[h-.35,.78,gold],[h-.12,.94,iron],[h+.11,.9,gold]])ring(y,radius*w,.21,c)
      put('gem',fire?0xfffbd5:tint,x,h+.62,z,.85,fire?1.62:1,.85,0,0,true)
      if(fire)lights.unshift([x,h+.91,z,tint])
      else{
        for(let j=0;j<8;j++){
          const a=j*Math.PI/4
          put('gem',j%2?gold:0x447869,x+Math.sin(a)*1.24,h-.51,z+Math.cos(a)*1.24,.55,1.64,.55,a)
          put('gem',tint,x+Math.sin(a)*1.43,h-.51,z+Math.cos(a)*1.43,.21,.41,.21,a,0,true)
        }
        for(let j=0;j<35;j++){
          const a=j*2.4,r=1.44+.058*j
          put('chip',j%2?0x7d806f:0x585c48,x+r*Math.sin(a),.07,z+r*Math.cos(a),.16+j%4*.09,.17,.29,a)
        }
        const sign=Math.sign(x-r.x)
        put('block',gold,x-sign*1.86,7,z,4,.16,.17)
        put('block',[0x953b22,0x53365e,0x8a2521,0x244572,0x434323,0x71401d,0x235858,0x772441][i],x-sign*2.52,5.61,z,1.76,2.76,.09)
        for(let k of [-1,1])put('block',gold,x-sign*2.52+k*.82,5.61,z,.09,2.8,.13)
        put('block',gold,x-sign*2.52,5.66,z,.89,.89,.15,0,Math.PI/4)
        put('gem',tint,x-sign*2.52,5.66,z+.1,.54,.98,.2,0,0,true)
      }
      done?.()
    }
    for(const side of [-1,1]){
      const len=r.d/2-1
      for(let j=-len;j<len;j+=2){
        const x=r.x+side*(r.w>60?16:11.8)
        put('block',j%4?0x777a64:0x86866d,x,.016,r.z+j+1,1.55,.032,1.94)
        for(const k of [-1,1])put('block',gold,x+k*.66,.04,r.z+j+1,.073,.03,2)
        put('block',iron,x,.042,r.z+j+1,.59,.023,.59,0,0)
      }
    }
    flush()
  }
}
