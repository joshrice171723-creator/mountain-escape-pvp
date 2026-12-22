import {bandCap} from './depth-levels.js'
import {dungeonTiers} from './dungeon-tiers.js'
import {mapControls} from './map-controls.js'
import {compass,chartMargins,chartNotes,tree,lake} from './map-paint.js'
import {shaftOres} from './shaft-ores.js'
import {floors} from './mine-floor.js'
import {mineZones} from './mine-cards.js'
import {isMineX,mineBanks,CABLE,mineComponent,MINE_GATES} from './mines.js'
import {trainingAt,trainingInfo,drawTraining} from './training-map.js'
import {ICE_GATE_HALF,ICE_GATES,ICE_WALL_Z,ICE_CORRIDOR} from './ice-gates.js'
import {PRISON_CENTER} from './prison-site.js'
import {OLD_NORTH,ICE_MID,ICE_END,FIRE_MID,NORTH_Z} from './north-land.js'
import {northFootprints} from './north-sites.js'
import {castle} from './castle-site.js'
import {HABITATS,huntingArea} from './habitats.js'
import {SHOP_SITES,INN} from './shop-sites.js'
import {willows} from './willow-sites.js'
const colors={fire:[143,69,43],town:[141,154,75],scrub:[198,144,71],clay:[181,91,55],pine:[75,119,78],moor:[121,94,117],frost:[128,164,177]}
const parchment=[215,179,122]

// A1 starts at the northwest corner. Clip the east and south edges to the survey.
const volcanicRock=[121,68,58],northernIce=[165,197,200]
const gridSize=100,gridViews=new WeakMap()
function gridCell(x,z){
  if(Math.abs(x)>WILD_HALF||z< -WILD_DEPTH||z>0)return null
  const east=x+WILD_HALF,south=z+WILD_DEPTH
  const col=Math.min(Math.ceil(2*WILD_HALF/gridSize)-1,Math.floor(east/gridSize))
  const row=Math.min(Math.ceil(WILD_DEPTH/gridSize)-1,Math.floor(south/gridSize))
  return {col,row,id:String.fromCharCode(65+col)+(row+1),east:Math.floor(east-col*gridSize),south:Math.floor(south-row*gridSize)}
}
function drawGrid(c,f,canvas,hero){
  const {X,Y,w}=f,ui=gridViews.get(canvas)
  const player=gridCell(hero.x,hero.z)
  const point=ui?.pointer&&travelPoint(canvas,...ui.pointer)
  const hover=point&&gridCell(point.x,point.z)
  if(ui){
    const cell=hover||player
    const text=cell?(hover?'Cursor ':'You ')+cell.id+' · '+cell.east+' east, '+cell.south+' south'+(hover&&player?'   |   You '+player.id:''):'Hover over the Wilderness'
    if(ui.readout.textContent!==text)ui.readout.textContent=text
  }
  c.save()
  const west=X(-WILD_HALF),east=X(WILD_HALF),north=Y(-WILD_DEPTH),south=Y(0)
  if(hover){
    const x=-WILD_HALF+hover.col*gridSize,z=-WILD_DEPTH+hover.row*gridSize
    c.fillStyle='#ffdf8536'
    c.fillRect(X(x),Y(z),Math.min(east,X(x+gridSize))-X(x),Math.min(south,Y(z+gridSize))-Y(z))
  }
  c.setLineDash([]);c.beginPath()
  for(let x=-WILD_HALF+gridSize;x<WILD_HALF;x+=gridSize){c.moveTo(X(x),north);c.lineTo(X(x),south)}
  for(let z=-WILD_DEPTH+gridSize;z<0;z+=gridSize){c.moveTo(west,Y(z));c.lineTo(east,Y(z))}
  c.lineWidth=2.8;c.strokeStyle='#321d14a6';c.stroke()
  c.lineWidth=1.15;c.strokeStyle='#fff1cb88';c.stroke()
  c.restore()
}
function gridHeaders(c,{X,Y,w},canvas){
  const pointer=gridViews.get(canvas)?.pointer
  const p=pointer&&travelPoint(canvas,...pointer),cell=p&&gridCell(p.x,p.z)
  c.save();c.textAlign='center';c.textBaseline='middle';c.font='bold 16px Georgia,serif'
  function tag(text,x,y,lit){
    c.fillStyle=lit?'#ffe098':'#3a2115f2';c.beginPath();c.roundRect(x-13,y-10,26,20,4);c.fill()
    c.fillStyle=lit?'#151925':'#ffe8b0';c.fillText(text,x,y)
  }
  const top=Math.max(11,Y(-WILD_DEPTH)-10),right=Math.min(w-15,X(WILD_HALF)+15)
  for(let i=0;i*gridSize<2*WILD_HALF;i++){
    const x=-WILD_HALF+gridSize*i,l=Math.max(0,X(x)),r=Math.min(w,X(Math.min(WILD_HALF,x+gridSize)))
    if(r-l>=21&&top<w-10)tag(String.fromCharCode(65+i),(l+r)/2,top,cell?.col===i)
  }
  for(let i=0;i*gridSize<WILD_DEPTH;i++){
    const z=-WILD_DEPTH+gridSize*i,t=Math.max(0,Y(z)),b=Math.min(w,Y(Math.min(0,z+gridSize)))
    if(b-t>=9&&right>13)tag(String(i+1),right,Math.max(12,Math.min(w-11,(t+b)/2)),cell?.row===i)
  }
  c.restore()
}

function areaGuide(canvas,game){
  const body=canvas.parentElement
  const strip=document.createElement('div'),readout=document.createElement('span')
  strip.className='fp-map-coordinates'
  strip.append(readout)
  body.querySelector('.map-tools').append(strip)
  const grid={readout}
  gridViews.set(canvas,grid)
  const card=document.createElement('div')
  card.className='fp-map-card'
  card.hidden=true
  body.append(card)
  function inspect(e){
    grid.pointer=[e.clientX,e.clientY]
    const r=canvas.getBoundingClientRect(),f=displayedFrames.get(canvas)??frame(game,true,canvas)
    // Sample the underlying terrain without snapping to travel destinations.
    const dx=(e.clientX-r.left)/r.width-.5,dy=(e.clientY-r.top)/r.height-.5
    const x=f.x+dx*f.w/f.s,z=f.z+dy*f.w/f.s
    const layers=charts.get(canvas).layers
    const spot=layers.resources&&trainingAt(canvas,(dx+.5)*f.w,(dy+.5)*f.w)
    const gate=surfaceGates.find(g=>layers[g.layer]&&Math.hypot(x-g.x,z-g.z)*f.s<=10)
    if(!spot&&!gate&&!layers.danger){card.hidden=true;return}
    if(!spot&&!gate&&(z>=0||z< -WILD_DEPTH||Math.abs(x)>WILD_HALF||Math.abs(dy)>.5||Math.abs(dx)>.5)){
      card.hidden=true
      return
    }
    let info
    if(spot)info=trainingInfo(spot)
    else if(gate)info=gate.name+(gate.minCombat?' · Combat '+gate.minCombat+'+':'')+
      (gate.recommended?'\n'+(gate.minCombat?'Team of five · ':'Hunting · ')+gate.recommended:'')
    else {
    const {name,forms,side}=huntingArea(x,z),max=bandCap(z),min=max-9
    const {element}=HABITATS[region(x,z)]
    const fort=game.party?.territories?.find(t=>t.duration>0&&Math.hypot(t.x-x,t.z-z)<=Math.max(t.radius,7/f.s))
    info=fort?fort.name+' · '+(fort.owner||'Unclaimed')+'\n'+
      (fort.contested?'Contested · Paused':fort.challenger?fort.challenger+' · '+fort.progress+'%':'Hold for '+fort.duration+' s')+
      (fort.guards?' · Guards '+fort.guardsAlive+'/'+fort.guards:''):name+' · '+side+' · Mobs '+min+'–'+max+' · '+element+'\n'+forms.map(s=>s[0].toUpperCase()+s.slice(1)).join(' · ')
    }
    const w=canvas.offsetWidth,width=Math.min(300,w-8)
    const left=canvas.offsetLeft+(w-width)/2,below=dy<=0
    const top=canvas.offsetTop+(below?canvas.offsetHeight-4:4)
    if(card.textContent!==info)card.textContent=info
    if(card.hidden)card.hidden=false
    card.style.width=width+'px'
    card.style.left=left+'px'
    card.style.top=top+'px'
    card.style.transform=below?'translateY(-100%)':'none'
  }
  let pending,hoverFrame
  grid.leave=leave
  function queueInspect(e){
    if(e.buttons||e.pointerType==='touch')return leave()
    pending=e
    if(!hoverFrame)hoverFrame=requestAnimationFrame(()=>{
      hoverFrame=0
      if(canvas.isConnected)inspect(pending)
      pending=null
    })
  }
  function leave(){
    if(hoverFrame)cancelAnimationFrame(hoverFrame)
    hoverFrame=0
    pending=grid.pointer=null
    card.hidden=true
  }
  canvas.addEventListener('pointermove',queueInspect)
  canvas.addEventListener('pointerdown',leave)
  canvas.addEventListener('wheel',leave)
  canvas.addEventListener('pointerleave',leave)
  canvas.addEventListener('pointercancel',leave)
}
import {SUMMIT} from './summit-site.js'
import {passes,highPasses} from './passes.js'
import districts from './district-data.json' with {type:'json'}
import pilot from './pilot-data.json' with {type:'json'}
import {mountainRoutes} from './pilot-ground.js'
import {cloudCrossings,inCloud} from './district-cloud.js'
import {surveyHeight as gradeHeight,pilotGround} from './pilot-ground.js'
const surveyHeight=(x,z)=>inCloud(x,z)?pilotGround(x,z):gradeHeight(x,z)
import {depthStep,pvpLevel} from './pvp-zones.js'
import {multiAreas} from './combat-areas.js'
import {RIFTS} from './geography.js'
import {trunks} from './trunks.js'
import {WAYPOINTS} from './waypoints.js'
import {COURTS,COURT_X,COURT_Z,OBSTACLES,courtAt} from './duel-venue.js'
import {GATES,instanceAt} from './instances.js'
import {graveView} from './underground-awards.js'
import {DUNGEONS,dungeonAt,dungeonFloor} from './dungeons.js'
import {vaultRooms} from './ashen-hall/layout.js'
import {riverScale,northRoad,bridgeBoards} from './geography.js'
import {westPass,walkable,instanceCenter,WILD_HALF,WILD_DEPTH,riverX,COURSE,PONDS,BRIDGES,LANDMARKS,region,clampPoint} from './navigation.js'
const span=Math.max(2*(WILD_HALF+15),WILD_DEPTH+448),mid=(426-WILD_DEPTH)/2,px=1.25,size=span*px
const surveyed=[...districts.districts,pilot.districts.find(d=>d?.district==='Widow Glen')]
const northEdge=Math.min(...surveyed.map(d=>d.bounds_XZ[1]))
const measured=(x,z)=>z<0&&z>=northEdge&&Math.abs(x)<=WILD_HALF
const crossings=surveyed.flatMap(d=>d.survey.construction.water.crossings)
const peaks=surveyed.flatMap(d=>d.survey.climbs)
let terrain

