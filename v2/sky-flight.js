import * as T from 'three'
export function skyFlight(view,floor){
 const g=view.game,objects=new Map(),seen=new Set()
 let tracking=null
 const exit=document.createElement('button')
 exit.className='rim';exit.textContent='Exit view';exit.hidden=true
 exit.style.cssText='position:fixed;bottom:22%;left:50%;transform:translateX(-50%);padding:10px 20px;z-index:100;pointer-events:auto'
 document.body.append(exit)
 function leave(){tracking=null;exit.hidden=true}
 exit.onclick=leave
 addEventListener('keydown',e=>{if(e.key==='Escape')leave()})
 const burst=new T.MeshBasicMaterial({color:0xffdf89,transparent:true,opacity:.65})
 const ball=new T.SphereGeometry(.85,16,12),ring=new T.RingGeometry(.91,1,64)
 const glow=new T.MeshBasicMaterial({color:0x83faff}),red=new T.MeshBasicMaterial({color:0xff3322,side:T.DoubleSide,depthTest:false,transparent:true})
 return (dt,time)=>{
   const shots=g.skyShots||[]
   let focus=null
   for(const s of shots){
     let o=objects.get(s.id)
     if(!o){
       o={orb:new T.Mesh(ball,glow),mark:new T.Mesh(ring,red),y:floor(s),left:s.left}
       o.mark.rotation.x=-Math.PI/2;o.mark.position.set(s.x,o.y+.24,s.z);o.mark.renderOrder=998
       objects.set(s.id,o);view.scene.add(o.orb,o.mark)
       if(s.mine&&g.waitSkyShot>performance.now()&&!seen.has(s.id)){tracking=s.id;g.waitSkyShot=0;exit.hidden=false}
       seen.add(s.id)
     }
     o.left=Math.max(0,Math.min(o.left-dt,s.left))
     const t=1-o.left/s.duration,dx=s.x,dz=s.z-141,len=Math.hypot(dx,dz)
     const height=115.65+(o.y-115.65)*t+4*t*(1-t)*(60+len*.12)
     o.orb.position.set(dx*t,height,141+dz*t)
     o.mark.visible=o.left<=s.warning
     o.mark.scale.setScalar(s.radius)
     red.opacity=.65+.32*Math.sin(time*12)
     if(tracking===s.id&&g.hero.galleryY===114){
       const p=o.orb.position,cam=view.camera
       cam.position.set(p.x-14*dx/len,p.y+9,p.z-14*dz/len)
       cam.lookAt(p.x,p.y-2,p.z);cam.updateMatrixWorld()
       focus={x:p.x,z:p.z,y:p.y}
     }
   }
   for(const [id,o] of objects)if(!shots.some(s=>s.id===id)){
     o.impact=(o.impact||0)+dt
     o.mark.visible=false
     o.orb.material=burst
     o.orb.position.copy(o.mark.position)
     o.orb.scale.setScalar(1+o.impact*13)
     if(tracking===id&&o.impact<.38&&g.hero.galleryY===114){
       const p=o.orb.position,cam=view.camera
       cam.position.set(p.x,p.y+12,p.z+15)
       cam.lookAt(p);cam.updateMatrixWorld()
       focus={x:p.x,z:p.z,y:p.y}
     }
     if(o.impact>=.38){
       view.scene.remove(o.orb,o.mark);objects.delete(id);seen.delete(id)
     }
   }
   if(!focus&&tracking!==null)leave()
   return focus
 }
}
