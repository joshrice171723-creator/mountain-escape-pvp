import {fieldHelm} from './field-helm.js'
import {baseItemId} from './gear-instances.js'
import {skillRig} from './skill-rig.js'
import {setAura} from './aura.js'
import {fullSet} from './sets.js'
import * as T from 'three'
import {makeAlderwatch} from './alderwatch-body.js'
import {ITEMS} from './game.js'

// The steel is broad on X and thin on Z. At rest aim the sharp edge at
// the enemy. During the cut, roll into the diagonal plane swept by the tip.
// Evaluate from the current pose only, so a skipped frame or late join
// cannot flip the wrist. Twist about the shaft after the hand has settled.
function swordRoll(holder,root){
  const rotation=new T.Quaternion(),forward=new T.Vector3()
  const smooth=T.MathUtils.smoothstep
  const fore=holder.parent.parent
  function orientation(joint){
    rotation.copy(joint.quaternion)
    for(let node=joint.parent;node&&node!==root;node=node.parent)
      rotation.premultiply(node.quaternion)
    return rotation
  }
  return (attack=0,curled)=>{
    const t=1-T.MathUtils.clamp(attack,0,1)
    // A closed hand reaches the wrist limit during extension. Carry
    // the remaining downward arc at the elbow, moving hand and sword together.
    if(curled){
      const drop=.337*smooth(t,.327,.49)*(1-smooth(t,.61,.81))
      fore.rotateOnAxis(forward.set(1,0,0).applyQuaternion(orientation(fore).invert()),drop)
    }
    forward.set(0,0,1).applyQuaternion(orientation(holder).invert())
    const ready=Math.atan2(-forward.z,Math.max(.18,forward.x))
    // As the blade drives past the target, aiming at +Z would roll it
    // half a turn. Carry the edge through contact before returning to rest.
    const load=smooth(t,0,.24),drive=smooth(t,.26,.36)
    let cut=.79-.27*smooth(t,.55,.61)
    // The bent wrist traces a steeper arc than the rigid gauntlet.
    // Roll in earlier and ease out before the forearm bottoms out.
    if(curled)cut+=.47*smooth(t,.32,.4)-.85*smooth(t,.41,.56)
    const cocked=T.MathUtils.lerp(ready,1.02,load)
    const roll=T.MathUtils.lerp(cocked,cut,drive)
    const returnRoll=T.MathUtils.lerp(.2,ready,smooth(t,.88,1))
    holder.rotateY(T.MathUtils.lerp(roll,returnRoll,smooth(t,.63,.91)))
  }
}