// Cache surveyed paths and footprints in the same world projection as the town.
// Clip at the outer seams so adjoining districts keep their original artwork.
function drawSurvey(c,X,Y,rect){
  c.save()
  c.beginPath();c.rect(X(-WILD_HALF),Y(northEdge),2*WILD_HALF*px,-northEdge*px);c.clip()
  c.lineJoin='round';c.lineCap='round'
  function trail(points,width,color){
    path(points,width+.85,'#5f3a25ae')
    path(points,width,color)
    path(points,width*.32,'#ffe9ac8c')
  }
  function path(points,width,color){
    c.beginPath()
    for(const [x,z] of points)c.lineTo(X(x),Y(z))
    c.strokeStyle=color;c.lineWidth=width*px;c.stroke()
  }
  // Etched shoulders, aligned to measured summits and under the trail ink.
  for(const {peak:{x,z}} of peaks){
    c.save();c.translate(X(x),Y(z));c.scale(px,px)
    c.lineWidth=.95;c.strokeStyle='#442b198e';c.fillStyle='#6142315c'
    c.beginPath();c.moveTo(-13,11);c.lineTo(-6,4);c.lineTo(-5,5);c.lineTo(0,-2)
    c.lineTo(4,4);c.lineTo(6,3);c.lineTo(13,12);c.stroke();c.fill()
    c.fillStyle='#fff4cb92';c.beginPath();c.moveTo(-8,10);c.lineTo(0,-2)
    c.lineTo(5,6);c.lineTo(1,3);c.lineTo(-1,6);c.lineTo(-1,3);c.fill()
    c.restore()
  }
  for(const {survey} of surveyed){
    for(const {x,z,radius,biome} of survey.planting){
      const r=radius*px*.53
      tree(c,X(x),Y(z),r,biome==='pine'?'#99b765':biome==='frost'?'#e3f0de':'#e3b768')
    }
  }
  for(const {x,z,radius} of willows){
    disc(c,X(x),Y(z),radius*px*.55,'#254237')
    disc(c,X(x-.3),Y(z-.4),radius*px*.41,'#92ac58')
  }
  for(const {survey,routes} of surveyed){
    for(const r of routes)if(r.name!=='Crownspan')trail(r.points_XZ,r.width,'#dbb574')
    for(const r of survey.construction.paths??[])if(r.points_XZY)trail(r.points_XZY,r.width,'#dcaf6e')
    for(const t of survey.ground_shortcuts)trail(t.ordinary_XZY,t.ordinary_width_u,'#dbb574')
    for(const climb of survey.climbs)for(const trail of climb.trails){
      path(trail.waypoints_XZ_trailY_groundY,trail.width,'#f9d99b')
    }
    for(const r of survey.construction.crownspan?.routes||[]){
      if(r.name!=='Crownspan')path(r.points_XZY,r.width,'#c5a474')
    }
  }
  for(const {from:[x,z],to:[u,v],level} of [...cloudCrossings,...mountainRoutes]){
    path([[x,z],[u,v]],1.45,'#48ff96')
    c.save()
    c.translate(X(x),Y(z));c.rotate(Math.atan2(v-z,u-x))
    c.fillStyle='#59ff93';c.strokeStyle='#122d24';c.lineWidth=1.6
    c.beginPath();c.moveTo(8,0);c.lineTo(-5,-6);c.lineTo(-3,0);c.lineTo(-5,6);c.closePath();c.fill();c.stroke()
    c.restore()
  }
  // Repaint the channel over trail approaches. Only the scheduled decks and ford span it.
  for(let j=Math.ceil(Y(northEdge));j<Y(0);j++){
    const z=(j-size/2)/px+mid, x=riverX(z),r=riverScale(z)*.9
    const left=X(x-r),width=2*r*px
    const water=c.createLinearGradient(left,0,left+width,0)
    water.addColorStop(0,'#a4e4d3');water.addColorStop(.16,'#4ba9af')
    water.addColorStop(.49,'#1f708b');water.addColorStop(.74,'#185978')
    water.addColorStop(1,'#7ac7b6')
    c.fillStyle=water;c.fillRect(left,j,width,1)
    if(j%7===0){c.fillStyle='#b0ecf491';c.fillRect(left+width*.25,j,width*.26,.6)}
  }
  for(const {survey} of surveyed){
    const {water,structures,crownspan}=survey.construction
    for(const {x,z,width_X:w,depth_Z:d,clip_min_Z:cut} of water.ponds){
      c.save()
      if(cut!=null){c.beginPath();c.rect(0,Y(cut),size,size);c.clip()}
      lake(c,X(x),Y(z),w*px/2,d*px/2)
      c.restore()
    }
    for(const t of survey.ground_shortcuts){
      if(t.barrier_XZ.length)path(t.barrier_XZ,.86,'#543820')
      path(t.travel_XZY,t.clear_width_u,'#b88046')
    }
    for(const r of crownspan?.routes||[])if(r.name==='Crownspan'){
      path(r.points_XZY,r.width+.9,'#38271c');path(r.points_XZY,r.width,'#ffe0a1')
    }
    for(const {bounds_XZ:[a,b,u,v],kind,opening_XZ,exit_XZ,clear_width:width} of structures){
      const x=(a+u)/2,z=(b+v)/2,w=u-a,d=v-b
      rect(x,z,w,d,'#513729')
      rect(x,z,w-1.6,d-1.6,kind==='yard'?'#aa8f60':kind==='tower'?'#ddae70':'#bfb092')
      if(kind==='solid')continue
      for(const opening of [opening_XZ,exit_XZ])if(opening){
        const [gx,gz]=opening,side=gx===a||gx===u
        rect(gx,gz,side?2:width,side?width:2,'#efca89')
      }
    }
  }
  for(const {points_XZY:pts,width,crossing_type:type} of crossings){
    path(pts,width+.65,'#412d22')
    path(pts,width,type==='Ford'?'#82d8da':type==='Stone'?'#d8cbb5':'#efb86e')
    if(type==='Ford'){
      c.setLineDash([px,px]);path(pts,.76,'#f2f4c7');c.setLineDash([])
    }
  }
  c.restore()
}

