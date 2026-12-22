import {RIFTS} from './geography.js'
// Three suspended sanctuaries. The floor follows the surveyed land at each vertex.
const pi=Math.PI,gold=0xffc569,cream=0xffe8ac
const sites=[
  // X, Z, yaw, masonry, shadow, enamel, light, petals
  [...RIFTS[0].slice(0,2),-pi/3,0x517ca2,0x233456,0x269dc1,0x95faff,0x85ccff],
  [...RIFTS[2].slice(0,2),.26,0x874459,0x361f3c,0xbb365e,0xffb9aa,0xff567c],
  [...RIFTS[3].slice(0,2),-.18,0x39858b,0x193753,0x45bbaa,0xbaffe9,0xcba2ff]
]

export function buildSouthRifts(kit){
  sites.forEach(([x,z,yaw,stone,dark,enamel,light,bloom],site)=>{
    const {ground,triangle}=kit
    const y=ground(x,z),c=Math.cos(yaw),s=Math.sin(yaw)
    const at=(u,h,d=0)=>[x+c*u-s*d,y+h,z+s*u+c*d]
    const quad=(a,b,c,d,t)=>{triangle(a,b,c,t);triangle(a,c,d,t)}
    function floor(r,t,lift=.064){
      const [u,,v]=at(r*Math.cos(t),0,r*Math.sin(t))
      return [u,ground(u,v)+lift,v]
    }
    // Break off the mosaic where the cliff becomes too steep to pave.
    function tile(a,b,c,t){
      if(Math.max(a[1],b[1],c[1])-Math.min(a[1],b[1],c[1])<1.1)triangle(a,b,c,t)
    }
    const rays=[12,8,6][site],n=rays*8
    const bands=[0,1.9,2.12,3,4,5,6,6.2,7,8,9,9.24,10,11,11.18]
    for(let i=0;i<n;i++){
      const a=2*pi*i/n,b=2*pi*(i+1)/n
      for(let j=1;j<bands.length;j++){
        const r=bands[j-1],R=bands[j]
        const tint=R-r<.3?(j===7?light:gold):j<4?dark:
          (i+j)%2?stone:((i>>2)+j)%3?0x746d80:0x99909a
        const A=floor(r,a),B=floor(R,a),C=floor(R,b),D=floor(r,b)
        tile(A,B,C,tint)
        if(r)tile(A,C,D,tint)
      }
      const petal=t=>6.65+1.97*Math.pow(Math.cos(t*rays/2),4)
      const A=floor(6.26,a,.135),B=floor(petal(a),a,.135)
      const C=floor(petal(b),b,.135),D=floor(6.26,b,.135)
      tile(A,B,C,enamel);tile(A,C,D,enamel)
      if(i%8===0)tile(floor(9.5,a-.08,.14),floor(10.85,a,.14),floor(9.5,a+.08,.14),cream)
    }
    // Low clusters leave the radial aisles clear.
    for(let i=0;i<24;i++){
      if(i%6===0||i%6===5)continue
      for(let k=0;k<7;k++){
        const [u,h,v]=floor(11.6+(k*7%5)*.38,(i+.17*k)*pi/12,.018)
        if([0,1,2,3,4,5,6,7].some(j=>Math.abs(ground(u+.4*Math.cos(j*pi/4),v+.4*Math.sin(j*pi/4))-h)>.19))continue
        const H=.23+.09*((i+k)%4)
        for(let j=0;j<5;j++){
          const a=j*2*pi/5,dx=Math.cos(a),dz=Math.sin(a)
          triangle([u-.08*dz,ground(u-.08*dz,v+.08*dx)+.02,v+.08*dx],
            [u+.08*dz,ground(u+.08*dz,v-.08*dx)+.02,v-.08*dx],
            [u+.38*dx,h+H,v+.38*dz],j%2?0x577153:0x294d56)
          triangle([u,h+H*.74,v],[u+.19*dx,h+H,v+.19*dz],
            [u+.1*dx-.11*dz,h+H+.09,v+.1*dz+.11*dx],j%2?bloom:cream)
        }
      }
    }
    // Faceted pendants, sun rays and thorn tips share a cut gemstone profile.
    function jewel(u,h,d,w,H,t,lean=0){
      const A=at(u+lean,h+H,d),B=at(u-lean,h-H,d)
      const ring=j=>at(u+w*Math.cos(j*pi/3),h,d+w*.7*Math.sin(j*pi/3))
      for(let j=0;j<6;j++){
        triangle(A,ring(j),ring(j+1),j%3?t:cream)
        triangle(B,ring(j),ring(j+1),j%3?enamel:gold)
      }
    }
    const count=32
    function curve(t,r,d){
      const a=t*pi/count,up=Math.sin(a)
      const peak=site===1?5*(1-Math.abs(Math.cos(a))):0
      return at(r*Math.cos(a),10.7+1.06*r*up+peak,d)
    }
    for(let i=0;i<count;i++){
      const R=11.85+(i%4===3?.46:0),end=i+.976
      for(const side of [-1,1]){
        const p=(t,r,d=.8)=>curve(t,r,d*side)
        for(const [r,q,t] of [[9.6,9.8,light],[9.8,10.14,gold],[10.14,11.4,i%2?stone:dark],[11.4,11.6,gold],[11.6,R,stone]])
          quad(p(i,r),p(end,r),p(end,q),p(i,q),t)
        quad(p(i+.12,10.77,.82),p(i+.5,11.32,.82),p(i+.87,10.77,.82),p(i+.5,10.23,.82),i%4?gold:light)
        const r=side===1?R:9.6,t=side===1?i:end
        quad(p(i,r),p(end,r),p(end,r,-.8),p(i,r,-.8),side===1?stone:dark)
        quad(p(t,9.6),p(t,R),p(t,R,-.8),p(t,9.6,-.8),dark)
      }
    }
    for(const sign of [-1,1]){
      const u=sign*10.75
      const [X,,Z]=at(u,0)
      const bottom=Math.max(4.4,ground(X,Z)-y+3.7)
      if(bottom<10.5){
        jewel(u,(bottom+10.7)/2,0,1.27,(10.7-bottom)/2,light)
        kit.box(...at(u,10.55),2.85,.46,2.12,gold,-yaw)
      }
      if(site===0){
        // A shattered solar fan above the river.
        for(let k=0;k<8;k++){
          const a=(k+.45)*pi/16,L=k%2?1.25:2.38
          jewel(sign*14*Math.cos(a),10.7+14.7*Math.sin(a),0,.69,L*Math.sin(a),k%2?gold:light,sign*L*Math.cos(a))
        }
      }else if(site===1){
        // Twin briars climb the pointed vault, with garnet buds on each spur.
        for(let k=0;k<9;k++){
          const t=k/8
          const stem=v=>at(sign*(12.1+2*Math.sin(pi*v)-4*v*v),10.8+15*v,1.28*Math.sin(v*3*pi))
          if(k<8)kit.beam(stem(t),stem(t+.125),.36,dark)
          const U=sign*(12.1+2*Math.sin(pi*t)-4*t*t),D=1.28*Math.sin(t*3*pi)
          jewel(U+sign*.86,11.7+15*t,D,.52,1.32,k%2?stone:bloom,sign*1.28)
          if(k%2===0)jewel(U,10.8+15*t,D,.73,.89,bloom)
        }
      }else{
        // Swept eaves with tiled ridges and suspended lanterns.
        for(let tier=0;tier<2;tier++){
          const span=15-tier*5,H=22+tier*3.3
          const roof=(v,d,lift=0)=>at(sign*v*span,H+2.7*(1-v)**2+1.7*v**6+lift-.49*Math.abs(d),d)
          for(let j=0;j<16;j++){
            const a=j/16,b=(j+1)/16
            for(const face of [-1,1]){
              const d=face*2.5
              quad(roof(a,0),roof(b,0),roof(b,d),roof(a,d),j%2?stone:enamel)
              quad(roof(a,d),roof(b,d),roof(b,d,-.34),roof(a,d,-.34),gold)
              quad(roof(a,d,-.34),roof(b,d,-.34),roof(b,0,-.34),roof(a,0,-.34),dark)
            }
          }
          kit.beam(roof(1,0),at(sign*span,H-1.1),.063,gold)
          jewel(sign*span,H-1.9,0,.72,1.14,light)
        }
      }
    }
    jewel(0,[25,29,29][site],0,1.54,2.58,light)
  })
}
