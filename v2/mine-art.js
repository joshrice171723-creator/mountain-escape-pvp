import {fitMineFrame} from './mine-frame.js'
import {mineRelief,mineRidge} from './mine-relief.js'
import {mineLandmarks,mineWorks} from './mine-landmarks.js'
import {mineSeams} from './mine-seams.js'

import {lanternLight} from './field-light.js'
import {mineStrata} from './mine-strata.js'
import {dressMines} from './mine-dressing.js'
import {mineProps} from './mine-props.js'
import {mineBanks} from './mines.js'
import {mineShafts} from './mine-shafts.js'
import {floors} from './mine-floor.js'

export function buildMines({tri,quad,beam,layer,box},scene){
  layer('base')
  dressMines({tri,quad,box,beam,layer})
  mineProps({beam,box,layer,tri,quad})
  const tools={tri,quad,beam,layer,box}
  mineSeams(tools)
  mineLandmarks(tools)
  if(scene)mineShafts(scene)
  layer('base')
  floors.forEach(({rings,faces},index)=>{
    const pts=rings.flat().map(([x,z])=>[x,0,z])
    // Briar sandstone, Wheelshaft slate, Ledger sulphur and Nightfall basalt.
    const [dust,shadow,rock,seam,rim,wood,metal,lamp,spill]=[
      [0x745849,0x49312c,0x87523c,0xd79c56,0x48312d,0x915031,0x473737,0xffcb69,0xa26e44],
      [0x475b69,0x253841,0x486576,0x78c4c8,0x283448,0x674b39,0x395267,0xffbd66,0x5d8290],
      [0x625849,0x44342e,0x846749,0xe9b548,0x38332e,0x70412e,0x806342,0xff9748,0x916743],
      [0x51415d,0x23223b,0x50466c,0xa7a1ec,0x302443,0x533951,0x49415e,0xf8afff,0x785582]
    ][index]
    function shade(color,n){
      const channel=shift=>Math.max(0,Math.min(255,((color>>shift)&255)+Math.round(n)))
      return (channel(16)<<16)|(channel(8)<<8)|channel(0)
    }
    const lamps=[],glass=[]
    if(index===0){
      // The abandoned tram bends past the Stag. Flush ties leave the combat lane open.
      const rail=(t,u,h)=>[1187.3+Math.sin(t*.21)*1.3+u,h,-312+t]
      for(let k=0;k<24;k++){
        const t=k*.68
        beam(k%3?0x59352b:0x824f33,rail(t,-.96,.005),rail(t,.92,.005),.095)
        for(const u of [-.61,.61]){
          beam(0x393037,rail(t,u,.055),rail(t+.68,u,.055),.078)
          beam(0xc28c59,rail(t,u,.092),rail(t+.68,u,.092),.025)
        }
      }
      // Broken rail stop. Its iron shoes sit on the last tie below shin height.
      for(const side of [-1,1]){
        const u=side*.61
        beam(0x392c2c,rail(.48,u,.09),rail(.04,u,.28),.142)
        beam(0xb27a46,rail(.06,u,.11),rail(.06,u,.28),.18)
        beam(0x362c31,rail(.08,u,.24),rail(.22,u,.24),.216)
      }
      beam(0x9f5832,rail(.05,-1.06,.235),rail(.05,1.06,.235),.225)
      beam(0xd59352,rail(.05,-1.06,.35),rail(.05,1.06,.35),.04)
      // A distant rock face behind the Stag cut. Keep it beyond the survey perimeter.
      const cliffs=[[1138,-341],[1164,-340],[1173,-323],[1186,-322],[1195,-318],[1206,-310],[1212,-288]]
      for(let i=1;i<cliffs.length;i++){
        const [x,z]=cliffs[i-1],[u,v]=cliffs[i]
        const steps=Math.ceil(Math.hypot(u-x,v-z)/3.1)
        const line=(k,high)=>{
          const a=x+(u-x)*k/steps,b=z+(v-z)*k/steps
          const fold=Math.sin(a*1.21+b*.33)+Math.cos(a*.65-b*.8)
          return high?[a,12.4+fold*1.55,b-1.8-.71*fold]:[a,0,b]
        }
        for(let k=0;k<steps;k++){
          const a=line(k,false),b=line(k+1,false),c=line(k+1,true),d=line(k,true)
          const peak=[(a[0]+b[0])*.5,5.6+Math.sin(a[0]),(a[2]+b[2])*.5+.75]
          tri(0x201b24,a,b,peak)
          tri(k%2?0x352635:0x2a202c,b,c,peak)
          tri(0x231c29,c,d,peak)
          tri(k%2?0x291f2d:0x392732,d,a,peak)
        }
      }
      // A double cantilever with hanging ore lamps over the cut.
      for(const [x,z] of [[1187,-314.6],[1192,-311.6],[1195,-308.8]]){
        const at=(u,y,d)=>[x+u,y,z+d]
        beam(0x44252a,at(0,0,0),at(0,6.5,0),.5)
        beam(0x794328,at(0,6.2,-.5),at(0,6.2,3.9),.38)
        beam(0x915331,at(0,3.5,0),at(0,6.1,2.8),.31)
        for(const t of [1,3.3,5.7,6.4])beam(0xad7941,at(0,t,0),at(0,t+.15,0),.58)
        beam(0x39252a,at(0,6,3.5),at(0,4.4,3.5),.063)
        for(const y of [4.36,3.55])beam(0x453038,at(0,y,3.5),at(0,y+.14,3.5),.74)
        layer('light')
        beam(0xffdb81,at(0,3.67,3.5),at(0,4.37,3.5),.51)
        layer('base')
        for(const u of [-.29,.29])beam(0x8b4a25,at(u,3.66,3.5),at(u,4.36,3.5),.05)
        lamps.push(at(0,0,3.5));glass.push(at(0,4,3.5))
      }
    }
    if(index)mineWorks(tools,index,lamps)
    if(scene)mineStrata(scene,{rings,faces},index,lamps)
    else for(const [a,b,c] of faces)tri(dust,pts[a],pts[c],pts[b])
    const mix=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t)
    for(const ring of rings){
      // Reverse the outward normal for rock islands. The foot stays on the collision line.
      const area=ring.reduce((sum,[x,z],i)=>{
        const [u,v]=ring[(i+1)%ring.length]
        return sum+x*v-u*z
      },0)
      const sign=Math.sign(area)*(ring===rings[0]?1:-1)
      const profile=ring.map(([x,z],i)=>{
        const [a,b]=ring[(i+ring.length-1)%ring.length],[u,v]=ring[(i+1)%ring.length]
        const scale=sign/Math.max(.001,Math.hypot(u-a,v-b))
        const bank=mineBanks.find(b=>Math.hypot(x-b.waterX,z-b.waterZ)<2.35)
        const recess=bank?Math.max(0,2.35-Math.hypot(x-bank.waterX,z-bank.waterZ)):0
        const face=(offset,height)=>[x+(v-b)*scale*(offset+recess),height,z-(u-a)*scale*(offset+recess)]
        const fold=Math.sin(.54*x+.42*z)+.48*Math.cos(.74*z-.28*x)
        const top=4.54+.86*fold+.71*Math.cos(.22*x+.14*z)+.34*Math.sin(x*.85+z*.32)
        return [face(.46+.12*fold,.83+.25*fold+.172*Math.sin(1.44*x-z)),face(.71+.24*fold,top*(.612+.084*Math.cos(z+x*.52))),
          face(.62+.2*fold,top),face(1.75+.28*fold,top+.28),face(0,0)]
      })
      let reliefGap=0
      ring.forEach(([x,z],i)=>{
        const j=(i+1)%ring.length,[u,v]=ring[j]
        const length=Math.hypot(u-x,v-z)
        // The new north drift has its own continuous inner lining and crown.
        if(index===1&&z< -294&&v< -294&&Math.abs((x+u)/2-1382.5)<4.5)return
        if(!length)return
        const dx=(u-x)/length,dz=(v-z)/length
        const [foot,ledge,crown,cap,base]=profile[i],[f,l,c,q,next]=profile[j]
        const facet=9*Math.sin(.73*x+.39*z)+6*Math.cos(1.56*z-x)
        const exposed=Math.sin(.29*x+.51*z)+.45*Math.sin(x-z)>.17
        quad(shade(shadow,facet*.65),base,next,f,foot)
        if(base[0]!==x||base[2]!==z||next[0]!==u||next[2]!==v)quad(0x42353c,[x,0,z],[u,0,v],next,base)
        // Fracture each bench into a recessed lip and two split planes.
        // All edges share the survey profile, including reverse-wound islands.
        const lip=(a,b)=>mix(a,b,.16+.1*Math.sin(a[0]*.73+a[2]*.36))
        const low=lip(foot,ledge),end=lip(f,l)
        quad(shade(rock,facet+14),foot,f,end,low)
        tri(shade(rock,facet-12),low,end,ledge)
        tri(shade(rock,facet+5),end,l,ledge)
        const shelf=lip(ledge,crown),far=lip(l,c)
        quad(shade(shadow,facet+8),ledge,l,far,shelf)
        tri(shade(rock,facet+10),shelf,far,c)
        tri(shade(rock,facet-6),shelf,c,crown)
        // Veins embedded along the face, without an extra collision surface.
        if(exposed&&length>.61&&Math.cos(x*1.74-z*.88)>.08){
          const vein=(t,h)=>{
            const a=mix(low,end,t),b=mix(ledge,l,t),p=mix(a,b,h)
            p[0]-=sign*dz*.071;p[2]+=sign*dx*.071
            return p
          }
          const mid=vein(.47,.48+facet*.017)
          // Mineral ribbons are flush with the rock. A solid beam hides ten
          // of its twelve triangles inside the wall at this scale.
          const trace=(color,a,b,r)=>{
            const rise=(p,t)=>[p[0],p[1]+t,p[2]]
            quad(color,rise(a,-r),rise(a,r),rise(b,r),rise(b,-r))
          }
          trace(seam,vein(.04,.28),mid,.038)
          trace(shade(seam,14),mid,vein(.91,.69),.056)
          if(facet>0)trace(seam,mid,vein(.62,.91),.035)
          const jewel=(t,h,w)=>{
            const tip=vein(t,h)
            tip[0]-=sign*dz*w;tip[2]+=sign*dx*w
            const edge=[vein(t-.114,h),vein(t-.036,h+.22),vein(t+.133,h+.03),vein(t+.035,h-.19)]
            for(let k=0;k<4;k++)tri(shade(seam,[11,31,-22,-34][k]),edge[k],edge[(k+1)%4],tip)
          }
          jewel(.44,.47,.124)
          if(length>1.25&&facet>1)jewel(.68,.614,.105)
        }
        const fractured=length>.93&&facet> -7
        if(!fractured)quad(shade(rim,facet*.55),crown,c,q,cap)
        // Broken crown flares away from the path. Distinct dips break up flat walls.
        if(fractured){
          const a=mix(ledge,crown,.44),b=mix(l,c,.21)
          const edge=[a,b,c,mix(q,cap,.53),crown]
          const nose=mix(a,c,.54+.19*Math.sin(z))
          nose[0]-=sign*dz*.46;nose[2]+=sign*dx*.46
          for(let k=0;k<5;k++)tri(shade(rock,facet+[-16,2,27,15,-12][k]),edge[k],edge[(k+1)%5],nose)
          const point=mix(cap,q,.52)
          point[1]+=.072+.68*Math.max(0,Math.cos(x*.63+z*.32))
          tri(shade(rock,facet),crown,c,point)
          tri(rim,c,q,point);tri(rim,q,cap,point);tri(shade(rock,10),cap,crown,point)
        }
        // Split sandstone at the toe of the cliff, inside the recessed wall.
        if(index===0&&length>.56&&facet>1){
          const ridge=mix(base,next,.36+.18*Math.sin(z))
          ridge[1]=.36+.24*Math.cos(x-z)
          const shoulder=mix(foot,f,.61)
          shoulder[1]+=.24
          const border=[base,next,f,shoulder,foot]
          for(let k=0;k<5;k++)tri(shade(rock,facet+[-39,-22,20,5,-27][k]),border[k],border[(k+1)%5],ridge)
        }
        reliefGap+=length
        if(length>1.04&&reliefGap>9.3&&!exposed&&!mineBanks.some(b=>Math.hypot(b.waterX-x,b.waterZ-z)<2.8)){
          mineRelief(tools,index,foot,ledge,crown,f,l,c,sign,dx,dz,facet)
          reliefGap=0
        }
      })
      // Measure the complete perimeter, including the north drift's custom lining.
      const usedFacets=new Set()
      let spacing=0
      ring.forEach(([x,z],i)=>{
        const [u,v]=ring[(i+1)%ring.length]
        spacing+=Math.hypot(u-x,v-z)
        if(spacing<17)return
        spacing=0
        const frame=fitMineFrame(ring,i,usedFacets)
        const at=(s,y,d=0)=>[frame.x+s*frame.dx-sign*d*frame.dz,y,frame.z+s*frame.dz+sign*d*frame.dx]
        const timber=(s,y,d=0)=>at(s*frame.scale,y,d)
        // Straps only have an exposed face. Leave the load-bearing beams solid.
        const face=(color,u,y,v,h,d,w)=>quad(color,at(u-w,y,d),at(u+w,y,d),at(v+w,h,d),at(v-w,h,d))
        const strip=(color,u,v,y,h,d)=>quad(color,timber(u,y,d),timber(v,y,d),timber(v,y+h,d),timber(u,y+h,d))
        // A low faceted pool replaces the chain's triangles. Clip it to the wall side.
        const edge=k=>at(1.65*Math.cos(k*Math.PI/8),.009,2.1*Math.sin(k*Math.PI/8))
        lamps.push(at(0,0,1.25))
        if(index===0&&frame.scale>=.5){
          // Retaining boards, spare pit props and a hung pick stay within the timber frame.
          for(let k=0;k<4;k++){
            const y=.29+k*.42
            strip([0x563125,0x784129,0x68341f,0x904b29][k],-1.09,1.09,y-.17,.35,-.014)
          }
          const side=9*Math.sin(.73*x+.39*z)+6*Math.cos(1.56*z-x)<0?-1:1
          for(let k=0;k<3;k++){
            const y=.112+k*.195
            strip(k===1?0xb26032:0xdb9050,-side*.91,side*(.18-k*.13),y-.09,.18,.175)
          }
          beam(0xe89a51,timber(side*.29,.24,.16),timber(side*.69,1.62,.16),.084)
          beam(0xb2a899,timber(side*.31,1.59,.16),timber(side*.94,1.41,.16),.106)
          beam(0x706962,timber(side*.31,1.59,.16),timber(side*.13,1.48,.16),.083,.018)
          strip(0xffbd65,-.82,.82,2.72,.063,.19)
        }
        if(!scene)for(let k=0;k<8;k++){
          const a=edge(k),b=edge(k+1)
          tri(shade(spill,6-Math.abs(k-3.5)*4),at(0,.009),sign>0?b:a,sign>0?a:b)
        }
        if(frame.scale<.5){
          beam(metal,at(0,2.68,-1.35),at(0,2.68),.16)
        }else{
          for(const side of [-1,1]){
            beam(index===2?metal:wood,timber(side*1.17,0),timber(side,2.96),.29)
            for(const y of [.61,2.39]){
              const u=side*(1.17-y*.057)
              strip(index===3?seam:metal,u-.17,u+.17,y,.11,.182)
            }
            if(index===1)beam(rock,timber(side*1.2,.16),timber(side*1.15,1.24),.399)
            beam(shade(wood,29),timber(side,1.9),timber(side*.27,2.87),.19)
            beam(metal,timber(side*1.17,.04),timber(side*1.14,.53),.38)
          }
          beam(shade(wood,16),timber(-1.48,2.93),timber(1.48,2.93),.34)
        }
        box(metal,frame.x,2.68,frame.z,.61,.2,.61)
        // Braced lantern edges and a pointed enamel cap.
        for(const d of [-1,1])face(metal,d*.18,2.01,d*.18,2.64,.21,.024)
        face(seam,-.28,2.73,0,3.02,.21,.041)
        face(seam,.28,2.73,0,3.02,.21,.041)
        layer('light')
        box(lamp,frame.x,2.31,frame.z,.35,.54,.35)
        glass.push(at(0,2.31))
        layer('base')
        box(metal,frame.x,1.98,frame.z,.49,.12,.49)
      })
      // Opaque near walls can reject hidden fragments of the outer ridge.
      if(ring===rings[0])mineRidge(tools,index,ring,sign)
    }
    if(scene)lanternLight(scene,glass,lamp,true)
  })

}