function stringBow(grip,hand,celestial){
  const weapon=grip.children[0],owned=[]
  let span=.721,back=-.306
  // Replace only the string on this copy. Studio bows use a separate
  // section. The Celestial sculpt ends in a nine-segment, seven-sided tube.
  weapon.traverse(node=>{
    if(!node.isMesh)return
    const geometry=node.geometry,p=geometry.attributes.position
    if(celestial){
      span=.807;back=-.061
      node.geometry=geometry.clone()
      node.geometry.setDrawRange(0,p.count-9*7*6)
      owned.push(node.geometry)
    }else if(!geometry.boundingBox)geometry.computeBoundingBox()
    if(celestial)return
    const box=geometry.boundingBox
    if(box.max.x-box.min.x<.02&&box.max.y-box.min.y>1.6){
      node.visible=false
      span=.8385;back=-.198
    }else if(geometry.index){
      // The procedural bow stores the two long triangles of the string
      // alongside its limbs. Keep the original geometry for other actors.
      const indices=geometry.index.array,keep=[]
      for(let i=0;i<indices.length;i+=3){
        const a=p.getY(indices[i]),b=p.getY(indices[i+1]),c=p.getY(indices[i+2])
        if(Math.max(a,b,c)-Math.min(a,b,c)<1.4)keep.push(indices[i],indices[i+1],indices[i+2])
      }
      if(keep.length!==indices.length){
        node.geometry=geometry.clone()
        node.geometry.setIndex(keep)
        owned.push(node.geometry)
      }
    }
  })
  const line=new T.MeshBasicMaterial({color:celestial?0xa6eaff:0xffe5bb})
  const wood=new T.MeshStandardMaterial({color:0xfcc275,roughness:.58})
  const steel=new T.MeshStandardMaterial({color:0xe3f6ff,metalness:.3,roughness:.36})
  const strand=new T.CylinderGeometry(.006,.006,1,5),up=new T.Vector3(0,1,0)
  const halves=[-1,1].map(s=>{
    const mesh=new T.Mesh(strand,line)
    mesh.name='Bowstring'
    grip.add(mesh)
    return {mesh,tip:new T.Vector3(0,s*span,back)}
  })
  const arrow=new T.Group()
  arrow.name='Nocked arrow'
  grip.add(arrow)
  const shaft=new T.CylinderGeometry(.011,.012,1.06,7)
  const point=new T.ConeGeometry(.038,.103,5),vanes=new T.BoxGeometry(.011,.15,.066)
  owned.push(line,wood,steel,strand,shaft,point,vanes)
  for(const [shape,material,y,angle] of [[shaft,wood,.53,0],[point,steel,1.105,0],[vanes,line,.12,0],[vanes,line,.12,Math.PI/2]]){
    const piece=new T.Mesh(shape,material)
    piece.position.y=y;piece.rotation.y=angle
    arrow.add(piece)
  }
  const nock=new T.Vector3(),pull=new T.Vector3(),delta=new T.Vector3()
  const smooth=T.MathUtils.smoothstep
  return {
    update(attack){
      const t=1-attack
      const tension=smooth(t,.16,.25)*(1-smooth(t,.59,.637))
      nock.set(0,0,back)
      if(tension){
        grip.worldToLocal(hand.localToWorld(pull.set(3,-24,6)))
        nock.lerp(pull,tension)
      }
      for(const {mesh,tip} of halves){
        delta.subVectors(tip,nock)
        mesh.position.copy(nock).lerp(tip,.5)
        mesh.scale.y=delta.length()
        mesh.quaternion.setFromUnitVectors(up,delta.normalize())
      }
      // The combat effect takes over flight at the existing release frame.
      arrow.visible=t>=.21&&t<.59
      if(arrow.visible){
        arrow.position.copy(nock)
        delta.set(.024,.088,0).sub(nock)
        arrow.quaternion.setFromUnitVectors(up,delta.normalize())
      }
    },
    dispose(){for(const resource of owned)resource.dispose()}
  }
}

