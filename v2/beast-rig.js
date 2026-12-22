import {warningPoseClock} from './moonclaw-art.js'
import {finishSculpt} from './sculpt-finish.js'
import {Group,Mesh,MeshBasicMaterial,OctahedronGeometry} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {studioAssets} from './studio-assets.js'
import {localModel} from './habitats.js'

// Request a boss only after it becomes visible. Keep a working low-poly fallback
// for portable offline builds, and share each downloaded mesh between encounters.
const loaded=new Map()
const starGem=new OctahedronGeometry(.09)
const starlight=new MeshBasicMaterial({color:0x69edff,toneMapped:false})
// Signed floor offsets in thousandths of a local unit. Bake five support
// samples per stride at rest and impact. The live rig only interpolates.
// The hand-held tool is excluded from the resting foot plane.
const footPlane={
  sungiant:[174,94,0,101,190,199,134,62,165,238],
  frostgiant:[222,121,0,-3,-26,239,150,39,34,6],
  thornarcher:[-48,-13,0,122,214,-83,-43,82,191,271],
  boneguard:[-70,-30,0,55,88,-65,-34,18,65,89],
  cryptmage:[-19,-14,0,14,22,-37,-2,51,65,68],
  nyra:[-74,-27,0,45,67,-85,-19,50,88,99],
  kaia:[-39,-8,0,72,124,-81,-26,57,127,164],
  selene:[-36,-20,0,-11,-26,-9,19,42,24,2]
}
function groundOffset(key,stride,swing){
  const y=footPlane[key]
  if(key==='dragon')return .063*swing
  if(!y)return 0
  const x=2+2*stride,i=Math.min(3,Math.floor(x)),t=x-i
  const stance=y[i]+(y[i+1]-y[i])*t
  const strike=y[i+5]+(y[i+6]-y[i+5])*t
  return (stance+(strike-stance)*swing)*.001
}
export function attachSculpt(actor,fallback){
  if(fallback.authored)return fallback
  const key=actor.boss||actor.dragonType||localModel(actor.form,actor.biome)
  const asset=studioAssets.find(entry=>entry.key===key)
  if(!asset||location.protocol==='file:')return fallback
  // The studio meshes have different proportions from the procedural rigs.
  // Keep the feet anchored at rest and finish the swing at the target edge.
  const [size,reach]=({titan:[1.94,.39],dragon:[1.63,.32],baby:[1.23,.34],
    twin:[1.76,.55],hydra:[1.51,.28],sungiant:[1.35,.41],frostgiant:[1.42,.6],
    nyra:[1,.12],selene:[1.53,.43],kaia:[1.38,.23],boneguard:[1,0],
    thornarcher:[1.26,.19],cryptmage:[1.1,.1]})[key]??[1,0]
  const root=new Group()
  root.add(fallback.root)
  const poseClock=warningPoseClock()
  let rig,lean=0,bones={},disposed=false,sweep=0,step=0,star
  if(!loaded.has(key))loaded.set(key,location.hash==='#review'&&key==='sungiant'?new GLTFLoader().loadAsync('/review-sun.glb').catch(()=>new GLTFLoader().loadAsync('/studio/'+asset.id+'.glb')):new GLTFLoader().loadAsync('/studio/'+asset.id+'.glb'))
  loaded.get(key).then(({scene})=>{
    if(disposed)return
    rig=clone(scene)
    rig.scale.setScalar(asset.height*size)
    rig.traverse(n=>{
      if(n.isBone)bones[n.name]=n
      if(n.isMesh){n.frustumCulled=false;n.castShadow=true;lean=finishSculpt(n,key,actor)}
    })
    root.remove(fallback.root)
    root.add(rig)
    root.userData.sculpt=asset.id
    if(key==='selene'){
      star=new Mesh(starGem,starlight)
      star.scale.y=1.45
      root.add(star)
    }
    // Mouth centers measured in the studio meshes' bind pose. Follow each
    // animated neck so the flame stays on the snout through pitch and yaw.
    if(key==='twin'||key==='hydra'){
      const mouths=key==='twin'
        ?[[-1,-.251,.833,.186],[1,.205,.829,.186]]
        :[[-1,-.308,.796,.189],[0,-.015,.819,.304],[1,.284,.796,.189]]
      for(const [side,x,y,z] of mouths){
        const neck=bones[side<0?'leftNeck':side>0?'rightNeck':'neck']
        if(!neck)continue
        const socket=new Group()
        socket.name=side?'sideHead'+side:'head'
        socket.userData.mouth=true
        socket.position.set(x,y,z).sub(neck.position)
        neck.add(socket)
      }
      return
    }
    const jaw=(name,x,y,z)=>{
      const marker=new Group();marker.name=name;marker.position.set(x,y,z);root.add(marker)
    }
    jaw('head',0,1.76,-.12)
    for(const side of [-1,1])jaw('sideHead'+side,side*.47,1.71,-.17)
  }).catch(error=>{loaded.delete(key);console.warn('Using local monster model',key,error.message)})
  return {root,update(state){
    const {time:t,dt,hurt=0,warning:w}=state
    const attack=poseClock(state.attack??0,w)
    if(!rig)return fallback.update(state)
    const swing=Math.sin(attack*Math.PI),breath=Math.sin(t*2.4)
    // Attack counts down. Load the striking side, make contact at .5,
    // then let the limb follow through while the planted body settles.
    const wind=attack>.5?Math.sin(2*Math.PI*(1-attack))**2:0
    const follow=attack<.5?Math.sin(2*Math.PI*attack)**2:0
    const strike=swing*swing*swing
    const bite=key==='dragon'||key==='baby'||key==='hydra'||key==='twin'
    if(star){
      star.position.set(.69,1.57+.065*breath,.14)
      star.rotation.y=t*2.3
      star.scale.setScalar(1+.15*breath+swing*.7)
      star.scale.y*=1.45
    }
    const humanoid=!!bones.leftLeg
    step=state.reviewGait??(step+(state.moving?dt*9:0))
    const stride=state.moving?Math.sin(step):0
    if(w?.name==='Tail sweep')sweep=swing
    else if(sweep)sweep=w||attack===0?0:swing
    const lift=w?Math.sin(Math.PI*(1-w.remaining/w.duration)):0
    rig.rotation.set(.075*swing-.048*hurt-.046*lift,asset.yaw+sweep*1.5+(humanoid?swing*(key==='sungiant'?.19:key==='boneguard'?-.23:.55):0),.02*hurt)
    // Keep the foot-plane correction through takeoff and landing. The leap
    // adds height to the posed legs, including the final warning frame.
    const leap=w?.name==='Moonclaw leap'&&w.remaining<=.4?1.2*Math.sin(Math.max(0,w.remaining)*Math.PI/.4):0
    rig.position.y=.032*Math.abs(stride)+groundOffset(key,stride,swing)+leap
    rig.position.z=state.style==='magic'||state.style==='ranged'?0:reach*swing
    rig.scale.y=asset.height*size*(1+.008*breath+.016*lift)
    for(const [name,part] of Object.entries(bones)){
      const sign=name.startsWith('left')?-1:1
      if(name.endsWith('Wing'))part.rotation.set(0,sign*(.15*breath+.3*lift),sign*(.08*breath-.15*swing))
      else if(name.endsWith('Arm')){
        if(lean||key==='sungiant')part.rotation.z=sign*(.026+lean*.54)*(1-swing)
        part.rotation.x=humanoid?lean*sign+.14*stride*sign-.04*breath-.17*lift+.17*swing:-.15*breath-1.3*lift+.4*swing
        if(name==='rightArm'&&key==='sungiant'){
          // Keep the head of the maul clear of the planted foot.
          part.rotation.z+=.16+.13*swing+.63*strike+.92*wind+.28*follow
          part.rotation.y=.29*strike+.46*wind-.07*follow
          part.rotation.x+=-.16*strike-.58*wind+.21*follow
        }else if(key==='thornarcher'&&actor.style==='ranged'){
          // The bow is weighted to the right arm. Brace it before release.
          part.rotation.x+=sign>0?-.105*wind-.076*strike:.204*wind-.134*strike
          part.rotation.y=sign>0?-.087*wind:.23*wind-.129*follow
        }else if(key==='boneguard'&&actor.style==='melee'){
          // Plant the shield arm and bring the sword back across the body.
          part.rotation.y=sign>0?.241*wind-.275*strike:.074*wind
          part.rotation.x+=sign>0?-.293*wind+.183*strike:-.094*wind
        }else if(key==='frostgiant'){
          part.rotation.x+=sign*(.39*strike-.76*wind+.18*follow)
          part.rotation.y=sign*(.24*wind-.16*strike)
        }else if(key==='titan'){
          part.rotation.x+=.46*wind-.09*follow
          part.rotation.z=sign*(.24*wind+.09*strike)
        }else if(key==='kaia'||key==='nyra'||key==='selene'){
          const lead=sign===1
          part.rotation.x+=(lead?-.48:.21)*wind+(key==='selene'?-.31:.27)*strike
          part.rotation.y=sign*(.29*wind-.22*strike-.14*follow)
        }
      }else if(name.endsWith('Leg'))part.rotation.x=-stride*sign*.32
      else if(name==='neck'||name.endsWith('Neck'))part.rotation.set(lean*.36+.06*breath-.19*lift+.26*swing,.07*Math.sin(t*1.8+sign)-lean*.5,0)
      else if(name==='tail')part.rotation.y=.16*Math.sin(t*2)+sweep*.85
      if(name==='neck'||name.endsWith('Neck')){
        if(bite){
          part.rotation.x+=-.26*wind-.071*follow
          part.rotation.y+=sign*(.082*wind-.046*follow)
        }else if(key==='titan'||key==='sungiant'||key==='frostgiant'){
          part.rotation.x+=-.17*wind+.085*follow
        }
      }
    }
  },dispose(){
    disposed=true
    rig?.traverse(n=>n.skeleton?.dispose())
    fallback.dispose?.()
  }}
}
