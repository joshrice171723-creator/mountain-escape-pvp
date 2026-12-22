import {mineComponent} from './mines.js'

// A second ridge gives the galleries a skyline. Sample the footprint against
// the survey, including nearby chambers, before drawing each ridge.
const shades=[
  [0x2e2629,0x4e352e,0x704536,0x9c6442,0x566139],
  [0x192431,0x273c49,0x344c5b,0x526976,0x64878b],
  [0x2e282a,0x473930,0x624c3a,0x93734f,0xba965d],
  [0x17172f,0x29233f,0x3d3356,0x4d4568,0x8876ba]
]
export function mineRidge({tri,quad},index,ring,sign){
  const colors=shades[index]
  let run=0
  for(let i=0;i<ring.length;i++){
    const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length]
    const len=Math.hypot(u-x,v-z)
    run+=len
    if(run<4.55)continue
    run=0
    const a=(u-x)/len,b=(v-z)/len
    const at=(s,y,d)=>[x+s*a+sign*d*b,y,z+s*b-sign*d*a]
    const wave=Math.cos(x*.341+z*.52),fold=Math.sin(x*.142-z*.22)
    const basalt=index===3,cut=index===2
    const width=basalt?2.5:3.25+.47*wave
    const h=6.7+1.57*wave+1.21*fold+(basalt?2.3:0)+(fold>.68?2.1:0)
    const outside=([u,,v])=>mineComponent(u,v)===null
    if(![-width,0,width].every(s=>[1.24,2.6,4.3].every(d=>outside(at(s,0,d)))))continue
    // Three visible planes above the wall. The open back faces the void.
    const span=width*(basalt||cut ? .87 : .65)
    const left=at(-width,2.55,2.6),right=at(width,2.55,2.6)
    const front=at(0,2.55,1.28),ridge=at(wave*.32,h,1.74)
    const a0=at(-span,h+fold*.74,3.36),a1=at(span,h-wave*.8,3.43)
    tri(colors[0],left,front,a0);tri(colors[1+i%2],a0,front,ridge)
    tri(colors[1],front,right,ridge);tri(colors[2],ridge,right,a1)
    tri(colors[3],a0,ridge,a1)
    if(cut||basalt)tri(colors[4],ridge,a1,at(wave*.32,h-.24,1.72))
  }
}

// A small number of motifs hug the non-walkable side of each bench.
export function mineRelief({tri,quad,beam},index,foot,ledge,crown,f,l,c,sign,dx,dz,facet){
  const p=(t,y,d=0)=>{
    const a=y<1?foot:ledge,b=y<1?f:l,h=y<1?ledge:crown,k=y<1?l:c
    const s=y<1?y:y-1
    const q=a.map((v,j)=>(v+(b[j]-v)*t)*(1-s)+(h[j]+(k[j]-h[j])*t)*s)
    q[0]-=sign*dz*d;q[2]+=sign*dx*d
    return q
  }
  if(index===0){
    // Ochre roots fork under scallops of damp moss.
    const fork=p(.51,1.32,.18)
    beam(0x573323,p(.31,2,.13),fork,.16)
    beam(0x955337,fork,p(.24,.28,.11),.098)
    beam(0x815035,fork,p(.8,.71,.12),.072)
    for(let k=0;k<4;k++){
      const u=k*.25
      tri(k%2?0x607038:0x869342,p(u,1.98,.09),p(u+.25,1.98,.09),p(u+.17,1.57+.27*Math.sin(facet+k),.18))
    }
  }else if(index===1){
    // Riveted collars on an old water main.
    beam(0x644536,p(.02,1.2,.16),p(.98,1.2,.16),.216)
    beam(0x967156,p(.01,1.244,.27),p(.99,1.244,.27),.038)
    for(const t of [.1,.82])beam(0x557776,p(t,1.2,.16),p(t+.086,1.2,.16),.306)
  }else if(index===2){
    for(let j=0;j<3;j++){
      const a=.12+j*.5
      quad(j===2?0x977448:0x604630,p(.06,a,.112),p(.93,a,.112),p(.91,a+.38,.137),p(.07,a+.38,.137))
      beam(j===2?0xd0a45e:0x967647,p(.07,a+.4,.14),p(.91,a+.4,.14),.071)
    }
  }else{
    for(const [u,t] of [[.29,1.02],[.57,1.59],[.77,.78]]){
      const a=p(u-.112,.21,.15),b=p(u+.12,.21,.15),m=p(u,.44,.32),tip=p(u+.054,t,.17)
      tri(0x5d5384,a,m,tip);tri(0x9488db,m,b,tip);tri(0x30304c,a,b,m)
    }
  }
}
