import {balanceArms,obstacleLeg,fieldTorso} from './pond-log.js'
import * as T from 'three'
import {ITEMS} from './game.js'
import {footPath,plantedZ} from './v2-gait.js'
import {humanColors,defaultAppearance,beardStyle,tiedHair} from './human-look.js'

// Coordinates follow the approved turnaround, measured from the floor facing +Z.
export function makeAlderwatch(hasSword=false,hasBracer=false,appearance,leftGrip=false){
  const hands={open:[],closed:[],leftOpen:[],leftClosed:[],plates:[]}
  const root=new T.Group(),bones=[],rest=[],pos=[],rgb=[],indices=[],skin=[],weight=[]
  const {sin,cos,PI,abs}=Math
  const look={...defaultAppearance,...appearance},female=look.sex===1
  const colors=humanColors(look)
  const {skinTone,lit,tan,deep,blush,lip,hair,highlight:auburn,lock,brow,shine,iris,irisEdge,irisLight}=colors
  const ink=0x271621,cloth=0x413e50,crease=0x2b2636
  const dyed=Number.isInteger(look.cloth)
  const shirt=dyed?look.cloth:0x586aa8
  const shade=(factor,fallback)=>dyed?new T.Color(shirt).multiplyScalar(factor).getHex():fallback
  const fold=shade(.58,0x424f84),hem=shade(.22,0x29365b),sleeve=shade(1.22,0x6274b1)
  function joint(name,parent,x,y,z){
    const bone=new T.Bone(),id=bones.length
    bone.name=name
    rest.push(new T.Vector3(x,y,z))
    bone.position.copy(rest[id])
    if(parent!==null){bones[parent].add(bone);bone.position.sub(rest[parent])}
    bones.push(bone)
    return id
  }
  const hips=joint('Pelvis',null,0,340,0),spine=joint('Spine',hips,0,390,0)
  const chest=joint('Chest',spine,0,454,0),neck=joint('Neck',chest,0,527,-3)
  const head=joint('Head',neck,0,561,0)
  const limbs=[],palette=new Map()
  function vertex(point,color,b,shade=1){
    if(!palette.has(color))palette.set(color,new T.Color(color))
    const c=palette.get(color)
    pos.push(...point);rgb.push(c.r*shade,c.g*shade,c.b*shade)
    if(Array.isArray(b)){
      skin.push(b[0],b[1],0,0);weight.push(1-b[2],b[2],0,0)
    }else{skin.push(b,0,0,0);weight.push(1,0,0,0)}
  }
  function strip(count,sections,draw){
    const start=pos.length/3
    for(let i=0;i<sections;i++)for(let j=0;j<count;j++){
      const a=j*2*PI/count
      draw(i,j,sin(a),cos(a))
      const q=start+i*count+j,k=q-j+(j+1)%count
      if(i)indices.push(q-count,k-count,q,q,k-count,k)
    }
    const end=start+(sections-1)*count
    for(let j=1;j<count-1;j++)indices.push(start,start+j+1,start+j,end,end+j,end+j+1)
  }
  // A slightly staggered grid breaks up continuous horizontal highlights
  // across fabric. The first and last rows stay aligned with the cuffs.
  function loft(b,rows,n=12,folds=0){
    strip(n,rows.length,(i,j,u,v)=>{
      const [y,w,d,color,x=0,z=0,binding=b,dip=0,flat=1,tilt=0]=rows[i]
      const front=v>0?Math.pow(v,flat):v
      const inner=i>0&&i<rows.length-1
      const fabric=inner?folds:0
      const ripple=fabric*cos(i*2.8+Math.round(Math.min(j,n-j))*1.94)
      const space=inner?Math.min(y-rows[i-1][0],rows[i+1][0]-y):0
      const rise=Math.min(6,.28*space)*ripple*(y>500?.45:1)
      const neckline=(b===chest||y>520)?Math.max(0,v):(1-abs(u))
      const h=y+tilt*u-dip*Math.max(0,v)*neckline+rise
      const shade=.83+.2*abs(v)+ripple*.109
      vertex([x+u*(w+.72*ripple),h,z+front*(d+1.14*ripple)],color,binding,shade)
    })
  }
  function oval(b,c,x,y,z,w,h,d,n=8){
    loft(b,[-.975,-.66,0,.66,.975].map(t=>{
      const f=Math.sqrt(1-t*t)
      return [y+t*h,w*f,d*f,c,x,z]
    }),n)
  }
  function sweep(b,c,path,n=7){
    const points=path.map(p=>new T.Vector3(...p.slice(0,3)))
    const curve=new T.CatmullRomCurve3(points)
    const frames=curve.computeFrenetFrames(points.length-1,false)
    strip(n,path.length,(i,j,u,v)=>{
      const radius=path[i][3]
      const p=points[i].clone().addScaledVector(frames.normals[i],v*radius)
        .addScaledVector(frames.binormals[i],u*(path[i][4]??radius))
      vertex(p.toArray(),Array.isArray(c)?c[i]:c,b,.8+.23*Math.max(0,v)+.13*i/path.length)
    })
  }
  // Close-fitting indigo shirt with ribbed collar and a folded lower edge.
  loft(spine,[
    [377,48,31,hem,0,0,hips],[381,51,33,shirt,0,0,hips],[389,49,32,fold,0,0,[hips,spine,.54]],
    [398,47,31,shirt,0,0,spine,4],[407,48,31,fold,0,0,spine,-3],
    [421,51,32,shade(.78,0x4d5d97),0,0,[spine,chest,.24],7],[435,56,35,shirt,0,0,[spine,chest,.52],-9],[452,59,36,shade(.83,0x4f609c),0,1,[spine,chest,.7],-10],
    [465,61,38,fold,0,2,chest,-7],[475,63,41,shirt,0,3,chest,-5],
    [488,67,43,shade(1.19,0x6377b5),0,2,chest,2],[508,69,37,shirt,0,-1,chest,4],
    [521,63,31,shirt,0,-2,chest],[531,45,26,shirt,0,-3,chest,6],[540,29,21,fold,0,-4,chest,14]
  ],20,1)
  loft(chest,[[533,35,28,hem,0,-2,chest,13],[537,34,28,shirt,0,-2,chest,13],
    [541,31,26,shirt,0,-2,chest,13],[542,28,24,fold,0,-2,chest,13]],18)
  loft(neck,[[522,30,25,tan,0,-3,chest],[534,27,23,skinTone,0,-3,[chest,neck,.45]],
    [547,female?18:22,21,skinTone,0,-3],[562,female?17:21,20,tan,0,-2],[582,26,20,deep,0,-3,head]],12)
  // Waist and seat remain continuous as each thigh swings away from the pelvis.
  loft(hips,[[307,9,14,crease,0,0],[317,30,24,crease,0,-1],[331,48,31,cloth,0,-1],[340,54,34,cloth,0,-2],
    [351,54,35,cloth,0,-2],[369,50,32,crease],[382,47,30,cloth]],16)
  loft(hips,[[363,52,34,crease],[366,52,34,0x302c40],[378,50,32,0x302c40],[381,48,31,crease]],16)
  sweep(hips,crease,[[0,365,32.7,.85],[0,351,33.2,.78],[0,340,32.2,.74],[0,331,30.15,.72],[0,317,23.1,.55],[0,307,14,.23]],4)

  for(const s of [-1,1]){
    // The shoulder yoke turns over the shoulder blades into a shallow back V.
    sweep(chest,[hem,fold,fold,hem],[[0,485,-41,2.2],[s*23,496,-38,3.6],
      [s*47,507,-28,4],[s*59,516,-17,1.8]],5)
    sweep(chest,[hem,fold,hem],[[s*21,529,17,2],[s*16,513,33,3.8],[0,493,44,2.3]],5)
    const label=s<0?'Right':'Left'
    const arm=joint(label+' upper arm',chest,s*70,497,-1)
    const elbow=joint(label+' forearm',arm,s*102,419,0)
    const hand=joint(label+' hand',elbow,s*132,333,8)
    const thigh=joint(label+' thigh',hips,s*31,332,0)
    const shin=joint(label+' shin',thigh,s*54,193,4)
    const foot=joint(label+' foot',shin,s*75,42,-3)
    limbs.push({s,arm,elbow,hand,thigh,shin,foot})
    const blend=(a,b,t)=>[a,b,t]
    loft(arm,[[455,23,24,hem,s*80,0,arm,0,1,7*s],[458,24,25,shirt,s*79,0,arm,0,1,7*s],
      [466,23,25,shirt,s*77,0,arm,0,1,6*s],[468,22,24,fold,s*76,0,arm,0,1,6*s],
      [479,23,26,shirt,s*73,0],[492,25,29,shirt,s*70,-1],[505,24,27,sleeve,s*68,-2,blend(chest,arm,.75)],
      [516,20,22,shirt,s*65,-2,blend(chest,arm,.57)],[523,14,15,shirt,s*61,-2,blend(chest,arm,.36)],[526,6,11,shirt,s*56,-2,chest]],14,.6)
    // One skinned sleeve of skin runs across the elbow instead of two hard caps.
    const openStart=pos.length/3
    loft(arm,[
      [291,9,12,tan,s*138,11,hand],[297,13,18,skinTone,s*137,10,hand],[305,14.6,19,skinTone,s*135,9,hand],
      [315,15,16.5,lit,s*132,9,hand],[328,12.4,13.5,skinTone,s*131,8,hand],
      [338,13,13,skinTone,s*131,7,blend(elbow,hand,.32)],
      [347,14,15,skinTone,s*128,6,elbow],[367,19,20,lit,s*120,6,elbow],
      [386,22,22,skinTone,s*113,5,elbow],[398,20,20,skinTone,s*109,3,elbow,0,1,3*s],
      [411,17.5,17,tan,s*105,0,blend(arm,elbow,.75),0,1,1*s],[422,16.5,18,skinTone,s*101,-1,blend(arm,elbow,.46),0,1,1*s],
      [435,19.5,20,skinTone,s*95,1,blend(arm,elbow,.16),0,1,3*s],[447,21,22,lit,s*90,2],
      [462,19,20,tan,s*83,0],[477,15,15,tan,s*74,0]
    ],12,.46)
    for(let j=0;j<4;j++){
      const x=144-j*3.8,z=-3+j*8.9,y=263+[9,1,0,5][j]
      sweep(hand,[skinTone,lit,tan,skinTone,tan,skinTone],[
        [s*(x-1),303,z,5.4],[s*(x+1),294,z,5.1],[s*x,282,z+.6,4.6],[s*(x-2),y+8,z+1,4.1],
        [s*(x-8),y+2,z+2,3.8],[s*(x-11),y,z+2.4,2.45]],7)
    }
    sweep(hand,[tan,skinTone,lit,skinTone,tan],[[s*126,316,15,9],[s*119,305,20,7.5],
      [s*114,297,22,5.8],[s*112,288,23,5],[s*113,285,23,3.2]],7)
    // Keep the relaxed fingers for an empty hand. The gripping hand curls
    // around a 16-unit handle along local Z, 32 units below the wrist.
    const openEnd=pos.length/3
    const gripping=s<0?hasSword:leftGrip
    if(gripping){
      hands[s<0?'open':'leftOpen']=[openStart,openEnd]
      loft(hand,[[285,5,15,tan,s*144,8],[294,6,20,skinTone,s*146,8],
        [303,6,20,skinTone,s*146,8],[314,11,19,lit,s*140,8],
        [321,14.5,16,skinTone,s*134,8,blend(hand,elbow,.10)],[331,14.4,14.9,skinTone,s*132,8,blend(hand,elbow,.39)],
        [338,13,13,skinTone,s*131,7,blend(elbow,hand,.32)]],12)
      // Match the cuff to the folded sleeve at its sixth 12-point ring.
      // Both rings use the same wrist and elbow weights.
      const seam=3*(openStart+5*12)
      for(let k=0;k<36;k++)pos[pos.length-36+k]=pos[seam+k]
      for(let j=0;j<4;j++){
        const z=-6+j*9.4,r=j===0?4.35:4.85
        sweep(hand,[skinTone,lit,skinTone,tan,skinTone,lit],[
          [s*146,302,z,r],[s*144,293,z,r],[s*138,288,z,r],[s*127,288,z,r*.96],
          [s*120,294,z,r*.9],[s*120,302,z,r*.72]],8)
      }
      sweep(hand,[skinTone,lit,skinTone,tan,skinTone],[
        [s*132,318,19,8],[s*121,314.5,22,6.4],[s*117,306,20,6],
        [s*116.5,299,14,5.8],[s*119,296,8,4.3]],8)
      hands[s<0?'closed':'leftClosed']=[openEnd,pos.length/3]
    }
    if(hasBracer){
      const plateStart=pos.length/3
      // Each leather finger gets a separate garnet knuckle plate.
      for(let j=0;j<4;j++){
        const x=144-j*3.8,z=-3+j*8.9
        oval(hand,0xa61527,s*(x+4),296,z,3.3,6,4.15,8)
      }
      hands.plates.push([plateStart,pos.length/3,false])
      if(gripping){
        const first=pos.length/3
        for(let j=0;j<4;j++)oval(hand,0xb81d2d,s*151,296,-6+j*9.4,3.8,6,4.25,8)
        hands.plates.push([first,pos.length/3,true])
      }
    }
    loft(thigh,[
      [49,18,17,crease,s*75,-3,shin],[54,18.5,18,cloth,s*75,-3,shin],
      [83,20,21,cloth,s*73,-5,shin],[122,26,27,cloth,s*67,-8,shin],
      [143,27.8,28,0x484657,s*64,-7,shin],[169,24,24,cloth,s*58,-2,shin],
      [182,23,24,0x322d41,s*56,1,blend(thigh,shin,.8),3],[193,26,26,cloth,s*54,4,blend(thigh,shin,.51)],
      [202,25,25,0x494658,s*53,4,blend(thigh,shin,.19),-3],[214,26,25,cloth,s*52,3],
      [244,31,31,cloth,s*46,1],[277,34,34,0x494557,s*40,0],[304,34,34,cloth,s*34,-1],
      [323,31,36,cloth,s*29,-2,blend(hips,thigh,.63)],[347,27,32,cloth,s*26,-2,hips],
      [360,23,28,crease,s*24,-2,hips]
    ],14,1)
    loft(foot,[[3,19,36,tan,s*79,10],[7,22,39,skinTone,s*80,13],[15,20,36,skinTone,s*79,12],
      [23,17,26,lit,s*76,4],[33,15,19,skinTone,s*75,-3],[43,15,16,tan,s*75,-4,blend(shin,foot,.52)],
      [59,15,15,tan,s*75,-4,shin]],12)
    for(let j=0;j<5;j++){
      const w=6.8-j*.59
      oval(foot,skinTone,s*(68.5+7.24*j),7.3-.28*j,48-j*3.6,w,6.7-.36*j,12-j*.5,8)
    }
  }
  // One facial surface carries the eye sockets, cheeks, lips, nose and chin.
  // Each row gives the width, front and back depths, and nose projection.
  const profile=[
    [553,11,27,-4,0,tan],[556,15,32,-10,0,skinTone],[561,20,33,-15,0,skinTone],
    [566,23,33.5,-20,0,blush],[570,25,34,-23,0,skinTone],[575,27,34,-26,0,skinTone],
    [578,28,34,-28,4,blush],[581,29,34,-30,11,skinTone],[583,30,34,-31,11.6,skinTone],
    [588,31,33.5,-33,6,skinTone],[593,32,32.6,-34,5,skinTone],[598,32,31.8,-34,4.7,blush],
    [602,32,32.5,-35,3.7,blush],[605,32.5,34,-35,1.3,skinTone],[613,33.5,35,-36,0,lit],
    [624,33,34,-36,0,skinTone],[637,28,29,-33,0,skinTone],[643,23,23,-31,0,skinTone],
    [648,17,17,-26,0,tan],[651,10,10,-20,0,tan],[652,4,4,-13,0,tan]
  ]
  // A softer jaw, shorter bridge and higher cheek planes share the same
  // neck socket. The face, lids and beard all follow the altered contour.
  if(female)for(const row of profile){
    const taper=T.MathUtils.smoothstep(row[0],553,590)
    row[1]*=.75+.25*taper
    row[4]*=.72
  }
  function faceDepth(x,y){
    const k=profile.findIndex(row=>row[0]>=y)
    const a=profile[Math.max(0,k-1)],b=profile[k]
    const f=(y-a[0])/(b[0]-a[0]||1)
    const w=a[1]+f*(b[1]-a[1]),front=a[2]+f*(b[2]-a[2]),nose=a[4]+f*(b[4]-a[4])
    const t=abs(x)/w,bridge=1-Math.min(1,abs(x)/(y>584?5.7:7.2))
    // Keep the lid and brow anchored while cheek and jaw break the profile.
    const cheek=Math.max(0,1-abs(y-587)/8)*Math.max(0,1-abs(t-.63)/.33)
    const chin=Math.max(0,1-abs(y-560)/8)*Math.max(0,1-t*1.6)
    return front*Math.pow(Math.max(0,1-t*t),.35)+nose*bridge+(female?3:2.3)*cheek+(female?.65:1.65)*chin
  }
  const fractions=[0,.07,.15,.218,.30,.45,.60,.73,.84,.93,.985,1]
  const last=fractions.length-1,segments=2*last+12
  strip(segments,profile.length,(i,j)=>{
    const [y,w,,back,,color]=profile[i]
    if(j>last&&j<segments-last){
      const a=PI*(j-last)/12
      vertex([cos(a)*w,y,back*sin(a)],color,head,.84)
      return
    }
    const t=fractions[Math.min(j,segments-j)],x=(j<=last?1:-1)*w*t
    const cheek=y>=578&&y<=593&&t>.35&&t<.8
    const shadow=y>=593&&y<=602&&t>.2&&t<.8
    const jawLift=Math.min(1,Math.max(0,(583-y)/22))*t*t*2.5
    vertex([x,y+jawLift,faceDepth(x,y)],color,head,shadow?.78:cheek?1.08:1-.19*t*t)
  })
  // Open strips conform to the face, with no projecting spheres at the eyes.
  function patch(b,cols,rows,draw){
    const start=pos.length/3
    for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
      draw(i,j)
      const p=start+i*cols+j
      if(i&&j)indices.push(p-cols-1,p-cols,p-1,p-1,p-cols,p)
    }
  }
  function marking(s,c,points,depth=.6){
    patch(head,points.length,2,(i,j)=>{
      const [x,y,w]=points[s===1?j:points.length-1-j],h=y+(i-.5)*w
      vertex([s*x,h,faceDepth(x,h)+depth],c,head)
    })
  }
  for(const s of [-1,1]){
    oval(head,skinTone,s*32,587,1,female?6:7.3,11.6,6.2,10)
    oval(head,deep,s*34,588,5.2,4.4,7.3,3)
    oval(head,skinTone,s*33,585,7.3,2.8,4.3,1.7)
    sweep(head,[tan,lit,skinTone,tan],[[s*30,593,5,1.3],[s*35,596,4,2.1],
      [s*38,589,4,1.9],[s*36,582,5,1.1]],6)
    const eyeDepth=(x,y)=>faceDepth(x,y)+1.1+1.65*Math.max(0,1-((x-15)/10)**2-((y-597)/6.1)**2)
    const lid=[[5.8,596.5,596.7],[8,594,598.6],[11.5,592.4,600.3],[16,592,601.3],
      [20,592.9,601.2],[22.7,595.1,600.5],[24.2,598.6,598.8]]
    patch(head,lid.length,5,(i,j)=>{
      const [x,low,high]=lid[s>0?j:lid.length-1-j],y=low+i*(high-low)/4
      vertex([s*x,y,eyeDepth(x,y)],i===4?0xb7a5a3:0xfff6e7,head,i===4?1:1.35)
    })
    // A dark limbal ring keeps the chosen iris readable against pale skin.
    const rings=[[.05,0x0d1829],[2.05,0x10182b],[2.51,iris],[3.63,irisLight],[4.03,irisEdge],[4.63,0x14243b]]
    patch(head,17,rings.length,(i,j)=>{
      const [r,c]=rings[i],a=2*PI*j/16,x=14.85+s*sin(a)*r,y=597.1+cos(a)*r
      const colored=i===2||i===3
      vertex([s*x,y,eyeDepth(x,y)+.65-.055*r],c,head,colored?1.15-.77*cos(a):1.1)
    })
    const glint=14.85-1.45*s
    oval(head,0xffffff,s*glint,598.4,eyeDepth(glint,598.4)+.8,1.37,1.39,.42,7)
    marking(s,ink,[[5.2,596.2,.2],[8,598.5,1.65],[12,600.6,2.15],[16,601.5,2.42],
      [20,601.45,2.1],[23,600.7,2],[25.7,599.5,.32]],2.4)
    marking(s,deep,[[6,595.9,.18],[10,592.9,.65],[16,591.9,.65],[21,593.4,.72],[24.5,599,.35]],1.28)
    if(female){
      marking(s,brow,[[4,605,.6],[8,607,2.8],[15,610,3.1],[21,610.4,2.6],[28,606,.2]],1.33)
      marking(s,ink,[[18,601.5,.4],[23,600.5,2.7],[28,602.6,.15]],2.65)
    }else{
      marking(s,brow,[[3.8,604.5,1.5],[6,605.3,4.2],[13,607,4.9],[20,608.4,4.15],
        [23,608.5,3],[27.8,605.4,.24]],1.32)
    }
    marking(s,tan,[[6,589.2,.1],[11,588,.96],[19.8,589,.12]])
    marking(s,deep,[[.3,578.7,.27],[2.9,579.25,1.3],[4.2,579.58,1.08],[6.2,580,.16]],.93)
  }
  const fullness=female?3.6:2.15
  marking(1,lip,[[-11.3,572,.22],[-7,571.4,1.7],[-3,571.6,fullness],[0,571.4,fullness*.84],
    [4.3,571.5,fullness],[8.3,572,1.58],[11.5,573,.25]],.96)
  marking(1,deep,[[-10.4,571.6,.28],[-4,570.8,.64],[3,570.8,.83],[10.9,572.8,.25]],1.14)
  marking(1,blush,[[-6.4,569,.1],[0,569,fullness],[6.8,569.4,.1]],.86)
  marking(1,tan,[[-5.2,567.1,.1],[0,566.8,1.2],[5.1,567.1,.1]],.52)
  beardStyle(look.beard,{head,sweep,loft,patch,vertex,profile,faceDepth,colors})
  const hairStart=pos.length/3
  // Broad, tapered locks with an independent highlight along each ridge.
  function strand(path,c=hair,depth=.69){
    const pts=path.map(p=>new T.Vector3(...p.slice(0,3)))
    const curve=new T.CatmullRomCurve3(pts)
    const frames=curve.computeFrenetFrames(pts.length-1,false)
    const radial=pts[1].clone().sub(new T.Vector3(0,607,-5)).normalize()
    const offset=Math.atan2(frames.binormals[1].dot(radial),frames.normals[1].dot(radial))
    strip(8,path.length,(i,j)=>{
      const w=path[i][3]
      const x=w*sin(j*PI/4),z=w*depth*cos(j*PI/4)
      const p=pts[i].clone().addScaledVector(frames.normals[i],z*cos(offset)-x*sin(offset))
        .addScaledVector(frames.binormals[i],z*sin(offset)+x*cos(offset))
      const sheen=[1.35,1.05,.61,.52,.54,.56,.64,.89][j]
      vertex(p.toArray(),j===0&&i===2?shine:c,head,sheen*[.58,.93,1,.86,.53][i])
    })
  }
  if(look.hair)tiedHair(look.hair,{head,loft,oval,sweep,strand,colors})
  else{
    oval(head,lock,0,613,-12,41,43,37,16)
    oval(head,hair,0,633,-5,40,26,38,16)
    for(const s of [-1,1]){
      // Fan from a shared part to the nape, leaving the ears exposed.
      strand([[s*9,634,-29,6],[s*18,620,-41,10],[s*23,603,-43,8],
        [s*20,588,-40,5],[s*15,573,-36,.3]],auburn,.57)
      for(let i=0;i<4;i++){
        const y=638-i*13,x=40-i*1.7,z=8-i*9
        strand([[s*16,y+7,z+9,8],[s*29,y+1,z+6,12],[s*x,y-4,z-3,10.6],
          [s*(x+10),y-4,z-12,5.4],[s*(x+16),y+1,z-19,.2]],i%2?hair:auburn)
      }
      strand([[s*23,626,19,9],[s*30,618,21,10],[s*33.5,606,18,7.3],
        [s*31.2,595,16,4.8],[s*28.5,588,19,.3]])
      strand([[s*22,625,-21,13],[s*30,606,-25,15],[s*34,591,-27,10],
        [s*37,580,-33,5],[s*42,577,-41,.32]])
      strand([[s*22,610,-9,8],[s*27,593,-13,12],[s*30,582,-15,9],
        [s*32,575,-18,5],[s*38,572,-23,.2]],lock)
    }
    for(let j=-2;j<=2;j++){
      const x=j*11
      strand([[x*.25,642,-3,8],[x*.8+3,651,-14,11],[x*1.21,645,-27,11],
        [x*1.47-3,633,-44+abs(j)*4,8],[x*1.6-5,615,-54+abs(j)*5,.25]],j%2?hair:auburn)
    }
    for(let j=-3;j<=3;j++){
      const x=j*8.3,k=abs(j),y=554+k*3.7+(j%2)*1.4
      strand([[x*.64,615,-27,9],[x,602,-37+2*k,11],[x*1.12,583,-33+2*k,10],
        [x*1.13,y+10,-29+2*k,6.5],[x*1.29+3,y,-25+2*k,.34]],k%2?hair:lock)
      strand([[x*.32,644,-22,9],[x*.87,632-k, -36+2*k,12],[x*1.18,617-2*k,-46+2*k,10],
        [x*1.4+3,603,-47+2*k,6],[x*1.7+5,586+k*5,-49+2*k,.32]],k%2?auburn:hair)
    }
    strand([[17,636,-5,10],[4,648,0,15],[-12,651,2,12],[-25,655,1,7],[-29,668,-3,.34]],auburn)
    strand([[7,635,-2,11],[11,650,6,14],[7,661,6,9],[-1,668,0,4],[-3,675,-5,.25]],hair)
    strand([[7,633,4,11],[18,642,9,13],[27,650,2,9],[29,658,-4,4],[26,665,-9,.25]],auburn)
    strand([[4,644,17,9],[-15,639,25,13],[-31,628,24,10],[-43,624,16,5.1],[-55,629,6,.3]],auburn)
    strand([[8,646,18,9],[0,641,28,12],[-12,633,35,10],[-22,622,34,7],[-32,609,28,.3]])
    strand([[15,631,19,11],[9,639,33,11.5],[-1,634,40,9],[-6,621,40,6],[-10,605,39,.22]],auburn)
    strand([[7,631,16,7],[18,632,32,11],[27,625,33,8],[31,616,28,5],[31,605,24,.26]])
    strand([[10,631,23,9],[17,642,29,10],[13,652,25,8],[6,660,16,4],[1,665,9,.32]],auburn)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geometry.setAttribute('skinIndex',new T.Uint8BufferAttribute(skin,4))
  geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(weight,4))
  geometry.setIndex(indices);geometry.computeVertexNormals()
  const handIndices=geometry.index.array
  const optional=i=>(i>=hands.closed[0]&&i<hands.closed[1])||
    (i>=hands.leftClosed[0]&&i<hands.leftClosed[1])||hands.plates.some(([a,b])=>i>=a&&i<b)
  if(hasSword||hasBracer||leftGrip)geometry.setIndex(indices.filter(i=>!optional(i)))
  const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.84})
  // A little plane definition keeps the sculpt readable at arena scale.
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',`
      #include <normal_fragment_begin>
      vec3 planeNormal=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
      normal=normalize(mix(normal,planeNormal,.34));
    `)
  }
  const mesh=new T.SkinnedMesh(geometry,material)
  mesh.name='Alderwatch · base character'
  mesh.add(bones[hips]);mesh.updateMatrixWorld(true)
  const skeleton=new T.Skeleton(bones)
  mesh.bind(skeleton)
  // Three r180 caches a shadow-pass pose under the next projection's
  // frame number. On the first skipped shadow pass that pose is stale
  // while the rigid armor already follows the new bones.
  let lastCast=-2
  mesh.onBeforeShadow=renderer=>{lastCast=renderer.info.render.frame}
  mesh.onBeforeRender=renderer=>{
    if(lastCast===renderer.info.render.frame-1){
      skeleton.update()
      lastCast=-2
    }
  }
  mesh.scale.setScalar(1/280)
  mesh.frustumCulled=false
  root.add(mesh)
  // Evaluate the heel, ball and toe in skeleton space. No world transform or
  // mesh traversal is needed to keep the support foot on the arena floor.
  const support=new T.Vector3()
  function soleHeight({s,foot}){
    let y=Infinity
    for(const [x,h,z] of [[4,3,-22],[9,3,41],[-6,.7,53],[27,2,37]]){
      support.set(s*x,h-42,z+3)
      let bone=bones[foot]
      while(bone.isBone){
        support.applyQuaternion(bone.quaternion).add(bone.position)
        bone=bone.parent
      }
      y=Math.min(y,support.y)
    }
    return y
  }
  // Solve the two links from the authored bind directions. Work in the parent's
  // frame so shoulder and pelvis rotation do not drag a planted foot or wrist.
  const direction=new T.Vector3(),bendDir=new T.Vector3(),upperDir=new T.Vector3(),lowerDir=new T.Vector3()
  const aim=new T.Quaternion(),lowerAim=new T.Quaternion(),inverse=new T.Quaternion()
  function chain(a,b,c){
    const upper=bones[b].position.clone(),lower=bones[c].position.clone()
    const l1=upper.length(),l2=lower.length()
    upper.normalize();lower.normalize()
    return (target,pole,blend=1)=>{
      const d=T.MathUtils.clamp(target.length(),abs(l1-l2)+.1,l1+l2-.02)
      direction.copy(target).normalize()
      const reach=(d*d+l1*l1-l2*l2)/(2*d)
      bendDir.copy(pole).addScaledVector(direction,-pole.dot(direction)).normalize()
      upperDir.copy(direction).multiplyScalar(reach).addScaledVector(bendDir,Math.sqrt(Math.max(0,l1*l1-reach*reach)))
      lowerDir.copy(direction).multiplyScalar(d).sub(upperDir)
      aim.setFromUnitVectors(upper,upperDir.normalize())
      lowerAim.setFromUnitVectors(lower,lowerDir.normalize()).premultiply(inverse.copy(aim).invert())
      bones[a].quaternion.slerp(aim,blend)
      bones[b].quaternion.slerp(lowerAim,blend)
    }
  }
  for(const limb of limbs){
    const {arm,elbow,hand,thigh,shin,foot}=limb
    limb.legIK=chain(thigh,shin,foot)
    limb.armIK=chain(arm,elbow,hand)
  }
  const pole=new T.Vector3(),target=new T.Vector3(),angles=new T.Euler(),chestQ=new T.Quaternion()
  const world=new T.Quaternion(),pitchQ=new T.Quaternion(),blade=new T.Quaternion()
  const haft=new T.Vector3(),gripPoint=new T.Vector3(),wristOffset=new T.Vector3()
  const headTurn=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-PI/2)
  const smooth=(t,a=0,b=1)=>T.MathUtils.smoothstep(t,a,b)
  let phase=0,pace=0,sprint=0,lastYaw,turnLag=0
  function update({time=0,dt=.016,moving=false,running=false,attack=0,hurt=0,deathProgress=0,switchProgress=1,
    specialAttack=false,logPose,obstaclePhase,reviewGait,reviewPace,strideState,reviewStrideFactor=1,travelYaw,equipped={}}={},flaredSkirt=false){
    const drop=smooth(deathProgress,.1,.73),foldOver=smooth(deathProgress,.37,1)
    const shock=smooth(hurt,0,.77)*(1-smooth(hurt,.77,1))*(1-drop)
    const stagger=shock+.86*smooth(deathProgress,0,.2)*(1-smooth(deathProgress,.2,.52))
    pace=reviewPace??(pace+((moving?1:0)-pace)*(1-Math.exp(-dt*16)))
    pace*=1-smooth(deathProgress,0,.42)
    phase=reviewGait??(phase+dt*((running?10.75:6.25)+pace*.65))
    sprint=strideState?.sprint??sprint
    sprint+=((running?1:0)-sprint)*(1-Math.exp(-dt*12))
    if(strideState)strideState.sprint=sprint
    const step=sin(phase)*pace,breath=sin(time*2.42),cycle=phase/(2*PI)+.27
    const weapon=equipped.weapon||'',item=ITEMS[weapon],bow=item?.style==='ranged',staff=item?.style==='magic'
    const crossbow=item?.icon.startsWith('crossbow:')
    const heavy=/^(greataxe|warhammer|hammer|greatSword):/.test(item?.icon||''),cut=weapon&&!bow&&!staff
    const twoHands=heavy&&!equipped.shield
    // Attack counts down. Load, drive from the hips, then release the wrist.
    const t=1-T.MathUtils.clamp(attack,0,1),end=heavy?.65:.59
    const load=smooth(t,0,heavy?.32:.23),drive=smooth(t,heavy?.31:cut?.255:.19,end)
    const release=smooth(t,heavy?.38:cut?.305:.26,end+.035),reset=smooth(t,end+.06,1)
    const followThrough=smooth(t,end,end+.074)*(1-smooth(t,end+.074,.95))
    const wind=load-drive,finish=drive-reset,active=load-reset,edge=release-reset
    const swap=(1-active)*(1-drop)*(1-smooth(switchProgress,0,1))
    const accent=specialAttack?1:0
    const gather=smooth(t,0,end*.63)*(1-smooth(t,end*.63,end))
    const draw=smooth(t,.22,.53)*(1-smooth(t,end+.052,.865))
    const loose=smooth(t,end,end+.072)*(1-smooth(t,end+.072,.84))
    const turn=bow?.68*active:staff?-.25*wind+.3*finish:twoHands?-.4*wind+.33*finish:cut?-.66*wind+.68*finish+.078*followThrough:-.35*wind+.45*finish
    const bounce=cos(4*PI*(cycle-(.027+.132*sprint)/reviewStrideFactor))
    const hipsBone=bones[hips],shift=sin(2*PI*(cycle+.082*sprint))*pace
    // Hands lag the opposite knee. During recovery the knee has already
    // passed the planted leg well before the boot reaches the next contact.
    const armPhase=phase+.08+.24*sprint+.064*sprint*sin(2*phase-.44)
    const pump=sin(armPhase)*pace
    const driveLeg=pace*(1-active)
    const lean=driveLeg*(.046+.137*sprint)
    // The hips load under the supporting foot, then extend into flight.
    // The rib cage catches up later while the eyes stay on the route.
    const run=driveLeg*sprint
    // On a running corner the feet point down the new lane immediately.
    // Let the ribs follow briefly. Never use camera orbit as a heading.
    if(Number.isFinite(travelYaw)&&moving&&running){
      const delta=travelYaw-(lastYaw??travelYaw)
      turnLag=T.MathUtils.clamp(turnLag*Math.exp(-dt*14)+sin(delta),-1,1)
      lastYaw=travelYaw
    }else{
      lastYaw=undefined
      turnLag=0
    }
    const bank=run*turnLag
    const loadHip=run*cos(4*PI*(cycle-.13/reviewStrideFactor))
    const rock=run*sin(phase+.36)
    const settle=cos(4*PI*(cycle-(.11+.10*sprint)/reviewStrideFactor))*driveLeg
    const counter=sin(phase+.32+.07*sprint)*driveLeg
    // Transfer weight between planted feet. Offset ribcage, gaze and hand
    // timing so the head does not simply follow the pelvis like a rigid post.
    // Brace at contact and settle back without moving the planted feet.
    const recoil=smooth(t,end-.04,end+.05)*(1-smooth(t,end+.05,end+.27))
    const brace=recoil*(heavy?1:bow?.28:staff?.45:.65)
    // Load the rear leg before the hands accelerate. Transfer the weight
    // across the stance and absorb the strike on a bent leading knee.
    const planted=(1-pace)*(1-drop)
    const coil=smooth(t,0,heavy?.29:.21)*(1-smooth(t,heavy?.29:.21,end-.04))
    const press=smooth(t,end-.26,end+.025)*(1-smooth(t,end+.025,.98))
    const transfer=planted*(bow?-.48:1)*(18*press-15*coil)
    const compression=planted*((bow?11:heavy?29:24)*coil+(bow?9:18)*press+6*active)
    const idle=(1-pace)*(1-active)
    const weight=idle*(.78*sin(time*1.08)+.22*sin(time*1.93))
    const inhale=idle*sin(time*2.03-.36)
    const look=idle*(.13*sin(time*.86+.42)+.05*sin(time*1.64))
    hipsBone.position.set(shift*(13-2*sprint)+6*finish+16*weight-9*gather-13*drop+transfer,
      340-pace*(19+10*sprint+(9-1.5*sprint)*bounce)-11*active-9*brace-8*idle+3.7*inhale
        -(heavy?14:6)*gather-10*accent*gather-8*stagger-156*drop-compression,
      -13*wind+24*finish-12*brace+idle*3*sin(time*1.08-.6)-12*stagger-23*drop+planted*(13*press-7*coil))
    hipsBone.rotation.set(lean+.014*settle+.023*loadHip,.145*step+.044*rock+.22*turn+.055*weight,.042*shift+.025*rock+.04*weight)
    bones[spine].rotation.set(.009*breath+pace*(.059+.086*sprint)+.068*run+.018*settle+.021*settle*sprint-.07*wind+.1*finish-.034*inhale,
      -.155*step-.044*rock+.35*turn-.071*weight-.093*bank,-.069*shift-.038*rock-.067*weight-.07*bank)
    bones[chest].rotation.set(.012*breath+.067*finish-.08*brace-.021*inhale+.018*driveLeg+.033*run-.016*settle-.025*loadHip,-(.104+.112*sprint)*counter+.43*turn+.41*look-.105*bank,
      .013*shift+.05*wind-.06*finish-.018*weight)
    bones[neck].rotation.x=-(.04+.065*sprint)*pace+.023*inhale-.62*lean-.012*settle-.078*run-.018*settle*sprint
    bones[head].rotation.set(-.013*breath-.11*finish+.033*idle*sin(time*2.03-.92),
      look+(.087+.103*sprint)*counter-.82*turn+.164*bank,.01*breath+.041*bank+.027*weight+.017*shift)
    // Start the load at the pelvis. The rib cage follows the strike, while
    // the gaze stays level until the knees give way.
    bones[hips].rotation.y+=.07*(finish-gather)
    bones[spine].rotation.x+=.41*foldOver-.11*stagger-.035*swap
    if(logPose)fieldTorso(bones[chest],logPose,obstaclePhase)
    if(logPose==='balance')bones[chest].rotation.z+=.085*sin(time*4.2)
    if(logPose==='ascend'||logPose==='descend')bones[chest].rotation.x+=logPose==='ascend'?.12:-.19
    if(logPose==='climb')bones[chest].rotation.x+=.32
    if(logPose==='hop')bones[chest].rotation.x+=.14+.12*Math.abs(sin(PI*(obstaclePhase??0)))
    if(logPose==='vault')bones[chest].rotation.x+=.31*sin(PI*(obstaclePhase??.5))
    if(logPose==='hang'||logPose==='slide')bones[chest].rotation.x-=.21
    bones[chest].rotation.x+=.27*foldOver-.105*stagger+.05*accent*finish
    bones[chest].rotation.y+=.17*stagger-.12*swap+.14*accent*(edge-gather)
    bones[chest].rotation.z+=.13*foldOver-.088*stagger+.026*run*sin(phase-.14)
    bones[head].rotation.x+=.32*foldOver-.09*stagger-.024*run*cos(2*phase-.21)
    bones[head].rotation.y-=.07*stagger+.1*accent*(edge-gather)
    chestQ.copy(hipsBone.quaternion).multiply(bones[spine].quaternion).multiply(bones[chest].quaternion)
    if(heavy){
      // The hammer's opposed striking faces and the axe edges lie on local X.
      // Turn them into the swing plane, leaving the shaft on local Y.
      blade.setFromEuler(angles.set(.58-1.02*wind+1.22*edge+.13*followThrough+.055*step-.19*accent*gather+.22*swap,
        -.13-.22*wind+.2*edge,.51-.39*edge+.06*step,'YXZ')).multiply(headTurn)
      haft.set(0,1,0).applyQuaternion(blade)
      gripPoint.set(-23+8*step-17*wind+16*finish,-61+101*wind+35*finish+5*inhale+11*accent*gather-17*swap,
        136+6*step-29*wind+28*finish-8*followThrough)
    }
    for(const {s,arm,elbow,hand,thigh,shin,foot,legIK,armIK} of limbs){
      const f=(cycle+(s<0?.5:0))%1
      const {pitch,ankleY,ankleZ}=footPath(f,true,sprint,reviewStrideFactor,pace)
      // Neither foot slides to fake a lunge. The pelvis moves over the
      // ankle targets, which stay in their original frame throughout.
      target.set(s*(logPose==='balance'?19:75-(32+7*sprint)*pace),ankleY,-3+plantedZ(bones[foot].userData,ankleZ,f,true,sprint,running,reviewStrideFactor,pace)+drop*(s<0?-134:65))
      inverse.copy(hipsBone.quaternion).invert()
      target.sub(hipsBone.position).applyQuaternion(inverse).sub(bones[thigh].position)
      pole.set(s*(.065+.16*planted*active),0,1).applyQuaternion(inverse)
      legIK(target,pole)
      if(logPose)obstacleLeg(bones[thigh],bones[shin],s,logPose,time,obstaclePhase)
      world.copy(hipsBone.quaternion).multiply(bones[thigh].quaternion).multiply(bones[shin].quaternion)
      pitchQ.setFromEuler(angles.set(pitch,.1*s*(1-pace),0,'YXZ'))
      bones[foot].quaternion.copy(world).invert().multiply(pitchQ)
      const armed=s<0&&weapon
      const trail=idle*sin(time*2.03-.92+.35*s)
      const carrying=armed||s>0&&equipped.shield
      const elbowFollow=s*sin(armPhase-.46)*pace
      const rear=Math.max(0,-s*pump)
      const swing=carrying?.26+.085*sprint:.39+.415*sprint
      bones[arm].rotation.set(-s*pump*swing+pace*(.075+.115*sprint)-lean*.82-.092*run+.055*trail+.057*s*weight,
        .043*s*breath,s*(.008*breath-.14*pace-.055*idle+.065*run*s*pump+.037*inhale))
      bones[elbow].rotation.set(-pace*(.31+.92*sprint)-(.16+.036*sprint)*elbowFollow+.12*rear-run*(.095+(carrying?.30:.105)*rear)-(armed?.32:.17)*idle-.075*trail,0,0)
      bones[hand].rotation.set(.032*breath-.09*pace+.043*trail+.065*s*run*sin(armPhase-.79),0,.029*weight)
      if(!twoHands&&!crossbow){
        bones[arm].rotation.x+=.23*stagger+.21*swap-.32*foldOver
        bones[arm].rotation.z+=s*(.14*stagger+.17*swap+.24*foldOver)
        bones[elbow].rotation.x-=.24*stagger+.48*swap+.11*foldOver
      }
      // Support a one-handed weapon in front of the hip, even at the
      // rear of the swing. Ease back into the strike's own hand targets.
      if(armed&&!twoHands&&!crossbow){
        const carry=pace*(1-active)
        bones[arm].rotation.x-=carry*(.11+.13*rear+.036*sprint)
        bones[elbow].rotation.x-=carry*(.34-.16*sprint)
        if(cut&&!heavy){
          // Let the upper arm drive first, then fold the elbow on the
          // backswing. This keeps the guard outside the moving knee.
          bones[arm].rotation.x+=.17*run*sin(armPhase+.12)
          bones[elbow].rotation.x-=.095*run*sin(armPhase-.54)
        }
      }
      if(crossbow){
        // Keep the stock ahead of the shoulder. The support hand holds
        // the forward rail instead of drawing an imaginary bowstring.
        target.set(-18,5+30*active,(s<0?107:160)+9*active-10*loose)
        target.applyQuaternion(inverse.copy(chestQ).invert()).sub(bones[arm].position)
        pole.set(s*.8,-1,-.35)
        armIK(target,pole)
      }else if(twoHands){
        // Resolve both wrists against the same rigid shaft. A second pass
        // removes the offset from the wrist joint to the palm's grip point.
        inverse.copy(chestQ).invert()
        pole.set(s*.93,-1,-.18)
        target.copy(gripPoint).addScaledVector(haft,s<0?0:-53).applyQuaternion(inverse).sub(bones[arm].position)
        target.y+=43
        armIK(target,pole)
        world.copy(bones[arm].quaternion).multiply(bones[elbow].quaternion).multiply(bones[hand].quaternion)
        wristOffset.set(6*s,-18,23).applyQuaternion(world)
        armIK(target.sub(wristOffset),pole)
      }else if(active>0){
        // Hand targets are relative to the shoulder, in actor space.
        if(s<0){
          if(bow)target.set(31+4*draw,1+14*draw-13*loose,130+38*draw-5*loose)
          else if(staff)target.set(-43*wind-28*finish,-87*wind-43*finish+(54+24*accent)*gather,65*wind+161*finish)
          else if(cut)target.set(-(heavy?33:98)*wind+72*finish,(heavy?86:32)*wind-47*finish+(22+21*accent)*gather,75*wind+146*finish+25*gather-12*followThrough)
          else target.set(-19*wind+39*finish,-36*wind+3*finish,64*wind+166*finish)
        }else if(bow)target.set(-50+13*draw+26*loose,16+17*draw+6*loose,159-49*draw-26*loose)
        else if(equipped.shield)target.set(-14*wind+17*finish,-31*wind-67*finish,139*wind+95*finish)
        else if(staff)target.set(-57*wind+18*finish,-34*wind-11*finish,82*wind+149*finish)
        else target.set(-33*wind+21*finish,-74*wind-109*finish,95*wind+24*finish)
        if(!bow)target.multiplyScalar(1/active)
        inverse.copy(chestQ).invert()
        target.applyQuaternion(inverse)
        pole.set(s*.77,bow&&s>0?-1+.89*draw:-1,bow?.15:-.41).applyQuaternion(inverse)
        armIK(target,pole,active)
      }
      // A carried shield needs a braced elbow so the rim clears the leading knee.
      if(s>0&&equipped.shield){
        bones[elbow].rotation.x-=(.65+.48*shock)*(1-active)
        bones[arm].rotation.z+=.21
      }
      // Clear the skirt before solving the grip. Moving the arm after that
      // solve rolls the entire weapon, especially the long Dragonsteel blade.
      if(flaredSkirt&&!twoHands&&!crossbow)bones[arm].rotation.z+=s*pace*.14*(1-sin(PI*attack))
      if(logPose){
        balanceArms(bones[arm],bones[elbow],s,logPose,time,obstaclePhase)
        bones[hand].rotation.z=-s*.16
      }
      // Aim the shaft in actor space. A changing elbow angle must not send
      // the staff through the head or rotate the bow with the arm swing.
      if(armed){
        const grip=bones[hand].getObjectByName('Alderwatch weapon')
        if(grip){
          world.copy(chestQ).multiply(bones[arm].quaternion).multiply(bones[elbow].quaternion).multiply(bones[hand].quaternion)
          // Centre the handle inside the palm. The two-hand solve above
          // already accounts for its own rear grip and support point.
          if(heavy)grip.position.set(-6,-18,23)
          else grip.position.set(-3,-28,5)
          if(crossbow)blade.setFromEuler(angles.set(.035*(1-active),0,0,'YXZ'))
          else if(!heavy){
            const carry=1-active
            const follow=carry*(.095*pump+.018*trail+.025*settle+.055*run*sin(armPhase-.64))
            const pitch=bow?.105*carry+follow:staff?.24+.15*wind+1.50*finish+follow:
              .65+.24*carry-.63*wind+1.17*edge+.17*followThrough+follow+.095*run*sin(armPhase-.83)
            const yaw=bow?-.075*carry:staff?-.075*carry+.11*finish:-.22+.13*carry-.82*wind+.79*edge
            const roll=bow?.065*carry+.13*loose:staff?.085*carry:.31-.26*carry-.45*finish
            blade.setFromEuler(angles.set(pitch+.29*swap-.15*stagger-.15*accent*gather,
              yaw-.25*swap,roll+.085*stagger,'YXZ'))
            // The shaft is +Y. Rotate the blade's +X edge toward +Z.
            if(cut)blade.multiply(headTurn)
          }
          grip.quaternion.copy(world).invert().multiply(blade)
        }
      }
    }
    const floor=Math.min(soleHeight(limbs[0]),soleHeight(limbs[1]))
    // The swing trajectories produce the flight phase. Correct the floor
    // only while a sole supports the body or the actor settles to idle.
    const support=(.55-.22*sprint)/reviewStrideFactor
    const air=cycle%.5-support
    const flight=air>0?smooth(air,0,.04)*(1-smooth(cycle%.5,.46,.5)):0
    hipsBone.position.y+=(.9-floor)*(1-pace*flight)
  }
  update()
  return {root,hands,hairStart,handIndices,update,dispose(){skeleton.dispose();geometry.dispose();material.dispose()}}
}