function surveyBlips(c,X,Y,s,full,focus){
  for(const {x,z,name,crossing_type:type} of crossings){
    const u=X(x),v=Y(z)
    if(full&&s<1.5){
      disc(c,u,v,2.7,'#241d18')
      disc(c,u,v,1.8,type==='Ford'?'#82e9ff':'#ffd585')
    }
    if(full&&s>2.5)label(c,name+' · '+type,u,v-9,11)
  }
  if(!full)return
  for(const {name,peak:{x,z}} of peaks){
    const u=X(x),v=Y(z)
    c.beginPath();c.moveTo(u-4,v+3);c.lineTo(u,v-4);c.lineTo(u+4,v+3);c.closePath()
    c.fillStyle='#ffe3b1';c.fill();c.lineWidth=1;c.strokeStyle='#4a3126';c.stroke()
    if(s>2&&name!==focus)label(c,name,u,v-7,12)
  }
  for(const d of surveyed){
    const [x,z]=d.features[0].center_XZ
    if(s<1.5)disc(c,X(x),Y(z),3,'#ffce7b')
    if(s>2&&d.site!==focus)label(c,d.site,X(x),Y(z)+16,13)
    if(s>3.4)for(const t of d.survey.ground_shortcuts){
      const [a,b]=t.shortcut_XZY
      const [u,v]=t.travel_XZY.length===3?t.travel_XZY[1]:[(a[0]+b[0])/2,(a[1]+b[1])/2]
      label(c,t.name+' · '+t.level,X(u),Y(v)-12,11)
    }
  }
}
function paintLand(){
  const tile=document.createElement('canvas')
  tile.width=tile.height=size
  const c=tile.getContext('2d')
  let seed=83
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const X=x=>size/2+x*px,Y=z=>size/2+(z-mid)*px
  const rect=(x,z,w,d,col)=>{c.fillStyle=col;c.fillRect(X(x)-px*w/2,Y(z)-px*d/2,px*w,px*d)}

  const img=c.createImageData(size,size)
  for(let j=0;j<size;j++){
    const z=(j-size/2)/px+mid,road=northRoad(z),rx=riverX(z),flow=riverScale(z)
    const fringe=1.8*Math.sin(j*.11)+2*Math.sin(j*.041)
    const south=z>=0,west=south?(z>72?-230:-73):-WILD_HALF,east=south?(z>72?230:108):WILD_HALF
    for(let i=0;i<size;i++){
      const x=(i-size/2)/px,d=Math.abs(x-rx)/flow
      // Broad washes under fine, broken strokes. Retain the seeded locations
      // of ripples and actual slope shading from the measured terrain.
      const fleck=(rnd()-.5)*10,roadWidth=1+rnd()*.38
      const grain=Math.sin(i*.12+j*.09)+Math.cos(i*.073-j*.14)+Math.sin(i*.28+j*.21)
      const paper=x<west||x>east||z< -WILD_DEPTH||z>426
      let rgb=parchment,shade=grain*1.6+fleck
      if(paper){
        const edge=Math.max(0,1-Math.min(i,j,size-i,size-j)/90)
        const seam=Math.min(Math.abs(x-west),Math.abs(x-east))
        shade+=Math.sin(i*.026+j*.018)*6-edge*40+(seam<7+fringe?-17:0)
      }else{
        rgb=z<ICE_END?volcanicRock:z<OLD_NORTH?northernIce:colors[region(x,z)]
        shade+=grain*1.7+Math.sin(i*.042+j*.028)*7+Math.cos(i*.018-j*.029)*6
        if(measured(x,z)){
          const h=surveyHeight(x,z)
          const slope=surveyHeight(Math.max(-WILD_HALF,x-2),Math.max(northEdge,z-2))-h
          shade+=Math.max(-46,Math.min(46,slope*13))+Math.min(27,h*.28)
        }
        if(Math.abs(x-road)<roadWidth&&z>=OLD_NORTH)rgb=[222,183,118]
        if(d<1.12&&z<=16&&z>=COURSE[0][1])rgb=d>.88?[53,76,60]:d>.62?[109,197,182]:[34,101,133]
      }
      const p=4*(i+j*size)
      for(let k=0;k<3;k++)img.data[p+k]=rgb[k]+shade
      img.data[p+3]=255
    }
  }
  c.putImageData(img,0,0)
  for(const [x,z,rx,rz] of PONDS){
    // Preserve the seeded ripple positions of ponds outside the surveyed region.
    if(measured(x,z)){for(let i=0;i<30;i++)rnd();continue}
    lake(c,X(x),Y(z),rx*px,rz*px)
    for(let i=0;i<10;i++)rect(x+(rnd()-.5)*rx,z+(rnd()-.5)*rz,.8+rnd(),.25,'#96f1ff74')
  }
  for(const [x,z,h] of trunks){
    if(measured(x,z))continue
    const r=Math.min(1.2,h*.21),biome=region(x,z)
    const leaf=biome==='frost'?'#cfe9df':biome==='clay'||biome==='scrub'?'#edaa52':'#8cb868'
    tree(c,X(x),Y(z),r*px,leaf)
  }
  for(const z of BRIDGES){
    if(z<0&&z>=northEdge)continue
    const x=riverX(z)
    const n=bridgeBoards(z)
    rect(x,z,(2*n+1)*.27+.25,2.45,'#392318')
    for(let i=-n;i<=n;i++)rect(x+i*.27,z,.23,1.97,i%2?'#c18145':'#edba77')
  }
  drawSurvey(c,X,Y,rect)
  for(const [top,bottom,road] of [[NORTH_Z,ICE_END,'#b28470'],[ICE_END,OLD_NORTH,'#dce5dd']]){
    for(const x of [-210,0,210])rect(x,(top+bottom)/2,4,bottom-top,road)
    rect(0,(top+bottom)/2,2*WILD_HALF,4,road)
  }
  for(const [x,z,r] of northFootprints){
    disc(c,X(x),Y(z),r*px,z<ICE_END?'#35242b':'#477088')
    disc(c,X(x-.5),Y(z-.6),r*px*.6,z<ICE_END?'#c99677':'#ddf7ff')
  }
  for(const side of [-1,1]){
    rect(side*(WILD_HALF+4.2)/2,0,WILD_HALF-4.2,1,'#3c2c1c')
    for(let x=5;x<WILD_HALF;x+=.94)rect(side*x,-.16,.76,.86,'#ccb592')
    rect(side*5,0,1.65,1.65,'#6b4534');rect(side*5,0,1.2,1.2,'#dfbc81')
  }
  const plaza=c.createLinearGradient(X(-28),Y(16),X(112),Y(72))
  plaza.addColorStop(0,'#b09269');plaza.addColorStop(.6,'#c4a376');plaza.addColorStop(1,'#82674a')
  rect(45,44,146,56,plaza)
  rect(127,36,18,72,'#486739')
  rect(68,20,126,4,'#b49e7b')
  rect(105,19,6,18,'#5f4955')
  rect(0,20,52,4,'#d1bd92')
  rect(0,46,4,52,'#d1bd92')
  rect(INN.cx,INN.cz,2*INN.w,2*INN.d,'#503424')
  rect(INN.cx,INN.cz,2*INN.w-.4,2*INN.d-.4,'#894628')
  rect(INN.cx-INN.w*.45,INN.cz,INN.w-.3,2*INN.d-.4,'#bf7443')
  disc(c,X(0),Y(20),3.65*px,'#6b543b')
  lake(c,X(0),Y(20),3.1*px,3.1*px)
  rect(-50.5,15,45,30,'#655242')
  rect(-50.5,15,43.8,28.8,'#b69a73')
  rect(-50.5,15,42.5,27.5,'#917856')
  rect(-32,8,50,4,'#bd985e')
  rect(-50.5,15,4,27.5,'#bd985e')
  rect(-50.5,22,27,3.5,'#bd985e')
  for(const {x,z} of booths){
    rect(x,z,4,3,'#243e3d')
    rect(x,z,3,2,'#63cbb1')
  }
  for(const {cx,cz,w,d,s,c,shopLabel} of SHOP_SITES){
    const tint={Ranged:'#207356',Armor:'#395796',Weapons:'#b7382a',Magic:'#79429e',Supplies:'#df863b'}[shopLabel]
    rect(cx,cz,w*2,d*2,'#392318')
    rect(cx,cz,w*2-.34,d*2-.34,tint)
    rect(cx-w*.44,cz,w-.4,d*2-.4,'#ffe29e4d')
    rect(cx+(s?w:d)*s,cz+(s?w:d)*c,s?.68:1.6,s?1.6:.68,'#f4db94')
  }
  for(const [x,z,,kind] of LANDMARKS){
    if(measured(x,z))continue
    if(kind==='camp'){
      for(const k of [-1,1]){
        rect(x+2*k,z,2.8,2.8,'#482618');rect(x+2*k,z-.3,2.3,2.3,'#da7344')
        rect(x+2*k,z-.3,.37,2.3,'#ffe896')
      }
    }else{
      for(let i=-2;i<=2;i++)rect(x+i*1.4,z-1.2,1.1,1.4,'#d5c5a7')
      for(const k of [-1,1])rect(x+k*2.8,z+.48,1,2.5,'#ac9b87')
      rect(x,z,1.25,1.25,kind==='rift'?'#68fcff':'#392921')
    }
  }
  // The broad meadows are static. Only court highlights and obstacles need
  // the active player's current projection and status.
  const meadow=c.createRadialGradient(X(0),Y(190),18,X(0),Y(210),230*px)
  meadow.addColorStop(0,'#94a662');meadow.addColorStop(.63,'#798347');meadow.addColorStop(1,'#4a582e')
  rect(0,225,408,306,meadow);rect(0,99,100,54,'#537851')
  for(let i=0;i<5000;i++)rect((rnd()-.5)*405,73+rnd()*303,.6+rnd()*3.8,.45,i%2?'#453e1e66':'#d4c6788f')
  c.strokeStyle='#654529a1';c.lineWidth=1.7
  c.strokeRect(X(-204),Y(72),408*px,306*px)
  // A dry brush over large roofs, bare plazas and margins also breaks up
  // straight survey edges. No extra work during pan, zoom or marker draws.
  c.lineCap='round'
  for(const tone of ['#62300c16','#fff4c022']){
    c.strokeStyle=tone;c.lineWidth=.88;c.beginPath()
    for(let i=0;i<41000;i++){
      const x=rnd()*size,y=rnd()*size,d=2+rnd()*9
      c.moveTo(x,y);c.lineTo(x+d,y-d*.47+rnd()*1.8)
    }
    c.stroke()
  }
  return tile
}
function disc(c,x,y,r,col){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=col;c.fill()
}
function arrow(c,x,y,angle,color,size){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size)
  c.beginPath();c.moveTo(0,-9);c.lineTo(6,6);c.lineTo(0,3);c.lineTo(-6,6);c.closePath()
  c.lineWidth=4;c.strokeStyle='#1a1012';c.stroke();c.fillStyle=color;c.fill()
  c.strokeStyle='#f9ffff';c.lineWidth=1;c.stroke()
  c.restore()
}
function label(c,str,x,y,size){
  c.font='bold '+size+'px Georgia,serif';c.textAlign='center';c.lineJoin='round'
  const w=c.canvas.width/c.getTransform().a,half=c.measureText(str).width/2
  if(x-half<1||x+half>w-1||y<size||y>w-3)return
  c.strokeStyle='#291708';c.lineWidth=3;c.strokeText(str,x,y);c.fillStyle='#fff1be';c.fillText(str,x,y)
}

const zooms=new WeakMap(),charts=new WeakMap()
const gateLayer=g=>g.id.startsWith('mine')?'mines':'dungeons'
const surfaceGates=GATES.filter(g=>instanceAt(g.x)==='wild').map(g=>({
  x:g.x,z:g.z,layer:gateLayer(g),minCombat:g.minCombat,recommended:g.recommended,
  name:RIFTS.find(([x,z])=>x===g.x&&z===g.z)?.[2]||g.name.replace(/ - [A-G]$/,'')
}))
const regions=[[-256,-1066,'Frostfields'],[-170,-937,'Ashen Moor'],[-218,-793,'Iron Pines'],[200,-579,'Red Cliffs'],[-22,-592,'Amber Scrub']]
const placeSites=[
  ...surfaceGates,
  ...[...regions,[0,10,'Alderwatch'],[castle.x,castle.z,castle.name],[PRISON_CENTER.x,PRISON_CENTER.z,'Vesper Prison'],
    [-200,FIRE_MID+10,'Dead Volcano'],[190,ICE_MID,'Ice fields'],[SUMMIT.glider.x,SUMMIT.glider.z,'Skyhold Glider'],
    ...peaks.map(p=>[p.peak.x,p.peak.z,p.name]),...surveyed.map(d=>[...d.features[0].center_XZ,d.site])]
    .map(([x,z,name])=>({x,z,name,layer:'places'}))
]
function catalog(game){
  const services=[...destinations,WAYPOINTS.town,...SHOP_SITES.map(({shopLabel,name,x,z})=>({x,z,name:shopLabel+' · '+name}))]
  if(game.townVault)services.push(game.townVault)
  return [...placeSites,...services.map(({name,x,z})=>({name,x,z,layer:'services'}))]
}
const visibleGate=(layers,gate,full,s)=>(!layers||layers[gateLayer(gate)])&&!(full&&gate.id==='mine-cable-G'&&s<4)
const enemySymbols={wolf:'▲',golem:'◆',wyrm:'★'}
const displayedFrames=new WeakMap()

