import {fieldReceipt,drawField} from './field-motion.js'
import {createEntry} from './entry-scene.js'
import {strikeDuration} from './strike-pose.js'
import {tramRun,gantryHeight} from './wheelshaft-layout.js'
import {isMineX,mineComponent} from './mines.js'
import {dungeonAt} from './dungeons.js'
import {concealedFrom} from './mastery-visibility.js'
import {CombatPaintPool} from './combat-paint.js'
import {poseClock,poseDue,occlude} from './visibility.js'
import {skyFlight} from './sky-flight.js'
import {cinematic} from './cinematic.js'
import {updateMining,clickMining} from './mining-ui.js'
import {updateMiningArt} from './mining-art.js'
import {syncStumps,updateWoodland,clickWoodland} from './woodland-ui.js'
import {updateDragon,labelDragon,petOptions} from './hatchling-art.js'
import {stepSkill,fieldActions} from './skill-actions.js'
import {fishingMarkers,clickFish} from './fishing-ui.js'
import {useScope,endScope,scopeZoom,scopeTravel,scopeLabels,scopeCamera,scopeCutaway} from './skywatch.js'
import {addFireGate} from './fire-gate-art.js'
import {updateVesperScene} from './vesper-scene.js'
import {frameVesper} from './vesper-camera.js'
import {vesperLift,pickVesperFloor} from './vesper-ground.js'
import {makeBinder} from './vesper-binders.js'
import {makeVesper} from './vesper-motion.js'
import {updateVesperContacts} from './vesper-light.js'
import {isVesperEffect,updateVesperAttacks} from './vesper-attacks.js'
import {updatePrison} from './vesper-art.js'
import {addIceDoor} from './ice-wall.js'
import {showVolley} from './ice-volley-art.js'
import {pickTower} from './district-picks.js'
import {missiles} from './ammunition-art.js'
import {spellTrail} from './spell-trail.js'
import {liveAlder} from './live-alder.js'
import {stridePhase} from './motion-phase.js'
import {playerHeight,playerScale} from './v2-gait.js'
import {INN,cutaway,shopOccludes} from './shop-sites.js';
import {physicalStrike} from './attack-physical.js'
import {specialistEffect} from './attack-specialist.js'
import {updateAttackHazards} from './attack-hazards.js'
import {bossEffect,updateWarnings} from './boss-art.js';
import {prepareVault} from './vault-prewarm.js'
import {createHall} from './ashen-hall/scene.js'
import {elevation} from './passes.js';
import {towerLevelAt} from './district-stairs.js'
import {gridCenter,gridSweep} from './navigation.js'
import {stairs as galleryStairs,floorName,galleryFloor,requiredRank,rankName,walkHeight} from './gallery.js'
import {fruitTarget,fruitRange} from './gallery.js'
import {tilePose,galleryPose} from './prediction.js'
const renderedTiles=new WeakMap()
function displayPose(a){
  const tile=renderedTiles.get(a)
  if(tile)return {...a,x:tile.x,z:tile.z,yaw:tile.yaw,shortcutY:tile.height??a.shortcutY}
  if(a?.gridPose)return {...a,x:a.gridPose.x,z:a.gridPose.z}
  const m=a?.gridMotion
  if(!m||m.fromX!==a.x||m.fromZ!==a.z)return a
  return {...a,x:a.x+(m.x-a.x)*m.progress,z:a.z+(m.z-a.z)*m.progress}
}
const artFloor=(x,z,upper=false)=>elevation(x,z,upper)+(upper?0:vesperLift(x,z))
const floorAt=a=>a.shortcutY??a.galleryY??a.towerY??artFloor(a.x,a.z,!!a.upper);
import {GLIDER} from './glider.js'
import {addGlider,showWing} from './glider-art.js'
import {addPasses} from './pass-art.js';
import {GATES} from './instances.js'
import {portalBounds} from './portal-art.js'
import {exitCutAway} from './mine-cutaway.js'
import {addArena} from './arena-art.js'
import {lootChest} from './loot-chest.js';
import {atmosphere} from './atmosphere.js';
import {fieldMark,contactShadows} from './field-marks.js'
import {makeMonster} from './monsters.js';
import {drawRecovery} from './underground-ui.js'
import {creatureArt} from './dungeon-creatures.js'
import {attachSculpt} from './beast-rig.js';
import {makeMoonclaw} from './moonclaw-art.js';
import {PACK_SIZE} from './pack-size.js'
import {cursorForAction} from './action-cursors.js'

// Ask the click handlers for their enabled menu rows without executing them.
function fieldCursor(view,hit,attackable){
  const g=view.game
  if(!hit||g.hero.hp<=0||view.skyTracking)return 'default'
  if(attackable)return cursorForAction('attack')
  if(view.scope)return 'default'
  const {kind,site,tree}=hit
  if(kind==='mining'||kind==='fish'){
    const fish=kind==='fish'
    if(fish?!g.fishing||g.fishing.active:!g.mining||g.mining.active===site.id)return 'pointer'
    if(fish){
      const f=g.fishing
      if(f.free<1||g.gold<(f.rods?.find(r=>r.id===f.rod)?.cost??0)+(f.baits?.find(b=>b.id===f.bait)?.cost??0))return 'default'
    }else if(site.ore&&g.usedSlots(g.bag)>=PACK_SIZE)return 'default'
    let enabled=false
    const inspect=rows=>{enabled=rows.some(row=>!!row[1])}
    if(fish)clickFish(view,hit,view.hover,inspect)
    else clickMining(view,hit,view.hover,inspect)
    return enabled?cursorForAction(fish?'fishing':site.ore?'mining':'smithing'):'default'
  }
  if(tree)return g.woodland?.axe&&g.woodland.wood>=tree.level?cursorForAction('woodcutting'):'default'
  if(kind==='fire')return g.selectedFood?cursorForAction('cooking'):'default'
  if(kind==='cinder'||kind==='keeper'||kind==='merchant'||g.travelers.some(a=>a.id===hit.id))return cursorForAction('talk')
  switch(kind){
    case 'bank':return cursorForAction('banking')
    case 'gate':
      if(hit.gate?.gantry)return cursorForAction('agility')
      if(hit.gate?.id==='mine-out-D'||hit.gate?.id==='mine-in-D')return cursorForAction('stairs')
      return 'pointer'
    case 'gallery':return cursorForAction('stairs')
    case 'skyOrb':return cursorForAction('aim')
    case 'loot':case 'exchange':case 'glider':case 'scope':return cursorForAction(kind)
    default:return 'pointer'
  }
}
import {arcaneFX} from './arcane-fx.js';
import * as T from 'three';
import {grassField} from './grass-field.js'
import {addRidges} from './scenic.js';
import {addInn} from './inn-art.js';
import {createWorld} from './world.js';
import {addStarterFinish} from './starter-finish.js';
import {lightActors,finishGear} from './actors.js';
import {icon} from './icons.js';

import {monsterScale} from './creature-size.js'
export {monsterScale}
import {booths,exchangeStops} from './town-sites.js';
const townSites=[GLIDER,
  ...booths.map((b,i)=>({...b,index:i,kind:'exchange',height:i?3.55:4.3,name:'Grand Exchange'})),
  {kind:'arena',x:0,z:72.8,height:4.3,name:'Duel Arena'}
];
const V=T.Vector3, clamp=T.MathUtils.clamp;
const eliteRange=32
import {sunspireKit} from './sunspire-kit.js'
function eliteBadge(tier,warning){
  const badge=document.createElement('div')
  const gold=tier==='Gold',color=gold?'#ffda78':'#e1edff'
  badge.style.cssText='display:flex;align-items:center;justify-content:center;gap:5px;width:max-content;margin:0 auto 2px;padding:2px 7px;border-radius:5px;background:#121725ee;font:700 13px/16px Arial;color:'+color
  const mark=document.createElement('span')
  mark.style.cssText='display:inline-block;width:14px;height:15px;background:'+color+';clip-path:polygon('+
    (gold?'5% 10%,50% 0,95% 10%,90% 64%,73% 84%,50% 100%,27% 84%,10% 64%':
    '50% 0,62% 34%,100% 37%,70% 60%,80% 98%,50% 77%,20% 98%,30% 60%,0 37%,38% 34%')+')'
  badge.append(mark,tier+' elite')
  if(warning){
    const alert=document.createElement('span')
    alert.style.cssText='color:#ffdeae;border-left:1px solid #cd674a;padding-left:5px'
    alert.textContent=warning.kind==='slam'?'Slam · Move out':'Strike · Sidestep'
    badge.style.background='#541e23f5'
    badge.append(alert)
  }
  return badge
}

// Reuse a terrain-following grid per simultaneous local warning. The marked
// footprint is a capsule for a line attack and a disk for a slam.
function eliteZone(scene){
  const geometry=new T.PlaneGeometry(1,1,24,12)
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:{span:{value:0},radius:{value:0},phase:{value:0}},
    vertexShader:`varying vec2 q;
      void main(){q=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 q;
      uniform float span,radius,phase;
      void main(){
        vec2 p=q*vec2(span+2.*radius,2.*radius);
        float d=length(vec2(max(abs(p.x)-span*.5,0.),p.y))/radius;
        if(d>1.)discard;
        float rim=smoothstep(.89,.94,d);
        float pulse=1.-smoothstep(.012,.048,abs(d-phase));
        gl_FragColor=vec4(mix(vec3(.96,.045,.025),vec3(1.,.80,.39),max(rim,pulse)),
          .32+.19*phase+.42*max(rim,pulse));
      }`
  })
  const mesh=new T.Mesh(geometry,material)
  mesh.renderOrder=8
  scene.add(mesh)
  return mesh
}
function updateEliteZones(view,rivals,h){
  const pool=view.eliteZones
  let count=0
  for(const a of rivals){
    const w=a.mineWarning??a.eliteWarning
    if(!w||(!a.eliteTier&&!a.mineSlot)||a.hp<=0||w.remaining<=0||Math.hypot(a.x-h.x,a.z-h.z)>eliteRange)continue
    const mesh=pool[count]??(pool[count]=eliteZone(view.scene))
    count++
    mesh.visible=true
    const uniforms=mesh.material.uniforms
    uniforms.phase.value=clamp(1-w.remaining/w.duration,0,1)
    const x=w.kind==='line'?w.fromX:w.x,z=w.kind==='line'?w.fromZ:w.z
    const key=[x,z,w.x,w.z,w.radius].join('/')
    if(mesh.userData.zone===key)continue
    mesh.userData.zone=key
    const len=Math.hypot(w.x-x,w.z-z),dx=len?(w.x-x)/len:1,dz=len?(w.z-z)/len:0
    uniforms.span.value=len
    uniforms.radius.value=w.radius
    const {position,uv}=mesh.geometry.attributes
    for(let i=0;i<position.count;i++){
      const u=(uv.getX(i)-.5)*(len+2*w.radius)+len/2,v=(uv.getY(i)-.5)*2*w.radius
      const X=x+u*dx-v*dz,Z=z+u*dz+v*dx
      position.setXYZ(i,X,artFloor(X,Z)+.11,Z)
    }
    position.needsUpdate=true
    mesh.geometry.computeBoundingSphere()
  }
  for(;count<pool.length;count++)pool[count].visible=false
}
const ground=new T.Plane(new V(0,1,0),0);
import {gearPalette} from './gear-colors.js';
import {ITEMS,SPELLS} from './game.js';

const spellInfo=new Map(Object.values(SPELLS).map(s=>[s.name,s]));
const spellTint={Spark:0x48eaff,'Gale lash':0xa0ffe9,'Venom thorn':0xb8ff29,Earthbreaker:0xde9854,
  Glacier:0x298cff,Enervate:0xe67db9,Thunderhead:0xffec53,Blight:0x48c436,Permafrost:0xa4faff,
  Eruption:0xff3914,Skyfall:0x8990ff,Balm:0x80ff98,Mend:0x36ffb8,Renewal:0xffdb58,
  Alderwatch:0x9bda75,'Dueling Grounds':0xff6073,Emberpost:0xff9738,Homeward:0xa576ff,'Ember':0xff5820,'Frostbind':0x75caff,'Soul siphon':0xbd68ff,'Void nova':0x903aff,
  'Briar knot':0x8bea45,'Sunder veil':0xff76da,'Blood tide':0xff244e,'Starfall':0xffcd42,'Eclipse':0x7955ff};
const crescent=new T.BufferGeometry();
{
  const positions=[],indices=[];
  for(let i=0;i<=24;i++){
    const u=i/24,angle=u*1.85-.45;
    for(const r of [1,1-.19*Math.sin(Math.PI*u)**.7])
      positions.push(r*Math.sin(angle),0,r*Math.cos(angle));
    const k=i*2;
    if(i)indices.push(k-2,k-1,k,k,k-1,k+1);
  }
  crescent.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  crescent.setIndex(indices);
}
const slash=new T.RingGeometry(.84,1,32,1,-1.36,2.72);
const ripple=new T.RingGeometry(.94,1,48);

// Cap the actual framebuffer, including high-DPI screens. All presets use
// native edge smoothing. Draw the scene once and keep HUD text at CSS resolution.
const presets={
  low:   {min:360000, start:600000, max:740000, ratio:1,    shadows:0},
  medium:{min:540000, start:950000, max:1250000,ratio:1.2,  shadows:.18},
  high:  {min:810000, start:1550000,max:2100000,ratio:1.5,  shadows:.115},
  ultra: {min:1320000,start:2500000,max:3400000,ratio:2,    shadows:.075}
};
function preference(name,fallback){
  try{return localStorage.getItem('riftmarch.'+name)??fallback}catch{return fallback}
}
function remember(name,value){
  try{localStorage.setItem('riftmarch.'+name,String(value))}catch{}
}
// Keep actor order stable. Warnings and selected targets can be outside the camera.
function frameActors(view,g,h,observation,nearby){
  const actors=[],warnings=[],eliteWarnings=[],visibleRivals=[]
  let target
  const include=a=>{
    if(a.species&&a.hp<=0)return false
    if(a.boss)return observation?nearby(a):Math.hypot(a.x-h.x,a.z-h.z)<=(dungeonAt(h.x)?132:44)
    // All five anchors stay visible from the opposite side of the pentagon.
    if((a.form==='binder'||a.form==='iceMage')&&/^ward[0-4]$/.test(a.id))return Math.hypot(a.x-h.x,a.z-h.z)<=49
    if(a.name==null||(!nearby(a)&&!(a.eliteTier&&Math.hypot(a.x-h.x,a.z-h.z)<=eliteRange)))return false
    if(a===h||a===g.merchant||a.id===g.targetId)return true
    const p=view.project(a,1)
    return p.visible&&p.x>=-100&&p.x<=view.w+100&&p.y>=-140&&p.y<=view.h+140
  }
  const add=a=>{if(include(a))actors.push(a)}
  add(h)
  if(g.area==='wild'){
    for(const a of g.townMerchants)add(a)
    if(g.innkeeper)add(g.innkeeper)
  }else add(g.merchant)
  for(const a of g.travelers)add(a)
  if(g.adventurers)for(const a of g.adventurers)add(a)
  for(const a of g.rivals){
    if(concealedFrom(g.hero,a))continue
    if(a.warning)warnings.push(a)
    if(a.eliteWarning||a.mineWarning)eliteWarnings.push(a)
    if(a.id===g.targetId&&a.hp>0)target=a
    if(include(a)){actors.push(a);visibleRivals.push(a)}
  }
  return {actors,warnings,eliteWarnings,visibleRivals,target}
}

