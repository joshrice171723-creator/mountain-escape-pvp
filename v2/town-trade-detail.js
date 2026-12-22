import {booths} from './town-sites.js'
import {SHOP_SITES} from './shop-sites.js'

const timber=0x573221,oak=0xa2582f,gold=0xf5bd55,linen=0xffedbd,iron=0x384259
const inks=[0x127b80,0xb33d32,0x31579e,0x4e8035,0x883a70]
const glass=[0x2bcacc,0xe44139,0x589bff,0x8fcb39,0xffac33]

// All dimensions are world units. Shop fronts face local +Z.
function station(t,{cx,cz,c=1,s=0,yaw=0}){
  const pos=(x,y,z)=>[cx+c*x+s*z,y,cz+c*z-s*x]
  const box=(k,x,y,z,w,h,d)=>t.box(k,...pos(x,y,z),w,h,d,yaw)
  const beam=(k,a,b,w)=>t.beam(k,pos(...a),pos(...b),w)
  const gem=(k,x,y,z,w,h,d)=>t.shape(t.gem,k,...pos(x,y,z),w,h,d,yaw)
  const post=(k,x,y,z,r,h,taper=1)=>t.post(k,...pos(x,y,z),r,h,taper,6)
  function vial(x,y,z,k,r){
    post(k,x,y+r,z,r,r*2,.78)
    post(gold,x,y+r*2.25,z,r*.45,r*.68)
    post(linen,x,y+r*2.7,z,r*.53,r*.28)
    box(0xd7ffff,x-r*.31,y+r*1.13,z+r*.8,r*.19,r*.82,r*.11)
  }
  function book(x,y,z,k,h){
    box(k,x,y+h/2,z,.16,h,.29)
    for(const f of [.18,.82])box(gold,x,y+h*f,z,.166,.023,.302)
  }
  function arrows(x,y,z,r){
    post(0x813923,x,y+r*1.6,z,r,3.2*r,1.13)
    for(const h of [.32,3.1])post(gold,x,y+h*r,z,r*1.17,r*.24)
    for(let i=-2;i<=2;i++){
      const tip=[x+i*r*.81,y+r*(6.35-.4*Math.abs(i)),z+.32*r*(i%2)]
      beam(linen,[x+i*r*.26,y+3*r,z],tip,r*.14)
      gem(i%2?0xf15f40:0x77d8c0,...tip,r*.33,r*.86,r*.22)
    }
  }
  return {box,beam,gem,post,vial,book,arrows}
}

function exchange(t,{x:cx,z:cz},i){
  const {box,beam,gem,post,vial,book,arrows}=station(t,{cx,cz})
  const dye=inks[i]
  // Raised shelf clears the open lockbox lid and the clerk's ledger.
  box(timber,0,1.76,.56,2.4,.075,.37)
  box(gold,0,1.76,.365,2.41,.032,.025)
  for(const side of [-1,1]){
    beam(oak,[side*1.18,1.42,.61],[side*.89,1.72,.61],.074)
    for(const face of [-1,1]){
      box(gold,side*1.19,1.14,face*.61,.184,.084,.184)
      box(timber,side*1.19,.53,face*.772,.115,.8,.069)
      // Brass corner plates and stitched hems below the existing striped canopy.
      box(gold,side*1.19,.52,face*.813,.055,.55,.016)
      beam(gold,[side*1.54,2.39,face*1.014],[side*1.54,2.95,0],.044)
    }
    box(gold,0,2.19,side*1.05,3.07,.025,.022)
    gem(dye,side*1.57,2.984,0,.112,.135,.112)
  }
  const y=1.8
  if(i===0){
    for(let j=-3;j<=3;j++)vial(j*.275,y,.56,glass[(j+4)%5],.093+.01*(j%2))
  }else if(i===1){
    for(const side of [-1,1])arrows(side*.72,y,.56,.082)
    for(let j=-1;j<=1;j++)gem(j?gold:0x9bbedb,j*.207,1.92,.56,.111,.145,.105)
  }else if(i===2){
    for(let j=-4;j<=4;j++)book(j*.195,y,.56,inks[(j+5)%5],.29+.055*((j+6)%3))
  }else if(i===3){
    for(const side of [-1,1]){
      box(oak,side*.55,1.86,.56,.92,.124,.34)
      for(let j=0;j<5;j++){
        const x=side*.55+(j-2)*.165
        gem(j%2?0xd6422a:0xffb227,x,1.98,.55,.104,.116,.104)
        gem(0x84bf43,x+.036,2.087,.55,.072,.04,.049)
      }
    }
  }else{
    for(let j=-2;j<=2;j++){
      const x=j*.38
      post(gold,x,1.851,.56,.131,.096,.72)
      gem(j%2?0x94ddff:0xd38cff,x,2.018,.56,.148,.207,.133)
    }
  }
}

