const storageKey='mountain-escape-map-layers-v1'
const layers=[
  ['places','Places','Towns, regions, passes and peaks'],
  ['mines','Mines','Entrances to the shared mines'],
  ['dungeons','Dungeons','Private dungeon portals'],
  ['services','Services','Bank, shops, Grand Exchange and Duel Arena'],
  ['resources','Resources','Ore, fishing spots, forges and Agility courses'],
  ['targets','Targets','Bosses and players. Zoom in for creatures and loot.'],
  ['danger','PvP grid','Wilderness depth and multi-combat areas']
]
function preferences(){
  let saved
  try{saved=JSON.parse(localStorage.getItem(storageKey))}catch{}
  return Object.fromEntries(layers.map(([key],i)=>[key,typeof saved?.[key]==='boolean'?saved[key]:i<3]))
}
function button(parent,label,title,cls){
  const el=document.createElement('button')
  el.type='button';el.textContent=label;el.title=el.ariaLabel=title
  el.className=cls;parent.append(el)
  return el
}

// Controls belong to one open chart. Only the layer choices outlive it.
export function mapControls(canvas,state,{project,draw,hero,sites,tools}){
  const surface=!!sites,limit=surface?16:4
  const bar=tools.querySelector('.fp-map-tip')
  const minus=button(bar,'−','Zoom map out','mapZoom zoomOut')
  const plus=button(bar,'+','Zoom map in','mapZoom zoomIn')
  const me=button(bar,'Me','Center on my position','map-center')
  const reset=button(bar,'Reset','Show the entire map','map-reset')
  const clamp=v=>Math.min(limit,Math.max(1,v))
  let pending=0,find
  function paint(){
    pending=0
    if(!canvas.isConnected)return
    minus.disabled=state.zoom<=1
    plus.disabled=state.zoom>=limit
    draw()
  }
  function request(){
    if(!pending)pending=requestAnimationFrame(paint)
  }
  function deselect(){
    state.selected=null
    if(find)find.value=''
  }
  function focus(point){
    state.center=point?{x:point.x,z:point.z}:null
    state.zoom=point?Math.max(state.zoom,surface?5:2):1
    request()
  }
  me.onclick=()=>{deselect();focus(hero())}
  reset.onclick=()=>{deselect();focus(null)}

  if(surface){
    state.layers=preferences()
    const buttons=new Map(),filters=document.createElement('div')
    filters.className='map-layers'
    filters.setAttribute('role','group');filters.ariaLabel='Map layers'
    function update(key,on){
      state.layers[key]=on
      buttons.get(key).setAttribute('aria-pressed',String(on))
      if(!on&&state.selected?.layer===key)deselect()
      tools.querySelector('.fp-map-coordinates').hidden=!state.layers.danger
      try{localStorage.setItem(storageKey,JSON.stringify(state.layers))}catch{}
      paint()
    }
    find=document.createElement('select')
    find.ariaLabel='Find a place on the map'
    find.add(new Option('Find a place…',''))
    for(const [key,label,title] of layers){
      const el=button(filters,label,title,'layer-'+key)
      el.ariaLabel=label;el.setAttribute('aria-pressed',String(state.layers[key]))
      el.onclick=()=>update(key,!state.layers[key])
      buttons.set(key,el)
      const points=sites.filter(p=>p.layer===key).sort((a,b)=>a.name.localeCompare(b.name))
      if(!points.length)continue
      const group=document.createElement('optgroup')
      group.label=label
      for(const item of points)group.append(new Option(item.name,String(sites.indexOf(item))))
      find.append(group)
    }
    find.onchange=()=>{
      find.blur()
      if(!find.value){deselect();request();return}
      const site=sites[Number(find.value)]
      state.selected=site
      focus(site)
      if(!state.layers[site.layer])update(site.layer,true)
    }
    tools.prepend(find)
    bar.after(filters)
    tools.querySelector('.fp-map-coordinates').hidden=!state.layers.danger
  }

  // Anchor an arbitrary world point to the new pointer centroid. The same
  // transform handles wheel, button, single-finger pan and two-finger pinch.
  function move(factor,from,to){
    const f=project(),next=clamp(state.zoom*factor),s=f.s*next/state.zoom
    state.center={x:f.x+from.x/f.s-to.x/s,z:f.z+from.y/f.s-to.y/s}
    state.zoom=next
    request()
  }
  const middle={x:0,y:0}
  minus.disabled=true
  minus.onclick=()=>move(.8,middle,middle)
  plus.onclick=()=>move(1.25,middle,middle)
  function point(e){
    const r=canvas.getBoundingClientRect(),w=project().w
    return {x:((e.clientX-r.left)/r.width-.5)*w,y:((e.clientY-r.top)/r.height-.5)*w}
  }
  canvas.addEventListener('wheel',e=>{
    if(!e.deltaY||e.ctrlKey)return
    e.preventDefault();e.stopPropagation()
    const p=point(e)
    move(Math.sign(e.deltaY)<0?1.25:.8,p,p)
  },{passive:false})

  const touches=new Map()
  let started,dragged=false
  function pose(){
    const [a,b]=touches.values()
    if(!b)return a
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
  }
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0)return
    if(!touches.size){started=[e.clientX,e.clientY];dragged=false}
    else dragged=true
    touches.set(e.pointerId,point(e))
    canvas.setPointerCapture(e.pointerId)
  })
  canvas.addEventListener('pointermove',e=>{
    if(!touches.has(e.pointerId))return
    if(!dragged&&Math.hypot(e.clientX-started[0],e.clientY-started[1])<5)return
    dragged=true
    canvas.classList.add('map-dragging')
    const before=pose()
    touches.set(e.pointerId,point(e))
    const after=pose()
    move(after.d?after.d/before.d:1,before,after)
  })
  function release(e){
    if(!touches.delete(e.pointerId))return
    if(e.type!=='pointerup'||Math.hypot(e.clientX-started[0],e.clientY-started[1])>=5)dragged=true
    if(!touches.size)canvas.classList.remove('map-dragging')
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,release)
  // A pointer capture can produce a click even after ending off the canvas.
  // Block it before the walk, orb or private teleport handler on the panel.
  canvas.addEventListener('click',e=>{
    if(dragged||touches.size){e.preventDefault();e.stopImmediatePropagation()}
  },true)
}

