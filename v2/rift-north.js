// Suspended gate architecture. Local Y is relative to the portal sill.
// Only the thin mosaic follows the terrain. Nothing here changes movement.
const tau=Math.PI*2, sides=[-1,1], {sin,cos}=Math
function studio(kit,x,z,dark,metal,light){
 const y=kit.ground(x,z)
 const p=([a,b,c])=>[x+a,y+b,z+c]
 const rod=(a,b,r,t)=>kit.beam(p(a),p(b),r,t)
 const box=(a,b,c,w,h,d,t,yaw=0)=>kit.box(x+a,y+b,z+c,w,h,d,t,yaw)
 const tri=(a,b,c,t)=>kit.triangle(p(a),p(b),p(c),t)
 // Twin pyramids with an off-centre waist. Lean both tips independently.
 function facet(a,b,c,w,d,top,bottom,palette,lean=0,tail=0,n=6){
  const rim=i=>[a+w*cos(i*tau/n),b,c+d*sin(i*tau/n)]
  for(let i=0;i<n;i++){
   const u=rim(i),v=rim(i+1)
   tri(u,[a+lean,b+top,c],v,palette[i%palette.length])
   tri(v,[a+tail,b-bottom,c],u,palette[(i+1)%palette.length])
  }
 }
 function ring(a,b,c,r,count,width,t,tilt=0){
  const at=i=>[a+r*cos(i*tau/count),b+r*sin(i*tau/count)*cos(tilt),c+r*sin(i*tau/count)*sin(tilt)]
  for(let i=0;i<count;i++)rod(at(i),at(i+1),width,t)
 }
 function seal(count,radius){
  function floor(t,r){
   const a=r*cos(t),c=r*sin(t)
   return [a,kit.ground(x+a,z+c)-y+.046,c]
  }
  for(let i=0;i<count;i++){
   const t=i*tau/count
   for(const r of [radius,radius-.51]){
    const steps=12
    for(let j=0;j<steps;j++){
     const u=t+tau/count*(.07+.86*j/steps),v=u+tau/count*.86/steps
     const a=floor(u,r),b=floor(v,r),c=floor(v,r+.14),d=floor(u,r+.14)
     if(Math.max(a[1],b[1],c[1],d[1])-Math.min(a[1],b[1],c[1],d[1])>.24)continue
     const hue=r===radius?metal:j%4===0?light:dark
     tri(a,b,c,hue);tri(a,c,d,hue)
    }
   }
   const a=floor(t,radius-.72),b=floor(t,radius+.26)
   if(Math.abs(a[1]-b[1])<.21)for(const sign of sides)
    tri(a,b,floor(t+sign*.038,radius-.23),sign===1?light:metal)
  }
 }
 return {rod,box,facet,ring,seal}
}

// Emberwatch: a solar falcon with overlapping copper flight feathers.
function ember(kit){
 const bronze=0xa74e2d,gold=0xf2b74c,fire=0xffef98,iron=0x492e36
 const {rod,facet,ring,seal}=studio(kit,155,-320,iron,gold,fire)
 seal(12,5.1)
 ring(0,23,-.9,2.36,24,.22,bronze)
 ring(0,23,-.86,1.98,24,.09,fire)
 facet(0,23,-.8,1.4,1,1.8,2,[gold,0xff7929,fire])
 for(let i=0;i<9;i++){
  const t=i*Math.PI/8
  facet(2.8*cos(t),23+2.8*sin(t),-.9,.23,.28,.45+sin(t),.45,[gold,fire,bronze],cos(t)*.8)
 }
 for(const s of sides){
  rod([s*2,23,-1],[s*10,19,-1.7],.42,iron)
  rod([s*10,19,-1.7],[s*14,24,-2],.27,gold)
  for(let i=0;i<9;i++){
   const a=s*(4.1+1.04*i),b=22.8-.39*i,c=-1.4+i*.18
   facet(a,b,c,1.15,.54,1.3+i*.48,2.04+i*.61,
    [bronze,0xff8036,gold,0x7d3430],s*(1.8+i*.27),s*(3.5-i*.47))
   rod([a,b,c+.55],[a+s*(1.8+i*.27),b+1.3+i*.48,c],.065,fire)
  }
  for(let i=0;i<4;i++){
   const a=s*(9.9+.92*i)
   facet(a,12.6+i*.57,1,.32,.36,1.2,.8,[fire,gold,0xe55424],s*.55)
  }
 }
}

