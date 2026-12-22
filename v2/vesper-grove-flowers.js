// One rooted alpine clump. Facing changes come from the caller's batch transform.
export function flowers(tri,seed){
  let state=(seed*65537)|0
  const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
  const turn=random()*Math.PI*2
  const offset=([x,y,z],a,r,h)=>[x+r*Math.cos(a),y+h,z+r*Math.sin(a)]
  const root=(a,r)=>offset([0,0,0],a,r,0)
  function stem(base,a,h){
    const top=offset(base,a,.085,h)
    const edge=p=>offset(p,a+1.57,.017,0)
    tri(0x467137,base,edge(base),top)
    tri(0x638743,top,edge(base),edge(top))
    return top
  }
  for(let i=0;i<3;i++){
    const a=turn+i*2.094,h=.98-i*.11+random()*.05
    const top=stem(root(a,.14+random()*.1),a,h)
    // Spiralling paired petals taper to pale, unopened buds.
    for(let j=0;j<13;j++){
      const u=j/12,b=a+j*2.4,r=.165-.102*u
      const foot=offset(top,a,-.032*(1-u),-.35*(1-u))
      const tip=offset(foot,b,r,.056)
      const lip=offset(foot,b,.42*r,.092-.05*u)
      tri(j>9?0xffc6ff:0xd873f6,foot,tip,offset(lip,b+1.57,r*.55,0))
      tri(j>9?0xd199ff:0x8837c4,foot,offset(lip,b-1.57,r*.55,0),tip)
    }
  }
  for(let i=0;i<4;i++){
    const a=turn+.8+1.571*i
    const top=stem(root(a,.34+random()*.13),a,.31+random()*.21)
    for(let j=0;j<5;j++){
      const b=a+j*1.257,tip=offset(top,b,.157,.032)
      const mid=offset(top,b,.077,.008)
      tri(0xfffcdf,top,offset(mid,b-1.57,.066,0),tip)
      tri(0xeee9d3,top,tip,offset(mid,b+1.57,.066,0))
    }
    tri(0xffb622,...[0,2.094,4.189].map(b=>offset(top,a+b,.052,.012)))
  }
  for(let i=0;i<18;i++){
    const a=turn+2.4*i,p=root(a,random()*.42)
    const knee=offset(p,a,.076,.14+random()*.1)
    const side=offset(knee,a+1.57,.061,0)
    tri(0x3c702e,p,knee,side)
    tri(i%2?0x7ea641:0x599238,knee,side,offset(knee,a,.1+random()*.15,.04+random()*.17))
  }
}
