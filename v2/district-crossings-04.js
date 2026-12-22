// M04 special crossings. The shared terrain supplies approach grades and the
// ordinary bank paths. The shared water builder supplies both pond treads.
const stone=[0x665d59,0x82766c,0x706964,0x93877a]
const oak=0x74452c,bark=0x4b3026,iron=0x40393a,rope=0xd3a766
const colors={AG07B:0xe1d1af,AG08B:0xff7837,
  AG09A:0xd4a64d,AG09B:0x8ad4cf,AG10B:0xc64f36}

function cairnCrossing(p,{box,rock}){
  const [,[x,z,y],[u]]=p.points_XZY
  // Dressed, touching crowns above irregular boulders keyed into the bed.
  const height=y-p.bed_Y+.2
  for(let row=0;row<2;row++){
    const count=8+row,w=(u-x)/count,d=p.width/2
    for(let i=0;i<count;i++){
      const a=x+(i+.5)*w,b=z+(row-.5)*d
      rock(a,y-height*.54,b,w*.75,height*.53,d*.74,stone[(i+row)%4])
      box(a,y-.17,b,w,.34,d,stone[(i*3+row)%4])
      box(a,y-.54,b,w*.9,.45,d*.91,stone[(i+2)%4])
    }
  }
}

function obstacle(t,{box,rock,ground}){
  const [[x,z],[u,v]]=t.barrier_XZ
  const length=Math.hypot(u-x,v-z),dx=(u-x)/length,dz=(v-z)/length
  const [gx,gz,y]=t.travel_XZY[1],mid=(gx-x)*dx+(gz-z)*dz
  const half=t.clear_width_u/2,l=mid-half,r=mid+half
  const accent=colors[t.id],yaw=-Math.atan2(dz,dx)
  const at=(s,h)=>[x+s*dx,h,z+s*dz],floor=s=>ground(x+s*dx,z+s*dz)
  const block=(s,h,w,b,d,c)=>box(...at(s,h),w,b,d,c,yaw)
  const stoneWall=t.id==='AG08B'||t.id==='AG09A'||t.id==='AG09B'
  const bone=t.id==='AG07B',gap=bone||t.id==='AG09B'
  for(const [a,b] of t.shortcut_XZY){
    for(const sign of [-1,1]){
      const off=sign*(t.landing_diameter_u/2+.18),xx=a+dx*off,zz=b+dz*off
      const h=ground(xx,zz)
      rock(xx,h-.04,zz,.22,.14,.22,stone[0])
      box(xx,h+.095,zz,.12,.026,.26,accent,yaw)
    }
  }
  for(const [start,end] of [[0,l],[r,length]]){
    const count=Math.ceil((end-start)/(stoneWall?.95:1.55)),step=(end-start)/count
    for(let i=0;i<count;i++){
      const a=start+i*step,b=a+step,m=(a+b)/2,base=floor(m),h=t.obstacle_height_u
      if(stoneWall){
        for(let j=0;j<4;j++){
          const shade=t.id==='AG08B'?[0x3a3238,0x5b4140,0x463b40,0x674742]:stone
          block(m,base+h*(j+.5)/4,step,h/4,.32,shade[(i*3+j)%4])
        }
        if(i%3===0)block(m,base+h*.7,step*.58,.06,.33,accent)
      }else{
        block(m,base+h*.46,.18,h*1.08,.32,bone?0xe3cfac:oak)
        for(const offset of [.38,.98])block(m,base+offset,step,.16,.27,bark)
        block(m,base+1.04,.21,.13,.335,bone?rope:iron)
        if(bone)rock(...at(m,base+h),.14,.12,.14,0xede1c4)
      }
    }
  }
  for(const side of [-1,1]){
    const a=mid+side*(half+.21),bottom=floor(a)-.25,top=gap?y+2.72:y+.19
    block(a,(top+bottom)/2,.42,top-bottom,.32,stoneWall?stone[0]:oak)
    block(a,top-.18,.42,.15,.34,accent)
  }
  if(gap){
    block(mid,y+2.56,2*half,.32,.32,bone?0xe0cda9:stone[2])
  }else{
    const base=Math.min(floor(l),floor(r),floor(mid))-.18
    block(mid,(base+y)/2,2*half,y-base,.32,stoneWall?stone[1]:bark)
    block(mid,y-.085,2*half,.17,.33,accent)
  }
}

export function buildCrossingDetails(d,kit){
  const {crossings}=d.survey.construction.water
  for(const p of crossings)if(p.crossing_type==='Rocks')cairnCrossing(p,kit)
  for(const t of d.survey.ground_shortcuts)if(t.barrier_XZ.length)obstacle(t,kit)
}