// Appearance and equipment records can change in place between frames.
function matchesSnapshot(value,snapshot){
  if(value===snapshot)return true
  if(!value||!snapshot||typeof value!=='object'||typeof snapshot!=='object'||Array.isArray(value)!==Array.isArray(snapshot))return false
  let count=0
  for(const key in value)if(Object.hasOwn(value,key)){
    if(!Object.hasOwn(snapshot,key)||!matchesSnapshot(value[key],snapshot[key]))return false
    count++
  }
  for(const key in snapshot)if(Object.hasOwn(snapshot,key))count--
  return count===0
}
function matchesArt(key,actor,face,gear,inactive){
  return key.species===actor.species&&(!actor.species||key.name===actor.name&&key.style===actor.style&&key.eliteTier===actor.eliteTier&&key.form===actor.form&&key.biome===actor.biome&&
    key.dragonType===actor.dragonType&&key.boss===actor.boss)&&matchesSnapshot(face,key.face)&&
    matchesSnapshot(gear,key.gear)&&matchesSnapshot(inactive,key.inactive)
}
// Preserve each resident's colours while keeping their look stable across visits.
function townLook(a){
  const seed=Array.from(String(a.rosterId??a.id??a.name)).reduce((n,c)=>(Math.imul(31,n)+c.charCodeAt(0))>>>0,17)
  const sex=seed%2
  return {sex,hair:(seed>>>4)%6,hairColor:(seed>>>9)%8,skin:(seed>>>6)%7,
    eyes:(seed>>>3)%7,beard:sex?0:(seed>>>12)%5,cloth:a.color}
}
const noInactive=[]
function gateCaption(gate,level,menu=false,combat){
  const {name,id,kind,requiredAgility:need}=gate
  if(gate.toX===700)return menu?'Enter '+name+' · Brutal PvP · No safe zone':name+' · Brutal'
  if(need){
    const route=name.replace(/ [-·] Agility \d+$/,'')
    return (menu?'Use ':'')+route+' · Agility '+need+(level<need?' (you: '+level+')':'')
  }
  if(/^mine-(in|out)/.test(id)){
    const place=name.replace(/^Leave /,'').replace(/ - [A-G]$/,'')
    return (id.startsWith('mine-out')?(gate.ladder?'Climb up from ':'Leave '):(gate.ladder?'Climb down to ':'Enter '))+place+(menu&&gate.recommended?' · Hunting '+gate.recommended:'')
  }
  if(gate.minCombat){
    const title=name.split(' · ')[0]
    const req='Combat '+gate.minCombat+'+'
    const short=title+' · '+req
    if(!menu)return short+(combat<gate.minCombat?' · Locked':' · Team PvE')
    return 'Enter '+short+(combat<gate.minCombat?' (you '+combat+')':'')+' · 1–5 · Team '+gate.recommended+' · Foes '+gate.foeRange
  }
  if(menu&&gate.foeRange)return 'Enter '+name+' · Foes '+gate.foeRange
  if(!menu||gate.mineNote||kind==='exit'||kind==='objective'||/^(Leave|Return|Exit) /.test(name))return name
  return (kind==='stair'||kind==='lift'?'Use ':'Enter ')+name
}

