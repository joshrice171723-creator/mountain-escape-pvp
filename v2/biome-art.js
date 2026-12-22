// Reuse the world's geometry batches and keep a separate random stream.
const styles={
  scrub:[0xafa645,0xffbd29,0xffef99],
  pine:[0x386647,0xb6331c,0xff7843],
  clay:[0xc37b46,0x337878,0x92ce96],
  moor:[0x684c78,0xaf54bc,0xffb5ef],
  frost:[0x95bfdb,0x57c9ec,0xeaffff]
}

export function biomeArt({shape,chip,gem,post,tri,region,wet,path}){
  let seed=8965
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  function colony(x,z){
    if(wet(x,z)||Math.abs(x-path(z))<3)return
    const zone=region(x,z),[soil,base,tip]=styles[zone]
    const angle=random()*6.28
    // Shallow wind-scoured facets under each group.
    const edge=i=>{
      const a=angle+i*Math.PI/3,r=i%2?1.25:.86
      return [x+r*Math.cos(a),-.004,z+.68*r*Math.sin(a)]
    }
    for(let i=0;i<6;i++)tri(soil,[x,.033,z],edge(i+1),edge(i))
    for(let i=0;i<5;i++){
      const a=angle+i*2.4,u=x+.16*i*Math.cos(a),v=z+.11*i*Math.sin(a)
      const h=(.34+random()*.26)*(1-i*.09)
      if(zone==='pine'){
        // Scarlet shelf mushrooms with cream stems.
        post(0xffe6b5,u,h*.26,v,.052,h*.54,.7,5)
        post(i%2?base:tip,u,h*.61,v,h*.41,h*.26,.31,6)
      }else if(zone==='scrub'||zone==='moor'){
        const heath=zone==='moor'
        post(heath?0x50395c:0x72702b,u,h*.46,v,.023,h,.5,3)
        shape(chip,i%2?base:tip,u,h,v,heath?.09:.13,heath?.21:.085,.09,a,.24)
      }else{
        // Broad agave blades and upright glacier shards.
        const ice=zone==='frost',lean=ice?.14*i:.37+i*.19
        shape(chip,i%2?base:tip,u,h*.35,v,ice?.135:.092,h*.71,.078,a,-lean)
      }
    }
  }
  function scatter(){
    for(let i=0;i<950;i++){
      const near=i<410
      colony((random()-.5)*(near?150:836),-4-random()*(near?296:1108))
    }
    for(let z=-5;z>-1110;z-=6+random()*6){
      for(const side of [-1,1])colony(path(z)+side*(3.4+random()*5),z)
    }
  }
  function finial(zone,x,y,z){
    if(!styles[zone])return
    const [,base,tip]=styles[zone]
    post(base,x,y+.08,z,.52,.16,.84,8)
    if(zone==='pine'){
      for(let i=0;i<3;i++)post(0x266155,x,y+.45+i*.29,z,.53-i*.1,.65,0,6)
    }else if(zone==='scrub'){
      shape(gem,tip,x,y+.64,z,.46,.46,.21)
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4
        shape(chip,base,x-.56*Math.sin(a),y+.64+.56*Math.cos(a),z,.1,.19,.1,0,a)
      }
    }else if(zone==='clay'){
      for(let i=0;i<4;i++)post(i%2?0xffbc66:0xb65732,x,y+.28+i*.24,z,.62-i*.12,.24,.85,4)
    }else{
      for(const k of [-1,0,1])shape(chip,k?base:tip,x+k*.33,y+.54,z,.185,k?.52:.89,.2,0,-k*.46)
    }
  }
  return {scatter,finial}
}
