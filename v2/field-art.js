import {Vector3,Group,Mesh,MeshStandardMaterial,TorusGeometry,BoxGeometry,CylinderGeometry} from 'three'
import {fieldLayouts} from './field-courses.js'
import {fieldSurface} from './field-motion.js'
import {createKit} from './district-kit.js'
import {elevation} from './passes.js'

const walnut=0x573628,oak=0xa46639,cut=0xd59a58,rope=0xe2b773,black=0x303139,iron=0x535b66,brass=0xdf9b38
const frost=0xe8f5ff,ice=0x74bed6,slate=0x526a83,red=0xa53b28
const sides=[-1,1]
export function addFields(scene,stages,movingGrip){
 const machines=[]
 stages.set('machines',machines)
 for(const c of fieldLayouts){
   const kit=createKit(scene,elevation),{box,beam,rock}=kit
   const mine=c.id==='wheel',snow=c.id==='signal',trim=snow?ice:mine?brass:red
   const post=mine?black:snow?slate:walnut
   for(const [index,a] of c.anchors.entries()){
     const {x,z,height:h}=a,base=elevation(x,z),y=base+h
     if(!index){
       // An open starting gate, with the first prop visible through it.
       const first=c.edges[0],v=fieldSurface(first,0,1,elevation)
       for(const s of sides){
         const u=x+s*(v.x-x)*1.31,w=z+s*(v.z-z)*1.31
         beam([u,base-.2,w],[u,base+1.3,w],.16,post)
         beam([u,base+1.06,w],[u,base+1.26,w],.21,brass)
         rock(u,base+1.4,w,.17,.24,.17,snow?ice:0xffce70)
       }
       continue
     }
     if(!h)continue // The finish is bare ground.
     if(snow){
       // Thin, faceted spires with a cap of snow. Retain clear sight through the gaps.
       rock(x,base+h*.37,z,1.03,h*.7,1.05,slate)
       rock(x-.27,base+h*.49,z+.12,.74,h*.48,.68,0x839caf)
       rock(x,y-.45,z,1.39,.57,1.29,ice)
       box(x,y-.12,z,1.87,.24,1.88,frost)
       for(const s of sides)rock(x+s*.87,y-.42,z+s*.55,.18,.68,.19,0xa4e4f4)
     }else{
       for(const s of sides){
         for(const r of sides){
           const u=x+.71*s,w=z+.71*r
           box(u,y-h*.5-.11,w,.21,h+.12,.21,post)
           box(u,base+.21,w,.36,.48,.36,mine?iron:0x8f7969)
           box(u,y-.36,w,.26,.18,.26,brass)
           if(h>2)beam([u,y-1.84,w],[x-.71*s,y-.34,w],.079,mine?iron:oak)
         }
         box(x,y-.27,z+.71*s,2.12,.2,.21,post)
       }
       for(let j=-2;j<=2;j++)box(x+.4*j,y-.09,z,.386,.18,2.07,j%2?oak:0xb77645)
       for(const s of sides)box(x+.96*s,y-.055,z,.1,.13,2.09,trim)
     }
   }
   for(const e of c.edges){
     const {a,b,type:k}=e,len=Math.hypot(b.x-e.takeoff.x,b.z-e.takeoff.z),yaw=-Math.atan2(b.z-a.z,b.x-a.x)
     const parts=[]
     stages.set(c.id+':'+e.slot,parts)
     const p=(u,s=0,h=0)=>{
       const q=fieldSurface(e,u,s,elevation)
       return [q.x,q.y+h,q.z]
     }
     const plank=(t,s,y,w,h,d,color)=>box(...p(t,s,y),w,h,d,color,yaw)
     const rod=(t,s,h,v,r,l,radius,color)=>beam(p(t,s,h),p(v,r,l),radius,color)
     const stilt=(t,s,h,r,col)=>{
       const [x,y,z]=p(t,s,h)
       beam([x,elevation(x,z)-.15,z],[x,y,z],r,col)
     }
     const machine=fn=>machines.push((hero,models,frame,time)=>{
       const near=Math.hypot(hero.x-a.x,hero.z-a.z)<68
       fn(near,frame?.key===e.id&&frame.slot===e.slot&&frame.pose!=='fall'&&!frame.runUp?frame:null,time,hero,models)
     })
     const group=(t,s,y)=>{
       const g=new Group()
       g.position.set(...p(t,s,y));g.rotation.y=yaw;scene.add(g)
       return g
     }
     const part=(g,geo,color,x=0,y=0,z=0)=>{
       const m=new Mesh(geo,new MeshStandardMaterial({color}))
       m.position.set(x,y,z);g.add(m);return m
     }
     const steps=(n,width,color,from=.1,to=.9)=>{
       for(let i=0;i<n;i++){
         const t=from+(to-from)*(i+.5)/n
         plank(t,0,-.087,(to-from)*len/n+.012,.16,width,i%3?color:snow?frost:cut)
       }
     }
     const cable=(s,h,r,col)=>{
       for(let j=0;j<10;j++)rod(j/10,s,h,(j+1)/10,s,h,r,col)
     }
     // A level run separates the landing from the launch edge, even at forks.
     const [lx,ly,lz]=p(0),run=e.runLength,ux=(lx-a.x)/run,uz=(lz-a.z)/run
     const runway=(u,s,h)=>[a.x+ux*u-uz*s,ly+h,a.z+uz*u+ux*s]
     const n=Math.ceil(run/.44)
     if(a.height){
       for(let j=0;j<n;j++)box(...runway((j+.5)*run/n,0,-.109),run/n-.011,.19,1.29,snow?j%2?frost:0xc7e6ed:mine?iron:j%2?oak:0xb7804c,yaw)
       for(const s of sides){
         beam(runway(.48,.49*s,-.25),runway(run,.49*s,-.25),.098,post)
         beam(runway(.52,.49*s,-Math.min(a.height-.15,1.35)),runway(run*.93,.49*s,-.25),.073,post)
       }
       box(lx,ly-.1,lz,.23,.22,1.39,snow?ice:brass,yaw)
     }else{
       for(const s of sides)box(...runway(run*.5,.68*s,.025),run,.046,.088,snow?ice:brass,yaw)
     }
     parts.push({a:new Vector3(...runway(.65,0,.17)),b:new Vector3(lx,ly+.17,lz),r:.63,safe:false})
     if(k==='dismount'){
       // Select the wooden lip, never the empty air or paving beyond it.
       parts.push({a:new Vector3(...runway(run,-.61,.12)),b:new Vector3(...runway(run,.61,.12)),r:.82,safe:false})
       continue
     }
     // Aim along the usable surface. Keep the paying route distinct from its bypass.
     for(const safe of e.branch?[false,true]:[false]){
       const target=(t,h)=>new Vector3(...p(t,safe?1.75*Math.sin(t*Math.PI):0,h))
       const tall=!safe&&['swing','zip','duck','wheel','fire','lift'].includes(k)
       for(const h of tall?[.22,1.48]:[.22]){
         for(let j=1;j<=8;j++)parts.push({a:target(j/10,h),b:target((j+1)/10,h),r:safe?.6:e.branch?.49:.74,safe})
       }
     }
     if(e.branch){
       const side=t=>1.75*Math.sin(Math.PI*t)
       for(let j=1;j<=10;j++){
         const t=j/12,u=t+1/12
         plank((t+u)/2,side((t+u)/2),-.13,len/11,.22,1.12,snow?frost:j%2?cut:oak)
         rod(t,side(t)+.54,.81,u,side(u)+.54,.81,.054,mine?black:rope)
         if(j%2)rod(t,side(t)+.54,-.28,t,side(t)+.54,.86,.071,iron)
       }
     }
     if(k==='beam'){
       const color=mine?iron:snow?0x6c879a:walnut
       rod(.07,0,-.19,.93,0,-.19,.225,color)
       for(const t of [.16,.2,.52,.8,.84])rod(t,0,-.19,t+.021,0,-.19,.244,snow?frost:brass)
       if(mine)for(const s of sides)rod(.09,.17*s,-.33,.91,.17*s,-.33,.07,black)
       if(!mine&&!snow)rod(.09,0,.015,.91,0,.015,.054,cut)
     }else if(k==='posts'){
       for(let j=1;j<=3;j++){
         const u=j/4
         stilt(u,0,-.08,.18,post)
         if(snow)rock(...p(u,0,-.49),.58,.8,.59,ice)
         if(mine){
           rod(u,0,-1.05,u,0,-.12,.49,iron)
           for(let i=0;i<5;i++)rock(...p(u+.023*Math.sin(i*3),.27*Math.cos(i*3),-.16),.24,.22,.19,0x343443)
         }
         rod(u,0,-.25,u,0,-.09,.55,mine?brass:snow?ice:0x917767)
         rod(u,0,-.09,u,0,0,.48,snow?frost:mine?black:0xd9b987)
       }
     }else if(k==='jump'){
       for(const t of [.14,.86])plank(t,0,-.086,.46,.16,1.75,snow?ice:brass)
     }else if(k==='swing'||k==='zip'){
       const zip=k==='zip'
       for(const t of zip?[.09,.91]:[.5]){
         for(const s of sides){
           stilt(t,1.21*s,zip?2.27:3.8,.126,post)
           rod(t,1.21*s,zip?1.63:3.02,t,.58*s,zip?2.29:3.76,.08,oak)
         }
         rod(t,-1.45,zip?2.29:3.8,t,1.45,zip?2.29:3.8,.145,post)
         for(const s of sides)rod(t,s*.91,zip?2.29:3.8,t,s*1.16,zip?2.29:3.8,.169,brass)
       }
       if(zip){
         cable(0,2.29,.043,black)
         const g=group(.5,0,2.29)
         part(g,new CylinderGeometry(.108,.108,.39,8),brass,0,-.175)
         part(g,new BoxGeometry(.11,.11,1.02),walnut,0,-.37)
         machine((near,f)=>{g.visible=near;if(near)g.position.set(...p(f?f.u:.5,0,2.29))})
       }else{
         const grip=movingGrip(scene,p(.5)[1],p,true)
         machine((near,f,time,h,models)=>grip(f?{...h,logPose:'hang'}:{},models,near))
       }
     }else if(k==='net'||k==='ladder'){
       for(const s of sides)rod(.06,s*.66,-.07,.94,s*.66,-.07,.097,post)
       for(let j=1;j<=12;j++)rod(j/13,-.68,-.05,j/13,.68,-.05,k==='net'?.05:.082,k==='net'?rope:snow?ice:cut)
       if(k==='net')for(let j=-2;j<=2;j++)rod(.07,j*.24,-.07,.93,j*.24,-.07,.041,rope)
     }else if(k==='crates'){
       for(let j=0;j<5;j++){
         const t=(j+1)/6,h=b.height*t
         plank(t,0,-h*.5,len/6-.03,h,1.53,j%2?oak:cut)
         for(const s of sides)plank(t,s*.64,-.057,len/6,.12,.096,walnut)
       }
     }else if(k==='roof'){
       for(const s of sides){
         for(let j=0;j<11;j++){
           const t=.07+j*.86/11,v=t+.086
           for(let row=0;row<3;row++){
             const q=(u,r)=>p(u,s*(.06+.53*r),-.08-.28*r)
             const color=[0x883623,0xb94a2d,0xa63c2a,0xd16638][(j+row*3)%4]
             kit.triangle(q(t,row),q(v,row),q(v,row+1),color)
             kit.triangle(q(t,row),q(t,row+1),q(v,row+1),color)
           }
         }
         rod(.06,s*1.56,-.93,.94,s*1.56,-.93,.11,walnut)
       }
       rod(.04,0,-.09,.96,0,-.09,.13,0xd07548)
     }else if(k==='lift'){
       for(const s of sides){
         for(const t of [.07,.93])stilt(t,1.02*s,2.95,.098,iron)
         cable(s*1.02,2.89,.071,black)
       }
       const g=group(.5,0,0)
       part(g,new BoxGeometry(1.63,.18,1.91),iron,0,-.09)
       for(const s of sides){
         part(g,new BoxGeometry(1.64,.1,.12),brass,0,0,s*.89)
         part(g,new CylinderGeometry(.055,.055,2.92,7),black,0,1.45,s*.97)
         part(g,new BoxGeometry(1.58,.11,.09),brass,0,.84,s*.92)
       }
       let last=-10,position=0
       machine((near,f,time)=>{
         g.visible=near
         if(!near)return
         if(f){last=time;position=f.u}
         const u=position*(1-Math.min(1,Math.max(0,(time-last-.38)/1.4)))
         g.position.set(...p(u))
       })
     }else if(k==='mantle'){
       rod(.1,0,-.14,.34,0,-.14,.18,post)
       rod(.64,0,-.14,.9,0,-.14,.18,post)
       for(let j=0;j<5;j++){
         const t=.37+j*.065
         const [x,y,z]=p(t)
         if(snow)rock(x,y-.62,z,.64,.78,.91,j%2?ice:slate)
         else plank(t,0,-.54,.7,1.08,1.56,j%2?post:oak)
         plank(t,0,-.065,.41,.13,1.24,snow?frost:brass)
       }
     }else if(k==='traverse'){
       rod(.08,0,-.125,.92,0,-.125,.16,snow?ice:iron)
       for(const t of [.14,.36,.64,.86]){
         if(snow)rock(...p(t,.86,-.25),.68,1.03,.48,slate)
         else stilt(t,.67,1.48,.125,iron)
       }
       rod(.1,.45,1.25,.9,.45,1.25,.069,snow?rope:brass)
     }else if(k==='slide'||k==='skate'){
       const light=snow?0x8cdae9:mine?iron:0xba5340
       for(let j=0;j<6;j++){
         const t=j/6,v=t+1/6
         kit.triangle(p(t,-.71),p(v,-.71),p(v,.71),light)
         kit.triangle(p(t,-.71),p(t,.71),p(v,.71),light)
       }
       for(const s of sides)rod(0,.71*s,0,1,.71*s,0,.084,snow?frost:mine?brass:cut)
     }else{
       steps(Math.ceil(len*1.6),k==='duck'?1:1.38,snow?ice:mine?iron:oak)
       for(const s of sides)rod(.09,.47*s,-.23,.91,.47*s,-.23,.094,post)
       if(k==='duck'){
         for(const t of [.37,.63]){
           for(const s of sides)rod(t,s*.81,-.27,t,s*.81,1.57,.1,post)
           rod(t,-1.03,1.46,t,1.03,1.46,.19,snow?ice:mine?brass:walnut)
           for(const s of sides)rod(t,.62*s,1.46,t,.77*s,1.46,.226,snow?frost:iron)
         }
       }else if(k==='wheel'){
         const g=group(.5,.73,.99)
         part(g,new TorusGeometry(.63,.091,7,18),brass)
         for(let j=0;j<4;j++)part(g,new BoxGeometry(1.19,.083,.11),walnut).rotation.z=j*Math.PI/4
         part(g,new BoxGeometry(.16,.16,.35),iron)
         part(g,new BoxGeometry(.13,.13,.31),cut,.51,0,-.15)
         stilt(.5,.97,1.19,.14,post)
         machine((near,f)=>{g.visible=near;if(near)g.rotation.z=f?.pose==='crank'?-f.phase*2*Math.PI:0})
       }else if(k==='fire'){
         stilt(.5,.84,.67,.136,slate)
         rod(.5,.84,.49,.5,.84,.8,.42,iron)
         const g=group(.5,.84,.8)
         for(let j=-1;j<=1;j++)part(g,new CylinderGeometry(0,.17,.68-Math.abs(j)*.21,6),j?0xff7321:0xffd552,.19*j,.18)
         let lit=0
         machine((near,f,t)=>{
           if(f?.pose==='ignite'&&f.phase>.34)lit=t+12
           g.visible=near&&t<lit
           if(g.visible)g.scale.y=1.21+.21*Math.sin(t*11)
         })
       }else if(k==='cart'){
         plank(.5,0,.63,1.67,.67,1.26,iron)
         for(const s of sides){
           plank(.5,.62*s,.87,1.72,.11,.11,brass)
           for(const t of [.408,.592])rod(t,.56*s,.28,t,.74*s,.28,.292,black)
         }
         for(let i=0;i<8;i++)rock(...p(.41+.06*(i%4),i%2?.28:-.28,.94),.24,.18,.24,black)
       }else{
         for(const s of sides)rod(.5,s*.62,0,.5,s*.62,.88,.1,post)
         rod(.5,-.84,.83,.5,.84,.83,k==='hurdle'?.13:.23,k==='hurdle'?cut:0x713821)
         for(const s of sides)rod(.5,s*.45,.83,.5,s*.56,.83,k==='hurdle'?.15:.25,rope)
       }
     }
   }
   if(mine){
     // The headframe's return wheel hangs beneath its balance spar.
     const a=c.anchors[15],b=c.anchors[16]
     const x=(a.x+b.x)/2,z=(a.z+b.z)/2,y=elevation(x,z)+a.height-2.48
     const radius=1.83,at=t=>[x+radius*Math.cos(t),y+radius*Math.sin(t),z]
     for(let i=0;i<20;i++){
       const t=i*Math.PI/10
       beam(at(t),at(t+Math.PI/10),.16,i%5?iron:brass)
       if(i%2===0)beam([x,y,z],at(t),.088,0x985832)
     }
     beam([x,y,z-.86],[x,y,z+.86],.32,brass)
     for(const s of sides)for(const r of sides)
       beam([x+r*1.56,y-3.87,z+s*.74],[x,y,z+s*.74],.13,black)
   }
   if(c.id==='bell'){
     const {x,z,height}=c.anchors[12],y=elevation(x,z)+height
     for(const s of sides)box(x+1.27*s,y+1.82,z,.23,3.88,.21,walnut)
     box(x,y+3.73,z,3.36,.24,.44,walnut)
     for(const s of sides){
       const top=[x,y+5.18,z]
       kit.triangle([x-1.73,y+3.86,z+s*1.27],[x+1.73,y+3.86,z+s*1.27],top,0x943d2b)
       kit.triangle([x+s*1.73,y+3.86,z-1.27],[x+s*1.73,y+3.86,z+1.27],top,0xbc583b)
       for(const r of sides)beam([x+s*1.73,y+3.86,z+r*1.27],top,.065,brass)
     }
     rock(x,y+5.25,z,.17,.25,.17,brass)
     beam([x,y+2.68,z],[x,y+3.67,z],.43,brass)
     beam([x,y+2.52,z],[x,y+2.79,z],.67,0xe3a535)
     rock(x,y+2.42,z,.17,.19,.17,black)
   }
   kit.finish()
 }
}
