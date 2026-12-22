import {Vector3,Quaternion,CatmullRomCurve3} from 'three'
export function cinematic(view,game){
  const canvas=view.renderer.domElement,cam=view.camera
  const allowed=()=>typeof game.ownerMobility==='boolean'&&!game.ownerReview?.active
  const overlay=document.createElement('div')
  overlay.style.cssText='position:fixed;inset:0;z-index:2147483646;cursor:grab;touch-action:none'
  overlay.innerHTML=`<style>body.flying> :not(#world):not(#flight),body.flying #world>:not(canvas){display:none!important}
  #flight aside{position:absolute;bottom:4%;left:50%;transform:translateX(-50%);background:#0a1426ed;color:#ffdf99;border:1px solid #ca9849;border-radius:12px;padding:12px;text-align:center;font:14px system-ui;width:max-content;max-width:94vw}
  #flight button,#flight select{font:600 14px system-ui;background:#243552;color:white;border:1px solid #be9856;border-radius:6px;padding:7px;margin:4px;cursor:pointer}</style>
  <aside>WASD fly · Q/E down/up · Drag to look · Wheel zoom · Shift boost · H hide<br>
  <select aria-label="Flight speed">${[2,6,15,35,80].map(s=>'<option value="'+s+'">'+s+' u/s</option>').join('')}</select>
  <button>Record (R)</button><button>Return (F8)</button><span></span><br>
  <button>+ Point (P)</button><button>Undo</button><button>Preview</button><button>Record route</button><button>Stop flight</button>
  <div>Choose speed before adding each destination</div><output></output></aside>`
  overlay.id='flight'
  const bar=overlay.querySelector('aside'),speed=bar.querySelector('select'),[record,exit]=bar.querySelectorAll('button'),status=bar.querySelector('span')
  speed.value='15'
  const keys=new Set(),velocity=new Vector3(),step=new Vector3()
  let saved,drag,rec,start
  const [add,undo,preview,film,stop]=Array.from(bar.querySelectorAll('button')).slice(2)
  const info=bar.querySelector('output'),points=[]
  let flight
  function summary(){
    info.textContent=points.length+' points · '+points.slice(1).map(p=>p.speed+' u/s').join(' → ')
    preview.disabled=film.disabled=points.length<2||!!flight
    add.disabled=!!flight;undo.disabled=!points.length||!!flight;stop.disabled=!flight
  }
  add.onclick=()=>{
    if(flight)return
    points.push({pos:cam.position.clone(),q:cam.quaternion.clone(),zoom:cam.fov,speed:+speed.value})
    summary()
  }
  undo.onclick=()=>{points.pop();summary()}
  function pose(i,t){
    const a=points[i],b=points[i+1]
    const curve=flight.curve
    if(curve)curve.getPoint((i+t)/(points.length-1),cam.position)
    else cam.position.lerpVectors(a.pos,b.pos,t)
    cam.quaternion.slerpQuaternions(a.q,b.q,t)
    cam.fov=a.zoom+(b.zoom-a.zoom)*t;cam.updateProjectionMatrix()
  }
  function endFlight(){
    const auto=flight?.auto
    flight=null;summary()
    if(auto&&rec?.state==='recording')rec.stop()
  }
  function play(auto){
    if(points.length<2||flight||auto&&rec)return
    const curve=points.length>2?new CatmullRomCurve3(points.map(p=>p.pos)):null
    const legs=points.slice(1).map((b,i)=>{
      const a=points[i],dist=[0]
      let last=a.pos
      for(let k=1;k<=64;k++){
        const next=curve?curve.getPoint((i+k/64)/(points.length-1)):a.pos.clone().lerp(b.pos,k/64)
        dist.push(dist[k-1]+last.distanceTo(next));last=next
      }
      return {dist,duration:Math.max(.25,dist[64]/b.speed,dist[64]<.01?1:0)}
    })
    flight={auto,curve,legs,i:0,time:0}
    velocity.set(0,0,0);keys.clear();pose(0,0);summary()
    if(auto){capture();if(!rec)endFlight()}
  }
  preview.onclick=()=>play(false);film.onclick=()=>play(true);stop.onclick=endFlight
  summary()
  function toggle(){
    if(saved){
      endFlight()
      if(rec?.state==='recording')rec.stop()
      cam.position.copy(saved.position);cam.rotation.copy(saved.rotation);cam.fov=saved.fov;cam.updateProjectionMatrix()
      saved=null;drag=null;keys.clear();overlay.remove();document.body.classList.remove('flying')
    }else if(allowed()){
      window.dispatchEvent(new Event('blur'))
      saved={position:cam.position.clone(),rotation:cam.rotation.clone(),fov:cam.fov}
      cam.rotation.reorder('YXZ');velocity.set(0,0,0)
      bar.hidden=false;document.body.append(overlay);document.body.classList.add('flying')
    }
  }
  function capture(){
    if(flight?.auto&&rec){endFlight();return}
    if(rec){if(rec.state==='recording')rec.stop();return}
    let stream
    try{
      stream=canvas.captureStream(30)
      const chunks=[]
      const type=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(t=>MediaRecorder.isTypeSupported(t))
      if(!type)throw Error('WebM unavailable')
      rec=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:12000000})
      rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
      rec.onstop=()=>{
        stream.getTracks().forEach(t=>t.stop())
        const a=document.createElement('a')
        a.href=URL.createObjectURL(new Blob(chunks,{type:'video/webm'}))
        a.download='Mountain-Escape-'+Date.now()+'.webm'
        if(chunks.length)a.click()
        setTimeout(()=>URL.revokeObjectURL(a.href),60000)
        rec=null;record.textContent='Record (R)';status.textContent=chunks.length?'Download requested':'No frames captured'
      }
      rec.start(1000);start=performance.now();record.textContent='● Stop (R)'
    }catch(err){stream?.getTracks().forEach(t=>t.stop());rec=null;status.textContent=err.message}
  }
  record.onclick=capture;exit.onclick=toggle
  overlay.onpointerdown=e=>{if(e.target===overlay){drag=e.pointerId;overlay.setPointerCapture(drag)}}
  overlay.onlostpointercapture=()=>drag=null
  overlay.onpointermove=e=>{
    if(flight||drag!==e.pointerId)return
    cam.rotation.y-=e.movementX*.003
    cam.rotation.x=Math.max(-1.56,Math.min(1.56,cam.rotation.x-e.movementY*.003))
  }
  overlay.onwheel=e=>{if(flight)return;e.preventDefault();cam.fov=Math.max(15,Math.min(90,cam.fov+Math.sign(e.deltaY)*3));cam.updateProjectionMatrix()}
  addEventListener('blur',()=>{keys.clear();velocity.set(0,0,0)})
  addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return
    if(!saved&&(e.code!=='F8'||!allowed()))return
    e.preventDefault();e.stopImmediatePropagation()
    if(e.repeat)return
    if(e.code==='F8'||e.code==='Escape')toggle()
    else if(e.code==='KeyP')add.onclick()
    else if(e.code==='KeyR')capture()
    else if(e.code==='KeyH')bar.hidden=!bar.hidden
    else keys.add(e.code)
  },true)
  addEventListener('keyup',e=>keys.delete(e.code),true)
  return dt=>{
    if(!saved)return false
    if(!allowed()){toggle();return false}
    if(flight){
      const f=flight,leg=f.legs[f.i]
      if(!leg){endFlight();return true}
      f.time+=dt
      const fraction=Math.min(1,f.time/leg.duration),d=leg.dist,target=fraction*d[64]
      let k=1
      while(k<64&&d[k]<target)k++
      const t=d[64]<.001?fraction:(k-1+(target-d[k-1])/(d[k]-d[k-1]||1))/64
      pose(f.i,fraction===1?1:t)
      info.textContent='Flying '+(f.i+1)+' → '+(f.i+2)+' · '+points[f.i+1].speed+' u/s'
      if(fraction===1){f.i++;f.time-=leg.duration}
      if(rec)status.textContent=Math.floor((performance.now()-start)/1000)+' s'
      return true
    }
    const held=k=>+keys.has('Key'+k)
    step.set(held('D')-held('A'),0,held('S')-held('W')).applyQuaternion(cam.quaternion)
    step.y+=held('E')-held('Q')
    step.normalize().multiplyScalar(+speed.value*(keys.has('ShiftLeft')||keys.has('ShiftRight')?3:1))
    velocity.lerp(step,1-Math.exp(-9*dt));cam.position.addScaledVector(velocity,dt)
    if(rec)status.textContent=Math.floor((performance.now()-start)/1000)+' s'
    return true
  }
}
