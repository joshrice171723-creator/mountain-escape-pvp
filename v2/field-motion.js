import {fieldLayouts} from './field-courses.js'
const clamp=t=>Math.min(1,Math.max(0,t))
const ease=t=>t*t*(3-2*t)
const mix=(a,b,t)=>a+(b-a)*t
const waves=t=>Math.sin(Math.PI*t)
// The collision path, contact points, camera and moving props share this curve.
export function fieldSurface(e,u,side,floor){
 const {a,b,type,takeoff:start}=e,dx=b.x-start.x,dz=b.z-start.z,d=Math.hypot(dx,dz)
 let y=mix(floor(a.x,a.z)+a.height,floor(b.x,b.z)+b.height,u)
 if(type==='swing')y-=.82*waves(u)
 if(type==='zip')y-=.24*waves(u)
 if(type==='lift')y-=.34*waves(u)
 if(type==='mantle')y=mix(floor(a.x,a.z)+a.height,floor(b.x,b.z)+b.height,ease(clamp((u-.35)/.3)))
 return {x:start.x+dx*u-dz*side/d,z:start.z+dz*u+dx*side/d,y,yaw:Math.atan2(dx,dz)}
}
export function fieldMotion(e,t,safe,floor){
 const total=e.ticks+(safe?6:0),elapsed=t*total
 const start=fieldSurface(e,0,0,floor)
 if(elapsed<e.runTicks){
   const f=elapsed/e.runTicks
   return {...start,x:mix(e.a.x,start.x,f),z:mix(e.a.z,start.z,f),
     pose:'stride',phase:f,u:0,runUp:true}
 }
 t=clamp((elapsed-e.runTicks)/(total-e.runTicks))
 const k=e.type
 let pose='balance',u=t,phase=t,up=0,side=0,turn=0
 if(safe){
   side=1.75*waves(t)
   turn=-Math.atan2(1.75*Math.PI*Math.cos(t*Math.PI),Math.hypot(e.takeoff.x-e.b.x,e.takeoff.z-e.b.z))
 }else if(k==='wheel'||k==='fire'){
   phase=clamp((t-.32)/.36)
   u=t<.32?t/.64:t>.68?1-(1-t)/.64:.5
   turn=-Math.PI*.5*ease(clamp(Math.min(t-.22,.78-t)/.13))
   pose=t<.32||t>.68?'stride':k==='wheel'?'crank':'ignite'
 }else if(k==='dismount'){
   // Leave the lip immediately. Gravity brings the feet to the paving.
   pose='vault'
   up=4*t*(1-t)*1.13
 }else if(k==='posts'){
   pose='bound';phase=4*t;up=.55*Math.abs(waves(phase))
 }else if(['cart','vault','hurdle','jump'].includes(k)){
   const start=k==='jump'?.11:.23
   phase=clamp((t-start)/(1-2*start))
   pose=phase===0||phase===1?'stride':k==='hurdle'?'hurdle':k==='jump'?'vault':'plant'
   up=4*phase*(1-phase)*(k==='jump'?1.53:k==='cart'?1.16:1.05)
 }else if(k==='swing'||k==='zip'){
   pose='hang';u=k==='swing'?(1-Math.cos(Math.PI*t))/2:t*(.68+.32*t)
 }else if(k==='mantle'){
   phase=clamp((t-.24)/.52)
   pose=t<.24||t>.76?'stride':'mantle';up=.22*waves(phase)
 }else if(k==='traverse'){pose='traverse';turn=-Math.PI/2}
 else if(k==='lift'){pose='brace';u=ease(t)}
 else if(k==='duck')pose='duck'
 else if(k==='slide'||k==='skate'){pose='skid';u=t*(.6+.4*t)}
 else if(['net','ladder','crates'].includes(k)){pose='scramble';up=.075*Math.abs(waves(t*8))}
 const p=fieldSurface(e,u,side,floor)
 return {...p,y:p.y+up,yaw:p.yaw+turn,pose,phase,u}
}
export function fieldReceipt(trip){
 const e=trip?.route?.field
 if(!e)return null
 return {key:e.id,slot:e.slot,safe:trip.route.safe,tick:trip.elapsedTicks||0,ticks:trip.ticks,fell:!!trip.fell,x:trip.start.x,z:trip.start.z}
}
export function drawField(r,fraction,floor){
 const e=fieldLayouts.find(c=>c.id===r.key)?.edges[r.slot]
 if(!e)return
 const t=clamp((r.tick+(r.fell?0:fraction))/r.ticks)
 const s=fieldMotion(e,t,r.safe,floor)
 if(r.fell){
   const v=clamp(fraction),side=1.05*ease(Math.min(1,v*1.5))
   s.x+=Math.cos(s.yaw)*side;s.z-=Math.sin(s.yaw)*side
   s.y=mix(s.y,floor(s.x,s.z)+.04,v*v)
   s.pose='fall';s.phase=v
 }else if(!e.a.height){
   const f=clamp(t*r.ticks/e.runTicks)
   s.x+=(r.x-e.a.x)*(1-f);s.z+=(r.z-e.a.z)*(1-f)
 }
 return s
}
