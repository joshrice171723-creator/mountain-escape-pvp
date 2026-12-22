// Broad warm fracture planes above cool granite, with moss on the sheltered lip.
export function rock(tri,seed){
  let state=Math.imul(Math.floor(seed*65537),2654435761)>>>0
  const rand=()=>typeof seed==='function'?seed():((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
  const tau=2*Math.PI,phase=rand()*tau
  const deep=[0x454956,0x515564,0x5d606b],face=[0x747582,0x84828a,0x676c7a]
  const top=[0xb1a59a,0xc0b3a4,0x99959a],moss=[0x60763b,0x778b42,0x98a84c]
  const pick=p=>p[Math.floor(rand()*p.length)]
  function block(x,z,r,h,n){
    const cuts=Array.from({length:n},(_,i)=>[phase+tau*(i+.28*rand())/n,.83+.17*rand()])
    const crown=[x-.16*r,h,z+.06*r]
    let lower
    for(const [level,width,lean] of [[0,1,0],[.58,.91,-.07],[.89,.62,-.14],[.965,.42,-.16]]){
      const ring=cuts.map(([a,w])=>{
        const d=r*w*width*(.9+.1*rand())
        return [x+lean*r+d*Math.cos(a),h*level*(1-(1-level)*.32*rand()-.065*Math.sin(a-phase)**2),z+.83*d*Math.sin(a)]
      })
      for(let i=0;i<n;i++){
        const j=(i+1)%n,a=ring[i],b=ring[j]
        if(!lower)continue
        const green=i<n*.35||i===n-1
        const stone=level<.6?deep:level<.95?face:top
        tri(pick(green&&level>.94?moss:stone),lower[i],a,lower[j])
        tri(pick(green&&level>.8?moss:level<.6?face:stone),lower[j],a,b)
        if(level>.95)tri(pick(green&&i!==0?moss:top),a,crown,b)
      }
      lower=ring
    }
  }
  block(0,0,1.09,1.7,9)
  block(.79*Math.cos(phase),.79*Math.sin(phase),.52,.68+.29*rand(),6)
  for(let i=0;i<6;i++){
    const a=phase+.57+i*.87+.22*rand(),d=.96+.22*rand(),r=.11+.14*rand()
    const x=d*Math.cos(a),z=d*Math.sin(a),peak=[x-.25*r,r*(.56+.64*rand()),z]
    const edge=Array.from({length:6},(_,j)=>{
      const angle=a+j*tau/6
      return [x+r*Math.sin(angle),0,z+.78*r*Math.cos(angle)]
    })
    for(let j=0;j<6;j++)tri(pick(j<2?top:face),edge[j],edge[(j+1)%6],peak)
  }
}
