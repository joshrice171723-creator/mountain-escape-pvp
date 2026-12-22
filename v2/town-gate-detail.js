import {BRIDGES,bridgeBoards,riverX} from './geography.js'

// Inlays and coping use the town's solid batch. Leave the animated water exposed.
export function gateDetail({box,tri,quad,post,shape,gem}){
  const stone=[0xb9aa99,0x9e958d,0xcdbba5,0xb5a698,0xaba09a]
  const bronze=0xae7235,brass=0xf5bf58,iron=0x383341,oak=0x563424
  const bridges=BRIDGES.filter(z=>z>0&&z<14)
  for(const k of [-1,1]){
    // Follow the actual polyline. Break courses at each bend and under the decks.
    for(let i=1;i<27;i++){
      const a=i*.5,b=a+.5
      if(bridges.some(z=>Math.abs((a+b)*.5-z)<1.1))continue
      const point=(z,w,y)=>[riverX(z)+k*w,y,z]
      const p=point(a,.89,.105),q=point(b,.89,.105)
      quad(0x635d5c,point(a,.89,.074),point(b,.89,.074),point(b,.89,.012),point(a,.89,.012))
      quad(stone[(i*3+1)%5],p,q,point(b,1.23,.085),point(a,1.23,.085))
      quad(0xdac6a6,p,q,point(b,.89,.074),point(a,.89,.074))
    }
    for(const z of bridges){
      const x=riverX(z),v=z+k*1.1,span=bridgeBoards(z)*.27-.04
      for(const j of [-1,1]){
        const u=x+j*span
        box(0x867869,u,.166,v,.34,.332,.34)
        box(stone[2],u,.37,v,.38,.095,.38)
        box(iron,u,.748,v,.258,.086,.258)
        box(z===5?stone[2]:brass,u,.833,v,.31,.09,.31)
        const rail=(f,h)=>[x+j*span*f,.255-.17*f+h,v+k*.067]
        quad(oak,rail(0,-.064),rail(1,-.064),rail(1,.079),rail(0,.079))
        quad(0xe4aa61,rail(0,.539),rail(1,.539),rail(1,.559),rail(0,.559))
      }
    }
  }
  // Frame both existing arrows without changing their directions.
  const x=-3.6,z=8.6
  post(0x786965,x,.19,z,.22,.38,1,6)
  post(stone[2],x,.405,z,.26,.095,.87,6)
  for(const y of [.51,1.067,2.045])post(bronze,x,y,z,.136,.068,1,6)
  shape(gem,brass,x,2.21,z,.126,.205,.126)
  for(const [y,k] of [[1.33,-1],[1.81,1]]){
    for(const side of [-1,1]){
      const p=(u,h)=>[x+k*u,y+h,z+.096*side]
      for(const t of [-1,1]){
        quad(brass,p(-.65,.17*t),p(.65,.17*t),p(.65,.148*t),p(-.65,.148*t))
        tri(brass,p(.65,.17*t),p(.93,0),p(.65,.138*t))
      }
      quad(iron,p(-.55,-.115),p(-.28,-.115),p(-.28,.115),p(-.55,.115))
      for(const t of [-1,1])tri(brass,p(-.51,0),p(-.415,t*.1),p(-.32,0))
    }
  }
}
