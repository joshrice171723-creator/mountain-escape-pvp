import {SHOP_SITES} from './shop-sites.js'

// Local X runs across the storefront, local Z points towards the square.
// Keep the central door and the shopkeeper clear, including during roof cutaway.
export function forgeDetail(t){
  const iron=0x293343,steel=0x9ab1c6,edge=0xe9f4f9,gold=0xf2b84b
  const walnut=0x512d21,plank=0x97512a
  for(const site of SHOP_SITES){
    const weapons=site.shopLabel==='Weapons'
    if(!weapons&&site.shopLabel!=='Armor')continue
    const {cx,cz,c,s,yaw}=site
    const p=(x,y,z)=>[cx+c*x+s*z,y,cz+c*z-s*x]
    const box=(color,x,y,z,w,h,d)=>t.box(color,...p(x,y,z),w,h,d,yaw)
    const facet=(g,color,x,y,z,w,h,d)=>t.shape(g,color,...p(x,y,z),w,h,d,yaw)
    const line=(color,x,y,u,v,z,w)=>t.beam(color,p(x,y,z),p(u,v,z),w)
    const cloth=weapons?0x902b28:0x1c427c
    for(const sign of [-1,1]){
      const x=sign*3.15
      // Permanent low sill and stock, inside the non-walkable wall strip.
      box(walnut,x,.32,3.85,1.97,.55,.36)
      box(plank,x,.65,3.86,2.04,.12,.39)
      for(const k of [-1,1])box(iron,x+k*.76,.34,4.04,.091,.52,.035)
      t.shell(site)
      box(walnut,x,1.41,3.85,1.87,1.47,.123)
      for(let i=-2;i<=2;i++)box(i%2?0x703c22:0x844725,x+i*.354,1.4,3.927,.337,1.41,.049)
      for(const y of [.772,2.1])box(iron,x,y,3.986,1.95,.092,.102)
      if(weapons&&sign>0){
        // Sword rack with fullers, brass guards, leather grips and pommels.
        for(let i=-1;i<=1;i++){
          const u=x+.47*i,h=1.787-.114*Math.abs(i)
          box(steel,u,(h+.91)/2,4.022,.135,h-.91,.065)
          box(edge,u-.044,(h+.91)/2,4.06,.029,h-.91,.016)
          facet(t.chip,steel,u,.919,4.022,.071,.121,.047)
          box(gold,u,h,4.028,.393,.072,.105)
          box(walnut,u,h+.135,4.028,.089,.236,.098)
          facet(t.gem,gold,u,h+.272,4.028,.081,.078,.075)
        }
      }else if(!weapons&&sign<0){
        // A riveted heater shield above the armor bench.
        facet(t.gem,gold,x,1.43,4.015,.72,.715,.108)
        facet(t.gem,cloth,x,1.43,4.061,.616,.614,.119)
        facet(t.chip,edge,x,1.43,4.19,.165,.459,.046)
        facet(t.chip,gold,x,1.43,4.19,.381,.127,.047)
      }else{
        // Sorted dark ore and bars at the smith, fitted helms at the armorer.
        for(let j=0;j<3;j++){
          const u=x+(j-1)*.516
          if(weapons){
            facet(t.gem,j===1?0x964629:0x46404a,u,.898,4.048,.264,.226,.19)
            for(let k=0;k<2;k++)box(k?0xd4904e:steel,u,1.283+.16*k,4.021,.47,.137,.201)
          }else{
            facet(t.gem,steel,u,1.047,4.02,.232,.307,.177)
            box(iron,u,1.06,4.174,.386,.095,.039)
            box(gold,u,1.021,4.203,.054,.245,.046)
          }
        }
        box(walnut,x,1.169,3.999,1.813,.095,.266)
        line(plank,x-.42,1.53,x+.32,1.998,4.023,.078)
        line(steel,x+.158,2.103,x+.427,1.762,4.04,.173)
      }
      // Gilded edging follows the existing pointed cloth valance.
      for(let i=1;i<=4;i+=2){
        const u=sign*i*.84
        for(const k of [-1,1])line(gold,u+k*.39,3.468,u,3.235,4.501,.036)
      }
      t.shell(null)
    }
  }
}