export class View {
  constructor(container,game,prepared){
    this.game=game; this.container=container;
    this.time=0;this.resetCamera();
    this.shadowIds=Array.from({length:24},()=>({index:0,id:null}))
    this.shadowPositions=new Float64Array(48)
    this.shadowCount=0
    this.motionShadowAt=0
    this.shadowSlowTime=this.shadowRecoveryTime=0
    this.tags=new Map();this.models=new Map();this.activeModels=new Set();this.nextModels=new Set();this.inactiveModels=new Set();this.effects=[];this.drops=new Map();
    this.hits=[];this.keys=new Set();
    this.scene=prepared?.scene??new T.Scene();
    this.eliteZones=[];
    this.scene.background=new T.Color(0xa9c5e8);
    this.camera=new T.PerspectiveCamera(47,1,.15,620);
    this.ray=new T.Raycaster();
    let r=new T.WebGLRenderer({antialias:true,alpha:false})
    // Four samples per pixel can stall a CPU renderer on the first frame.
    // Recreate only the software context, before textures or models upload.
    const gl=r.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info')
    this.software=!!info&&/swiftshader|llvmpipe|software rasterizer|microsoft basic render/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
    const saved=preference('quality',this.software?'low':'ultra')
    if(this.software&&saved==='low'&&gl.getContextAttributes()?.antialias){
      r.dispose()
      r.forceContextLoss()
      r=new T.WebGLRenderer({antialias:false,alpha:false})
    }
    this.renderer=r
    this.quality=Object.hasOwn(presets,saved)?saved:'ultra';
    this.adaptiveQuality=preference('adaptive-quality','true')!=='false';
    this.portraitLight=preference('portrait-light','true')!=='false';
    this.weatherEffects=preference('weather-effects','false')==='true';
    this.fogEffects=preference('fog-effects','false')==='true';
    lightActors(this.portraitLight);
    r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;
    r.shadowMap.autoUpdate=false;

    const canvas=r.domElement;
    canvas.style.cssText='width:100%;height:100%;display:block;touch-action:none;user-select:none';
    this.layer=document.createElement('div');
    this.layer.style.cssText='position:absolute;inset:0;pointer-events:none;overflow:hidden;user-select:none';
    container.append(canvas,this.layer);if(game.online)this.flyCamera=cinematic(this,game);
    this.world=prepared?.world??createWorld(this.scene);
    this.inn=addInn(this.scene);
    this.ranges=addRidges(this.scene);
    this.grass=grassField(this.scene);
    addGlider(this.scene)
    this.climbs=addPasses(this.scene);
    this.walkSurfaces=this.climbs.concat(this.world.pilotTerrain??[]);
    this.leaves=new T.Group();
    this.scene.add(this.leaves);
    addStarterFinish(this.leaves);
    this.arena=addArena(this.scene);
    this.fishingLabels=fishingMarkers(this.scene,floorAt)
    // Draw only the obscured part of the hero through intact scenery.
    this.behindMaterial=new T.MeshBasicMaterial({color:0xffdf86,depthFunc:T.GreaterDepth,depthWrite:false});
    this.behind=new T.SkinnedMesh(undefined,this.behindMaterial);
    this.behind.frustumCulled=false;
    this.behind.renderOrder=20;
    const sun=this.sun=new T.DirectionalLight(0xffe1b3,3.05);
    sun.castShadow=true;
    Object.assign(sun.shadow.camera,{left:-17,right:17,bottom:-17,top:17,near:.5,far:75});
    sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.00025;sun.shadow.normalBias=.05;sun.shadow.radius=1.25;
    this.ambient=new T.HemisphereLight(0xc6dcff,0xb5a3a0,1.78);
    this.scene.add(sun,sun.target,this.ambient);
    this.weatherStep=atmosphere(this.scene,sun,()=>this.weatherEffects,this.ambient);
    if(preference('graphics-trial','false')==='true')this.quality='ultra';
    this.contacts=contactShadows()
    this.scene.add(this.contacts)
    this.contactPositions=new Float64Array(128*3).fill(NaN);
    this.playerRing=fieldMark(.78,'hero',.92)
    this.enemyRing=fieldMark(.81,'enemy',1)
    this.marker=fieldMark(.42,'walk',1)
    this.scene.add(this.playerRing,this.enemyRing,this.marker)
    this.gem=new T.OctahedronGeometry(1);
    this.combatPaint=new CombatPaintPool()
    this.combatPaint.warm(this.renderer,this.camera,this.scene,this.gem)
    this.mats=new Map();
    this.setQuality(this.quality);this.bind(canvas);
    this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(container);
  }
  setTrial(on){
    if(!on&&this.outfitCamera?.sample)this.previewOutfit();
    this.trial=!!on;
    this.applyLocalLook();
    remember('graphics-trial',this.trial);
  }
  applyLocalLook(){
    const on=this.trial;
    this.world.setTrial(true,on);
    for(const mesh of this.arena.children){
      mesh.material=mesh.userData.arenaSurface?.(this.world.surface)??this.world.surface;
      if(mesh.userData.trial)mesh.visible=on;
    }
    if(this.localTrial===on)return;
    this.localTrial=on;
    finishGear(on);
    this.leaves.visible=on;
    this.ambient.color.setHex(on?0xfff9ed:0xc6dcff);
    this.ambient.groundColor.setHex(on?0xa9adba:0xb5a3a0);
    this.ambient.intensity=on?1.68:1.78;
    this.nextShadow=0;
  }
  setAdaptiveQuality(on){
    this.adaptiveQuality=!!on
    remember('adaptive-quality',this.adaptiveQuality)
    this.setQuality(this.quality)
  }
  setPortraitLight(on){
    this.portraitLight=!!on;
    lightActors(this.portraitLight);
    remember('portrait-light',this.portraitLight);
  }
  setFogEffects(on){
    this.fogEffects=!!on;
    remember('fog-effects',this.fogEffects);
  }
  setWeatherEffects(on){
    this.weatherEffects=!!on;
    remember('weather-effects',this.weatherEffects);
  }
  setQuality(name){
    if(!Object.hasOwn(presets,name))return;
    this.quality=name;
    this.setTrial(name==='ultra');
    const profile=presets[name];
    this.rateSamples=this.rateTotal=this.slowWindows=this.nextShadow=this.fastWindows=0;
    this.underLoad=false;this.recovery=0;
    this.budget=profile.start;
    this.setShadows(!!profile.shadows);
    this.resize();
    remember('quality',name);
  }
  scheduleShadows(time,profile,actors,h){
    const map=this.renderer.shadowMap
    if(!map.enabled)return
    const positions=this.shadowPositions,ids=this.shadowIds
    const slow=this.underLoad||this.slowWindows>=2
    // Match the interpolated player, not the 600 ms tile endpoint. A reused
    // shadow pass otherwise leaves the old silhouette behind during a run.
    const foot=renderedTiles.get(h)??h.gridPose??h
    const stride=(foot.x-this.castX)**2+(foot.z-this.castZ)**2
    const lift=foot.height??h.shortcutY??h.towerY??0
    const walking=this.castX==null||stride>.055**2||Math.abs(lift-this.castY)>.05
    if(!walking&&!map.needsUpdate&&time<this.nextShadow){
      if(slow||time+1e-9<this.motionShadowAt)return
      let moved=false
      for(let i=0;i<this.shadowCount;i++){
        const a=actors[ids[i].index]
        if(!a||a.id!==ids[i].id)continue
        const p=renderedTiles.get(a)??a.gridPose??a
        const dx=p.x-positions[2*i],dz=p.z-positions[2*i+1]
        if(dx*dx+dz*dz>=.08*.08){moved=true;break}
      }
      if(!moved)return
    }
    map.needsUpdate=true
    this.castX=foot.x;this.castZ=foot.z;this.castY=lift
    this.nextShadow=time+Math.max(profile.shadows,this.slowWindows>=2?.16:0)
    this.motionShadowAt=time+.05
    // Only nearby actors can advance the normal refresh. Keep snapshots
    // in fixed storage and ignore slots that changed actor since capture.
    let n=0
    for(let i=0;i<actors.length&&n<ids.length;i++){
      const a=actors[i]
      if(a.hp<=0||(a.x-h.x)**2+(a.z-h.z)**2>64)continue
      const p=renderedTiles.get(a)??a.gridPose??a
      ids[n].index=i;ids[n].id=a.id
      positions[2*n]=p.x;positions[2*n+1]=p.z
      n++
    }
    this.shadowCount=n
  }
  setShadows(on){
    this.shadowSlowTime=this.shadowRecoveryTime=0;
    this.nextShadow=this.motionShadowAt=this.shadowCount=0;
    this.castX=this.castY=this.castZ=null;
    this.sun.castShadow=this.renderer.shadowMap.enabled=on;
    this.contacts.material.opacity=on?.46:.61
    this.contactMatrix=new T.Matrix4().makeScale(on?.86:1.16,1,on?.86:1.04)
    this.contactPositions.fill(NaN)
    this.renderer.shadowMap.needsUpdate=on;
  }
  previewOutfit(sample=null){
    if(this.outfitCamera){
      const {yaw,zoom,pitch}=this.outfitCamera;
      Object.assign(this,{yaw,zoom,pitch,outfitCamera:null});
      return;
    }
    const {yaw,zoom,pitch}=this;
    this.outfitCamera={yaw,zoom,pitch,sample};
    this.yaw=this.game.hero.yaw+.27;
    this.pitch=.21;
    this.zoom=this.w<560?2.05:2.45;
  }
  resize(){
    this.w=this.container.clientWidth||1;this.h=this.container.clientHeight||1;
    this.camera.aspect=this.w/this.h;
    this.camera.updateProjectionMatrix();
    const ratio=Math.min(Math.max(devicePixelRatio,this.quality==='ultra'?1.4:1),presets[this.quality].ratio,Math.sqrt(this.budget/(this.w*this.h)));
    // setPixelRatio followed by setSize reallocates the back buffer twice.
    if(this.renderer.getPixelRatio()!==ratio||this.renderW!==this.w||this.renderH!==this.h){
      this.renderer.setDrawingBufferSize(this.w,this.h,ratio);
      this.renderW=this.w;this.renderH=this.h;
    }
  }
  setZoom(n){if(this.scope){scopeZoom(this,n/this.zoom);return}this.zoom=clamp(n,.31,this.outfitCamera?2.6:2.7)}
  get firstPerson(){return !this.scope&&!this.outfitCamera&&this.zoom>=2.699}
  zoomBy(n){this.setZoom(this.zoom+n)}
  resetCamera(){endScope(this);this.outfitCamera=null;this.yaw=0;this.zoom=1;this.pitch=.443;this.framing=1;this.undergroundLift=0;this.manualPitch=false}
  orbit(horizontal,vertical){
    if(this.scope){
      const s=this.scope
      s.yaw+=horizontal/s.zoom
      s.pitch=clamp(s.pitch+vertical/s.zoom,-.5,1.569)
      return
    }
    if(vertical&&!this.manualPitch){
      this.pitch+=this.undergroundLift||0
      this.undergroundLift=0;this.manualPitch=true
    }
    this.yaw+=horizontal;
    this.pitch=clamp(this.pitch+vertical,-.72,1.37);
  }
  bind(c){
    const pointers=new Map();
    let drag=false,gap=0,touchStart=0;
    const span=()=>{const [a,b]=[...pointers.values()];return a.distanceTo(b)};
    const point=e=>{const b=c.getBoundingClientRect();return new T.Vector2(e.clientX-b.left,e.clientY-b.top)};
    c.oncontextmenu=e=>e.preventDefault();
    c.addEventListener('wheel',e=>{e.preventDefault();if(this.scope&&!e.ctrlKey)return scopeTravel(this,-e.deltaY*(e.deltaMode?16:1));this.zoomBy(-Math.sign(e.deltaY)*.09)},{passive:false});
    c.onpointerdown=e=>{
      c.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId,point(e));drag=pointers.size>1;
      touchStart=e.timeStamp;
      if(pointers.size===2)gap=span();
    };
    c.onpointermove=e=>{
      const p=point(e),prev=pointers.get(e.pointerId);
      if(!prev){this.hover=p;return}
      if(!drag&&p.distanceTo(prev)<9)return;
      drag=true;this.hover=null;pointers.set(e.pointerId,p);
      if(pointers.size===2){const d=span();if(gap>1)this.setZoom(this.zoom*d/gap);gap=d}
      else this.orbit((prev.x-p.x)*.007,(p.y-prev.y)*.005);
    };
    c.onpointerleave=()=>this.hover=null;
    c.onpointercancel=e=>pointers.delete(e.pointerId);
    c.onpointerup=e=>{
      const held=e.pointerType==='touch'&&e.timeStamp-touchStart>=450;
      if(pointers.delete(e.pointerId)&&!drag&&e.button!==1)this.click(point(e),e.button===2||held);
    };
  }
  pick(p){
    if(!p)return null;
    let padded=null,best=Infinity,direct=null,combat=null;
    for(const h of this.hits){

      const dx=Math.max(h.l-p.x,0,p.x-h.r),dy=Math.max(h.t-p.y,0,p.y-h.b);
      if(!dx&&!dy){
        // A boar's screen rectangle can cover a ladder. Keep the near
        // rungs selectable while preserving attack priority at the edges.
        if(h.mineCenter&&Math.abs(p.x-h.mineCenter.x)<=18&&Math.abs(p.y-h.mineCenter.y)<=16)return h
        if(!combat&&h.kind==='rival'&&this.game.canFight(this.game.rivals.find(a=>a.id===h.id)))combat=h
        direct??=h
        continue
      }
      if(h.kind!=='rival')continue;
      const d=dx*dx+dy*dy;
      if(d<best&&d<=(this.w<700?12:7)**2){best=d;padded=h}
    }
    return combat||direct||padded;
  }
  click(p,right=false){
    const g=this.game
    if(this.skyTracking||g.hero.hp<=0)return
    const hit=this.pick(p)
    if(this.scope){
      if(right)endScope(this)
      else if(hit&&fruitTarget(g.rivals.find(a=>a.id===hit.id)))g.tomato(hit.id)
      return
    }
    const walk=()=>this.walkAt(p)
    const choose=rows=>fieldActions(this,p,rows,right,walk)
    if(hit?.kind==='keeper'||hit?.kind==='cinder')return fieldActions(this,p,petOptions(g),true,walk)
    const player=hit?.kind==='rival'&&g.rivals.find(a=>a.id===hit.id)
    if(player){
      const box=this.renderer.domElement.getBoundingClientRect()
      const ids=new Set(this.hits.filter(q=>q.kind==='rival'&&p.x>=q.l&&p.x<=q.r&&p.y>=q.t&&p.y<=q.b).map(q=>q.id))
      const others=g.rivals.filter(a=>a!==player&&a.hp>0&&!a.dormant&&ids.has(a.id))
      if(right)others.sort((a,b)=>Number(b.id===g.targetId)-Number(a.id===g.targetId)||String(a.id).localeCompare(String(b.id)))
      const tomato=g.hero.galleryY&&fruitTarget(player)?()=>g.tomato(player.id):null
      const entrance=right&&this.hits.find(q=>q.mineCenter&&p.x>=q.l&&p.x<=q.r&&p.y>=q.t&&p.y<=q.b)?.gate
      const climb=entrance&&[gateCaption(entrance,g.agilityLevel,true),()=>g.enterGate(entrance.id)]
      if(this.onPlayerMenu)return this.onPlayerMenu(player,p.x+box.left,p.y+box.top,others,{right,walk,tomato,climb,cancelPending:()=>{this.pendingSkill=this.pendingCut=null}})
      return choose(g.canFight(player)?[['Attack',()=>g.target(player.id)]]:[])
    }
    if(hit?.kind==='mining')return clickMining(this,hit,p,choose)
    if(hit?.kind==='fish')return clickFish(this,hit,p,choose)
    if(hit?.tree)return choose([['Cut '+hit.tree.name,()=>clickWoodland(this,hit,p,false)]])
    if(hit?.kind==='fire')return choose(g.selectedFood?[['Cook',()=>clickWoodland(this,hit,p,false)]]:[])
    if(!hit)return choose([])
    const {id,index}=hit
    if(g.travelers.some(a=>a.id===id))return choose([['Talk to',()=>g.visitTraveler(id)]])
    switch(hit.kind){
      case 'skyOrb':return choose([['Aim sky orb',()=>{this.pendingScope=null;g.aimSkyOrb?.()}]])
      case 'scope':return choose([['Use telescope',()=>useScope(this,hit.site)]])
      case 'gallery':return choose([['Use stairs',()=>g.galleryStairs(index)]])
      case 'glider':return choose([['Choose flight',()=>{
        if(Math.hypot(g.hero.x-GLIDER.x,g.hero.z-GLIDER.z)>2.3){
          g.walk(GLIDER.x,GLIDER.z)
          g.log('Click the glider again at the launch point to choose a flight.')
          return
        }
        const box=this.renderer.domElement.getBoundingClientRect()
        this.onGateMenu?.(GLIDER,p.x+box.left,p.y+box.top)
      }]])
      case 'gate':{
        const gate=hit.gate
        const choices=[[gateCaption(gate,g.agilityLevel,true,g.hero.level),()=>g.enterGate(gate.id)]]
        if(gate.gantry||gate.id==='mine-out-D'||gate.id==='mine-in-D'){
          const info=gate.gantry?'A service run above the pumps. Requires Agility 28.':
            gate.id==='mine-out-D'?'The tram tunnel climbs back to the Wilderness.':'A sloping tunnel leads into the Wheelshaft waterworks.'
          choices.push(['Examine',()=>g.log(info)])
        }
        return choose(choices)
      }
      case 'exchange':return choose([['Grand Exchange',()=>g.walk(exchangeStops[index].x,exchangeStops[index].z)]])
      case 'arena':return choose([['Walk to Duel Arena',()=>g.visitArena()]])
      case 'loot':return choose([['Inspect loot',()=>g.inspectLoot(id)],['Take all',()=>g.takeAll(id)]])
      case 'bank':return choose([['Bank',()=>g.bank()]])
      case 'merchant':return choose([['Talk to',()=>g.target(id)]])
      default:return choose([])
    }
  }
  walkAt(p){
    const g=this.game
    this.goal=null
    if(this.stairUI?.click(p))return
    this.ray.setFromCamera({x:2*p.x/this.w-1,y:1-2*p.y/this.h},this.camera);
    if(g.hero.galleryY){
      const y=galleryFloor(g.hero.galleryY)
      // The visible tread wins when two elevations overlap on screen.
      for(let i=y===10?5:0;i>=0;i--){
        const height=y+.4*i
        const v=this.ray.ray.intersectPlane(new T.Plane(new V(0,1,0),-height),new V())
        if(v&&walkHeight(v.x,v.z,y)===height){
          if(g.walk(v.x,v.z)!==false)this.goal={x:v.x,z:v.z,upper:false,galleryY:height,time:this.time}
          break
        }
      }
      return
    }
    const hits=this.ray.intersectObjects(this.vaultHall?.root.visible?this.vaultHall.floors:this.walkSurfaces,false);
    const surface=pickTower(hits,g.hero)??hits.find(hit=>!hit.object.userData.tower);
    const v=surface?.point??this.ray.ray.intersectPlane(ground,new V());
    if(v){
      const upper=surface?.object.userData.upper===true;
      const info=surface?.object.userData;
      const towerY=info?.tower===true&&v.y>info.padY+.001?v.y:undefined;
      if(!upper&&towerY==null)pickVesperFloor(this.ray.ray,v,elevation)
      if(towerY==null)g.walk(v.x,v.z,upper);
      else g.walk(v.x,v.z,upper,towerY);
      this.goal={x:v.x,z:v.z,upper,towerY,time:this.time};
    }
  }
  ring(radius,color,opacity){
    const o=new T.Mesh(new T.RingGeometry(radius-.045,radius,48),new T.MeshBasicMaterial({color,opacity,transparent:true,depthWrite:false}));
    o.rotation.x=-Math.PI/2;o.visible=false;this.scene.add(o);return o;
  }
  place(o,a){
    a=displayPose(a)
    o.visible=!!a;if(a)o.position.set(a.x,floorAt(a)+.105,a.z);
    if(a)o.rotation.x=a.towerY!=null?-Math.PI/2:-Math.PI/2-Math.atan(artFloor(a.x,a.z+.5,!!a.upper)-artFloor(a.x,a.z-.5,!!a.upper));
  }
  project(a,y=0){
    a=displayPose(a)
    return this.projectAt(a,y+floorAt(a))
  }
  projectAt(a,height){
    const p=(this.labelPoint??=new V()).set(a.x,height,a.z).project(this.camera)
    return {x:(p.x+1)*this.w*.5,y:(1-p.y)*this.h*.5,visible:p.z<1&&p.z>-1};
  }
  cameraStep(dt,h){
    h=displayPose(h)
    if(this.outfitCamera&&(h.moving||h.hp<=0||this.game.targetId||h.hurt>0))this.previewOutfit();
    const held=k=>Number(this.keys.has('Key'+k));
    this.orbit((Math.max(held('D'),held('E'))-Math.max(held('A'),held('Q')))*dt*1.9,
      (held('W')-held('S'))*dt*1.15);
    if(scopeCamera(this,h))return
    // On entry look along the ramp instead of through the back of the arch.
    const pocket=h.x>=670&&h.x<=730?700:h.x>=470&&h.x<=530?500:0;
    if(pocket!==this.inPocket){
      if(pocket){
        if(!this.inPocket)this.outdoorYaw=this.yaw;
        if(Math.abs(Math.sin(this.yaw))<.68&&Math.cos(this.yaw)>0)this.yaw=1.43;
      }else if(this.inPocket)this.yaw=this.outdoorYaw;
      this.inPocket=pocket;
      for(const climb of this.climbs)climb.visible=!pocket;
    }
    const x=Math.sin(this.yaw),z=Math.cos(this.yaw),cam=this.camera;
    let framing=h.glider?1.34:1;
    for(const a of this.game.rivals)if((a.boss||a.dragonType)&&a.hp>0){
      const close=clamp((39-Math.hypot(a.x-h.x,a.z-h.z))/18,0,1);
      framing=Math.max(framing,1+close*(a.boss==='dragon'?(a.warning?.name==='Skyfall slam'?4.34:3.45):a.boss==='titan'?1.38:a.dragonType==='hydra'?.55:a.dragonType==='twin'?.16:0));
    }
    this.framing=(this.framing||1)+(framing-(this.framing||1))*(1-Math.exp(-dt*3));
    const radius=Math.hypot(10.3,6.65)*this.framing/this.zoom;
    // Below the horizon, tilt the lens instead of orbiting underground.
    // A higher default underground view separates the runner from the pack.
    // Manual tilt takes over at the visible angle, without snapping the lens.
    const underground=!this.manualPitch&&!this.outfitCamera&&(isMineX(h.x)||dungeonAt(h.x))
    const lift=underground?.275*clamp((2.4-this.zoom)/.9,0,1):0
    this.undergroundLift=(this.undergroundLift||0)+(lift-(this.undergroundLift||0))*(1-Math.exp(-dt*6))
    const up=Math.max(0,-this.pitch),orbit=Math.max(0,this.pitch+this.undergroundLift)
    let dist=radius*Math.cos(orbit)
    const alt=1+Math.max(.55,radius*Math.sin(orbit))
    // Start easing before the lens reaches the fountain. The shallow arc
    // avoids a sudden jump at a tangent, especially at maximum zoom-out.
    if(Math.abs(h.x)<dist+5&&Math.abs(h.z-20)<dist+5){
      const along=-h.x*x+(20-h.z)*z,across=Math.abs(h.x*z+(20-h.z)*x)
      if(along>0&&across<4.5){
        const entry=Math.max(2,along-2.7+Math.min(across,2.7)**2/5.4)
        const clearance=1+(alt-1)*entry/dist
        const blend=(1-T.MathUtils.smoothstep(across,2.7,4.5))*
          (1-T.MathUtils.smoothstep(clearance,5.65,6.65))*T.MathUtils.smoothstep(along,0,2.6)
        dist-=Math.max(0,dist-entry)*blend
      }
    }
    // Leave room for the belt at close zoom and in landscape phone windows.
    const bias=(.157+.07*clamp(this.framing-1,0,1))*Math.min(1,this.h/730)*clamp(2-this.zoom,.35,1)*Math.min(1,orbit/.5);
    const y=floorAt(h);
    // Keep the entire sight line above a rising slope, including the crest.
    let rise=alt-1;
    // Clear the exit arch and perimeter cliffs on arrival in a pocket zone.
    if(pocket){
      const cx=pocket;
      const along=(cx-h.x)*x+(-18-h.z)*z;
      const across=Math.abs((cx-h.x)*z-(-18-h.z)*x);
      if(along>0&&along<dist&&across<2.7)
        rise=Math.max(rise,dist*1.52*(1-clamp((across-1.5)/1.2,0,1)));
      for(let i=1;i<=12;i++){
        const t=i/12,r=Math.max(Math.abs(h.x+x*dist*t-cx),Math.abs(h.z+z*dist*t+40));
        if(r>23)rise=Math.max(rise,Math.min(8,(r-23)*2)/t);
      }
    }
    // Move the eye above the runner near a mine wall. Retain vertical
    // clearance and ignore low cover, which is part of the floor mesh.
    const component=isMineX(h.x)?mineComponent(h.x,h.z):null
    if(component!==null&&!this.outfitCamera){
      for(let d=.2;d<dist+.4;d+=.2){
        if(mineComponent(h.x+x*d,h.z+z*d)===component)continue
        dist=Math.min(dist,Math.max(0,d-.4))
        break
      }
    }
    const samples=Math.min(64,Math.max(10,Math.ceil(dist/.65)))
    for(let step=1;step<=samples;step++){
      const t=step/samples;
      const ground=artFloor(h.x+x*dist*t,h.z+z*dist*t,!!h.upper);
      // A high cliff should move the lens inward instead of launching it skyward.
      if(ground>y+1+rise*t-.35&&t*dist>1.6){
        const f=(step-1)/samples
        dist*=f;rise*=f;break
      }
      rise=Math.max(rise,(ground-y-.45)/t+.96);
    }
    cam.position.set(h.x+x*dist,y+1+rise,h.z+z*dist);
    cam.rotation.set(bias+up-Math.atan2(rise,dist),this.yaw,0,'YXZ');
    frameVesper(this,h,y,dt)
    // Only the guided grotto shot follows the aisle. The ordinary chase
    // camera would rise through the arch as the runner passes the first sill.
    const review=this.game.ownerReview;
    if(review?.active==='06-grotto'&&review.demo?.status==='playing'&&!this.outfitCamera&&
      Math.abs(h.x-140)<3&&h.z< -249.73&&h.z>=-279.1){
      const mix=T.MathUtils.smoothstep(-h.z,249.73,255.5);
      // Both mouths have 4 u clear above the Y 5.8 pad. Stay 0.8 u below
      // that limit and keep the far mouth visible above the runner's head.
      cam.position.x+=(140-cam.position.x)*mix;
      cam.position.y+=(9-cam.position.y)*mix;
      cam.position.z+=(h.z+5.8-cam.position.z)*mix;
      cam.rotation.set(cam.rotation.x+(-.18-cam.rotation.x)*mix,Math.atan2(x,z)*(1-mix),0,'YXZ');
    }
    // Close the final distance to eye height without passing through the helmet.
    if(!this.outfitCamera&&this.zoom>1.8){
      const blend=T.MathUtils.smoothstep(this.zoom,1.8,2.699)
      cam.position.lerp(new V(h.x,y+playerHeight*.9,h.z),blend)
      cam.rotation.set(cam.rotation.x+(-this.pitch-cam.rotation.x)*blend,this.yaw,0,'YXZ')
    }
    cam.updateMatrixWorld();
    this.scene.userData.updateGrotto?.(h,cam);
    // Snap the sun's projection in light space. Camera orbit must not
    // move the sampling grid across roofs or walls as the player turns.
    const focus=this.sun.target.position.set(h.x,y,h.z)
    const side=this.sunSide??=new V(-12,0,21).normalize()
    const sunVertical=this.sunUp??=new V(-21,21,-12).normalize().cross(side)
    const {camera,mapSize}=this.sun.shadow
    const texelSize=(camera.right-camera.left)/mapSize.x
    for(const axis of [side,sunVertical]){
      const d=focus.dot(axis)
      focus.addScaledVector(axis,Math.round(d/texelSize)*texelSize-d)
    }
    this.sun.position.copy(focus).add(this.sunOffset??=new V(-21,21,-12))
  }

  tag(id){
    if(!this.tags.has(id)){
      const el=document.createElement('div');
      el.style.cssText='position:absolute;top:0;left:0;white-space:nowrap;color:#fff3d3;font:bold 13px Georgia,serif;text-align:center;text-shadow:1px 1px 2px #120a04,-1px -1px 2px #120a04,0 2px 3px black,0 0 4px #150d08';
      this.layer.append(el);this.tags.set(id,el);
    }
    return this.tags.get(id);
  }
  labels(all,frame){
    const g=this.game,h=g.hero,occupied=[],active=new Set(),hits=[];
    const ht=this.project(h,2.3),hb=this.project(h);
    occupied.push([ht.x-(hb.y-ht.y)*.35,ht.y,ht.x+(hb.y-ht.y)*.35,hb.y]);
    const objects=all.map(a=>({a,kind:a===h?'hero':a.adventurer?'adventurer':a===g.innkeeper||a===g.merchant||a.shopLabel||g.travelers.includes(a)?'merchant':a===g.vault?'bank':a.items?'loot':'rival',d:Math.hypot(a.x-h.x,a.z-h.z)}));
    const priority=({a,d})=>a.eliteTier&&d<=eliteRange?(a.eliteWarning?4:2):a.id===g.targetId?3:0
    objects.sort((a,b)=>priority(b)-priority(a)||a.d-b.d);
    let count=0;
    for(const {a,kind,d} of objects){
      if(a.hp<=0)continue;
      const loot=kind==='loot',hero=kind==='hero',merchant=kind==='merchant',enemy=kind==='rival';
      const bank=kind==='bank';
      if(a.adventurer&&d>16||bank&&d>29)continue
      const pose=displayPose(a),floor=floorAt(pose)
      const top=loot?1.05:bank?2.04:!a.species?playerHeight+.1:a.boss==='dragon'?21:
        a.name==='Iron wardens'?2.58:a.name==='Marshal Venn'?3.02:({boar:1.9,spider:1.55,skeleton:2.6,giant:2.6}[a.form]||2.38)*monsterScale(a)
      const p=this.projectAt(pose,floor+top),foot=this.projectAt(pose,floor)
      if(a.boss&&foot.visible){
        p.y=Math.max(84,p.y);p.x=foot.x
        // Keep the dragon name and telegraph clear of the central Wilderness badge.
        if(a.boss==='dragon'&&p.y<120&&Math.abs(p.x-this.w/2)<150){
          if(this.w>=860)p.x=this.w/2+164
          else p.y=160
        }
      }
      if(!foot.visible||foot.y<0||p.y>this.h||p.x<0||p.x>this.w)continue;
      // Keep player feedback, current targets, allies and encounter warnings.
      // Background activity behind the wall should not fill the gate entrance.
      if(!hero&&!loot&&!a.boss&&!a.eliteTier&&a.id!==g.targetId&&
         !(a.player&&g.sameParty('hero',a.id))&&this.world.behindGate?.(pose,floor,top))continue;
      const w=Math.max(loot?24:15,(foot.y-p.y)*(loot?.85:.32),this.h*this.zoom*.044);
      if(bank){
        let l=Infinity,r=-Infinity,t=p.y,b=-Infinity
        for(const x of [-1.03,1.03])for(const z of [-.63,.63]){
          const corner={x:a.x+.929*x-.371*z,z:a.z+.371*x+.929*z}
          const base=floorAt(corner)
          for(const y of [0,1.78]){
            const point=this.projectAt(corner,base+y)
            l=Math.min(l,point.x);r=Math.max(r,point.x)
            t=Math.min(t,point.y);b=Math.max(b,point.y)
          }
        }
        hits.push({id:a.id,kind,l,r,t,b,y:foot.y})
      }else if(!hero&&!a.adventurer)hits.push({id:a.id,kind,l:p.x-w,r:p.x+w,t:p.y-(loot?10:3),b:foot.y+(loot?11:6),y:foot.y});
      const ally=!!a.player&&g.sameParty('hero',a.id);
      const tier=enemy&&d<=eliteRange&&a.eliteTier
      const warning=tier&&a.eliteWarning?.remaining>0?a.eliteWarning:null
      const cast=a.boss==='dragon'?a.warning:null
      if(enemy&&!ally&&!a.boss&&!tier&&(count>=5||d>19))continue;
      const width=tier?Math.min(this.w-8,Math.max(warning?244:116,(a.name||'').length*8+42)):hero?62:loot?62:bank?62:a.adventurer?176:merchant?(g.travelers.includes(a)?144:90):clamp((a.name||'').length*8+42,86,150),height=cast?44:tier?51:hero?(a.skull?33:7):merchant||bank?43:loot?25:a.skull?51:27;
      let y=Math.round(p.y-5),t=y-height;
      let x=Math.round(tier?clamp(p.x,width/2+4,this.w-width/2-4):p.x)
      if(hero&&!h.skull&&!h.ward){
        // An adjacent opponent directly behind the hero can disappear under
        // the health strip. Test rendered positions and keep a stable side.
        const hx=displayPose(h),was=this.heroBarSide||0
        const blocked=objects.some(({a:b,kind,d})=>{
          if(kind!=='rival'||!b.species||b.hp<=0||d>2.5||b.player||b.rosterId)return false
          // Realm snapshots omit hostility. Recognize the four mine elites
          // without treating nearby training creatures as hostile.
          const mineElite=b.mineSlot&&/^(The Hollow Stag|The Last Engineer|The Auditor|The Eclipse)$/.test(b.name)
          const hostile=b.hostile??(mineElite||b.eliteTier||b.boss||b.dragonType)
          if(!hostile&&b.foe!==h.id&&!(g.targetId===b.id&&b.hostile!==false&&!b.mineSlot))return false
          const q=displayPose(b),range=Math.hypot(q.x-hx.x,q.z-hx.z)
          if(range>(was?1.56:1.45))return false
          const base=this.project(b),top=this.project(b,1.9)
          return base.visible&&base.y<hb.y-3&&base.y>t&&top.y<y&&Math.abs(top.x-x)<(was?19:14)
        })
        this.heroBarSide=0
        if(blocked){
          for(const side of [was||1,-(was||1)]){
            const cx=x+side*48
            // The first exclusion box is the hero's own silhouette.
            if(cx<35||cx>this.w-35||occupied.some(([L,U,R,B],i)=>i&&cx-31<R&&cx+31>L&&t<B&&y>U))continue
            if(objects.some(({a:b,kind,d})=>{
              if(kind!=='rival'||b.hp<=0||d>3)return false
              const q=this.project(b,1.9)
              return q.visible&&Math.abs(q.x-cx)<40&&q.y<y&&this.project(b).y>t
            }))continue
            x=cx
            this.heroBarSide=side
            break
          }
        }
      }
      const l=x-width/2,r=x+width/2;
      if(!hero&&Math.abs(x-ht.x)<width/2+32&&y>ht.y-(h.skull?42:16)&&t<ht.y){
        y=Math.min(y,Math.floor(ht.y)-(h.skull?42:15));t=y-height;
      }
      if(tier&&t<3){t=4;y=t+height}
      if(l<3||r>this.w-3||t<3||y>this.h-3)continue;
      // Stack nearby labels vertically. Every visible body remains selectable.
      if(enemy)for(let n=0;n<4;n++){
        const taken=occupied.find(([L,U,R,B])=>l<R&&r>L&&t<B&&y>U)
        if(!taken)break
        y=taken[1]-3;t=y-height
      }
      if(t<3||!hero&&occupied.some(([L,U,R,B])=>l<R&&r>L&&t<B&&y>U))continue;
      occupied.push([l,t,r,y]);active.add(a.id);
      if(enemy)count++;
      if(!hero&&!a.adventurer)hits.unshift({id:a.id,kind,l,r,t,b:y+6,y:99999});
      const el=this.tag(a.id);
      const friend=a.player&&g.friends.includes(a.id);
      const key=[a.ward,kind,tier,warning?.kind,cast?.name,cast?.remaining,ally,friend,a.title,a.name,a.level,!!a.skull,(hero||enemy)?a.hp:0,(hero||enemy)?a.maxHp:0,a.id===g.targetId].join('/');
      if(el.dataset.key!==key){
        const sym=(name,size)=>'<span style="display:block;margin:0 auto 2px;width:'+size+'px;height:'+size+'px;filter:drop-shadow(0 1px 2px black)">'+icon(name)+'</span>';
        const ratio=hero||enemy?clamp(a.hp/a.maxHp,0,1):0;
        el.dataset.key=key;
        if(bank)el.innerHTML=sym('bank',24)+'<span style="color:#ffdc85">Bank</span>';
        else if(a.adventurer)el.textContent=a.name+' · NPC '+a.role
        else if(merchant)el.innerHTML=sym('shop',24)+'<span style="color:#ffdc85">'+(g.travelers.includes(a)?a.name+' · '+({traveler:'South',traveler2:'Midlands',traveler3:'North'}[a.id]||'Merchant'):(a===g.innkeeper?'Innkeeper':a.shopLabel||'Merchant'))+'</span>';
        else if(loot&&a.fireKeyDrop)el.innerHTML='<span style="color:#ffcd60">⚿ Fire Gate Key · Binds on pickup</span>';
        else if(loot)el.innerHTML='<span style="color:#ffdd79">◆ Loot</span>';
        else {
          el.innerHTML=a.skull?sym('skull',22):'';
          if(enemy){
            if(tier)el.append(eliteBadge(tier,warning))
            if(cast){
              const cue=document.createElement('div')
              cue.style.cssText='color:#ffe2a4;font:bold 14px Georgia;line-height:17px'
              const ticks=Math.max(1,Math.ceil(cast.remaining/.6-1e-6))
              cue.textContent=cast.name+' · '+ticks+(ticks===1?' tick':' ticks')
              el.append(cue)
            }
            const nm=document.createElement('span');nm.textContent=(friend?'★ ':'')+a.name+(a.title?' · '+a.title:'');
            if(ally)nm.style.color='#41f2ea';
            else if(a.id===g.targetId)nm.style.color='#ffcd6e';
            else if(a.player)nm.style.color='#ffbb7e';
            el.append(nm);
            el.insertAdjacentHTML('beforeend',' <span style="font:700 11px Arial;color:#ffdc92">'+Number(a.level)+'</span>');
          }
          if(hero||enemy){
            el.insertAdjacentHTML('beforeend','<div class="'+(hero||ally?'party-life':'rival-life')+'" role="img" aria-label="Health" style="margin:3px auto 0;width:57px;height:4px;border:1px solid #211913;box-shadow:0 1px 2px #0009;background:#551c21;border-radius:3px;overflow:hidden"><div style="height:100%;background:linear-gradient(#d3ff97,#6dd442 46%,#348534);width:'+100*ratio+'%"></div></div>');
          }
        }
        if(['melee','ranged','magic'].includes(a.ward)&&a.hp>0){
          const ward=document.createElement('div')
          ward.style.cssText='width:22px;height:22px;margin:0 auto 3px;border-radius:50%;background:#201a40ef;box-shadow:0 0 0 1px #ffcf72'
          ward.title='Protection · '+a.ward
          ward.innerHTML=icon({melee:'sword',ranged:'bow',magic:'staff'}[a.ward])
          el.prepend(ward)
        }
        el.querySelectorAll('svg').forEach(s=>{s.style.width=s.style.height='100%'});
      }
      el.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-100%)';
    }
    labelDragon(this,active,hits)
    stepSkill(this)
    updateMiningArt(this)
    this.fishingLabels(this,active,hits)
    updateWoodland(this,active,hits)
    updateMining(this,active,hits)
    if(h.galleryY===114&&!this.scope)scopeLabels(this,active,hits)
    if(!this.scope&&(h.galleryY||g.area==='arena')&&!g.inDuel())galleryStairs.forEach((a,index)=>{
      if(galleryFloor(h.galleryY)!==a.y||Math.hypot(h.x-a.x,h.z-a.z)>66)return
      const p=this.project(a,a.y+1.45)
      if(!p.visible)return
      const id='gallery'+index,el=this.tag(id)
      active.add(id)
      const rank=requiredRank(a),sky=a.to.y===114
      el.textContent=(a.to.y>a.y?'▲ ':'▼ ')+floorName(a.to.y)+(sky?' · Top 5%':rank?' · '+rankName[rank]:'')
      const half=rank?114:sky?80:44
      el.style.color='#ffdc92'
      el.style.transform='translate('+p.x+'px,'+p.y+'px) translate(-50%,-50%)'
      hits.push({kind:'gallery',id,index,l:p.x-half,r:p.x+half,t:p.y-14,b:p.y+14,y:999})
    })
    for(const site of townSites){
      const distance=Math.hypot(h.x-site.x,h.z-site.z);
      if(distance>32||(site.kind==='arena'&&g.area==='arena'))continue;
      const pos=this.project(site,site.height),foot=this.project(site);
      // A close-up counter can remain visible after its label leaves the screen.
      if(!pos.visible||site.kind!=='exchange'&&(pos.x<0||pos.x>this.w||pos.y<0||pos.y>this.h))continue;
      const siteKey=site.kind+(site.index??'');
      const el=this.tag(siteKey);
      active.add(siteKey);
      el.textContent=site.kind==='glider'?site.name:site.kind==='exchange'?'◆ Grand Exchange':'⚔ Duel Arena';
      el.style.color=site.kind==='exchange'?'#8bffdd':'#ffda89';
      el.style.transform='translate('+pos.x+'px,'+pos.y+'px) translate(-50%,-100%)';
      const spread=site.kind==='exchange'?66:48;
      const hit={kind:site.kind,id:siteKey,index:site.index,l:pos.x-spread,r:pos.x+spread,t:pos.y-17,b:site.kind!=='arena'?foot.y:pos.y+8,y:0}
      if(site.kind==='exchange'){
        // Include the counter, roof and both ends even from a side view.
        for(const dx of [-1.65,1.65])for(const dz of [-1.05,1.05]){
          const corner={x:site.x+dx,z:site.z+dz}
          for(const height of [0,3.05]){
            const q=this.project(corner,height)
            if(!q.visible)continue
            hit.l=Math.min(hit.l,q.x);hit.r=Math.max(hit.r,q.x)
            hit.t=Math.min(hit.t,q.y);hit.b=Math.max(hit.b,q.y)
          }
        }
      }
      hits.push(hit)
    }
    if(Math.hypot(h.x+13,h.z+896)<58&&(!g.prisonPhase||g.prisonPhase==='open'||h.z< -878)){
      const p=this.project({x:-13,z:-896},6.25)
      if(p.visible){
        const id='ice-entrance',el=this.tag(id)
        active.add(id)
        el.textContent=g.icefallSeconds?'Frostfields · Open '+g.icefallSeconds+'s':'Members · Defeat Vesper'
        el.style.color='#c6f4ff'
        el.style.transform='translate('+p.x+'px,'+p.y+'px) translate(-50%,-100%)'
      }
    }
    for(const gate of GATES){
      if(Math.hypot(h.x-gate.x,h.z-gate.z)>(gate.site?6:32)||exitBehindCamera(gate,h,this.camera))continue
      if(gate.gantry&&Math.abs(h.z-gate.z)<=Math.abs(h.z-gate.toZ)){
        // Project the actual beam. Separate small targets follow the slopes at either end.
        for(let z=tramRun.near;z<=tramRun.far;z+=.5){
          const a=this.projectAt({x:tramRun.x,z},gantryHeight(z)+.13)
          if(!a.visible)continue
          const edge=this.projectAt({x:tramRun.x+.51,z},gantryHeight(z)+.13)
          const w=clamp(Math.hypot(a.x-edge.x,a.y-edge.y),9,36)
          hits.push({kind:'gate',id:'beam.'+gate.id,gate,l:a.x-w,r:a.x+w,t:a.y-w,b:a.y+w,y:-2})
        }
      }
      const bounds=portalBounds(gate),p=this.project(bounds,bounds.top+.14)
      const yaw=bounds.rift?Math.atan2(this.camera.position.x-bounds.x,this.camera.position.z-bounds.z):0
      const corners=[-1,1].flatMap(k=>[bounds.bottom,bounds.top].map(y=>{
        const v=new V(bounds.x+k*bounds.halfWidth*Math.cos(yaw),floorAt(bounds)+y,bounds.z-k*bounds.halfWidth*Math.sin(yaw)).project(this.camera)
        return {x:(v.x+1)*this.w*.5,y:(1-v.y)*this.h*.5,visible:v.z<1&&v.z>-1}
      }))
      if(/^mine-(in|out)/.test(gate.id))for(const side of [-1,1])for(const end of [-1,1]){
        const at={x:bounds.x+side*(gate.ladder?1.52:2.45),z:bounds.z+end*1.48,towerY:floorAt(bounds)}
        corners.push(this.project(at,.16))
        if(!gate.ladder||gate.id.startsWith('mine-in'))
          corners.push(this.project(at,gate.ladder?Math.max(2.56,floorAt({x:at.x,z:at.z})-at.towerY+2.6):5.5))
      }
      const left=Math.min(...corners.map(c=>c.x)),right=Math.max(...corners.map(c=>c.x)),bottom=Math.max(...corners.map(c=>c.y))
      if(!corners.some(c=>c.visible)||right<0||left>this.w||bottom<0||p.y>this.h)continue
      // Keep close-up travel available without stealing the whole playfield.
      if(bounds.rift){
        const anchor=this.project(bounds,1.8)
        if(!anchor.visible&& !p.visible)continue
        if(!p.visible||p.y<40||p.y>this.h){
          p.x=anchor.x
          p.y=anchor.y-28
        }
        const id='gate.'+gate.id,el=this.tag(id)
        active.add(id)
        el.textContent='◇ '+gateCaption(gate,g.agilityLevel,false,g.hero.level)
        el.style.color=gate.minCombat>g.hero.level?'#ffc58c':gate.toX===700?'#ffab85':'#90fbff'
        el.style.transform='translate('+p.x+'px,'+p.y+'px) translate(-50%,-100%)'
        const half=gate.minCombat?Math.min(142,el.textContent.length*3.67):78
        hits.push({kind:'gate',id,gate,l:p.x-half,r:p.x+half,t:p.y-24,b:p.y+5,y:-1})
        const center=this.project(bounds,10.2)
        const r=Math.min(92,Math.max(20,(right-left)*.42))
        for(const q of [anchor,center])if(q.visible){
          const radius=q===anchor?Math.min(r,39):r
          hits.push({kind:'gate',id,gate,l:q.x-radius,r:q.x+radius,t:q.y-radius,b:q.y+radius,y:-1})
        }
        continue
      }
      const id='gate.'+gate.id
      if(/^mine-(in|out)/.test(gate.id)){
        // The object is the target from every camera angle. A cutaway
        // leaves a small target at the sill instead of an invisible wall.
        const cut=exitCutAway(gate,this.camera.position)
        const anchor=this.project(bounds,cut?.15:gate.ladder&&gate.id.startsWith('mine-in')?.55:1.2)
        if(cut){
          if(anchor.visible)hits.push({kind:'gate',id,gate,mineCenter:anchor,l:anchor.x-32,r:anchor.x+32,t:anchor.y-23,b:anchor.y+23,y:-1})
          continue
        }
        const visible=corners.filter(c=>c.visible)
        const top=Math.min(...visible.map(c=>c.y)),bottomY=Math.max(...visible.map(c=>c.y))
        const mid=(top+bottomY)*.5,cx=(left+right)*.5
        hits.push({kind:'gate',id,gate,mineCenter:anchor,l:Math.min(left-5,cx-30),r:Math.max(right+5,cx+30),
          t:Math.min(top-5,mid-26),b:Math.max(bottomY+5,mid+26),y:-1})
        continue
      }
      const el=this.tag(id)
      active.add(id)
      el.textContent='◇ '+gateCaption(gate,g.agilityLevel)
      el.style.color=gate.toX===700?'#ffab85':gate.id.startsWith('mine')?'#ffdc83':'#90fbff'
      el.style.transform='translate('+p.x+'px,'+p.y+'px) translate(-50%,-100%)'
      if(gate.gantry)hits.push({kind:'gate',id,gate,l:p.x-114,r:p.x+114,t:p.y-23,b:p.y+3,y:-1})
      hits.push({kind:'gate',id,gate,l:Math.min(left,p.x-40),r:Math.max(right,p.x+40),t:Math.min(p.y-20,...corners.map(c=>c.y)),b:bottom,y:-1})
    }
    if(g.speech?.size){
      const now=performance.now()
      for(const [id,msg] of g.speech){
        if(msg.until<=now){g.speech.delete(id);continue}
        const a=id==='hero'?h:all.find(actor=>actor.id===id)
        if(!a||a.hp<=0)continue
        const p=this.project(a,2.45)
        if(!p.visible||p.x<0||p.x>this.w||p.y<0||p.y>this.h)continue
        const key='speech.'+id,el=this.tag(key)
        active.add(key)
        if(el.textContent!==msg.text){
          el.textContent=msg.text
          el.style.cssText+=';pointer-events:none;white-space:normal;overflow-wrap:anywhere;width:max-content;max-width:min(240px,62vw);font:bold 15px/1.2 Arial;color:'+(msg.party?'#85f5ff':'#ffe685')+';z-index:3'
        }
        const edge=Math.min(122,this.w*.32)
        el.style.transform='translate('+Math.round(clamp(p.x,edge,this.w-edge))+'px,'+Math.max(76,Math.round(p.y-(a.skull?48:30)))+'px) translate(-50%,-100%)'
        el.style.opacity=Math.min(1,(msg.until-now)/450)
      }
    }
    for(const [id,el] of this.tags)if(!active.has(id)){el.remove();this.tags.delete(id)}
    this.hits=hits.sort((a,b)=>(b.kind==='loot')-(a.kind==='loot')||b.y-a.y);
    const hit=this.pick(this.hover);
    const hovered=hit&&frame.visibleRivals.find(a=>a.id===hit.id)
    const attackable=hit?.kind==='rival'&&g.hero.hp>0&&g.canFight(hovered);
    const cursor=fieldCursor(this,hit,attackable);
    if(this.lastCursor!==cursor){this.renderer.domElement.style.cursor=cursor;this.lastCursor=cursor}
    const candidate=hit?.id==null?frame.target:hovered
    const focus=candidate?.hp>0&&!g.sameParty('hero',candidate.id)?candidate:null
    // Reserve the player's gold ring and a clear strip between the two outlines.
    const gap=focus?Math.hypot(focus.x-g.hero.x,focus.z-g.hero.z):0
    const available=Math.max(0,gap-this.playerRing.geometry.parameters.outerRadius-.1)
    const modelSize=focus?monsterScale(focus):1
    const ringSize=modelSize*(1+Math.min(.28,Math.max(0,modelSize-1.15)*.32))
    const targetScale=focus?Math.min(ringSize,available/this.enemyRing.geometry.parameters.outerRadius):1
    this.enemyRing.scale.setScalar(targetScale)
    this.place(this.enemyRing,focus);
  }
  shard(color,s){
    if(!this.mats.has(color))this.mats.set(color,new T.MeshBasicMaterial({color}));
    const obj=new T.Mesh(this.gem,this.mats.get(color));obj.scale.setScalar(s);
    this.scene.add(obj);return obj;
  }
  regularStrike(e,a,b){
    const melee=e.style==='melee',magic=e.style==='magic',weapon=e.weapon??a?.equipped?.weapon;
    const item=ITEMS[weapon],spell=spellInfo.get(e.spell),cast=e.type==='cast';
    const power=magic?Math.sqrt((spell?.level??1)/99):melee?0:Math.min(1,(item?.requirement?.level??1)/99);
    const sky=['Starfall','Thunderhead','Skyfall'].includes(e.spell);
    const earth=['Earthbreaker','Eruption','Briar knot','Glacier','Permafrost'].includes(e.spell);
    const drain=['Soul siphon','Blood tide','Enervate'].includes(e.spell);
    const stance=e.stance??a?.stance,heavy=/^(greatSword|greataxe|warhammer)/.test(weapon);
    const thrust=melee&&(stance==='accurate'||weapon?.startsWith('dagger')),sweep=melee&&!thrust;
    const bolt=/^crossbow/.test(weapon),ice=/Frostbind|Glacier|Permafrost/.test(e.spell);
    const tint=e.special?.color??(magic?(spell?.tint??spellTint[e.spell]??0x48eaff):item?gearPalette(item.icon)[3]:melee?0xffedb2:bolt?0x98efff:0xffba44);
    if(magic){
      this.sigils??=arcaneFX(this.scene);
      this.sigils.cast(e.x,floorAt(e),e.z,tint,.85+.42*power);
    }
    const obj=new T.Group(),timed=e.flight>0;
    const originY=floorAt(e);
    let d=Math.hypot(b.x-e.x,b.z-e.z),lift=floorAt(b)-originY;
    const trail=timed&&magic?spellTrail(obj,tint,power,e.spell):null;
    let arc=0;
    obj.position.set(e.x,1.12+originY,e.z);
    obj.rotation.y=Math.atan2(b.x-e.x,b.z-e.z);
    this.scene.add(obj);
    const paint=color=>this.combatPaint.take(color);
    const edge=paint(tint),core=paint(new T.Color(tint).lerp(new T.Color(0xffffff),.8));
    const part=(parent,shape,mat,x,y,z)=>{
      const m=new T.Mesh(shape,mat);
      m.scale.set(x,y,z);parent.add(m);return m;
    };
    const flight=new T.Group();
    obj.add(flight);
    const shot=e.style==='ranged'?missiles(flight,bolt,e.special):null;
    let move;
    if(shot){
      move=u=>shot.move(u,d,lift);
    }else if(cast){
      const heal=spell?.heal;
      for(let i=0;i<2+Math.floor(power*4);i++){
        const halo=part(flight,ripple,i%2?core:edge,.84,.84,.84);
        halo.rotation.x=Math.PI/2;
        halo.position.y=i*.28;
      }
      if(heal){
        part(flight,this.gem,core,.38,.1,.1);
        part(flight,this.gem,core,.1,.48,.1);
      }
      move=u=>{flight.position.y=-1+u*(heal?1.8:.85);flight.scale.setScalar(.5+u*(.6+power))};
    }else if(sweep){
      const chop=stance==='aggressive'||heavy,guard=stance==='defensive';
      flight.rotation.z=chop?1.22:guard?-.67:.62;
      const pivot=new T.Group();
      flight.add(pivot);
      const radius=Math.min(1.73,Math.max(1.14,d*.97));
      flight.position.z=d-radius;
      part(pivot,crescent,edge,radius,1,radius);
      part(pivot,crescent,core,radius*1.055,1,radius*1.055).rotation.y=.06;
      move=u=>{
        const drive=u*u*(3-2*u);
        flight.position.set(0,lift*u+.22*(1-drive),Math.min(d,2.15)-radius);
        pivot.rotation.y=(guard?-1:1)*(1.4-2.05*drive);
        pivot.scale.setScalar(.62+.38*drive);
      };
    }else{
      const size=magic?.12+.16*power:thrust?.09:.058+.042*power;
      part(flight,this.gem,core,size,size,magic&&!ice?.22:.29);
      const length=thrust?.57:magic?.38+.52*power:(bolt?.36:.6)+power*.25;
      part(flight,this.gem,edge,size*.69,size*.69,length).position.z=-length;
      if(magic){
        for(let i=0;i<3;i++){
          const angle=i*2*Math.PI/3;
          part(flight,this.gem,edge,.065,.065,ice?.32:.16).position.set(size*Math.cos(angle),size*Math.sin(angle),-.14);
        }
      }
      arc=thrust?0:sky?2.6:timed?Math.min(2.4,.42+d*.085):earth?-.5:magic?.38:bolt?.1:.48;
      move=u=>{
        flight.position.set(0,(1-u)*.34+4*arc*u*(1-u)+lift*u,(thrust?Math.min(d,2.15):d)*u);
        flight.rotation.x=Math.atan2(.34-4*arc*(1-2*u),d);
        if(magic)flight.rotation.z=u*(drain?-11:7);
        if(e.spell==='Gale lash')flight.position.x=.55*Math.sin(u*Math.PI*2);
        if(e.spell==='Thunderhead')flight.position.x=.24*Math.sin(u*Math.PI*8);
        flight.scale.z=Math.min(1,.32+u*3);
      };
    }
    const burst=new T.Group();burst.position.z=d;burst.position.y=lift;obj.add(burst);
    if(magic)part(burst,ripple,edge,.74,.74,.74).rotation.x=-.55;
    if(earth||cast)burst.rotation.x=-Math.PI/2;
    if(earth)burst.position.y=lift-.97;
    if(sky||e.spell==='Eclipse'||e.spell==='Void nova'){
      part(burst,ripple,core,.55,.55,.55).rotation.y=1.25;
    }
    // Reuse the same two materials for the spell's silhouette and its impact.
    const motif=new T.Group();
    if(magic){
      flight.add(motif);
      const hoop=(radius,tilt,turn=0)=>{
        const ring=part(motif,ripple,edge,radius,radius,radius);
        ring.rotation.set(tilt,turn,0);
      };
      switch(e.spell){
        case 'Void nova': hoop(.37,0);hoop(.32,Math.PI/2);break;
        case 'Eclipse': hoop(.58,.18);hoop(.47,-.35);hoop(.51,0,1.25);break;
        case 'Starfall': hoop(.43,0);break;
        case 'Sunder veil': hoop(.4,.85);hoop(.4,-.85);break;
        case 'Enervate': hoop(.42,0,1.1);hoop(.32,0,-1.1);break;
        case 'Blood tide': case 'Soul siphon':{
          const n=e.spell==='Blood tide'?5:2;
          for(let i=0;i<n;i++){
            const phase=i*2*Math.PI/n;
            part(motif,this.gem,core,.05,.05,.17).position.set(.3*Math.cos(phase),.3*Math.sin(phase),-.16*i)
          }
          break;
        }
        case 'Eruption': case 'Ember': case 'Blight': case 'Venom thorn':{
          const n=2+Math.floor(power*5);
          for(let i=0;i<n;i++){
            const phase=i*2*Math.PI/n;
            part(motif,this.gem,i%2?edge:core,.055,.055,.085).position.set(.18*Math.cos(phase),.18*Math.sin(phase),-.36-i*.16)
          }
          break;
        }
      }
    }
    const count=magic?4+Math.floor(power*8):heavy||e.special?9:melee?6:4;
    for(let i=0;i<count;i++){
      const angle=i*2*Math.PI/count+.4;
      const ray=part(burst,this.gem,i%2?core:edge,.035,ice?.26:.16,.035);
      ray.position.set(-.43*Math.sin(angle),.43*Math.cos(angle),i%2?.14:-.14);
      ray.rotation.z=angle;
      if(melee){
        ray.scale.y=heavy?.31:.2;
        ray.position.y+=i%3*.07;
      }
      if(earth||sky){
        ray.rotation.z=0;
        ray.rotation.x=earth?Math.PI/2:0;
        ray.scale.y=.35+power*(i%2?.56:1);
        if(sky)ray.position.y+=.82;
      }
    }
    const fx={age:0,life:timed?e.flight+1.25:cast?.78:melee?.39:.47+power*.12,obj,step:t=>{
      let u=Math.min(1,Math.max(0,(t-(melee?.22:.09))/(melee?.36:.54)));
      let p=Math.max(0,(t-(melee?.58:.63))/(melee?.42:.37));
      if(timed){
        // Online snapshots replace actor objects. Track by ID until the realm
        // confirms contact. A late packet must never trigger an early burst.
        if(e.preview&&fx.age>=e.flight&&!fx.impact){
          fx.impact=b;fx.hitAt=e.flight;fx.life=e.flight+.32;
        }
        const target=fx.impact||(e.preview?b:e.targetId===this.game.hero.id?this.game.hero:this.game.rivals.find(a=>a.id===e.targetId));
        if(target){
          d=Math.hypot(target.x-e.x,target.z-e.z);
          lift=floorAt(target)-originY;
          obj.rotation.y=Math.atan2(target.x-e.x,target.z-e.z);
          burst.position.set(0,lift-(earth?.97:0),d);
        }
        const release=shot?(bolt?.13:.18):melee?e.flight*.32:.055;
        u=fx.impact?1:clamp((fx.age-release)/(e.flight-release),0,.985);
        p=fx.impact?clamp((fx.age-fx.hitAt)/.32,0,1):0;
        trail?.step(u,d,arc,lift,fx.age,p);
      }
      flight.visible=u>0&&(sweep?p<.48:u<1);
      move(u);
      if(magic){
        motif.rotation.z=t*7;
        if(e.spell==='Blight')motif.scale.setScalar(.6+u*2.3)
        if(e.spell==='Permafrost')burst.rotation.z=p*.6
        if(e.spell==='Skyfall')burst.rotation.y=p*1.5
        if(e.spell==='Eclipse')burst.rotation.z=p*Math.PI
        if(e.spell==='Briar knot')burst.rotation.z=p*3
        if(cast&&!spell?.heal)flight.rotation.z=u*Math.PI
      }
      const contact=fx.impact?.amount!==0;
      burst.visible=p>0&&contact;
      burst.scale.setScalar((drain?1-p:Math.sqrt(p))*(magic?.82+power:heavy?1.55:1+power*.34));
      if(melee&&contact)burst.position.y=lift-1.65*p*p;
      core.opacity=1-p;edge.opacity=(magic?.9:.72)*(1-p);
    },dispose:()=>{trail?.dispose();shot?.dispose();this.combatPaint.release(edge);this.combatPaint.release(core)}};
    if(timed)fx.castId=e.castId;
    this.effects.push(fx);
  }
  specialStrike(e,b){
    const {kind,color}=({
      moonclawLeap:{kind:'dagger',color:0x9effef},
      crescentFan:{kind:'dagger',color:0xe691ff},
      sunCleave:{kind:'greatSword',color:0xff9538},
      solarCross:{kind:'hammer',color:0xffd963}
    })[e.special]||e.special;
    const obj=new T.Group(),distance=Math.hypot(b.x-e.x,b.z-e.z);
    obj.position.set(e.x,floorAt(e),e.z);
    obj.rotation.y=Math.atan2(b.x-e.x,b.z-e.z);
    this.scene.add(obj);
    const paint=color=>this.combatPaint.take(color);
    const glow=paint(color),light=paint(new T.Color(color).lerp(new T.Color(0xffffff),.73));
    const mesh=(shape,mat=glow)=>{
      const part=new T.Mesh(shape,mat);
      obj.add(part);
      return part;
    };
    const staff=kind==='staff',hammer=kind==='hammer',bow=kind==='bow';
    const ranged=bow||kind==='crossbow'||staff;
    const steps=[];
    if(ranged){
      const lanes=bow?[-1,0,1]:staff?[-1,1]:[0];
      for(const lane of lanes){
        const bolt=mesh(this.gem,lane===1?light:glow);
        const width=bow?.09:staff?.18:.15;
        bolt.scale.set(width,width,bow?.56:staff?.32:1.15);
        steps.push(t=>{
          const u=Math.min(1,t*2.4),arc=Math.sin(u*Math.PI);
          bolt.visible=u<1;
          bolt.position.set(lane*arc*(staff?Math.cos(9*u)*.53:.85),
            1.45-.35*u+arc*(staff?lane*Math.sin(9*u)*.53:bow?.62:.08),distance*u);
          bolt.rotation.y=lane*(.5-u)*.65;
        });
      }
    }else if(!hammer){
      const heavy=kind==='greatSword',twin=kind==='dagger',quick=kind==='shortSword';
      for(const side of twin?[-1,1]:[1]){
        const pivot=new T.Group();
        obj.add(pivot);
        pivot.position.set(0,1.1,distance*.68);
        pivot.rotation.z=side*(heavy?.48:quick?-.68:twin?.92:.22);
        const blade=mesh(slash,side<0?light:glow);
        pivot.add(blade);
        blade.rotation.x=Math.PI/2;
        steps.push(t=>{
          const u=clamp((t-(side<0?.14:0))*1.65,0,1);
          blade.visible=u>0&&u<1;
          blade.rotation.z=Math.PI/2+side*(u-.5)*2.8;
          blade.scale.setScalar((heavy?1.68:twin?.83:quick?1:1.27)*Math.sin(Math.PI*Math.sqrt(u)));
        });
      }
    }
    if(hammer||staff||kind==='crossbow'){
      const ring=mesh(ripple);
      ring.position.set(0,hammer?.13:1.12,distance);
      if(hammer)ring.rotation.x=-Math.PI/2;
      steps.push((t,p)=>ring.scale.setScalar((hammer?2:1.08)*Math.sqrt(p)));
    }
    const count=hammer?10:staff?8:5;
    for(let i=0;i<count;i++){
      const spark=mesh(this.gem,i%2?glow:light),angle=i*Math.PI*2/count;
      steps.push((t,p)=>{
        const r=Math.sqrt(p)*(hammer?1.55:.94);
        spark.position.set(Math.sin(angle)*r,hammer?.13+3.2*p*(1-p):
          1.08+Math.cos(angle)*r+(staff?p:0),distance+Math.cos(angle)*r*(hammer?1:.34));
        spark.rotation.z=-angle;
        spark.scale.setScalar((hammer?.14:.085)*Math.sin(Math.PI*p));
        spark.scale.y*=2.6;
      });
    }
    if(e.finish){
      // At impact, blades cross, arrows converge, or a spell spirals upward.
      for(let i=0;i<(staff?8:bow?3:2);i++){
        const shard=mesh(this.gem,i%2?light:glow)
        steps.push(t=>{
          const u=Math.min(1,t*1.35),angle=i*Math.PI/4+u*4
          const size=Math.sin(Math.PI*u)
          if(staff)shard.position.set(Math.cos(angle)*(1-u),.2+2.8*u,Math.sin(angle)*(1-u))
          else if(bow)shard.position.set((i-1)*1.3*(1-u),.3+2.8*(1-u),0)
          else shard.position.set((i?1:-1)*(u-.5),.35+1.6*u,0)
          shard.rotation.z=staff?angle:bow?-(i-1)*.45:i?.85:-.85
          shard.scale.set(.085*size,(staff?.35:bow?.68:1.45)*size,.085*size)
        })
      }
    }
    const delay=ranged?.37:hammer?.06:.19;
    const fx={age:0,life:e.flight?e.flight+1.25:staff?.78:hammer?.66:.54,obj,castId:e.castId,step:t=>{
      let p=Math.max(0,(t-delay)/(1-delay));
      if(e.flight){
        if(e.preview&&fx.age>=e.flight&&!fx.impact){fx.impact=b;fx.hitAt=e.flight;fx.life=e.flight+.32}
        p=fx.impact?clamp((fx.age-fx.hitAt)/.32,0,1):0;
        t=fx.impact?.amount===0?1:.52*Math.min(1,fx.age/e.flight)+.48*p;
        const target=fx.impact||(e.preview?b:e.targetId===this.game.hero.id?this.game.hero:this.game.rivals.find(a=>a.id===e.targetId));
        if(target){
          obj.rotation.y=Math.atan2(target.x-e.x,target.z-e.z);
          obj.scale.z=clamp(Math.hypot(target.x-e.x,target.z-e.z)/Math.max(.1,distance),.7,1.3);
        }
      }
      glow.opacity=light.opacity=Math.min(1,(1-t)*2.6);
      for(const move of steps)move(t,p);
    },dispose:()=>{this.combatPaint.release(glow);this.combatPaint.release(light)}};
    this.effects.push(fx);
  }
  event(e,actors){
    if(e.type==='tomato'){
      const [color,width,height]=({
        tomato:[0xff2712,.26,.23],orange:[0xff931a,.27,.27],
        lemon:[0xffdc2d,.22,.32],plum:[0xb454ed,.22,.27],melon:[0x90c742,.34,.31]
      })[e.fruit]??[0xff2712,.26,.23]
      const geo=this.fruitGeometry??=new T.SphereGeometry(1,12,9)
      const mat=(this.fruitPaint??={})[color]??=new T.MeshStandardMaterial({color,roughness:.56})
      const leafMat=this.leafPaint??=new T.MeshStandardMaterial({color:0x4c9924}),leaf=new T.Mesh(geo,leafMat)
      const obj=new T.Group(),fruit=new T.Mesh(geo,mat)
      fruit.scale.set(width,height,width)
      leaf.scale.set(.64,.13,.23);leaf.position.set(.29,1,0);leaf.rotation.z=.33
      fruit.add(leaf);obj.add(fruit);this.scene.add(obj)
      const pieces=Array.from({length:11},()=>new T.Mesh(geo,mat))
      for(const piece of pieces)piece.visible=false
      obj.add(...pieces)
      const flight=Math.min(1.6,.5+Math.hypot(e.targetX-e.x,e.targetZ-e.z,e.galleryY-(e.targetY||0))*.008)
      let x=e.targetX,y=e.targetY||0,z=e.targetZ
      this.effects.push({obj,age:0,life:flight+.36,step:t=>{
        const age=t*(flight+.36),u=Math.min(1,age/flight),v=Math.max(0,(age-flight)/.36)
        const target=u<1&&this.game.actors.find(a=>a.id===e.targetId)
        if(u<1&&fruitTarget(target)&&Math.hypot(target.x-e.targetX,target.z-e.targetZ)<14){
          x=target.x;y=target.galleryY||0;z=target.z
        }
        obj.position.set(e.x+(x-e.x)*u,1.2+e.galleryY*(1-u)+y*u+18*flight*u*(1-u),e.z+(z-e.z)*u)
        fruit.rotation.x=u*13;fruit.rotation.z=u*5;fruit.visible=u<1
        if(u<1)return
        pieces.forEach((m,i)=>{
          m.visible=true;m.scale.setScalar(width*.6*(1-v))
          m.position.set(Math.sin(i*2.4)*v*1.5,(i%4)*v*.8-v*v*1.7,Math.cos(i*2.4)*v*1.5)
        })
      }})
      return
    }
    if(!Number.isFinite(e.x+e.z))return;
    if(isVesperEffect(e,actors))return
    if(specialistEffect(this,e,actors)||physicalStrike(this,e,actors))return
    if(e.type==='fizzle'||e.type==='damage'&&e.castId!=null){
      const fx=this.effects.find(f=>!f.physical&&f.castId===e.castId);
      if(fx){
        fx.impact=e;
        fx.hitAt=fx.age;
        fx.life=e.type==='fizzle'?0:fx.age+.32;
      }
      if(e.type==='fizzle')return;
    }
    if(e.type==='cast'){
      this.regularStrike({...e,style:'magic'},null,e);
      return;
    }
    if(bossEffect(this,e,actors))return;
    if(e.type==='attack'&&e.flight){
      const target=actors.find(a=>a.id===e.targetId)??{x:e.targetX,z:e.targetZ,upper:e.targetUpper,towerY:e.targetTowerY};
      if(e.style==='melee'&&e.special)this.specialStrike(e,target);
      else this.regularStrike(e,null,target);
      return;
    }
    if(e.type==='attack'&&e.special){
      const target=actors.find(a=>a.id===e.targetId);
      if(target)this.specialStrike(e,target);
      return;
    }
    if(e.type==='attack'){
      const target=actors.find(a=>a.id===e.targetId);
      if(target)this.regularStrike(e,actors.find(a=>a.id===e.actorId),target);
      return;
    }
    if(e.type==='damage'||e.type==='heal'){
      // A volley can block several hits on one actor in the same tick.
      // Keep the original expiry so repeated attacks never pin a label in place.
      const quiet=e.type==='damage'&&!e.amount&&!e.finish&&(!e.outcome||e.outcome==='blocked'||e.outcome==='miss')
      const recipient=e.actorId??e.targetId
      const outcome=quiet?(e.outcome||'miss'):null
      if(quiet&&!e.part&&recipient!=null){
        const prior=this.effects.find(f=>f.recipient===recipient&&f.feedback===outcome&&f.age<.18)
        if(prior){
          prior.el.textContent=prior.label+' ×'+(++prior.count)
          return
        }
      }
      const el=document.createElement('div');
      const incoming=e.type==='damage'&&e.amount>0&&recipient===this.game.hero.id
      const color=e.type==='heal'?'#9bffba':incoming?'#ff9184':e.amount?'#fff1d7':'#acf1ff'
      el.style.cssText='position:absolute;left:0;top:0;pointer-events:none;white-space:nowrap;color:'+color+';font:900 20px Georgia;font-variant-numeric:tabular-nums;text-shadow:-1px 0 #130f17,1px 0 #130f17,0 -1px #130f17,0 2px 2px #130f17'
      const feedback={critical:['Critical','#ffaf42'],synergy:['Surge','#ffe984'],combo:['Shatter','#bfeaff'],guard:['Guard','#96cdfa'],blocked:['Blocked','#a6bbff'],miss:['Miss','#b0e6ef']}[e.outcome]
      const amount=incoming?'−'+e.amount:e.amount
      el.textContent=e.type==='heal'?'+'+(e.amount||''):feedback?feedback[0]+(amount?' '+amount:''):(amount||'Miss')
      if(feedback)el.style.color=feedback[1]
      if(e.finish){
        el.textContent='✦ '+el.textContent+' ✦'
        el.style.color='#ffdc78'
        el.animate([{filter:'brightness(3)',letterSpacing:'8px'},{filter:'brightness(1)',letterSpacing:'1px'}],{duration:540})
        this.specialStrike({...e,special:{kind:e.style==='magic'?'staff':e.style==='ranged'?'bow':'hammer',color:e.style==='magic'?0xb794ff:e.style==='ranged'?0x76eaff:0xffc45d}},e)
      }
      this.layer.append(el);
      const touchHit=document.documentElement.classList.contains('touch-play')
      if(touchHit)el.style.fontSize=innerHeight<600?'13px':'16px'
      const miss=quiet
      if(miss&&!touchHit)el.style.fontSize='15px'
      this.effects.push({age:0,life:miss?.52:.88,el,recipient,feedback:outcome,label:el.textContent,count:1,step:t=>{
        const p=this.project(e,1.55+t*1.4);
        if(p.visible&&recipient!==this.game.hero.id&&recipient!==this.game.targetId&&
           e.sourceId!==this.game.hero.id&&this.world.behindGate?.(e,floorAt(e),1.9))p.visible=false;
        if(p.visible){
          if(e.part)p.x+=e.part===2?-42:42
          else if(!touchHit&&miss)p.x+=recipient===this.game.hero.id?-48:48
          const marks=this.touchHitRows
          const width=el.textContent.length*(innerHeight<600?5:6)+5
          let y=p.y
          for(let i=0;i<20&&marks.some(r=>Math.abs(r.x-p.x)<r.width+width&&Math.abs(r.y-y)<26);i++)y-=27
          marks.push({x:p.x,y,width})
          p.y=y
        }
        el.style.transform='translate('+p.x+'px,'+p.y+'px) translate(-50%,-50%) scale('+(1+(miss?.06:.22)*Math.sin(Math.PI*Math.min(1,t*4)))+')';
        el.style.opacity=p.visible?Math.min(1,(1-t)*4):0;
      }});
    }
    const n=e.type==='level'?22:e.type==='damage'&&e.amount?6:0;
    for(let i=0;i<n;i++){
      const obj=this.shard(i%2?0xffec9a:0xff9633,.053),a=i*2.4,dy=Math.random()*1.35;
      this.effects.push({age:0,life:n===6?.32:.9,obj,step:t=>{
        obj.position.set(e.x+t*Math.sin(a),1.25+floorAt(e)+t*(dy+1)-t*t*1.7,e.z+t*Math.cos(a));
        obj.scale.setScalar(.067*(1-t));
      }});
    }
  }
  adaptQuality(dt){
    if(this.adaptiveQuality===false)return
    this.rateTotal+=dt;this.rateSamples++;
    const mean=this.rateTotal/this.rateSamples;
    // At 10 fps, waiting for two 1.8 s windows keeps the game unresponsive.
    // Require consecutive samples so one expensive frame cannot trigger this.
    const severe=this.rateSamples>=8&&mean>.055;
    if(!severe&&this.rateSamples<48&&this.rateTotal<=1.8)return;
    const profile=presets[this.quality];
    // Respond to sustained missed refreshes. A 22 ms frame used to leave
    // Ultra at full resolution indefinitely. Recover only after stable pacing.
    this.recovery=mean<.019?this.recovery+1:0;
    // Restore the normal pixel floor after an overload. Stable 17.5 ms
    // frames used to leave even Ultra at emergency resolution indefinitely.
    const normalFloor=Math.min(profile.min,810000);
    const restoring=this.budget<normalFloor;
    this.fastWindows=mean<(restoring?.0179:.0171)?this.fastWindows+1:0;
    this.slowWindows=mean>.018?this.slowWindows+1:0;
    if(mean>.04)this.underLoad=true;
    if(this.recovery>=3)this.underLoad=false;
    const floor=this.underLoad?presets.low.min:Math.min(this.budget,normalFloor);
    const effective=Math.min(this.budget,(this.w*this.h||Infinity)*Math.min(profile.ratio,Math.max(globalThis.devicePixelRatio||1,this.quality==='ultra'?1.4:1))**2);
    const down=severe||mean>.026||this.slowWindows>=2;
    const next=down?Math.min(this.budget,Math.max(floor,Math.round(effective*(severe?.5:mean>.022?.76:.87)))):
      restoring&&this.fastWindows>=2&&!this.underLoad?Math.min(normalFloor,Math.round(this.budget*1.12)):
      this.fastWindows>=3?Math.min(profile.max,Math.round(this.budget*1.08)):this.budget;
    if(next>this.budget)this.fastWindows=0;
    // Keep shadow mode independent of short-lived resolution adjustments.
    // Count consecutive qualifying windows in seconds, not rendered frames.
    const shadowWindow=Math.min(this.rateTotal,1.8);
    if(this.renderer.shadowMap.enabled){
      const struggling=severe||this.underLoad&&mean>.026;
      this.shadowSlowTime=struggling?this.shadowSlowTime+shadowWindow:0;
      this.shadowRecoveryTime=0;
      if(this.shadowSlowTime>=3.6)this.setShadows(false);
    }else if(profile.shadows){
      const healthy=!this.underLoad&&mean<.0179&&this.budget>=normalFloor;
      this.shadowRecoveryTime=healthy?this.shadowRecoveryTime+shadowWindow:0;
      this.shadowSlowTime=0;
      if(this.shadowRecoveryTime>=20)this.setShadows(true);
    }
    if(next!==this.budget){this.budget=next;this.resize()}
    this.rateSamples=this.rateTotal=0;
  }
  updateGroundGrid(h){
    const show=this.showGroundGrid&&!h.glider&&h.shortcutY==null
    if(this.groundGrid)this.groundGrid.visible=!!show
    if(!show)return
    const {x,z}=gridCenter(h,h.x,h.z),deck=h.galleryY??h.towerY
    const route=this.game.remainingPath??h.route?.steps??[]
    const geometryKey=[x,z,deck,!!h.upper,h.gridOverlay?.revision].join('/')
    const key=[geometryKey,...route.slice(0,16).map(p=>p.x+','+p.z)].join('/')
    if(this.gridOrigin===key)return
    this.gridOrigin=key
    const side=19,n=side*2+1
    if(!this.groundGrid){
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.BufferAttribute(new Float32Array(n*n*3),3))
      geo.setAttribute('color',new T.BufferAttribute(new Float32Array(n*n*3),3))
      this.groundGrid=new T.LineSegments(geo,new T.LineBasicMaterial({
        vertexColors:true,transparent:true,opacity:.82,depthWrite:false
      }))
      this.groundGrid.frustumCulled=false
      this.groundGrid.raycast=()=>{}
      this.scene.add(this.groundGrid)
    }
    const geo=this.groundGrid.geometry,p=geo.attributes.position
    const edges=this.gridEdges??=new T.BufferAttribute(new Uint16Array(4*(side+1)*(n-1)),1)
    const colors=geo.attributes.color
    const rebuild=this.groundKey!==geometryKey
    this.groundKey=geometryKey
    const base=this.groundCells??=new Uint8Array(side*side)
    const valid=this.groundValid??=new Uint8Array(n*n)
    const palette=[0x90a9c2,0xff5845,0x29edff,0xffce31].map(c=>new T.Color(c))
    const left=x-side/2,top=z-side/2
    if(rebuild)for(let j=0;j<side;j++)for(let i=0;i<side;i++){
      const X=left+i+.5,Z=top+j+.5
      base[j*side+i]=deck==null&&!gridSweep(h,X,Z,X,Z,!!h.upper)?1:0
    }
    const cells=base.slice()
    for(const point of route.slice(0,16)){
      const i=Math.floor(point.x-left),j=Math.floor(point.z-top)
      if(i>=0&&i<side&&j>=0&&j<side)cells[j*side+i]=2
    }
    cells[(cells.length-1)/2]=3
    let count=0
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      if(i%2&&j%2)continue
      const k=j*n+i,X=x-side/2+i*.5,Z=z-side/2+j*.5
      if(rebuild){
        const floor=h.galleryY!=null?walkHeight(X,Z,galleryFloor(deck)):
          h.towerY!=null?towerLevelAt(X,Z,deck)?.y:artFloor(X,Z,!!h.upper)
        valid[k]=Number.isFinite(floor)?1:0
        p.setXYZ(k,X,(floor??0)+.065,Z)
      }
      if(!valid[k])continue
      const y=p.getY(k)
      let c=0
      for(let row=(j-1)>>1;row<=j>>1;row++)for(let col=(i-1)>>1;col<=i>>1;col++)
        if(row>=0&&row<side&&col>=0&&col<side)c=Math.max(c,cells[row*side+col])
      const color=palette[c]
      colors.setXYZ(k,color.r,color.g,color.b)
      // Skip vertical jumps between unrelated surfaces.
      if(i&&valid[k-1]&&!(j%2)&&Math.abs(p.getY(k-1)-y)<.65){edges.array[count++]=k-1;edges.array[count++]=k}
      if(j&&valid[k-n]&&!(i%2)&&Math.abs(p.getY(k-n)-y)<.65){edges.array[count++]=k-n;edges.array[count++]=k}
    }
    geo.setIndex(edges)
    geo.setDrawRange(0,count)
    p.needsUpdate=edges.needsUpdate=colors.needsUpdate=true
  }
  update(dt,events=[]){
    const g=this.game,h=g.hero,time=this.time+=dt;
    updateDragon(this,dt,events)
    if(this.showGroundGrid||this.groundGrid?.visible)this.updateGroundGrid(h)
    g.traceGrid?.(events)
    if(this.poseTick!==g.worldTick){
      this.poseTick=g.worldTick
      this.poseStart=time
    }
    const elapsed=(time-this.poseStart)*1000
    const receipt=g.online?g.fieldMotion:fieldReceipt(g.shortcut)
    this.fieldFrame=null
    const stage=a=>{
      if(a===h&&receipt){
        const key=receipt.key+':'+receipt.slot+':'+receipt.tick
        if(this.fieldKey!==key){this.fieldKey=key;this.fieldTime=performance.now()}
        const f=Math.min(1,(g.online?performance.now()-this.fieldTime:g.debtMs||0)/600)
        const s=drawField(receipt,f,elevation)
        if(s){
          this.fieldFrame={...s,key:receipt.key,slot:receipt.slot}
          renderedTiles.set(a,{x:s.x,z:s.z,height:s.y,yaw:s.yaw,running:s.pose==='stride',phase:s.phase,fieldPose:s.pose})
          return
        }
      }else if(a===h)this.fieldKey=null
      const leg=a===h&&!g.online&&g.crossingStride
      if(leg&&leg.tick===g.worldTick&&a.shortcutY!=null){
        const t=Math.min(1,g.debtMs/600)
        renderedTiles.set(a,{x:leg.x+(leg.toX-leg.x)*t,z:leg.z+(leg.toZ-leg.z)*t,
          height:leg.y+(leg.toY-leg.y)*t,yaw:a.yaw,running:a.logPose==='stride',
          phase:leg.pose===a.logPose&&leg.phase!=null&&a.obstaclePhase>=leg.phase?leg.phase+(a.obstaclePhase-leg.phase)*t:a.obstaclePhase})
        return
      }
      const tile=g.onlineTilePose?g.onlineTilePose(a):a===h&&a.galleryY?galleryPose(a,g.galleryStride,g.worldTick,g.debtMs):tilePose(a,g.worldTick,elapsed)
      if(tile)renderedTiles.set(a,tile)
      else renderedTiles.delete(a)
    }
    stage(h)
    if(g.intentFeedback!==this.lastIntent){
      this.lastIntent=g.intentFeedback
      if(this.lastIntent){
        if(!this.intentLabel){
          this.intentLabel=document.createElement('div')
          this.intentLabel.style.cssText='position:absolute;left:50%;top:63%;transform:translateX(-50%);font:600 13px system-ui;color:#ffe6a5;text-shadow:0 1px 3px #000;transition:opacity .12s'
          this.layer.append(this.intentLabel)
        }
        this.intentLabel.textContent=this.lastIntent.op.replace(/([A-Z])/g,' $1').replace(/^./,s=>s.toUpperCase())
        this.intentLabel.style.opacity='1'
      }
    }
    if(this.intentLabel&&this.intentLabel.style.opacity==='1'&&(!this.lastIntent||performance.now()-this.lastIntent.at>350))this.intentLabel.style.opacity='0'
    const profile=presets[this.quality];
    // A deliberate 33 ms interval is not evidence of a rendering overload.
    if(dt>0&&!document.hidden){
      if(!this.paced)this.adaptQuality(dt)
      else{
        this.pacedSlow=dt>.040?(this.pacedSlow||0)+1:0
        if(this.pacedSlow>=5)this.adaptQuality(dt)
      }
    }
    const detail=this.underLoad?'low':this.quality;
    this.camera.userData.sunPass=this.sun.castShadow
    this.camera.userData.softwareWorld=!this.scope&&((!!this.software&&this.quality==='low')||this.underLoad===true)
    this.grass(time,h,detail);
    this.sigils?.update(dt,detail);
    const watched=h.hp<=0&&g.spectatorId?g.actors.find(a=>a.id===g.spectatorId&&a.hp>0):null
    const cameraActor=watched??h
    this.arena.visible=this.camera.userData.softwareWorld?Math.hypot(cameraActor.x,cameraActor.z-100)<82:Math.abs(cameraActor.x)<290&&cameraActor.z> -65
    if(!this.flyCamera?.(dt))this.cameraStep(dt,cameraActor);
    if(this.arena.visible)this.arena.userData.cutaway?.(cameraActor.x,cameraActor.z,this.camera,floorAt(cameraActor),!!this.scope);
    if(h.galleryY>12&&h.galleryY<37||h.galleryY>45&&h.galleryY!==114){
      if(!this.sunLift){
        const disc=new T.Mesh(new T.CylinderGeometry(1.12,.86,.22,24),new T.MeshStandardMaterial({color:0xe4ac4b}))
        const ring=new T.Mesh(new T.TorusGeometry(.94,.07,6,32),new T.MeshBasicMaterial({color:0x81e5ff}))
        ring.rotation.x=Math.PI/2
        ring.position.y=.12
        disc.add(ring)
        this.scene.add(disc)
        this.sunLift=disc
      }
      this.sunLift.visible=true
      this.sunLift.position.set(h.x,h.galleryY-.11,h.z)
    }else if(this.sunLift)this.sunLift.visible=false
    showVolley(this,g.iceShot,time);
    this.iceDoor??=addIceDoor(this.scene)
    this.iceDoor(g.icefallSeconds>0)
    if(Math.abs(h.z+1320)<200)this.fireGate??=addFireGate(this.scene)
    this.fireGate?.(g,time)
    updateVesperScene(this,g,time)
    updatePrison(this,g,time)
    this.skyFlight??=skyFlight(this,floorAt)
    const flightFocus=this.skyFlight(dt,time)
    this.skyTracking=!!flightFocus
    const observation=this.scope?.focus||flightFocus||watched
    this.ranges(observation||h,this.camera,!!this.scope);
    this.weatherStep(g,dt,this.camera,this.localTrial,this.quality!=='low'&&!this.underLoad&&!this.scope&&!this.outfitCamera);
    syncStumps(this)
    this.world.update(time,observation||(this.fieldFrame?displayPose(h):h),this.camera,detail,!!this.scope);
    if(this.scope)scopeCutaway(this)
    const visibleRadius=clamp(23/this.zoom,21,41)*(dungeonAt(cameraActor.x)?3:1);
    const nearby=a=>this.scope?Math.hypot(a.x-observation.x,a.z-observation.z)<=70:flightFocus?Math.hypot(a.x-flightFocus.x,a.z-flightFocus.z)<45:cameraActor.galleryY&&a.player&&Math.hypot(a.x-cameraActor.x,a.z-cameraActor.z)<=fruitRange(cameraActor.galleryY)||(a.x-cameraActor.x)**2+(a.z-cameraActor.z)**2<=visibleRadius**2;
    drawRecovery(this,g)
    const frame=frameActors(this,g,h,observation,nearby)
    const {actors}=frame
    for(const a of actors)if(a!==h)stage(a)
    this.scheduleShadows(time,profile,actors,h)
    const traps=g.fieldTraps||[],markers=this.trapMarkers??=[]
    let used=0
    for(const trap of traps){
      if(Math.hypot(trap.x-h.x,trap.z-h.z)>65)continue
      const marker=markers[used]??=this.ring(1,0xffb442,.9)
      used++
      marker.material.color.setHex(trap.state==='armed'?0xff5535:0xffb442)
      marker.material.opacity=.75+.2*Math.sin(time*6)
      marker.scale.setScalar(trap.radius)
      this.place(marker,trap)
      if(trap.state==='decoy'&&!marker.echo){
        const echo=marker.echo=new T.Group()
        const material=new T.MeshBasicMaterial({color:0xb0caff,transparent:true,opacity:.72,depthWrite:false})
        for(const [r,top,height,x,y] of [[.26,.38,.73,0,1.06],[.22,.22,.36,0,1.63],[.1,.14,.72,-.15,.36],[.1,.14,.72,.15,.36],[.09,.12,.64,-.41,1],[.09,.12,.64,.41,1]]){
          const shape=[top,r,height].join('/')
          const geometry=(this.echoShapes??={})[shape]??=new T.CylinderGeometry(top,r,height,8)
          const part=new T.Mesh(geometry,material)
          part.position.set(x,y,0);echo.add(part)
        }
        marker.add(echo)
      }
      if(marker.echo){
        marker.echo.visible=trap.state==='decoy'
        marker.echo.rotation.x=-marker.rotation.x
        marker.echo.scale.setScalar(1/trap.radius)
      }
    }
    for(let i=used;i<markers.length;i++)markers[i].visible=false
    updateWarnings(this.scene,frame.warnings.filter(a=>a.boss!=='dragon'),time)
    updateEliteZones(this,frame.eliteWarnings,h)
    updateAttackHazards(this,frame,time,dt,events)
    if(this.contacts.visible){
      const attr=this.contacts.instanceMatrix,positions=this.contactPositions
      let n=0,first=128,last=-1
      for(const actor of actors)if(actor.hp>0&&n<128){
        const a=displayPose(actor),cast=this.sun.castShadow
        const x=a.x,z=a.z
        const y=.068+(a.shortcutY??a.galleryY??a.towerY??artFloor(x,z,!!a.upper))
        const index=n++*3
        if(positions[index]===x&&positions[index+1]===y&&positions[index+2]===z)continue
        positions[index]=x;positions[index+1]=y;positions[index+2]=z
        const slot=n-1
        this.contacts.setMatrixAt(slot,this.contactMatrix.setPosition(x,y,z))
        first=Math.min(first,slot);last=slot
      }
      this.contacts.count=n
      if(last>=first){
        attr.addUpdateRange(first*16,(last-first+1)*16)
        attr.needsUpdate=true
      }
    }
    const activeIds=this.nextModels
    activeIds.clear()
    for(const a of actors){
      activeIds.add(a.id)
      if(!this.activeModels.has(a.id))this.inactiveModels.delete(a.id)
    }
    for(const id of this.activeModels)if(!activeIds.has(id)){
      const model=this.models.get(id)
      model.root.removeFromParent();model.wing?.removeFromParent()
      this.inactiveModels.add(id)
    }
    // Keep recently seen actors warm without retaining every visitor forever.
    while(this.inactiveModels.size>128){
      const id=this.inactiveModels.values().next().value
      this.inactiveModels.delete(id)
      this.models.get(id).dispose?.()
      this.models.delete(id)
    }
    this.nextModels=this.activeModels
    this.activeModels=activeIds

    // The last attack per actor wins, including a canceled strike.
    let strikes
    for(const event of events)if(event.type==='attack'){
      (strikes??=new Map()).set(event.actorId,event)
    }
    const clock=poseClock(this.poseClock??={},time,this.underLoad?.10:.05);
    for(const a of actors){
      let model=this.models.get(a.id);
      const knight=a.form==='knight'
      const trial=knight||!!(this.trial&&!a.species&&(a===h||a===g.merchant||a.player));
      const face=a===h?this.appearance||a.appearance:a.appearance;
      const useAlder=!a.species||knight
      const gear=useAlder?a.equipped:undefined,inactive=useAlder?(a.inactive||noInactive):undefined
      const preview=trial&&!knight?(a===h?(this.outfitCamera?.sample??undefined):a.id==='merchant'?'mage':a.id==='arenaTrader'?'knight':undefined):undefined;
      // An equipment rebuild must preserve the player's stride and strike.
      let previousRig
      if(model&&(model.trial!==trial||model.preview!==preview||!matchesArt(model.faceKey,a,face,gear,inactive))){
        if(a===h&&model.humanRig===!!useAlder)previousRig=model
        model.root.removeFromParent();model.wing?.removeFromParent();
        model.dispose?.();
        model=null;
      }
      if(!model){
        model=a.boss==='dragon'?makeVesper():/^ward[0-4]$/.test(a.id)&&['binder','iceMage'].includes(a.form)?makeBinder(a):['nyra','kaia','selene'].includes(a.boss)?makeMoonclaw(a.boss):useAlder?
          liveAlder(a,face??(a===h||a.player?undefined:townLook(a)),preview):
          creatureArt(a,dungeonAt(a.x)?.index)
        if(a.boss!=='dragon'&&(a.boss||a.dragonType||a.form==='skeleton'||a.form==='giant'))model=attachSculpt(a,model);
        if(a===h){
          model.humanRig=!!useAlder
          if(previousRig){
            for(const key of ['walkPhase','lastX','lastZ','strideFactor','strideState','suppressSwing','strikeAt','strikeDuration','strikeSpecial','switchAt','deathAt'])
              model[key]=previousRig[key]
            if(previousRig.faceKey.gear?.weapon!==gear?.weapon){
              model.switchAt=time
              model.strikeAt=undefined
              model.strikeSpecial=false
              model.suppressSwing=time+.95
            }
          }
        }
        model.trial=trial;model.preview=preview;model.faceKey=structuredClone({
          name:a.name,style:a.style,eliteTier:a.eliteTier,species:a.species,form:a.form,biome:a.biome,dragonType:a.dragonType,boss:a.boss,face,gear,inactive
        });this.models.set(a.id,model);
      }
      if(!model.root.parent){this.scene.add(model.root);model.poseTick=undefined}
      const scale=a.species?monsterScale(a):playerScale(useAlder)
      model.root.scale.setScalar(scale)
      let pose=displayPose(a)
      const tile=renderedTiles.get(a)
      const phase=tile?.phase??a.obstaclePhase
      // Follow all five post contacts between simulation ticks.
      if(a.logPose==='hop'&&phase!=null){
        pose={...pose,shortcutY:(a.galleryY??0)+1.65+.52*Math.abs(Math.sin(Math.PI*phase))}
      }
      const step=model.lastX==null?0:Math.hypot(pose.x-model.lastX,pose.z-model.lastZ)
      model.lastX=pose.x;model.lastZ=pose.z
      const traveling=tile||a.galleryY&&a.galleryY<=12&&a.gridPose?step>1e-6:a.tileTick!=null&&!a.glider&&!a.shortcutY?false:a.moving
      const walking=a.species?traveling:traveling&&step>1e-6&&step<2.9
      const running=tile?.running??(a===h?g.running&&g.energy>0:a.running)
      model.walkPhase??=0
      const diagonal=tile&&Math.abs(Math.sin(2*tile.yaw))>.99
      const strideTarget=diagonal?(running?1.3:1.1):1
      // Blend the Human's stride through turns. Advance the cycle with
      // the same reach as the feet so a diagonal cannot pop the knee.
      const factor=useAlder&&walking&&model.strideFactor!=null
        ?strideTarget+(model.strideFactor-strideTarget)*Math.exp(-dt*24):strideTarget
      if(useAlder)model.strideFactor=walking?factor:null
      if(walking&&step<2.9)model.walkPhase+=a.species?step*Math.PI:stridePhase(step,useAlder,!!running,factor)
      model.root.position.set(pose.x,floorAt(pose)+.032,pose.z);model.root.rotation.y=tile?.yaw??(a===h?g.previewYaw:undefined)??pose.yaw;
      showWing(this.scene,model,a)
      // Move all roots every frame. Only throttle distant, noncombat poses.
      // The online pose buffer can lag attack events by several tenths of a
      // second. Start the swing with the effect and suppress a replayed pose.
      const incoming=strikes?.get(a.id)
      const event=a===h&&gear&&incoming?.weapon&&incoming.weapon!==gear.weapon?null:incoming
      if(model.suppressSwing&&(event||time>=model.suppressSwing))model.suppressSwing=undefined
      if(event){
        model.strikeAt=time
        model.strikeSpecial=!!event.special
        model.strikeDuration=strikeDuration(ITEMS[event.weapon],event.style,event.flight,!!a.species)
      }
      const attack=model.suppressSwing?0:model.strikeAt!=null&&time-model.strikeAt<.95?
        Math.max(0,1-(time-model.strikeAt)/model.strikeDuration):a.attack;
      const distant=a!==h&&a.id!==g.targetId&&!attack&&!a.hurt&&!a.dead&&a.hp>0&&
        (a.x-h.x)**2+(a.z-h.z)**2>(this.underLoad?9:16)**2;
      const gap=distant&&a.boss!=='dragon'?(this.underLoad?.10:.05):0;
      model.phase??=(this.poseSerial=(this.poseSerial??0)+.61803398875)%1;
      if(poseDue(model,time,gap,model.phase,clock)){
        const poseDt=model.poseTime==null?dt:Math.min(.14,time-model.poseTime);
        model.poseTime=time;
        if(a===h){
          // Keep the easing state outside the disposable equipment rig.
          const stride=model.strideState??={pace:0,sprint:0}
          stride.pace+=((walking?1:0)-stride.pace)*(1-Math.exp(-16*poseDt))
        }
        if(useAlder){
          if(a.dead||a.hp<=0)model.deathAt??=time
          else model.deathAt=undefined
        }
        const vesper=a.boss==='dragon'
        const aim=vesper&&(actors.find(b=>b.id===a.foe)??h)
        const gesture=tile?.fieldPose??a.logPose
        model.update({...a,obstaclePhase:phase,logPose:gesture==='stride'?undefined:gesture,
          ...(a.id===this.petActor&&time-this.petAt<1.6&&!walking?{logPose:'pet'}:null),
          ...(vesper?{aim:displayPose(aim),prisonPhase:g.prisonPhase,prisonChannel:g.prisonChannel}:null),
          deathProgress:model.deathAt==null?0:Math.min(1,(time-model.deathAt)/.76),
          switchProgress:model.switchAt==null?1:Math.min(1,(time-model.switchAt)/.28),
          specialAttack:!!(model.strikeSpecial&&time-model.strikeAt<model.strikeDuration),
          reviewPace:model.strideState?.pace,strideState:model.strideState,
          moving:walking,reviewGait:model.walkPhase,reviewStrideFactor:factor,travelYaw:useAlder&&walking&&running?model.root.rotation.y:undefined,skillPose:a===h?g.skillPose:a.skillPose,equipped:knight?sunspireKit(a):a.equipped,attack,time,dt:poseDt,running});
      }
    }
    this.updateTrapezes?.(h,this.models)
    // Sample the mouth socket only after this frame's neck and jaw pose.
    updateVesperContacts(this,frame)
    updateVesperAttacks(this,frame,time,events)
    const heroRoot=this.models.get(h.id)?.root;
    const hideSelf=this.scope||this.firstPerson||(!this.outfitCamera&&this.zoom>1.8&&this.camera.position.distanceTo(heroRoot?.position??this.camera.position)<playerHeight*.94)
    if(heroRoot)heroRoot.visible=!hideSelf
    const wing=this.models.get(h.id)?.wing
    if(wing)wing.visible=!hideSelf
    const skin=heroRoot?.children.find(child=>child.isSkinnedMesh&&child!==this.behind&&child.visible);
    if(skin&&h.hp>0){
      // Test against scenery before any hero parts write depth. Gear can
      // load after the rig, so include newly attached meshes each frame.
      heroRoot.traverseVisible(part=>{
        if(part.isMesh&&part!==this.behind)part.renderOrder=this.behind.renderOrder+1;
      });
      if(this.behind.skeleton!==skin.skeleton){
        this.behind.geometry=skin.geometry;
        this.behind.bind(skin.skeleton,skin.bindMatrix);

      }
      if(this.behind.parent!==heroRoot)heroRoot.add(this.behind);
    }else this.behind.removeFromParent();
    this.place(this.playerRing,!hideSelf&&h.hp>0?h:null);
    if(this.goal&&(time-this.goal.time>3||!!h.upper===this.goal.upper&&Math.hypot(h.x-this.goal.x,h.z-this.goal.z)<.3))this.goal=null;
    this.place(this.marker,this.goal);this.marker.scale.setScalar(.88+.14*Math.sin(time*7));
    const loot=g.visibleLoot.filter(nearby);
    const lootIds=this.lootIds??=new Set()
    lootIds.clear()
    for(const p of loot){
      lootIds.add(p.id)
      if(!this.drops.has(p.id)){
        const obj=lootChest(p);obj.position.y+=floorAt(p);this.drops.set(p.id,obj);this.scene.add(obj)
      }
    }
    for(const [id,obj] of this.drops)if(!lootIds.has(id)){obj.removeFromParent();this.drops.delete(id)}
    this.layer.style.visibility=flightFocus?'hidden':''
    if(!flightFocus)this.labels(this.scope?actors.filter(a=>a!==h&&(a.species||fruitTarget(a))):[...actors.filter(a=>!hideSelf||a!==h),g.vault,...loot],frame);
    for(const e of events){
      // At maximum range the caster or the target can be outside the model pool.
      if(e.type==='tomato'||nearby(e)||e.castId!=null&&(e.targetId===h.id||e.sourceId===h.id||
        this.effects.some(f=>f.castId===e.castId)))this.event(e,actors);
    }
    let retained=0
    ;(this.touchHitRows??=[]).length=0
    for(const f of this.effects){
      f.age+=dt;
      if(f.age>=f.life){f.obj?.removeFromParent();f.el?.remove();f.dispose?.();continue}
      f.step(f.age/f.life);this.effects[retained++]=f
    }
    this.effects.length=retained
    for(const {mesh,site} of this.world.shells)mesh.geometry.setDrawRange(0,shopOccludes(site,h,this.camera.position)?0:Infinity)
    // The promenade passes behind the inn. Remove the roof while the eye
    // ray crosses the shell, even when the runner is outside the doorway.
    let hideInn=cutaway(INN,h.x,h.z)
    if(!hideInn&&Math.abs(h.x-INN.cx)<40&&Math.abs(h.z-INN.cz)<40){
      const eye=this.camera.position
      for(let i=1;i<=16&&!hideInn;i++){
        const t=i/16
        hideInn=eye.y*t<10&&cutaway(INN,h.x+(eye.x-h.x)*t,h.z+(eye.z-h.z)*t)
      }
    }
    this.inn.geometry.setDrawRange(0,hideInn?this.inn.start:Infinity)
    for(const item of this.scene.children){
      if(item.visible&&item.userData.exitGate&&exitBehindCamera(item.userData.exitGate,h,this.camera))item.visible=false
    }
    const room=dungeonAt(h.x)?.room
    const inside=!!room
    if(this.arrival&&this.arrival.room!==room){
      const old=this.arrival.root
      this.scene.remove(old)
      const resources=new Set()
      old.traverse(o=>{if(o.isInstancedMesh)resources.add(o);if(o.geometry)resources.add(o.geometry);if(o.material){resources.add(o.material);if(o.material.map)resources.add(o.material.map)}})
      for(const item of resources)item.dispose()
      this.arrival=null
    }
    if(inside&&!this.arrival){
      this.arrival=createEntry(room)
      this.scene.add(this.arrival.root)
      this.arrival.dark=new T.Color(0)
    }
    if(this.arrival)this.arrival.root.visible=!!inside
    if(inside)this.arrival.update(this.camera,h,time,g.online?g.underground?.brokenCover:g.run?.brokenCover)
    const vault=dungeonAt(h.x)?.index===7
    if(!vault)prepareVault(this,h,createHall)
    if(vault&&!this.vaultHall){
      this.vaultHall=this.preparedVault??createHall()
      this.preparedVault=null
      this.scene.add(this.vaultHall.root)
      this.vaultHall.dark=new T.Color(0)
    }
    if(this.vaultHall)this.vaultHall.root.visible=vault
    if(vault)this.vaultHall.update(this.camera,h,time,g.online?g.underground?.vaultSites:g.run?.vaultView)
    const restore=this.renderer.clippingPlanes?.length?null:occlude(this.scene,this.camera)
    const oldSky=this.scene.background,oldFog=this.scene.fog
    if(!this.fogEffects)this.scene.fog=null
    if(vault||inside){this.scene.background=(inside?this.arrival:this.vaultHall).dark;this.scene.fog=null}
    const fog=(this.scope||this.camera.userData.softwareWorld)&&this.scene.fog
    const density=fog?.density
    try{
      if(fog?.isFogExp2)fog.density=this.scope ? .00042 : Math.max(density,.019)
      this.renderer.render(this.scene,this.camera)
    }finally{
      if(fog?.isFogExp2)fog.density=density
      this.scene.background=oldSky;this.scene.fog=oldFog
      restore?.()
    }
  }
}




// A return portal is a camera-facing plane. Do not target it through the hero.
function exitBehindCamera(gate,h,camera){
  if(gate.kind!=='exit'||gate.dungeon==null)return false
  const x=gate.x-h.x,z=gate.z-h.z
  return x*(camera.position.x-h.x)+z*(camera.position.z-h.z)>0&&x*x+z*z>=4
}