const guild={Supplies:0xd08227,Ranged:0x227865,Magic:0x71388d}
function storefront(t,site){
  const dye=guild[site.shopLabel]
  if(!dye)return
  const {box,beam,gem}=station(t,site)
  // Mount below the awning, against the two opaque plaster panels.
  for(const side of [-1,1]){
    const x=side*3.22
    box(timber,x,1.67,3.849,2.09,2.31,.094)
    for(let i=-3;i<=3;i++)box(i%2?0x683923:0x794328,x+i*.274,1.67,3.905,.262,2.18,.04)
    for(const k of [-1,1]){
      box(oak,x+k*.962,1.68,3.975,.12,2.42,.135)
      box(gold,x+k*.962,2.72,3.984,.147,.108,.144)
    }
    for(const y of [.59,1.56,2.71]){
      box(timber,x,y,4.013,2.12,.125,.404)
      box(gold,x,y,4.225,2.07,.034,.023)
    }
    beam(timber,[side*4.37,3.26,3.88],[side*4.37,3.61,4.48],.108)
    gem(gold,side*4.41,3.61,4.505,.13,.13,.112)
    stock(t,site,x,4.03,side,.66,1.63)
  }
  for(let i=-5;i<=5;i++){
    const x=i*.84,y=i===0?3.105:3.225
    for(const side of [-1,1])beam(gold,[x+side*.392,3.465,4.505],[x,y,4.505],.033)
    gem(i%2?dye:gold,x,y-.055,4.505,.044,.086,.046)
  }
}

function stock(t,site,x,z,side,base,upper){
  const {box,beam,gem,post,vial,book,arrows}=station(t,site)
  const kind=site.shopLabel
  if(kind==='Supplies'){
    if(side<0){
      for(let i=-2;i<=2;i++)vial(x+i*.336,base,z,glass[i+2],.135)
    }else{
      // Buckled travel satchel with a rolled bedroll.
      box(0x8c4324,x,base+.31,z,1.32,.61,.32)
      box(0xbd7033,x,base+.47,z+.022,1.35,.247,.353)
      for(const k of [-1,1]){
        box(timber,x+k*.43,base+.312,z+.024,.107,.636,.381)
        box(gold,x+k*.43,base+.351,z+.226,.132,.116,.032)
      }
      beam(linen,[x-.72,base+.756,z],[x+.72,base+.756,z],.218)
      for(const k of [-1,1])box(oak,x+k*.43,base+.756,z,.078,.233,.232)
    }
    if(upper)for(let i=-2;i<=2;i++)vial(x+i*.34,upper,z,glass[(i+3)%5],.111+.014*(i%2))
  }else if(kind==='Magic'){
    for(let i=-4;i<=4;i++)book(x+i*.184,base,z,inks[(i+5)%5],.54+.074*((i+6)%3))
    if(upper)for(let i=-1;i<=1;i++){
      const u=x+i*.53
      post(gold,u,upper+.068,z,.168,.136,.7)
      gem(i?0xa980ff:0x79f1ff,u,upper+.397,z,.185,.285,.149)
    }
  }else{
    for(const k of [-1,1])arrows(x+k*.437,base,z,.128)
    if(upper){
      const grip=[x,upper+.1,z]
      for(const k of [-1,1]){
        const tip=[x+k*.82,upper+.67,z],bend=[x+k*.53,upper+.26,z]
        beam(oak,grip,bend,.08)
        beam(gold,bend,tip,.068)
        beam(linen,tip,[x,upper+.67,z],.022)
      }
      box(iron,x,upper+.11,z,.36,.135,.123)
    }
  }
}

export function tradeDetail(tools,site){
  if(site)return storefront(tools,site)
  booths.forEach((booth,i)=>exchange(tools,booth,i))
  // The front counter lip is clear of the existing emblems at Z = -.78 and .02.
  for(const shop of SHOP_SITES)if(guild[shop.shopLabel]){
    for(const side of [-1,1])stock(tools,shop,side*3.18,.834,side,1.59)
  }
}