// Dimensions in the same model-space units as the Alderwatch bind pose.
// Clone only transform nodes. The armory owns the original meshes and maps.
export function dressAlderwatch(kit,tier,appearance){
  const sword=kit?.weaponId==='sword8'
  const blade=/^(sword|shortSword):/.test(ITEMS[kit?.weaponId]?.icon)
  const dagger=!!ITEMS[kit?.shieldId]?.offhand
  const articulated=!!kit?.bracer
  const body=makeAlderwatch(!!kit,articulated,appearance,dagger)
  if(!kit)return body
  const mesh=body.root.children.find(o=>o.isSkinnedMesh)
  const bones=mesh.skeleton.bones,parts=[]
  const geom=mesh.geometry,full=body.handIndices,skin=geom.attributes.skinIndex,pos=geom.attributes.position
  function mount(template,key,joint,center,size,tilt=0,mirror=1){
    if(!template)return
    const piece=template.clone(),holder=new T.Group()
    holder.name='Alderwatch '+key
    const box=new T.Box3().setFromObject(piece),mid=box.getCenter(new T.Vector3()),extent=box.getSize(new T.Vector3())
    if(box.isEmpty())return
    piece.position.sub(mid)
    holder.add(piece)
    holder.scale.set(...size.map((v,i)=>v/Math.max(.001,extent.getComponent(i))))
    holder.scale.x*=mirror
    holder.position.set(...center)
    holder.rotation.z=tilt
    mesh.skeleton.getBoneByName(joint).add(holder)
    parts.push({key,holder})
    return holder
  }
  const ruby=slot=>kit.ruby||kit.rubyParts?.[slot]
  const regular=tier<8,pads=[],knees=[]
  // The tier 13 cuirass has an integral lower rim. Keep the collar at the
  // same height and shorten the skirt so the thigh can pass underneath.
  const highRim=tier===13&&!ruby('armor')
  const sleeve=/leather body|vest|robes?|chain mail|chain of ruin/i.test(ITEMS[kit.armorId]?.name??'')
  const openFace=ITEMS[kit.helmId]?.icon?.startsWith('medHelm:')
  const robe=/\brobes?\b/i.test(ITEMS[kit.armorId]?.name??'')
  mount(kit.armor,'armor','Chest',ruby('armor')?[0,-12,8]:[0,robe?-45:highRim?-8:-15,0],[regular?169:179,robe?264:highRim?195:209,128])
  // Keep the buckle over the skirt while the rib cage twists independently.
  if(ruby('armor'))mount(kit.belt,'armor','Pelvis',[0,36,12],[126,51,124])
  // Keep the five signature full helms and other specialist sets on their own mounts.
  const helmId=baseItemId(kit.helmId)
  if(openFace||/^(?:fullHelm|helm)[1-7]$/.test(helmId)||helmId==='kitSolaceVeteranhelm'){
    const holder=fieldHelm(ITEMS[helmId])
    mesh.skeleton.getBoneByName('Head').add(holder)
    parts.push({key:'helm',holder})
  }else mount(kit.helm,'helm','Head',[0,ruby('helm')?53:tier===12?53:47,ruby('helm')?33:2],
    ruby('helm')?[233,165,205]:[tier===8?189:158,159,126])
  if(ruby('legs'))mount(kit.hips,'legs','Pelvis',[0,-15,12],[100,96,96])
  // Anchor each mantle at the collar, including the taller Dragonsteel yoke.
  const collar=ruby('cape')?92:80
  const capeHeight=ruby('cape')?465:365
  const cloak=mount(kit.cape,'cape','Chest',[0,collar-capeHeight/2,ruby('cape')?-99:-85],ruby('cape')?[380,capeHeight,126]:[246,capeHeight,91])
  const chest=mesh.skeleton.getBoneByName('Chest')
  // The cape stays fastened at the collar as the hem trails behind the legs.
  let hinge
  if(cloak){
    hinge=new T.Group()
    hinge.position.set(0,collar,ruby('cape')?-48:-60)
    chest.add(hinge)
    hinge.add(cloak)
    cloak.position.sub(hinge.position)
  }
  for(const s of [-1,1]){
    const side=s<0?'Right ':'Left '
    const pad=mount(kit.shoulders?.[s<0?0:1],'armor',side+'upper arm',
      sleeve?[s*11,-19,0]:[s*(ruby('armor')?32:25),5,0],
      sleeve?[74,robe?111:96,81]:[109,110,129],sleeve?s*.32:s*.12)
    if(pad&&!sleeve){
      const arm=pad.parent,pivot=new T.Group()
      chest.add(pivot);pivot.add(pad)
      pads.push({arm,pivot})
    }
    const cuff=ITEMS[kit.gloveId]?.tier===13?33:23
    if(articulated)mount(kit.bracer,'gloves',side+'forearm',[s*15,-42,4],[57,103,65],s*.335,s)
    else mount(kit.gloves,'gloves',side+'forearm',[s*cuff,-61,7],[regular?62:64,149,73],s*.31,s)
    if(ruby('legs'))mount(kit.legs,'legs',side+'thigh',[s*14,-54,0],[88,161,96],s*.16,s)
    else mount(kit.legs,'legs',side+'thigh',[s*11,-61,0],[regular?79:81,183,98],s*.16,s)
    if(ruby('boots')){
      mount(kit.boots,'boots',side+'shin',[s*12,-86,0],[63,145,76],s*.13,s)
      const knee=mount(kit.knee,'boots',side+'shin',[0,0,0],[67,88,86],s*.135,s)
      const pivot=new T.Group()
      knee.parent.add(pivot)
      pivot.add(knee)
      knee.position.z=13
      knees.push(pivot)
      const shoe=mount(kit.ankle,'boots',side+'foot',[s*4,-15,15],[58,54,99],0,s)
      shoe.rotation.y=s*.105
    }else{
      mount(kit.boots,'boots',side+'shin',[s*11,kit.ankle?-68:-77,2],
        [regular?76:78,kit.ankle?188:217,kit.ankle?94:103],s*.13,s)
      if(kit.ankle)mount(kit.ankle,'boots',side+'foot',[0,-12,16],[80,60,119],0,s)
    }
  }
  let dragonGuard,offhand
  if(kit.shield&&dagger){
    // Preserve the grip origin and proportions of a parrying dagger.
    // A shield mount would centre the entire blade and stretch its width.
    offhand=new T.Group()
    offhand.name='Alderwatch shield'
    const piece=kit.shield.clone()
    offhand.add(piece)
    offhand.scale.setScalar(165/new T.Box3().setFromObject(piece).getSize(new T.Vector3()).y)
    offhand.rotation.set(Math.PI/2,-Math.PI/2,0)
    mesh.skeleton.getBoneByName('Left hand').add(offhand)
    parts.push({key:'shield',holder:offhand})
  }else if(kit.shield){
    const guard=mount(kit.shield,'shield','Left hand',[39,-8,43],[195,222,49],-.08)
    if(guard)guard.rotation.y=.86
    if(guard&&sword){
      const facing=guard.quaternion.clone(),relative=new T.Quaternion()
      const left=guard.parent,fore=left.parent,upper=fore.parent
      // Keep the boss over the fist and the broad rim outside the arm.
      dragonGuard=()=>{
        relative.copy(upper.quaternion).multiply(fore.quaternion).multiply(left.quaternion).invert()
        guard.quaternion.copy(relative).multiply(facing)
        guard.position.set(0,-24,5).addScaledVector(normal.set(0,0,1).applyQuaternion(guard.quaternion),55)
      }
      const normal=new T.Vector3()
    }
  }
  if(kit.weapon){
    const grip=new T.Group(),weapon=kit.weapon.clone()
    grip.name='Alderwatch weapon'
    // The Celestial sculpt has an offset handle. Rotate about its centre.
    if(kit.weaponId==='bow11')weapon.position.add(new T.Vector3(0,.058,-.044))
    if(kit.weaponId==='sword8')weapon.position.y+=8
    grip.add(weapon)
    const size=new T.Box3().setFromObject(weapon).getSize(new T.Vector3())
    grip.scale.setScalar((kit.weaponSize||(tier===12?520:tier===11?345:330))/Math.max(size.x,size.y,size.z))
    if(/shortbow/i.test(ITEMS[kit.weaponId]?.name))grip.scale.y*=.79
    grip.position.set(-6,-18,23)
    grip.rotation.set(.32,tier===11?.92:-.22,.31)
    mesh.skeleton.getBoneByName('Right hand').add(grip)
    parts.push({key:'weapon',holder:grip})
  }
  const colors=geom.attributes.color,original=colors.array.slice()
  let previous='',aura
  const {open,closed,leftOpen,leftClosed,plates}=body.hands
  function refit(e,holding,parrying){
    const relaxed=i=>pos.getY(i)<333&&(
      (holding&&i>=open[0]&&i<open[1])||(parrying&&i>=leftOpen[0]&&i<leftOpen[1]))
    const leather=articulated&&!!e.gloves
    for(const {holder,key} of parts)holder.visible=!!e[key]
    colors.array.set(original)
    if(e.armor)for(let i=0;i<pos.count;i++){
      const y=pos.getY(i),name=bones[skin.getX(i)].name
      const sleeve=e.gloves&&(name.endsWith('upper arm')||name.endsWith('forearm'))
      if(sleeve||(!name.endsWith('forearm')&&y>(ruby('armor')?326:355)&&y<(ruby('armor')?544:527)&&Math.abs(pos.getX(i))<102)){
        if(ruby('armor'))colors.setXYZ(i,.024,.011,.018)
        else colors.setXYZ(i,.022,.029,.05)
      }
    }
    if(leather)for(let i=0;i<pos.count;i++){
      if(!bones[skin.getX(i)].name.endsWith('hand'))continue
      if(plates.some(([a,b])=>i>=a&&i<b))continue
      const shade=.78+Math.min(.32,Math.abs(pos.getX(i))/450)
      colors.setXYZ(i,.093*shade,.021*shade,.034*shade)
    }
    colors.needsUpdate=true
    const hidden=i=>{
      const name=bones[skin.getX(i)].name,y=pos.getY(i)
      if(i>=closed[0]&&i<closed[1])return !holding
      if(i>=leftClosed[0]&&i<leftClosed[1])return !parrying
      if(relaxed(i))return true
      for(const [a,b,grasp] of plates)if(i>=a&&i<b)return !leather||grasp!==(pos.getX(i)<0?holding:parrying)
      if(leather&&name.endsWith('hand'))return false
      if(ruby('legs')&&name==='Pelvis')return !!e.legs&&(y<352||!!e.armor)
      if(name==='Head')return !!e.helm&&(!openFace||y>628||i>=body.hairStart)
      if(name==='Chest'||name==='Spine')return !!e.armor&&y<518
      if(name.endsWith('hand')||name.endsWith('forearm'))return !!e.gloves&&y<414
      if(name.endsWith('foot')||name.endsWith('shin'))return !!e.boots
      if(name.endsWith('thigh'))return !!e.legs
      return false
    }
    const keep=[]
    for(let i=0;i<full.length;i+=3)
      if(!relaxed(full[i])&&!relaxed(full[i+1])&&!relaxed(full[i+2])&&
        (!hidden(full[i])||!hidden(full[i+1])||!hidden(full[i+2])))keep.push(full[i],full[i+1],full[i+2])
    geom.setIndex(keep)
  }
  const bone=name=>mesh.skeleton.getBoneByName(name)
  const skills=skillRig(body.root,bone('Chest'),['Right ','Left '].map((side,index)=>({
    i:index?1:-1,arm:bone(side+'upper arm'),fore:bone(side+'forearm'),grip:bone(side+'hand')
  })),280)
  const dispose=body.dispose
  const animate=body.update
  const thighs=['Right thigh','Left thigh'].map(name=>mesh.skeleton.getBoneByName(name))
  const hand=bone('Right hand'),holder=hand.getObjectByName('Alderwatch weapon')
  const roll=blade&&holder?swordRoll(holder,body.root):null
  const bow=holder&&ITEMS[kit.weaponId]?.icon?.startsWith('bow:')?
    stringBow(holder,bone('Left hand'),kit.weaponId==='bow11'):null
  body.dispose=()=>{bow?.dispose();skills.clear();dispose()}
  const glove=bone('Right forearm').getObjectByName('Alderwatch gloves')?.children[0]
  const axis=new T.Vector3(0,0,1),shaft=new T.Vector3(),curl=new T.Quaternion(),neutral=new T.Quaternion(),uncurl=new T.Quaternion()
  const socket=
    kit.gloveId==='gloves11'?new T.Vector3(0,-.355,.055):null
  const cloth=ruby('cape')?cloak?.children[0]?.children[0]?.morphTargetInfluences:null
  let trail=.1,flutter=0
  body.update=pose=>{
    const e=pose.equipped||{}
    const working=['mine','cut','smith'].includes(pose.skillPose?.action)
    const holding=!!((working||blade&&e.weapon&&!pose.skillPose&&!pose.logPose)&&(!e.gloves||articulated))
    const parrying=!!(offhand&&e.shield&&!pose.skillPose&&!pose.logPose&&(!e.gloves||articulated))
    let fitKey=2*Number(parrying)+Number(holding)
    for(const part of parts)fitKey=fitKey*2+Number(!!e[part.key])
    if(previous!==fitKey){refit(e,holding,parrying);previous=fitKey}
    animate(pose,ruby('legs')&&!!e.legs)
    if(offhand&&e.shield&&!pose.skillPose){
      if(parrying)offhand.position.set(0,-32,0)
      else offhand.position.set(3,-28,5)
    }
    if(dragonGuard&&e.shield&&!pose.skillPose)dragonGuard()
    if(holding&&holder&&!working){
      // Swing the wrist into the shaft axis while preserving the blade angle.
      shaft.set(0,1,0).applyQuaternion(holder.quaternion)
      curl.setFromUnitVectors(axis,shaft)
      holder.quaternion.premultiply(uncurl.copy(curl).invert())
      // Cap wrist flexion. Beyond that the sword must move with the hand.
      const bend=2*Math.acos(Math.min(1,curl.w))
      if(bend>.79)curl.slerp(neutral,1-.79/bend)
      hand.quaternion.multiply(curl)

      holder.position.set(0,-32,0)
    }
    // The Celestial bow still uses the sculpted forearm socket.
    if(holder&&e.gloves&&socket&&glove&&['bow11','sword8'].includes(kit.weaponId))
      hand.worldToLocal(glove.localToWorld(holder.position.copy(socket)))
    if(roll&&e.weapon&&!pose.skillPose&&!pose.logPose)roll(pose.attack,holding)
    if(bow&&e.weapon&&!pose.skillPose)bow.update(e.shield?0:pose.attack??0)
    skills.update(pose.skillPose,pose.time??0)
    for(const {holder,key} of parts)if(key==='weapon'||key==='shield')holder.visible=!!e[key]&&!pose.skillPose&&!pose.logPose
    // The articulated poleyn bisects the knee bend, so it stays on the
    // front of the joint as the shin swings under the thigh.
    for(const pivot of knees)pivot.quaternion.identity().slerp(pivot.parent.quaternion,.5).invert()
    aura=setAura(body.root,aura,fullSet(e),pose.time)
    // The shoulder guard rides over the sleeve rather than folding into the
    // helmet or chest when a raised arm aims a weapon.
    for(const {arm,pivot} of pads){
      pivot.position.copy(arm.position)
      pivot.position.y+=6*Math.min(1,Math.abs(arm.rotation.x))
      pivot.quaternion.identity().slerp(arm.quaternion,ruby('armor')?.32:.48)
    }
    if(hinge){
      const time=pose.time??0,dt=pose.dt??.016,pace=pose.reviewPace??(pose.moving?1:0)
      const gait=pose.reviewGait??time*(pose.running?11.4:6.9)
      if(cloth){
        flutter+=((pose.running?pace:0)-flutter)*(1-Math.exp(-dt*8))
        const phase=gait*2-.45
        cloth[0]=flutter*Math.cos(phase)
        cloth[1]=flutter*Math.sin(phase)
      }
      const kick=Math.max(0,thighs[0].rotation.x,thighs[1].rotation.x)
      // Let the mantle fan out behind a kneeling actor. A sudden stop
      // sends a shorter wave down the cloth after the shoulders recoil.
      const collapse=T.MathUtils.smoothstep(pose.deathProgress??0,.13,.79)
      const impact=Math.sin(Math.PI*T.MathUtils.clamp(pose.hurt??0,0,1))
      const target=.09+pace*(pose.running?.176:.17)+.27*kick+.05*Math.sin(time*2.03-.85)
        +.43*collapse+.15*impact
      trail+=(target-trail)*(1-Math.exp(-dt*10))
      hinge.rotation.set(trail+.034*pace*Math.sin(2*gait-.88),
        .04*Math.sin(time*1.08-.6)+.07*pace*Math.sin(gait-.7),
        .024*Math.sin(time*2.03-.65)+.055*pace*Math.sin(gait-.45))
    }
  }
  return body
}
