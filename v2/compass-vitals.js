import {controlArt} from './painted-items.js'

// Reuse the live meters and action handlers. Their ordinary text remains
// available to screen readers and to the handset controls.
export function mountCompassVitals(execute){
  const map=document.getElementById('miniMap'),root=document.documentElement
  const level=document.getElementById('combatLvl')
  level.title='Combat level · Open skills (K)'
  level.setAttribute('role','button');level.tabIndex=0
  level.onclick=()=>execute('skills')
  level.onkeydown=e=>{
    if(e.key==='Enter'||e.key===' '){e.preventDefault();level.click()}
  }
  const mana=document.querySelector('#vitals .mana')
  const art=document.createElement('span')
  art.innerHTML=controlArt('mana')
  mana.lastElementChild.before(art)
  document.querySelector('#prayer-orb svg').outerHTML=controlArt('prayer')
  // The field frame sizes and insets the compass independently of the pack.
  // Measure only on layout changes, never in a combat or minimap update.
  function place(){
    if(root.classList.contains('touch-play'))return
    const r=map.getBoundingClientRect()
    if(!r.width)return
    const compact=r.width<144
    const x=innerWidth-r.right
    for(const [k,n] of Object.entries({
      top:r.top,edge:x,size:r.width,orb:compact?36:Math.floor((r.width-9)/4),
      side:compact?91:70
    }))root.style.setProperty('--cv-'+k,n+'px')
    root.classList.toggle('cv-compact',compact)
    root.classList.add('cv-ready')
  }
  new ResizeObserver(place).observe(map)
  window.addEventListener('resize',place)
  place()
}

export function compassMeter(m,value,max){
  if(m.classList.contains('experience'))return
  m.style.setProperty('--power',Math.min(100,Math.max(0,value/Math.max(1,max)*100))+'%')
  m.lastElementChild.dataset.reading=value
  m.title=(m.classList.contains('life')?'Health ':'Mana ')+value+' / '+max
}