// Travel uses the last painted view, even while the player is moving.
// Ignore walking shortcuts on labels, gates and shop markers.
export function travelPoint(canvas,clientX,clientY){
  const f=displayedFrames.get(canvas),r=canvas.getBoundingClientRect()
  if(!f||!r.width||!r.height)return null
  const a=(clientX-r.left)/r.width,b=(clientY-r.top)/r.height
  if(a<0||a>1||b<0||b>1)return null
  const spot=charts.get(canvas)?.layers?.resources!==false&&trainingAt(canvas,a*f.w,b*f.w)
  if(spot&&!f.origin&&!f.mine)return {x:spot.x,z:spot.z}
  const x=f.x+(a-.5)*f.w/f.s,z=f.z+(b-.5)*f.w/f.s
  if(f.mine)return isMineX(x)?{x,z}:null
  if(f.deck)return onDeck(f.deck,x,z)&&walkable(x,z,false,f.removed)?{x,z}:null
  if(f.origin){
    if(Math.abs(x-f.origin)>26||z< -66||z> -14)return null
  }else{
    // Allow half a screen pixel of rounding at the world outline.
    const dx=f.w/(2*r.width*f.s),dz=f.w/(2*r.height*f.s)
    if(Math.abs(x)>WILD_HALF+dx||z< -WILD_DEPTH-dz||z>426+dz)return null
    return {x:Math.max(-WILD_HALF,Math.min(WILD_HALF,x)),z:Math.max(-WILD_DEPTH,Math.min(426,z))}
  }
  return {x,z}
}
function enableZoom(canvas,game,view,full){
  if(full){
    const tools=canvas.parentElement?.querySelector('.map-tools')
    if(!tools)return
    const state={zoom:1},surface=!instanceCenter(game.hero.x)
    charts.set(canvas,state)
    if(surface)areaGuide(canvas,game)
    mapControls(canvas,state,{
      tools,sites:surface?catalog(game):null,
      project:()=>frame(game,true,canvas),hero:()=>game.hero,
      draw(){gridViews.get(canvas)?.leave();drawMap(canvas,game,view,true)}
    })
    return
  }
  const host=canvas.parentElement?.parentElement
  if(!host)return
  const min=.125,max=4
  const controls=[]
  function change(direction){
    const zoom=Math.min(max,Math.max(min,Math.round(100*(zooms.get(canvas)??1)*1.25**direction)/100))
    zooms.set(canvas,zoom)
    controls[0].disabled=zoom<=min
    controls[1].disabled=zoom>=max
    drawMap(canvas,game,view,full)
  }
  for(const direction of [-1,1]){
    const button=document.createElement('button')
    button.type='button'
    button.className='mapZoom '+(direction>0?'zoomIn':'zoomOut')
    button.textContent=direction>0?'+':'−'
    button.ariaLabel=button.title=direction>0?'Zoom map in':'Zoom map out'
    button.disabled=full&&direction<0
    button.addEventListener('click',e=>{e.stopPropagation();change(direction)})
    controls.push(button)
    host.append(button)
  }
  canvas.addEventListener('wheel',e=>{
    if(e.ctrlKey||!e.deltaY)return
    e.preventDefault();e.stopPropagation();change(-Math.sign(e.deltaY))
  },{passive:false})
}
const mapsByFloor=new Map()
function floorMap(hero){
  const dungeon=dungeonAt(hero.x)
  if(!dungeon)return null
  const floor=dungeonFloor(hero.x,hero.z),key=dungeon.index+'/'+floor
  if(mapsByFloor.has(key))return mapsByFloor.get(key)
  const tiles=dungeon.deckTiles.filter(t=>t.floor===floor)
  if(!tiles.length)return null
  const left=Math.min(...tiles.map(t=>t.x-t.w/2)),right=Math.max(...tiles.map(t=>t.x+t.w/2))
  const top=Math.min(...tiles.map(t=>t.z-t.d/2)),bottom=Math.max(...tiles.map(t=>t.z+t.d/2))
  const deck={dungeon,floor,tiles,x:(left+right)/2,z:(top+bottom)/2,extent:Math.max(right-left,bottom-top)*1.17}
  mapsByFloor.set(key,deck)
  return deck
}
function onDeck(deck,x,z){
  return !deck||dungeonAt(x)===deck.dungeon&&dungeonFloor(x,z)===deck.floor
}
function frame(game,full,canvas){
  const mine=isMineX(game.hero.x)
  const deck=floorMap(game.hero),vault=deck?.dungeon.index===7
  const origin=vault?8010:mine?1250:deck?.x??instanceCenter(game.hero.x),extent=vault?380:mine?860:deck?.extent??(origin?62:span),cz=vault?-213:mine?-450:deck?.z??(origin?-40:mid)
  const south=game.hero.z
  const mix=(from,to,t)=>from+(to-from)*Math.min(1,Math.max(0,t))
  const local=mix(mix(5.45,3.15,(south+6)/10),1.86,(south-24)/12)
  const scale=origin?5.45:mix(local,2.45,Math.min((-game.hero.x-8.5)/18,(south+6)/6))
  const chart=full&&charts.get(canvas)
  const zoom=chart?.zoom??zooms.get(canvas)??1,w=full?610:164,s=(full?w/extent:scale)*zoom
  const limit=Math.max(0,(full?extent/2:26)*(1-1/zoom))
  const center=v=>full?Math.max(-limit,Math.min(limit,v)):v
  const cx=origin||0,focus=chart?.center
  const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n))
  const x=focus?clamp(focus.x,cx-(origin?extent/2:WILD_HALF),cx+(origin?extent/2:WILD_HALF)):center(game.hero.x-cx)+cx
  const z=focus?clamp(focus.z,origin?cz-extent/2:-WILD_DEPTH,origin?cz+extent/2:426):center(game.hero.z-cz)+cz
  return {deck,removed:game.online?game.underground?.brokenCover:game.run?.brokenCover,w,s,x,z,X:u=>w/2+s*(u-x),Y:v=>w/2+s*(v-z)}
}
export function mapPoint(canvas,clientX,clientY,game,view,full=false){
  const {deck,removed,w,s,x,z}=(full&&displayedFrames.get(canvas))||frame(game,full,canvas),r=canvas.getBoundingClientRect()
  const layers=charts.get(canvas)?.layers
  const dx=((clientX-r.left)/r.width-.5)*w,dy=((clientY-r.top)/r.height-.5)*w
  if(!full&&Math.hypot(dx,dy)>71)return null
  const u=Math.round((x+dx/s)*1e9)/1e9,v=Math.round((z+dy/s)*1e9)/1e9
  const area=instanceAt(game.hero.x)
  const reach=8/s
  const surface=area==='wild'&&!courtAt(game.hero)
  if(surface){
    const spot=layers?.resources!==false&&trainingAt(canvas,dx+w/2,dy+w/2)
    if(spot)return {x:spot.x,z:spot.z}
  }
  if(surface&&layers?.services!==false){
    for(const m of destinations){
      const {cx,cy}=markerPosition(m,w/2+(m.x-x)*s,w/2+(m.z-z)*s,s,full)
      if(Math.abs(dx+w/2-cx)<=(full?73:9)&&Math.abs(dy+w/2-cy)<=(full?14:9))
        return {x:m.x,z:m.walkZ}
    }
    if(!full||s>=1.5)for(const b of booths)if(Math.hypot(u-b.x,v-b.z)<=Math.min(5,Math.max(1.6,6/s)))return {x:b.x,z:b.z-1.5}
    const nearest=destinations.reduce((a,b)=>Math.hypot(u-a.x,v-a.z)<Math.hypot(u-b.x,v-b.z)?a:b)
    if(Math.hypot(u-nearest.x,v-nearest.z)*s<=Math.min(9,9*s))return {x:nearest.x,z:nearest.walkZ}
  }
  if(courtAt(game.hero)!==courtAt({x:u,z:v}))return null
  let closest=null,distance=reach
  for(const gate of GATES){
    if(instanceAt(gate.x)!==area||!visibleGate(layers,gate,full,s))continue
    const delta=Math.hypot(u-gate.x,v-gate.z)
    if(delta<=distance&&onDeck(deck,gate.x,gate.z)){closest=gate;distance=delta}
  }
  if(closest)return {x:closest.x,z:closest.z}
  if(area!=='wild')return instanceAt(u)===area&&onDeck(deck,u,v)&&walkable(u,v,false,removed)?{x:u,z:v}:null
  const market=u>=-73&&u<=-28&&v>=0&&v<=30
  const road=u>=-28&&u<=108&&v>=0&&v<=72
  if(v< -WILD_DEPTH||v>426||(!market&&!road&&!westPass(u,v)&&Math.abs(u)>(v<=0?WILD_HALF:v>=72?230:8.5)))return null
  return clampPoint(u,v)
}
import {booths} from './town-sites.js'
const destinations=[
  {...booths[0],walkZ:13.5,name:'Grand Exchange',icon:'$',side:-1,color:'#78edc8'},
  {x:0,z:80,walkZ:80,name:'Duel Arena',icon:'\u2694',side:1,color:'#ffc164'}
]
function markerPosition(m,x,y,s,full){
  const distance=Math.hypot(x-82,y-82)
  if(!full&&m.side<0&&distance>60&&distance/s<=65&&Math.abs(y-82)/s<16){
    return {cx:82+(x-82)*60/distance,cy:82+(y-82)*60/distance}
  }
  return {cx:x+(full?m.side*(88+(m.side<0&&s>1.4?18*s:0)):0),cy:y+(full&&s<1.5?8:0)}
}
function drawDestinations(c,X,Y,s,full){
  if(s>=1.5)for(const b of booths.slice(1)){
    disc(c,X(b.x),Y(b.z),4,'#102923')
    disc(c,X(b.x),Y(b.z),2.6,'#70ffce')
  }
  for(const m of destinations){
    const x=X(m.x),y=Y(m.z),{cx,cy}=markerPosition(m,x,y,s,full)
    c.save()
    const ix=full?cx-59:cx
    if(full){
      c.strokeStyle=m.color;c.lineWidth=1.5
      c.beginPath();c.moveTo(x,y);c.lineTo(cx,cy);c.stroke()
      disc(c,x,y,3,m.color)
      c.fillStyle='#201809';c.beginPath();c.roundRect(cx-73,cy-14,146,28,8);c.fill();c.stroke()
      label(c,m.name,cx+11,cy+5,14)
    }
    disc(c,ix,cy,full?10:8,m.color);disc(c,ix,cy,full?8:6.5,'#221929')
    c.textAlign='center';c.textBaseline='middle';c.font='bold '+(full?15:12)+'px Arial'
    c.fillStyle=m.color;c.fillText(m.icon,ix,cy+.5);c.restore()
  }
}
function drawVenue(c,hero,X,Y,s,full){
  const rect=(x,z,w,d,col)=>{
    c.fillStyle=col
    c.fillRect(X(x-w/2),Y(z-d/2),w*s,d*s)
  }
  const current=courtAt(hero)

  for(const [width,col] of [[1.9,'#674b37'],[1.5,'#ae875d']]){
    for(const x of [-49,49])rect(x,167,width,86,col)
    for(const z of [206,128,120])rect(0,z,98+width,width,col)
    rect(0,96,width,48,col)
  }
  const [{x,z}]=COURTS,w=COURT_X*2,d=COURT_Z*2
  rect(x,z,w+.6,d+.6,'#231d20')
  rect(x,z,w,d,current?'#59f4ff':'#edc47b')
  rect(x,z,w-.75,d-.75,'#73503b')
  rect(x,z,w-1.4,d-1.4,'#b08352')
  rect(x,z,.13,d-1.4,'#ffe2a280')
  for(const side of [-1,1]){
    rect(x+side*(COURT_X-.69),z,.61,d-1,side<0?'#4789db':'#e0483e')
    for(const k of [-1,1])rect(x+side*COURT_X,z+k*COURT_Z,.67,.67,'#f8dda6')
  }
  c.strokeStyle='#ffdd9780';c.lineWidth=full?1.5:1
  c.beginPath();c.arc(X(x),Y(z),s*3.2,0,Math.PI*2);c.stroke()
  for(const b of OBSTACLES){
    rect(b.x,b.z+.18,b.w+.25,b.d+.42,'#503521')
    rect(b.x,b.z,b.w,b.d,'#33404e')
    if(full){
      rect(b.x,b.z-.1,b.w-.37,b.d-.43,'#677278')
      rect(b.x,b.z-b.d/2+.12,b.w-.23,.19,'#c6c1a6')
    }
  }
  c.strokeStyle='#d6af70';c.lineWidth=full?2:1;c.strokeRect(X(-26),Y(72),52*s,52*s)
  rect(-31,22,13,4,'#bd985e')
  rect(0,72,4,1.2,'#bc925c')
}
// Paint the same sites in world coordinates at both map scales.
function drawNorth(c,{X,Y,s,w},full,cleared,notes){
  const x=X(ICE_GATES[0]),gate=Y(ICE_WALL_Z),prison=Y(PRISON_CENTER.z),end=Y(ICE_CORRIDOR.at(-1)[1])
  c.save()
  function line(x1,y1,x2,y2,color,width){
    c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2)
    c.lineWidth=width;c.strokeStyle=color;c.stroke()
  }
  const west=X(-WILD_HALF),east=X(WILD_HALF)
  const edge=Y(ICE_END),mark=cleared?'#8fd8ff':'#ffc270'
  line(west,edge,east,edge,mark,2)
  if(edge>=0&&edge<=w){
    const cx=X(0)
    if(!cleared){
      c.lineWidth=2;c.strokeStyle=mark
      c.beginPath();c.arc(cx,edge-3,3,Math.PI,2*Math.PI);c.stroke()
      c.fillStyle='#302139';c.fillRect(cx-6,edge-4,12,10)
      c.fillStyle=mark;c.fillRect(cx-5,edge-3,10,8)
      c.fillStyle='#302139';c.fillRect(cx-1,edge-1,2,4)
    }
    const title=cleared?'Fire Gate · Pass through here':'Fire Gate · Bound Icefall key required'
    if(notes)notes.add(title,cx,edge,'gate')
    else if(full)label(c,title,cx,edge-9,12)
    else if(!cleared)label(c,'Fire Gate',cx,edge-10,11)
  }
  const gap=Math.max(4,ICE_GATE_HALF*s)
  line(west,gate,x-gap,gate,'#292539',3)
  line(x+gap,gate,east,gate,'#292539',3)
  line(x,gate,x,end,'#302541',Math.max(5,s*5))
  line(x,gate,x,end,'#e3cdb4',Math.max(2,s*3))
  for(const side of [-1,1]){
    c.fillStyle='#ffcf69'
    c.fillRect(x+side*gap-2,gate-4,4,8)
  }
  c.fillStyle='#382745';c.fillRect(x-5,prison-5,10,10)
  c.fillStyle='#dec6ff'
  for(const dx of [-3,0,3])c.fillRect(x+dx-.7,prison-3,1.4,6)
  if(notes){
    notes.add('Sentry passage',x,(gate+end)/2)
    notes.add('Members gate',x,gate)
    notes.add('Vesper Prison',x,prison)
    notes.add('Dead Volcano',X(-200),Y(FIRE_MID+10))
    notes.add('Ice fields',X(190),Y(ICE_MID))
  }else if(full){
    label(c,'Sentry passage',x+54,(gate+end)/2+3,12)
    label(c,'Members gate',x-51,gate+4,12)
    label(c,'Vesper Prison',x+52,prison+5,12)
    label(c,'Dead Volcano',X(-200),Y(FIRE_MID+10),15)
    label(c,'Ice fields',X(190),Y(ICE_MID),15)
  }
  c.restore()
}
// Retain one stationary projection. Moving frames never copy the canvas.
const miniBases=new WeakMap()
function stationaryBase(canvas,{x,z,s}){
  if(canvas.width!==328||canvas.height!==328)return
  let base=miniBases.get(canvas)
  if(!base){
    base={ready:false}
    miniBases.set(canvas,base)
  }
  if(base.x!==x||base.z!==z||base.s!==s){
    Object.assign(base,{x,z,s,ready:false})
    return
  }
  return base
}

