// Mark the worn approaches with materials from the surrounding works.
// All relief is below ankle height. The centre of the rail stays open.
import {mineClearance} from './mines.js'
const tau=Math.PI*2
const palettes=[
  [0x39291e,0x6f542a,0xc48542,0xeac076,0x9aaa42],
  [0x1c2b36,0x394853,0x8a5739,0xecab58,0x79c9cc],
  [0x24252b,0x434147,0x8c6034,0xf2c471,0x53d1bb],
  [0x221d33,0x41375a,0x886282,0xdcc8ae,0xb5a9f2]
]
export function threshold({tri,quad,beam,box,layer},gate,index){
  const {x,z}=gate,[dark,bed,bronze,trim,gem]=palettes[index]
  let seed=Math.round(x*977-z*13)
  const roll=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const at=(u,v,y=.063)=>[x+u,y,z+v]
  const dot=(u,v,r,col,y=.06,facets=6,dy=.018)=>{
    const pt=k=>at(u+Math.sin(tau*k/facets)*r,v+Math.cos(tau*k/facets)*r,y)
    for(let j=0;j<facets;j++)tri(col,pt(j),pt(j+1),at(u,v,y+dy))
  }
  const line=(a,b,tint,w=.075)=>beam(tint,a,b,w,.026)
  const arc=(u,v,r,size,tint,start,end,count,y)=>{
    const pt=(k,w)=>at(u+Math.sin(k)*w,v+Math.cos(k)*w,y)
    for(let k=0;k<count;k++){
      const a=start+(end-start)*k/count,b=start+(end-start)*(k+1)/count
      quad(tint,pt(a,r),pt(b,r),pt(b,r-size),pt(a,r-size))
    }
  }
  function leaf(u,v,a,L,pigment,lift){
    const q=(s,w,y)=>at(u+L*(s*Math.cos(a)-w*Math.sin(a)),v+L*(s*Math.sin(a)+w*Math.cos(a)),y)
    const stem=q(0,0,.055),tip=q(1,0,lift),mid=q(.48,0,lift+.043)
    const left=q(.39,.22,lift-.018),right=q(.52,-.21,lift-.011)
    tri(pigment,stem,left,mid);tri(pigment,mid,left,tip)
    tri(0x596e2f,stem,mid,right);tri(0x789543,mid,tip,right)
  }
  function roots(s,t){
    // A split root and offshoots where the old timber tram is being reclaimed.
    for(let stem=0;stem<3;stem++){
      const track=k=>at(s*(4.32+stem*.45+Math.sin(k*.64+stem)*(.38+k*.065)+k*.14),t*(.63+k*1.13),.083)
      for(let k=0;k<9;k++){
        const a=track(k),b=track(k+1)
        if(!mineClearance(b[0],b[2],1.2))break
        const r=(1-k/10)*.37
        beam(0x493121,a,b,r,.087)
        beam(k%3?0x9f652e:0x805029,[a[0],.118,a[2]],[b[0],.119,b[2]],r*.58,.055)
        if(k%3===1)line(b,[b[0]+s*(roll()-.5)*2.3,.082,b[2]+t],0x8d5937,r*.43)
        for(let i=0;i<4;i++){
          const dir=t*(.25+roll()*2.83)+i*Math.PI
          leaf(b[0]-x+(roll()-.5)*.9,b[2]-z+(roll()-.5)*.7,dir,.36+roll()*.64,
            [0xb7c854,0x789835,0x98b646,0xd6af40][i],.09+roll()*.087)
        }
        if(k%4===1){
          const u=b[0]-x+.39,v=b[2]-z+.22
          for(let j=0;j<5;j++)dot(u+Math.sin(j*tau/5)*.11,v+Math.cos(j*tau/5)*.11,.103,0xffe5ad,.132,4)
          dot(u,v,.11,0xffb335,.156)
        }
      }
    }
  }
  function wheel(s,t,D){
    const u=s*(D?2.87:4.95),v=t*(D?6.17:5.28),r=D?.94:1.52
    if(!mineClearance(x+u,z+v,r+.08))return
    const polar=(k,f,y)=>at(u+r*f*Math.sin(k),v+r*f*Math.cos(k),y)
    dot(u,v,r,dark,.046,20,.012)
    for(let j=0;j<12;j++){
      const a=j*tau/12
      arc(u,v,r,.28,bronze,a,a+.27,2,.072)
      if(!(j%2))line(polar(a,.16,.069),polar(a,.81,.069),0xaf7643,.167)
      const [px,,pz]=polar(a,.74,.082)
      dot(px-x,pz-z,.067,trim,.09,5)
    }
    arc(u,v,r*.82,.115,0xd08b4d,0,tau,24,.084)
    dot(u,v,r*.35,bed,.095,8);dot(u,v,r*.22,bronze,.117,8);dot(u,v,.113,trim,.136)
  }
  function ledger(s,t){
    // Assay tiles with inset brass rules and turquoise counters. Five marks
    // per completed tally. Leave a broken length where the stone fell away.
    for(let i=0;i<8;i++){
      const u=s*(3.42+(i<2?.64:0)),v=t*(3.84+i*1.29)
      if(!mineClearance(u+x,v+z,1.1))break
      const q=(a,b,h)=>at(u+a*s,v+b*t,h)
      box(dark,...q(0,0,.033),1.64,.057,1.276)
      box(i%3?bed:0x63574a,...q(0,0,.064),1.48,.033,1.155)
      for(const side of [-1,1])box(side>0?bronze:trim,...q(side*.61,0,.086),.067,.025,1.244)
      if(i%2){
        for(let j=0;j<4;j++)line(q(j*.18-.27,-.25,.1),q(j*.18-.27,.25,.1),trim,.061)
        line(q(-.38,-.21,.123),q(.38,.21,.123),0xd39b49,.068)
      }else{
        for(let k=0;k<4;k++){
          const a=k*Math.PI/2,b=a+Math.PI/2
          line(q(Math.cos(a)*.31,Math.sin(a)*.36,.11),q(Math.cos(b)*.31,Math.sin(b)*.36,.11),bronze)
        }
        layer('light');dot(u,v,.13,gem,.11,4,.032);layer('base')
      }
      if(i%3===0)for(let j=0;j<14;j++){
        const p=u+s*(1.1+roll()*.82),b=v+roll()*.98
        dot(p,b,.043+roll()*.075,j%3?bronze:trim,.056+roll()*.037,6)
      }
    }
  }
  function fossil(s,t){
    // Ivory vertebrae curve into the dark slate on either side of F.
    const rib=(k,u,h=.074)=>at(s*(4.88+Math.sin(k*.41)*.84+u),t*(2.51+.89*k+u*.16),h)
    for(let k=0;k<11;k++){
      const p=rib(k,0),r=1.82-.088*k
      if(!mineClearance(p[0],p[2],2.26))break
      line(p,rib(k+1,0),0x897c85,.21)
      dot(p[0]-x,p[2]-z,.28,0x635774,.074,7)
      dot(p[0]-x,p[2]-z,.193,trim,.093,6)
      if(k===4)continue
      for(const v of [-1,1]){
        const a=rib(k-.22,r*v*.52,.092),b=rib(k+.02,r*v*.89,.096)
        line(p,a,0xb8a693,.154);line(a,b,trim,.117)
        if(k%4!==2)line(b,rib(k+.44,r*v),0xf8e9c2,.088)
      }
      if(k%3===1){
        layer('light')
        dot(p[0]-x,p[2]-z,.099,gem,.126,5,.055)
        layer('base')
      }
    }
  }
  layer('base')
  for(const s of [-1,1])for(const t of [-1,1]){
    if(gate.id==='mine-out-D'){
      if(t===1)wheel(s,t,true)
      continue
    }
    if(index===0)roots(s,t)
    else if(index===1)wheel(s,t,false)
    else if(index===2)ledger(s,t)
    else fossil(s,t)
  }
  layer('base')
}