// Blackpine: two inverted bastions, slate spires and a branching hart crown.
function pine(kit){
 const slate=0x233246,stone=0x576172,brass=0xc5914e,moon=0xffdf93
 const {rod,box,facet,ring,seal}=studio(kit,-75,-206,slate,brass,moon)
 seal(8,6.1)
 for(const s of sides){
  for(let i=0;i<3;i++){
   const a=s*(10.5+i*2.36),b=[17,20,14][i],c=-1-i*1.3,w=i===1?1.84:1.4
   facet(a,10,c,w,w,.8,4,[slate,stone,0x394458],0,-s*.63,4)
   box(a,(b+10)/2,c,w*1.26,b-10,w*1.26,stone)
   for(const h of [10,11,b-.48,b])box(a,h,c,w*1.6,.28,w*1.6,h===11?brass:slate)
   for(const side of sides)for(const q of sides){
    box(a+q*w*.43,(b+11)/2,c+side*w*.64,.22,b-11,.16,slate)
    box(a+q*w*.2,b-2,c+side*w*.64,.18,1.6,.11,moon)
   }
   facet(a,b+.18,c,w*1.28,w*1.28,i===1?7:5,.4,[0x183238,0x345351,slate],0,0,8)
   facet(a,b+(i===1?7:5),c,.23,.23,1,.5,[brass,moon])
  }
  let base=[0,20.8,-1]
  for(let j=1;j<=5;j++){
   const end=[s*j*1.86,20.8+j*.68,-1-j*.25]
   rod(base,end,.48-j*.06,0x543932)
   rod(end,[end[0]-s*.48,end[1]+1.25+j*.36,end[2]],.18,brass)
   if(j>1)rod(end,[end[0]+s*.95,end[1]+1.28,end[2]+.3],.12,brass)
   base=end
  }
  for(let j=0;j<8;j++){
   const line=k=>[s*(4.4+k*.74),22.3-2.7*sin(k*Math.PI/8)-k*.45,-2.4]
   rod(line(j),line(j+1),.065,brass)
   if(j%2)facet(...line(j),.26,.26,.28,1.15,[moon,brass,0xfeae44])
  }
 }
 ring(0,24,-1,2.3,18,.14,brass)
 facet(0,24,-1,.87,.6,2.1,2.1,[moon,0x73e5cc,0xd4ffff])
}

// Icefall: split glacial organ pipes surrounding an open snowflake.
function ice(kit){
 const deep=0x325186,blue=0x56bbe6,white=0xe2fbff
 const {rod,facet,ring,seal}=studio(kit,0,-1000,deep,blue,white)
 seal(6,6.6)
 for(const s of sides)for(let i=0;i<12;i++){
  const a=s*(9.7+i*.55),b=10+i%4*1.46,c=-3.3+i%3*1.94
  const h=5+10*sin((i+1)*Math.PI/13)**2+1.4*cos(i*2)
  facet(a,b,c,.9,1.14,h,3+i%3,[deep,0x8edcf1,blue,white,0x568bd1,0xafedff],s*(i*.45-2),-s*.58)
  facet(a,b-.3,c+1,.32,.29,.7,2+i%4,[white,blue,0x96d4ff])
 }
 ring(0,25,-1.5,3.26,6,.11,blue)
 for(let i=0;i<6;i++){
  const t=tau*i/6,pt=(r,u)=>[r*cos(t)-u*sin(t),25+r*sin(t)+u*cos(t),-1.5]
  rod(pt(0,0),pt(5.25,0),.2,white)
  for(const s of sides)for(const r of [1.36,3.34])rod(pt(r,0),pt(r+1.16,s*1.18),.13,blue)
  facet(...pt(5.25,0),.32,.3,.7,.7,[white,blue,deep])
 }
 facet(0,25,-1.5,1.1,1.1,1.58,1.58,[blue,white,0x98d9ff])
}

// Ashen Vault: suspended lock wheels inside the existing lava ring.
function vault(kit){
 const iron=0x292432,basalt=0x514052,copper=0xcf6337,hot=0xffba4c
 const {rod,facet,ring,seal,box}=studio(kit,320,-800,iron,copper,hot)
 seal(16,8.1)
 for(const s of sides){
  const a=11.62*s
  for(const c of [-1.1,1.1]){
   ring(a,13,c,2.8,12,.45,iron)
   ring(a,13,c,2.3,12,.14,copper)
   for(let j=0;j<6;j++){
    const t=j*tau/6
    rod([a,13,c],[a+2.6*cos(t),13+2.6*sin(t),c],.23,basalt)
   }
  }
  for(let j=0;j<12;j++){
   const t=j*tau/12,u=a+3.18*cos(t),v=13+3.18*sin(t)
   rod([u,v,-1.3],[u,v,1.3],.4,basalt)
   rod([u,v,1.3],[u,v,1.49],.21,hot)
  }
  rod([a,13,-1.8],[a,13,1.8],1.02,copper)
  facet(a,13,1.85,.74,.46,1,1,[hot,0xef5421,iron])
  for(let j=0;j<13;j++){
   const u=s*(1.95+j*.8),v=24-j*.56-2.13*sin(j*Math.PI/12)
   ring(u,v,0,.62,8,.14,j%2?copper:iron,j%2?1.18:0)
  }
  for(let j=0;j<3;j++){
   const u=a+s*(j-1)*1.3
   box(u,8.7,0,1,1.6,1.25,iron)
   box(u,8.32,0,1.08,.18,1.36,hot)
   facet(u,7.92,0,.66,.75,.3,1.35+j%2,[iron,basalt,copper])
  }
 }
 ring(0,24,0,3.15,8,.6,iron)
 ring(0,24,.43,2.74,8,.16,copper)
 facet(0,24,0,1.63,1.37,2.25,2.25,[hot,copper,0xfc5b21])
}

export function buildNorthRifts(kit){
 ember(kit)
 pine(kit)
 // North Art now frames Icefall.
 vault(kit)
}
