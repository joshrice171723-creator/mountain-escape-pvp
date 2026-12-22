import {Color} from 'three'

// Keep the indices compatible with the personal save and Realm profile.
export const defaultAppearance={sex:0,hair:0,hairColor:0,eyes:0,beard:1,skin:0}
const skinTones=[
  ['Honey',0xeeb17d],['Porcelain',0xffdcc4],['Sand',0xe5be99],['Amber',0xc78553],
  ['Chestnut',0x9d5736],['Umber',0x73412d],['Espresso',0x502e27]
]
const dyes=[
  ['Auburn',0x431e19,0x753520,0xb86737],['Raven',0x141221,0x242235,0x5c5871],
  ['Walnut',0x311d1a,0x513125,0x905337],['Honey',0x81502c,0xd39846,0xffdb85],
  ['Silver',0x5a6378,0xabb1c1,0xf0f4ff],['Crimson',0x481426,0x902136,0xe5484d],
  ['Violet',0x34194d,0x60358f,0xba80ed],['Lagoon',0x0b2e42,0x146173,0x45c6cf]
]
const irises=[
  ['Ocean',0x2389bd],['Amber',0xe58e28],['Hazel',0x99603b],['Jade',0x22aa78],
  ['Amethyst',0x9e5bee],['Ice',0x97defc],['Ruby',0xe4344e]
]
export const appearanceOptions={
  sex:['Male','Female'],hair:['Windswept','Crop','Bob','High knot','Twin braids','Shaved'],
  hairColor:dyes.map(d=>d[0]),eyes:irises.map(d=>d[0]),skin:skinTones.map(d=>d[0]),
  beard:['Clean-shaven','Trimmed','Handlebar','Goatee','Full']
}
export function humanColors(look){
  const skinTone=skinTones[look.skin][1],iris=irises[look.eyes][1]
  const [,lock,hair,shine]=dyes[look.hairColor]
  const tone=k=>new Color(skinTone).multiplyScalar(k).getHex()
  const tint=(a,b,f)=>new Color(a).lerp(new Color(b),f).getHex()
  return {skinTone,lit:tint(skinTone,0xffd7b7,.075),tan:tone(.72),deep:tone(.32),
    blush:tint(skinTone,0xb34238,.13),lip:tint(tone(.35),0xa13845,look.sex?.5:.18),
    lock,hair,shine,highlight:tint(hair,shine,.29),brow:tint(lock,0x20151d,.5),
    iris,irisEdge:tint(iris,0x09182a,.86),irisLight:tint(iris,0xfffbda,.19)}
}

export function beardStyle(kind,{head,sweep,loft,patch,vertex,profile,faceDepth,colors}){
  if(!kind)return
  const {hair,lock,highlight,skinTone}=colors
  if(kind===1||kind===4){
    // Fit the jaw from the tip of the chin to the sideburn. The outer edge
    // wraps around the cheek instead of lying on a plane in front of it.
    const edge=[0,0,0,.39,.62,.73,.77,.86,.88,.94,.985]
    const stubble=new Color(hair).lerp(new Color(skinTone),.078).getHex()
    for(const side of [-1,1]){
      patch(head,11,edge.length,(i,j)=>{
        const [y,width]=profile[i],u=side>0?j/10:1-j/10
        const x=width*(edge[i]+(1-edge[i])*u)
        const depth=(kind===4?3.8:1.6)*(1-.38*u)
        const fade=kind===1&&j===(side>0?0:10)&&i>2
        const shade=.9+.15*Math.cos(j*2.5+i*.6)+.25*(1-u)
        const contour=i===0?1.1-u*u*2.2:0
        vertex([side*(x+.9*u),y-contour,faceDepth(x,y)+depth],fade?stubble:i<2?lock:hair,head,shade)
      })
    }
  }
  for(const side of [-1,1]){
    const line=(c,points)=>sweep(head,c,points.map(([x,y,r,d])=>[side*x,y,faceDepth(x,y)+d,r]),7)
    if(kind===2||kind===4){
      line(hair,[[.4,575.8,1.2,1.6],[4.2,574.8,2.8,2],[10,573.2,3.8,3],[16,571,3.4,4],
        [21,573,2.3,6],[22,577,.3,5]])
      line(highlight,[[1.5,576,.3,3],[6,575,.9,5],[12,573,.7,6.9],[17,572,.1,7]])
    }else{
      line(hair,[[.1,576,.6,.8],[4,575.5,1.64,1.2],[8,575,1.5,1.6],[12,573.8,1.23,1.3],[15,570,.29,1.25]])
      line(highlight,[[2,576,.2,2.4],[5,576,.48,2.8],[9.5,575.2,.14,3]])
    }
    if(kind===1||kind===4){
      line(hair,[[0,566.7,.4,1],[1,565,1.7,1.3],[2,563,2.8,1.45],[3,560,3.1,1.4]])
      for(const [x,y] of [[17,570],[22,575],[25,580]])line(highlight,[
        [x+1.1,y+.4,.15,1.8],[x,y-1,.56,1.8],[x-2,y-3.55,.25,2.2]])
    }
  }
  if(kind!==3&&kind!==4)return
  const wide=kind===4,tip=wide?534:545,w=wide?20:8
  loft(head,[[tip,1,1,lock,0,31],[tip+4,w*.46,5,hair,0,30],[554,w*.85,10,hair,0,27],
    [560,w,9,highlight,0,29],[565,w*.81,5,hair,0,31],[566,w*.36,3,lock,0,32]],12)
  for(const side of [-1,1])sweep(head,[hair,highlight,hair,lock],[
    [side*w*.36,565,35,1],[side*w*.53,560,37,2.2],[side*w*.32,552,36,1.8],[side*1.5,tip+2,32,.15]],6)
}

