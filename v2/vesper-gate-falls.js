import {elevation} from './passes.js'
import {ICE_GATES,ICE_WALL_Z} from './ice-gates.js'

export const waterline=x=>elevation(ICE_GATES[0]+x,ICE_WALL_Z+7)-4.8

// The gate batches these facets with its stonework. Coordinates are gate-local.
export function falls({face}) {
  const blues = [0x288ccc, 0x45b4eb, 0x73d6fa, 0x379ed9, 0x54beef];
  const profile = [[18,5.4],[17.9,5.92],[17.35,6.27],[15.7,6.42],[8,6.51],[1,6.65],[0.13,6.89]];
  for (const side of [-1,1]) {
    const point = (i,j) => {
      const [y,z] = profile[j];
      const t = i/8;
      const swell = Math.sin(i*3.7+side+j*.7);
      const x=side*(21+5*t+.11*Math.sin(Math.PI*t)*swell)
      return [x,j===6?waterline(x)-.24:j===5?waterline(x)+1:y,z+(j ? .08*swell : 0)];
    };
    for (let i=0;i<8;i++) {
      for (let j=0;j<profile.length-1;j++) {
        const a=point(i,j), b=point(i+1,j), c=point(i+1,j+1), d=point(i,j+1);
        const tint=(i*3+(side+1)+Math.floor(j/3))%5;
        face(j<2 ? 0x9deaff : blues[tint],a,b,d);
        face(j<2 ? 0xe1faff : blues[(tint+1)%5],b,c,d);
        if (j===2 && i%3!==1) {
          face(0xe4fbff,[a[0],a[1],a[2]+.022],[a[0]+side*.22,a[1],a[2]+.09],
            [d[0]+side*.13,14-i%4,6.66]);
        }
        if (i===0 || i===7) {
          const [u,v]=i===0 ? [a,d] : [b,c];
          if (j===0) face(0x247fb6,u,v,[v[0],v[1],5.4]);
          else face(0x247fb6,u,v,[v[0],v[1],5.4],[u[0],u[1],5.4]);
        }
      }
    }
    // Set each whitewater fan on its own bank. The west falls drop farther.
    for(let i=0;i<19;i++){
      const x=side*(21.11+4.78*i/18),y=waterline(x)
      const r=.32+.16*Math.cos(i*2.62),h=.44+.42*Math.sin(i*4+side)**2
      const crown=[x,y+h,7.12],toe=[x,y+.04,7.48+r]
      const ring=Array.from({length:6},(_,k)=>{
        const a=k*Math.PI/3
        return [x+r*Math.cos(a),y+.14+.14*Math.sin(a),7.1+.35*Math.sin(a)]
      })
      for(let k=0;k<6;k++){
        const a=ring[k],b=ring[(k+1)%6]
        face(k%2?0xc1efff:0xf5ffff,a,b,crown)
        if(k<3)face(k%2?0x53bde1:0x99e6fb,a,b,toe)
      }
      if(i%2)face(0xd5faff,[x,y+.6,6.92],[x+.13,y+.7,6.98],[x+.21,y+2.2+i%3,6.83])
    }
  }
}