const shaftExits=MINE_GATES.filter(g=>g.id.startsWith('mine-out')).map(g=>({
  ...g,network:mineComponent(g.x,g.z)
}))
const oreInk={ironOre:'#ffac7b',coal:'#a7afb7',mithrilOre:'#82d2ff',adamantOre:'#89ee8a',
  runiteOre:'#3bf6e7',obsidianShard:'#daa1ff',wyrmOre:'#ff637e'}
const oreKey=[...new Map(shaftOres.map(([,x,z,ore,level])=>[ore,level]))].sort((a,b)=>a[1]-b[1])
function oreMark(c,x,y,color,r){
  c.beginPath();c.moveTo(x,y-r);c.lineTo(x+r,y);c.lineTo(x,y+r);c.lineTo(x-r,y);c.closePath()
  c.lineWidth=1.5;c.strokeStyle='#100f14';c.stroke();c.fillStyle=color;c.fill()
}
function dungeonTitle(c,w,title,index,danger){
  const range=danger&&dungeonTiers[index]?.recommended
  const text=range?title+' · Team of five · Lv '+range+' recommended':title
  c.save()
  for(const size of [18,16,14,12]){
    c.font='bold '+size+'px Georgia,serif'
    if(c.measureText(text).width<=w-24){
      label(c,text,w/2,25,size);c.restore();return
    }
  }
  label(c,title,w/2,25,16);c.restore()
}
function shaftGuide(c,{X,Y,w},hero,full){
  const network=mineComponent(hero.x,hero.z)
  const exits=shaftExits.filter(g=>g.network===network)
  if(!full){
    const placed=[]
    for(const g of exits){
      const dx=X(g.x)-82,dy=Y(g.z)-82,d=Math.hypot(dx,dy)
      // Offset the exit compass from the player at the threshold.
      const ux=d?dx/d:1,uy=d?dy/d:0
      let radius=Math.max(23,Math.min(d,uy<-.88?39:57))
      if(placed.some(([x,y])=>Math.hypot(82+ux*radius-x,82+uy*radius-y)<19))radius+=radius<39?19:-19
      const x=82+ux*radius,y=82+uy*radius
      placed.push([x,y])
      disc(c,x,y,8,'#39251c');disc(c,x,y,6.6,'#edbd76');disc(c,x,y,5.5,'#493124')
      c.strokeStyle='#ffefbd';c.lineWidth=1.25;c.beginPath()
      if(g.ladder){
        for(const i of [-2.3,2.3]){c.moveTo(x+i,y-4);c.lineTo(x+i,y+4)}
        for(const i of [-2,0,2]){c.moveTo(x-2,y+i);c.lineTo(x+2,y+i)}
      }else{c.moveTo(x-3,y+3);c.lineTo(x-3,y);c.arc(x,y,3,Math.PI,Math.PI*2);c.lineTo(x+3,y+3)}
      c.stroke()
      c.fillStyle='#ffdf91';c.beginPath()
      c.moveTo(x+ux*11,y+uy*11);c.lineTo(x+ux*7-uy*3,y+uy*7+ux*3);c.lineTo(x+ux*7+uy*3,y+uy*7-ux*3);c.fill()
    }
    return
  }
  c.fillStyle='#110f14ed';c.fillRect(0,0,w,36);c.fillRect(0,w-30,w,30)
  const district=exits[0]?.name.replace(/^Leave | - .$/g,'')||'Shared mines'
  const heading=district+'   ·   '+exits.length+(exits.length===1?' exit':' exits')+(w>=405?'   ·   Diamonds mark ore':'')
  let nearest=null,distance=Infinity
  if(network!=null&&charts.get(c.canvas)?.layers?.mines!==false){
    for(const g of exits){
      const d=Math.hypot(g.x-hero.x,g.z-hero.z)
      if(d<distance){nearest=g;distance=d}
    }
  }
  const tiles=distance<1?'<1 tile':Math.round(distance)+(Math.round(distance)===1?' tile':' tiles')
  const hint=nearest?'Nearest exit · '+(nearest.ladder?'ladder':'gate')+' · '+tiles+' in a straight line':''
  c.font='bold 12px Georgia,serif'
  const showHint=hint&&c.measureText(hint).width<=w-16
  label(c,heading,w/2,showHint?15:24,showHint?13:w<360?12:15)
  if(showHint)label(c,hint,w/2,30,12)
  const step=w/oreKey.length
  oreKey.forEach(([ore,level],i)=>{
    const name=ore.replace(/Ore|Shard/,'')
    oreMark(c,i*step+8,w-15,oreInk[ore],5)
    label(c,name[0].toUpperCase()+name.slice(1)+' '+level,i*step+step/2+6,w-11,11)
  })
}