// All strands share the head joint. Side lengths clear the standing collar.
export function tiedHair(style,{head,loft,oval,sweep,strand,colors}){
  if(style===5)return
  const {hair,lock,highlight}=colors
  const brass=0xe1aa51
  loft(head,[[582,18,10,lock,0,-26],[596,32,21,lock,0,-19],
    [613,36.5,32,hair,0,-9],[629,37,39,hair,0,-3],[641,31,33,highlight,0,-4],
    [652,20,22,hair,0,-8],[656,6,9,hair,0,-8]],24)
  for(let i=-3;i<=3;i++){
    const x=i*8.8,k=Math.abs(i)
    if(style===1){
      const length=3*Math.sin(i*1.2),rise=6-k*k
      strand([[x*.52,650,-16,4],[x*.77-4,651+rise,6,9],[x-6,641+rise*.76,25-k*k,10],
        [x*.95,630,35-k*k,8],[x+6,617+length-k*1.6,34-k*k,.7]],i%2?hair:highlight,.7)
    }
    strand([[x*.26,654-k,-7,6],[x*.68,645,-27,8],[x,623,-40+k*k,9],
      [x,599,-40+k*k,7.5],[x*.95-1,575+k*3,-29+k*k,.52]],i%2?hair:lock)
  }
  for(const s of [-1,1]){
    strand([[s*10,647,-4,7],[s*24,634,15,11],[s*32,616,19,7],
      [s*33,603,16,4],[s*30,591,14,.32]],hair)
    if(style!==1)for(let j=0;j<3;j++){
      const h=j*6
      strand([[s*(h+1),617-h*.38,32-h*.55,1.8],[s*(h+7),626-h*.57,35-h*.5,7.5],
        [s*(10+h*1.45),640-h*.87,24-h,10],[s*(9+h*1.5),653-h,3-h,9],
        [s*(4+h),652,-21,3.7]],j===1?highlight:hair,.7)
    }
  }
  if(style===1){
    for(const s of [-1,1])strand([[s*22,624,-11,9],[s*29,628,-12,10],
      [s*34,621,-7,9],[s*34,611,1,6.8],[s*33,602,5,.5]],hair)
    return
  }
  if(style===3){
    oval(head,brass,0,654,-21,17,7,17,14)
    oval(head,hair,0,667,-24,20.4,16,20.4,16)
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4
      const pos=(radius,y,angle,w)=>[radius*Math.sin(a+angle),y,-24+radius*Math.cos(a+angle),w]
      strand([pos(9,652,0,5),pos(19,661,.1,9),pos(18,671,.4,9),
        pos(11,679,.65,7),pos(1,683,.9,1)],j%2?hair:highlight,.75)
    }
    for(const s of [-1,1])strand([[s*19,627,22,4],[s*29,613,22,5],
      [s*32,601,22,3.8],[s*33,589,20,2.7],[s*28,581,17,.26]],hair,.64)
    return
  }
  if(style===2){
    for(let i=-7;i<=7;i++){
      const a=i*.256,x=39*Math.sin(a),z=-43*Math.cos(a)
      strand([[x*.4,648,z*.52,8],[x*.88,629,z*.95,12],[x,600,z,12],
        [x*1.12,572,z*.97,10],[x*1.03,563-8*Math.abs(i/7),z*.82,2.2]],i%3?hair:highlight,.87)
    }
    for(let i=0;i<3;i++)strand([[11,644-i,17,8],[5,638-i*5,32,11],[-12,629-i*4,36,10],
      [-24,620-i*4,31,9],[-35,610-i*10,21,.4]],i===1?highlight:hair,.61)
    return
  }
  for(const s of [-1,1]){
    strand([[s*3,639,18,6],[s*13,630,31,11],[s*21,619,31,9],
      [s*28,609,24,6],[s*31,593,19,.4]],highlight)
    for(let j=0;j<3;j++){
      const braid=[]
      for(let k=0;k<=18;k++){
        const a=k*.91+2*Math.PI*j/3,drift=Math.sin(a)
        braid.push([s*(38+5*drift),607-3.25*k,-15+2*k+3.7*Math.cos(2*a),5.3-.08*k])
      }
      sweep(head,[lock,hair,highlight][j],braid,6)
    }
    oval(head,brass,s*38,548,21,9,5,8,10)
    strand([[s*38,548,21,4],[s*39,544,22,6.8],[s*40,539,24,8],
      [s*40,535,26,5],[s*36,530,28,.5]],hair)
  }
}

