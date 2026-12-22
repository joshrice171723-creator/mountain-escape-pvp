import './phone-controls.css'

// Desktop testing uses the explicit touch preview, including on touchscreen PCs.
export const touchPreview=location.hash==='#touch-preview'
export const mobileDevice=!!(navigator.userAgentData?.mobile ||
 /Android|iPhone|iPad|iPod|Mobile|Tablet|Silk\//i.test(navigator.userAgent) ||
 (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1))
export const phoneQuery=mobileDevice||touchPreview?'all':'not all'
export const compactHUD=matchMedia(phoneQuery)
const root=document.documentElement
root.classList.toggle('mobile-device',mobileDevice)
function applyMode(){root.classList.toggle('touch-play',compactHUD.matches)}
compactHUD.addEventListener('change',applyMode)
applyMode()

export function mountStick(){
 const pad=document.createElement('div')
 pad.id='walkStick'
 pad.setAttribute('aria-label','Drag to move')
 pad.innerHTML='<span></span>'
 document.querySelector('#hud').append(pad)
 const stick={x:0,z:0,reset}
 let id=null
 function reset(){
   const old=id
   id=null
   if(old!==null&&pad.hasPointerCapture(old))pad.releasePointerCapture(old)
   stick.x=stick.z=0
   pad.firstChild.style.transform=''
   pad.classList.remove('held')
 }
 function move(e){
   if(e.pointerId!==id)return
   const r=pad.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,z=e.clientY-r.top-r.height/2
   const d=Math.hypot(x,z),f=Math.min(1,r.width*.32/(d||1))
   pad.firstChild.style.transform='translate('+x*f+'px,'+z*f+'px)'
   stick.x=d<8?0:x/d
   stick.z=d<8?0:z/d
 }
 pad.onpointerdown=e=>{
   if(id!==null||e.button!==0||!compactHUD.matches)return
   e.preventDefault()
   id=e.pointerId
   pad.setPointerCapture(id)
   pad.classList.add('held')
   move(e)
 }
 pad.onpointermove=move
 pad.onpointercancel=pad.onpointerup=pad.onlostpointercapture=e=>{if(e.pointerId===id)reset()}
 for(const event of ['blur','resize','pagehide','orientationchange'])addEventListener(event,reset)
 document.addEventListener('visibilitychange',reset)
 compactHUD.addEventListener('change',reset)
 pad.addEventListener('stickreset',reset)
 return stick
}