export function drawMap(canvas,game,view,full=false){
  if(!zooms.has(canvas)){
    zooms.set(canvas,1)
    enableZoom(canvas,game,view,full)
  }
  const painted=frame(game,full,canvas)
  if(full)displayedFrames.set(canvas,{...painted,mine:isMineX(game.hero.x),origin:instanceCenter(game.hero.x)})
  const {w,s,X,Y}=painted,c=canvas.getContext('2d'),hero=game.hero
  c.save();c.setTransform(canvas.width/w,0,0,canvas.height/w,0,0)
  const base=!full&&stationaryBase(canvas,painted)
  c.fillStyle=full&&charts.get(canvas)?.layers?'#cdab77':'#241c16'
  if(!full){
    if(base?.ready){
      // Replace the terrain and its antialiased edge inside the opaque rim.
      c.save();c.beginPath();c.arc(82,82,70,0,Math.PI*2);c.clip()
      c.drawImage(base.image,0,0,w,w);c.restore()
    }
    c.beginPath();c.arc(82,82,70,0,Math.PI*2);c.clip()
  }
  if(!base?.ready)c.fillRect(0,0,w,w)
  const origin=instanceCenter(hero.x),area=instanceAt(hero.x)
  const {deck}=painted,chart=charts.get(canvas),layers=chart?.layers
  const places=layers?.places!==false,danger=layers?.danger!==false,targets=layers?.targets!==false
  const services=layers?.services!==false
  const notes=full&&!origin&&s<.4&&Math.abs(X(0)-w/2)<25?chartNotes(c,painted):null
  if(deck&&deck.dungeon.index!==7){
    c.fillStyle='#221916';c.fillRect(0,0,w,w)
    c.fillStyle='#a08563'
    for(const t of deck.tiles)c.fillRect(X(t.x-t.w/2),Y(t.z-t.d/2),t.w*s+.35,t.d*s+.35)
    const {removed}=painted
    for(const t of deck.dungeon.cover){
      if(t.floor!==deck.floor||removed?.some(b=>b.floor===t.floor&&b.x===t.x&&b.z===t.z))continue
      c.fillStyle=t.kind==='Rail'?'#c4a477':'#373841'
      c.fillRect(X(t.x-t.w/2),Y(t.z-t.d/2),t.w*s,t.d*s)
    }
    if(full)dungeonTitle(c,w,deck.dungeon.name+' · Floor '+deck.floor,deck.dungeon.index,danger)
  }else if(deck){
    const vault=DUNGEONS[7]
    c.fillStyle='#211915';c.fillRect(0,0,w,w)
    for(const t of vault.tiles){
      c.fillStyle=t.hall?'#948163':'#687365'
      c.fillRect(X(t.x-t.w/2),Y(t.z-t.d/2),t.w*s+.4,t.d*s+.4)
    }
    if(full){
      dungeonTitle(c,w,'Ashen Vault · The Black Ledger',deck.dungeon.index,danger)
      const names=['Ash jackals','Coin mimics','Vault guards','Oath mages','Seal thieves','Cache','Archive','Seal hall']
      vaultRooms.forEach((r,i)=>label(c,names[i],X(r.x),Y(r.z-r.d/2)-6,12))
      label(c,'One seal opens the cache. Two alert a patrol. Return to the portal.',w/2,w-16,12)
    }
  }else if(isMineX(hero.x)){
    const network=mineComponent(hero.x,hero.z)
    c.fillStyle='#251b19';c.fillRect(0,0,w,w)
    for(const [index,{rings}] of floors.entries()){
      c.beginPath()
      for(const ring of rings){
        ring.forEach(([x,z],i)=>i?c.lineTo(X(x),Y(z)):c.moveTo(X(x),Y(z)))
        c.closePath()
      }
      c.fillStyle=index===network?['#705339','#465268','#73423c','#463554'][index]:'#3d3130';c.fill('evenodd')
      c.strokeStyle=index===network?'#e2bb87':'#827a87';c.lineWidth=1.4;c.stroke()
    }
    // Draw the true cover cells at local scale. Thin bronze rails allow
    // shots. A dark pier blocks both sight and movement.
    if(s>=1.1&&network!=null)for(const g of mineZones[network].groups){
      if(!g.rail)continue
      const [ax,az]=g.rail[0],[bx,bz]=g.rail.at(-1),[px,pz]=g.screen
      const u=X(ax),v=Y(az)
      if(u< -8*s||u>w+8*s||v< -8*s||v>w+8*s)continue
      c.strokeStyle='#392519';c.lineWidth=Math.max(2.4,.75*s)
      c.beginPath();c.moveTo(u,v);c.lineTo(X(bx),Y(bz));c.stroke()
      c.strokeStyle='#d3a36a';c.lineWidth=Math.max(1,.35*s);c.stroke()
      disc(c,X(px),Y(pz),Math.max(1.5,.55*s),'#201927')
    }
    const [a,b]=CABLE
    c.beginPath();c.moveTo(X(a.x),Y(a.z));c.lineTo(X(b.x),Y(b.z))
    c.strokeStyle='#ffcb60';c.lineWidth=2;c.stroke()
    for(const [,x,z,ore] of shaftOres){
      const u=X(x),v=Y(z)
      if(u>=0&&v>=0&&u<=w&&v<=w)oreMark(c,u,v,oreInk[ore],full&&s<2?3.3:5)
    }
    for(const bank of mineBanks)disc(c,X(bank.x),Y(bank.z),3,'#5debff')
    for(const zone of mineZones){
      const flags=hero.mineNotes?.[zone.id]||0
      if(!flags)continue
      const silver=zone.groups.find(g=>g.kind==='Silver')
      const [[x,z],[u,v]]=silver.route
      c.strokeStyle='#ffd678';c.lineWidth=2;c.beginPath()
      c.moveTo(X(x),Y(z));c.lineTo(X(u),Y(v));c.stroke()
      disc(c,X(x),Y(z),4,'#ffe4a8')
      if(full)label(c,(flags&2?'★ ':'')+silver.name,X(x),Y(z)-12,13)
    }
  }else if(origin){
    const mine=area==='mine'
    c.fillStyle=mine?'#71533a':'#393061'
    c.fillRect(X(origin-26),Y(-66),52*s,52*s)
    c.fillStyle=mine?'#ad8663':'#765fa9'
    c.fillRect(X(origin-1.2),Y(-66),2.4*s,52*s)
    c.fillRect(X(origin-26),Y(-41.2),52*s,2.4*s)
    if(mine){
      c.strokeStyle='#382615';c.lineWidth=1.5
      for(const d of [-.8,.8]){
        c.beginPath();c.moveTo(X(origin+d),Y(-66));c.lineTo(X(origin+d),Y(-14))
        c.moveTo(X(origin-26),Y(-40+d));c.lineTo(X(origin+26),Y(-40+d));c.stroke()
      }
    }else{
      disc(c,X(origin),Y(-40),7*s,'#b391dd');disc(c,X(origin),Y(-40),6.5*s,'#564688')
    }
    if(mine){
      c.fillStyle='#258f69ad';c.fillRect(X(origin-26),Y(-26),52*s,12*s)
      c.fillStyle='#73ffce';c.fillRect(X(origin-26),Y(-26)-1,52*s,2)
      if(full){
        label(c,'Emberpost · Safe',X(origin-14),Y(-19),17)
        label(c,'Merchant',X(origin-7),Y(-23),14)
        label(c,'Bank',X(origin+6),Y(-23),14)
      }
    }else{
      c.fillStyle='#b7163329';c.fillRect(X(origin-26),Y(-66),52*s,52*s)
    }
    c.strokeStyle=mine?'#dfb566':'#ff5863';c.lineWidth=2;c.strokeRect(X(origin-26),Y(-66),52*s,52*s)
    if(full)label(c,mine?'Old Mine':'Rift Isles · No safe zone',w/2,30,22)
    else if(!mine)label(c,'DANGER',82,135,12)
  }else{
    if(!base?.ready){
      terrain??=paintLand()
      c.imageSmoothingEnabled=true;c.drawImage(terrain,X(-span/2),Y(mid-span/2),span*s,span*s)
      if(full){c.fillStyle='#f0d9a830';c.fillRect(0,0,w,w)}
      drawVenue(c,hero,X,Y,s,full)
      if(notes)chartMargins(c,painted)
      if(places&&(!full||s>1.1)){
        c.save()
        surveyBlips(c,X,Y,s,full,chart?.selected?.name)
        const pad=SUMMIT.glider
        c.fillStyle='#9ce9ff';c.strokeStyle='#18324a';c.lineWidth=1.5
        const gx=X(pad.x),gy=Y(pad.z)
        c.beginPath();c.moveTo(gx-8,gy+3);c.lineTo(gx,gy-5);c.lineTo(gx+8,gy+3);c.lineTo(gx,gy);c.closePath();c.fill();c.stroke()
        if(full&&chart?.selected?.name!=='Skyhold Glider')label(c,'Skyhold Glider',gx,gy-14,12)
        for(const {x,z,w,d} of highPasses){
          if(measured(x,z))continue
          c.fillStyle='#433b41a8'
          c.beginPath();c.ellipse(X(x),Y(z),w*s,d*s,0,0,Math.PI*2);c.fill()
          c.strokeStyle='#ffdb91';c.lineWidth=Math.max(1.4,s*4)
          c.beginPath();c.moveTo(X(x),Y(z-d));c.lineTo(X(x),Y(z+d));c.stroke()
        }
        c.restore()
        for(const pass of [...passes,...highPasses]){
          if(measured(pass.x,pass.z))continue
          const x=X(pass.x),y=Y(pass.z)
          if(x< -30||y< -30||x>w+30||y>w+30)continue
          c.save()
          c.fillStyle='#645447';c.strokeStyle='#ecd0a0';c.lineWidth=1
          for(const side of [-1,1]){
            const u=x+side*Math.max(3,7*s),r=Math.max(2,4*s)
            c.beginPath();c.moveTo(u-r,y+r);c.lineTo(u,y-1.5*r);c.lineTo(u+r,y+r);c.closePath();c.fill();c.stroke()
          }
          c.restore()
          if(full&&(pass.w||s>1.2))label(c,pass.name,x,y+14+5*s,s>1.2?13:11)
        }
      }
      if(danger){
        if(full)drawGrid(c,painted,canvas,hero)
        const step=5
        c.save();c.setLineDash([4,6])
        if(full){
          c.strokeStyle='#fff0c942'
          c.beginPath();c.moveTo(X(0),Y(-WILD_DEPTH));c.lineTo(X(0),Y(0));c.stroke()
        }
        for(let i=0;i<50;i+=step){
          const y=Y(-i*depthStep)
          if(y<0||y>w+step*depthStep*s)continue
          if(i%step===0){
            c.strokeStyle=full?'#fff0c92b':'#fff0c977'
            c.beginPath();c.moveTo(X(-WILD_HALF),y);c.lineTo(X(WILD_HALF),y);c.stroke()
          }
          const level=i+step,cy=y-step*depthStep*s/2
          if(full&&!notes&&cy>8&&cy<w-8)
            label(c,'+'+level,Math.max(16,X(-WILD_HALF)-12),cy+4,11)
        }
        c.restore()
      }
      if(full&&places){
        c.strokeStyle='#dfb566';c.lineWidth=1.5;c.strokeRect(X(-WILD_HALF),Y(-WILD_DEPTH),2*WILD_HALF*s,WILD_DEPTH*s)
        if(s>1.5)label(c,'The Wilds',X(-200),Y(-WILD_DEPTH)+28,18)
        if(notes)notes.add('Alderwatch',X(0),Y(10))
        else if(chart?.selected?.name!=='Alderwatch')label(c,'Alderwatch',X(9)+48,Y(6),15)
        for(const [x,z,name] of regions){
          if(chart?.selected?.name===name)continue
          const u=X(x),v=Y(z)
          if(notes)notes.add(name,u,v)
          else if(u>76&&u<w-76&&v>22&&v<w-14)label(c,name,u,v,16)
        }
  
        if(s>3.4)for(const [x,z,name,kind] of LANDMARKS){
          if(!measured(x,z)&&(kind==='camp'||kind==='ruin'))label(c,name,X(x),Y(z)+19,14)
        }
      }else if(!full){
        const shade=c.createRadialGradient(82,82,55,82,82,71)
        shade.addColorStop(0,'#130d0500');shade.addColorStop(1,'#130d0588');c.fillStyle=shade;c.fillRect(0,0,w,w)
      }
      if(base){
        if(!base.image){
          base.image=document.createElement('canvas')
          base.image.width=base.image.height=328
        }
        base.image.getContext('2d').drawImage(canvas,0,0)
        base.ready=true
      }
    }
    if(targets)for(const t of game.party?.territories||[]){
      const color=t.contested?'#ff9142':t.ours?'#50fbe4':'#ffd673'
      disc(c,X(t.x),Y(t.z),t.radius*s,color+'42')
      c.strokeStyle=color;c.lineWidth=1.5;c.beginPath();c.arc(X(t.x),Y(t.z),t.radius*s,0,2*Math.PI);c.stroke()
      if(t.duration>0){
        const u=X(t.x),v=Y(t.z),radius=t.radius*s
        if(t.progress>0){
          c.beginPath();c.arc(u,v,radius,-Math.PI/2,Math.PI*(t.progress/50-.5))
          c.strokeStyle='#fff1be';c.lineWidth=3;c.stroke()
        }
        if(full){
          c.save()
          c.translate(u,v)
          c.beginPath();c.moveTo(-3,5);c.lineTo(-3,-7);c.lineTo(6,-4);c.lineTo(-3,0)
          c.strokeStyle='#291708';c.lineWidth=2.5;c.stroke();c.fillStyle=color;c.fill()
          c.restore()
          if(s>3){
            const status=t.contested?'Contested':t.challenger?t.progress+'%':t.owner||'Unclaimed'
            label(c,status+(t.guards?' · Guards '+t.guardsAlive+'/'+t.guards:''),u,v-radius-5,13)
          }
        }
      }else if(full&&s>3)label(c,t.name+(t.owner?' · '+t.owner:''),X(t.x),Y(t.z)-6,13)
    }
  }
  const dot=(a,col,r,x=X(a.x),y=Y(a.z))=>{if(x<0||y<0||x>w||y>w)return;disc(c,x,y,r+1.4,'#211509');disc(c,x,y,r,col);disc(c,x-.7,y-1,.8,'#fff9')}
  if(area==='wild'&&places){
    const x=X(castle.x),y=Y(castle.z),r=48*s
    c.strokeStyle='#3598b3';c.lineWidth=Math.max(2,15*s)
    c.strokeRect(x-r*.84,y-r*.84,1.68*r,1.68*r)
    c.strokeStyle='#f4d6a0';c.lineWidth=Math.max(1,3*s)
    c.strokeRect(x-25*s,y-25*s,50*s,50*s)
    c.fillStyle='#f2c37c';c.fillRect(x-4*s,y+25*s,8*s,23*s)
    if(full&&chart?.selected?.name!==castle.name&&!game.party?.territories?.some(t=>t.duration>0&&t.id==='sunspire')){
      if(notes)notes.add(castle.name,x,y)
      else label(c,castle.name,x,y-10*s,13)
    }
  }
  if(targets)for(const [x,z] of RIFTS.slice(5,8)){
    c.strokeStyle='#edb6ff';c.lineWidth=2;c.beginPath();c.arc(X(x),Y(z),5*s,0,2*Math.PI);c.stroke()
    if(full&&s>2)label(c,'Wyrm Lair',X(x),Y(z)+5*s+15,13)
  }
  const overview=full&&!origin&&s<1.5
  const enemies=[]
  function addEnemy(a,distant){
    if(a.hp<=0||(overview&&!a.player&&!a.boss))return
    const x=X(a.x),y=Y(a.z)
    if(x<0||y<0||x>w||y>w)return
    if(!onDeck(deck,a.x,a.z)||distant&&game.nearbyIds.has(a.id))return
    if(game.sameParty('hero',a.id))return
    const symbol=enemySymbols[a.species]
    if(symbol)enemies.push(a,x,y,symbol)
    else dot(a,a.player?'#ff9444':'#ff3328',full?3.6:2.8,x,y)
  }
  if(targets)for(const a of game.rivals)addEnemy(a,false)
  if(targets&&game.mapMarkers)for(const a of game.mapMarkers)addEnemy(a,true)
  // Draw symbols above all dot markers, reusing their projected positions.
  for(let i=0;i<enemies.length;i+=4){
    const a=enemies[i],x=enemies[i+1],y=enemies[i+2],symbol=enemies[i+3]
    const boss=a.boss||a.species==='wyrm',size=a.boss?26:boss?20:full?14:11
    c.save();c.font='bold '+size+'px Arial';c.textAlign='center';c.textBaseline='middle'
    c.strokeStyle='#26073a';c.lineWidth=2.5;c.strokeText(symbol,x,y)
    c.fillStyle=a.boss?'#ffbe49':a.dragonType==='twin'?'#52ccff':a.dragonType==='baby'?'#ff964c':boss?'#f6acff':'#cc8aff';c.fillText(symbol,x,y);c.restore()
    if(notes&&a.boss)notes.add(a.name||'Boss',x,y)
    else if(full&&a.boss)label(c,({dragon:'Vesper',nyra:'Nyra',kaia:'Kaia',selene:'Selene',titan:a.name})[a.boss]||a.name||'Boss',x,y+23,13)
    else if(full&&boss&&s>3.4)label(c,({baby:'Hatchling',twin:'Twin Drake',hydra:'Hydra'})[a.dragonType]||'Rift Wyrm',x,y-13,14)
  }
  if(targets)for(const a of game.rivals)if(a.player&&game.sameParty('hero',a.id)&&onDeck(deck,a.x,a.z)){
    const x=X(a.x),y=Y(a.z)
    if(x<0||x>w||y<0||y>w+10)continue
    dot(a,'#41f2ea',full?6:4.4,x,y)
    if(full&&!overview)label(c,a.name,x,y-10,13)
  }
  if(targets&&!overview)for(const a of game.visibleLoot)if(onDeck(deck,a.x,a.z))dot(a,'#fff',full?3.6:2.6)
  if(services&&!overview&&!deck)for(const a of game.travelers){
    const x=X(a.x),y=Y(a.z)
    if(x< -12||x>w+12||y< -16||y>w+12)continue
    disc(c,x,y,full?10:7,'#281600')
    c.save();c.font='bold '+(full?19:14)+'px Arial';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#ffda44';c.fillText('$',x,y+1);c.restore()
    if(full&&s>3)label(c,a.name,x,y-12,14)
  }
  if(services&&area!=='rift'){
    const inn=area==='mine'?WAYPOINTS.mine:WAYPOINTS.town
    if(!overview)dot(inn,'#ef9aff',full?5:3.5)
    if(full&&s>4)label(c,'Inn',X(inn.x),Y(inn.z)-12,13)
    if(!overview&&game.merchant)for(const vendor of (area==='wild'&&game.townMerchants||[game.merchant])){
      dot(vendor,'#ffcd20',full?5:3.8)
      if(full&&s>7&&vendor.shopLabel)label(c,vendor.shopLabel,X(vendor.x),Y(vendor.z)+(vendor.z<10?18:-10),12)
    }
    if(!overview&&game.vault)dot(game.vault,'#65f299',full?5:3.8)
    if(area==='wild'){
      if(!overview)dot({x:6,z:23},'#65f299',full?5:3.8)
      drawDestinations(c,X,Y,s,full)
    }
  }
  if(area==='wild'){
    if(places&&(!full||s>.85))drawNorth(c,painted,full,game.fireKey||game.testImmortal,notes)
    else if(places&&notes){
      notes.add('Dead Volcano',X(-200),Y(FIRE_MID+10))
      notes.add('Ice fields',X(190),Y(ICE_MID))
    }
  }
  if(area==='wild'&&danger){
    c.save()
    c.strokeStyle='#ff8b5d';c.fillStyle='rgba(235,69,37,.19)';c.lineWidth=2
    for(const {x,z,r} of multiAreas){
      c.beginPath();c.arc(X(x),Y(z),r*s,0,Math.PI*2);c.fill();c.stroke()
      if(full&&!notes){
        c.save();c.textAlign='center';c.font='bold 12px sans-serif';c.lineWidth=3
        c.strokeStyle='#210c02';c.fillStyle='#ffba88'
        c.strokeText('⚔ MULTI',X(x),Y(z)-r*s-3);c.fillText('⚔ MULTI',X(x),Y(z)-r*s-3);c.restore()
      }
    }
    c.restore()
  }
  const gateLabels=[]
  for(const gate of GATES)if(instanceAt(gate.x)===area&&visibleGate(layers,gate,full,s)){
    if(deck&&(gate.dungeon!==deck.dungeon.index||gate.floor!==deck.floor))continue
    if(deck&&gate.site&&(!full||s<3)){
      disc(c,X(gate.x),Y(gate.z),2.3,'#ffda95')
      continue
    }
    const x=X(gate.x),y=Y(gate.z),mine=gate.id.startsWith('mine')
    if(full&&!origin&&mine){
      oreMark(c,x,y,'#ffbd58',8)
      oreMark(c,x,y,'#271736',3)
    }else{
      disc(c,x,y,7,'#140b1e');disc(c,x,y,5.5,mine?'#ffbd58':'#70eeff');disc(c,x,y,3,'#271736')
    }
    const selected=chart?.selected
    if(full&&(origin||s>=1.15||notes&&!places)&&(selected?.x!==gate.x||selected?.z!==gate.z)){
      const site=RIFTS.find(([gx,gz])=>gx===gate.x&&gz===gate.z)?.[2]
      const title=gate.dungeon===7&&gate.requiredAgility?'Rappel · 60':site&&gate.minCombat?
        site+' · Combat '+gate.minCombat+'+':site?(site==='The Rift'?site:site+' · Rift'):
          mine&&/^mine-(in|out)/.test(gate.id)?gate.name.replace(/ - [A-G]$/,''):gate.name
      if(notes){
        notes.add(title,x,y,mine?'mine':'gate')
        continue
      }
      const offset=origin||gate.z===-1490?21:mine&&overview?-17:-10
      if(deck){
        c.font='bold 14px Georgia,serif'
        const half=c.measureText(title).width/2,u=Math.max(half+4,Math.min(w-half-4,x))
        const row=[21,-12,37,-28].map(d=>y+d).find(v=>v>40&&v<w-8&&!gateLabels.some(b=>Math.abs(b.x-u)<b.half+half+4&&Math.abs(b.y-v)<16))
        if(row){gateLabels.push({x:u,y:row,half});label(c,title,u,row,14)}
      }else label(c,title,x+(mine&&!origin?(overview?-58:-32):0),y+offset,origin?14:12)
    }
  }
  if(notes){
    notes.print()
    // Set the depth scale above the callout leaders so its numerals stay clear.
    if(danger)for(let i=0;i<50;i+=5){
      const y=Y(-(i+2.5)*depthStep),x=X(-WILD_HALF)-11
      if(y<8||y>w-8)continue
      c.fillStyle='#502719';c.fillRect(x-11,y-7,21,14)
      label(c,'+'+(i+5),x,y+4,11)
    }
  }
  if(!origin&&layers?.resources!==false){
    const blocked=(services?destinations:[]).map(m=>{
      const {cx,cy}=markerPosition(m,X(m.x),Y(m.z),s,full)
      return {x:cx,y:cy,w:full?73:9,h:full?13:9}
    })
    for(const gate of GATES)if(visibleGate(layers,gate,full,s))blocked.push({x:X(gate.x),y:Y(gate.z),w:7,h:7})
    drawTraining(canvas,c,painted,hero,full,blocked)
  }
  const graves=game.online?game.underground?.graves:graveView(game)
  for(const b of graves??[]){
    if(b.expires<=Date.now())continue
    if(deck?(!b.local||b.floor!==deck.floor||dungeonAt(b.x)!==deck.dungeon):(!b.owner||origin))continue
    const x=X(deck?b.x:b.portal[0]),y=Y(deck?b.z:b.portal[1])
    if(x<0||x>w||y<0||y>w)continue
    const size=full?9:6
    disc(c,x,y,size+1,'#161022');disc(c,x,y,size,'#ffced9');disc(c,x,y,size-1.6,'#422238')
    c.fillStyle='#ffced9';c.fillRect(x-1,y-size*.6,2,size*1.2);c.fillRect(x-size*.5,y-2,size,2)
    if(full)label(c,'† '+b.name+' · '+Math.ceil((b.expires-Date.now())/1000)+'s',Math.max(75,Math.min(w-75,x)),y-14,13)
  }
  if(isMineX(hero.x))shaftGuide(c,painted,hero,full)
  if(chart?.selected){
    const {name,x,z,minCombat,recommended}=chart.selected,u=X(x),v=Y(z)
    c.strokeStyle='#4a2414';c.lineWidth=4;c.beginPath();c.arc(u,v,12,0,2*Math.PI);c.stroke()
    c.strokeStyle='#ffec91';c.lineWidth=2;c.stroke()
    const caption=name+(minCombat?' · '+minCombat+'+':'')
    const size=Math.max(11,Math.min(16,Math.floor((w-16)/(.65*caption.length))))
    c.font='bold '+size+'px Georgia,serif'
    const note=recommended?(minCombat?'Team ':'Hunting ')+recommended:''
    const half=Math.max(c.measureText(caption).width,c.measureText(note).width)/2+3
    const left=Math.max(half,Math.min(w-half,u)),baseline=v<65?v+30:v-20-(note?17:0)
    label(c,caption,left,baseline,size)
    if(note)label(c,note,left,baseline+17,14)
  }
  arrow(c,X(hero.x),Y(hero.z),Math.PI-hero.yaw,'#20baff',full?(origin||s>3?1.32:1.08):1.07)
  c.restore();c.save();c.setTransform(canvas.width/w,0,0,canvas.height/w,0,0)
  if(!full&&area==='wild'&&hero.z<0){
    const level=pvpLevel(hero.z)
    c.fillStyle='#191312e8';c.beginPath();c.roundRect(52,125,60,18,8);c.fill()
    label(c,level?'PvP +'+level:'Safe',82,138,12)
  }
  if(full&&!origin&&danger)gridHeaders(c,painted,canvas)
  if(!notes)compass(c,full)
  c.restore()
}
export function createMap(game,view,onClick){
  const wrap=document.createElement('div'),button=document.createElement('button'),expand=document.createElement('button'),canvas=document.createElement('canvas')
  wrap.id='miniMap';button.id='miniWalk';expand.id='expandMap'
  wrap.style.cssText='position:absolute;z-index:4;filter:drop-shadow(0 3px 3px #0009);touch-action:manipulation'
  button.type=expand.type='button'
  button.ariaLabel=button.title='Click to walk'
  expand.ariaLabel=expand.title='Open regional map (M)'
  button.style.cssText='display:block;width:100%;height:100%;border:0;background:none;padding:0;border-radius:50%;cursor:crosshair'
  expand.style.cssText='position:absolute;bottom:0;right:0;width:31px;height:31px;padding:0;border-radius:50%;background:#372719;color:#ffda7d;border:2px solid #dba960;cursor:pointer;font:bold 21px/1 Arial'
  expand.textContent='⤢'
  canvas.width=canvas.height=328;canvas.style.cssText='display:block;width:100%;height:100%'
  button.append(canvas);wrap.append(button,expand);document.body.append(wrap)
  const risk=document.querySelector('#risk')
  if(risk){
    risk.title='Skulled · All items at risk'
    risk.innerHTML='<span data-art="skull"></span><b></b>'
    wrap.append(risk)
  }
  const fps=document.createElement('span')
  fps.id='frameRate';fps.textContent='— FPS';wrap.append(fps)
  expand.addEventListener('click',onClick)
  button.addEventListener('click',e=>{
    if(!e.detail)return onClick()
    const p=mapPoint(canvas,e.clientX,e.clientY,game,view)
    if(!p||game.hero.hp<=0)return
    const shop=game.area==='wild'&&game.townMerchants?.find(a=>Math.hypot(a.x-p.x,a.z-p.z)<1.45)
    if(shop){game.target(shop.id);return}
    game.walk(p.x,p.z);view.goal={...p,time:view.time}
  })
  wrap.addEventListener('pointerdown',e=>e.stopPropagation())
  let last=-Infinity
  function update(underLoad=false){const now=performance.now();if(now-last<(underLoad?120:65))return;last=now;drawMap(canvas,game,view)}
  update();return {update}
}



