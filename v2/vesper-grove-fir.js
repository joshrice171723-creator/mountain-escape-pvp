// Local coordinates. Each whorl rotates independently around the exposed stem.
export function fir(tri,seed){
  let state=Math.imul(Math.floor(seed*65537),2654435761)
  const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
  const phase=rand()*Math.PI*2
  const bark=[0x54362c,0x815136,0x69412e,0x99633c,0x704331,0x482e28]
  const leaf=[0x123c33,0x1b5239,0x296840,0x43813c,0x649b39,0x8dbb40,0xbad94d]
  const point=(a,r,y,w=0)=>[r*Math.cos(a)-w*Math.sin(a),y,r*Math.sin(a)+w*Math.cos(a)]
  let prev
  for(const [y,r] of [[0,.25],[.47,.157],[2.48,.105],[5.16,.035]]){
    const ring=bark.map((_,i)=>point(phase+i*Math.PI/3+y*.08,r*(.92+rand()*.16),y))
    if(prev)for(let i=0;i<6;i++){
      const j=(i+1)%6
      tri(bark[i],prev[i],ring[i],prev[j])
      tri(bark[j],prev[j],ring[i],ring[j])
    }
    prev=ring
  }
  for(let level=0;level<7;level++){
    const count=[6,6,6,5,5,4,4][level]
    for(let i=0;i<count;i++){
      const a=phase+level*2.4+(i+rand()*.25)*Math.PI*2/count
      const r=(1.47-level*.177)*(.81+.19*rand())
      const y=1.43+level*.545+rand()*.17
      const w=r*(.26+.08*rand()),rise=.11+level*.032
      const root=point(a,0,y),fold=point(a,r*.61,y+.13)
      const tip=point(a,r,y+rise+.13*rand())
      const shade=Math.min(4,Math.floor(level*.57+rand()*1.25))
      for(const sign of [-1,1]){
        const heel=point(a,r*.37,y-.085,w*sign)
        const wing=point(a,r*.68,y+.055,w*sign*.83)
        const spur=point(a,r*.72,y+rise*.82,w*sign*1.29)
        const edge=sign>0?1:0
        tri(leaf[shade],root,fold,heel)
        tri(leaf[shade+edge],heel,fold,wing)
        tri(leaf[shade+1+edge],fold,tip,wing)
        tri(leaf[shade+1],heel,wing,spur)
        tri(leaf[shade+edge],root,heel,tip)
      }
    }
  }
  for(let i=0;i<4;i++){
    const a=phase+i*Math.PI/2
    const l=point(a,.18,5.14),r=point(a+Math.PI/2,.18,5.14)
    tri(leaf[5+i%2],l,[0,5.5,0],r)
    tri(leaf[3+i%2],r,[0,4.72,0],l)
  }
}
