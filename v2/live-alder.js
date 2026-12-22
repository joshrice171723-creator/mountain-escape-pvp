import {dressAlderwatch} from './alderwatch-fit.js'
import {equippedArt} from './equipped-art.js'
import {copyKit} from './review-copy.js'
import {ITEMS} from './game.js'
import {revision} from './wear-art.js'
import {Group} from 'three'

const samples={
  knight:{style:'melee',equipped:{weapon:'sword1',armor:'armor1',shield:'shield1'}},
  mage:{style:'magic',equipped:{weapon:'staff1'}}
}
const costumes={knight:{...samples.knight.equipped,helm:'helm1',legs:'legs1',boots:'boots1'}}

// The personal model, outfit preview, other players and simulated travelers
// use the same human rig. Appearance edits never change the stored loadout.
export function liveAlder(hero,appearance=hero.appearance,sample){
  const look=samples[sample]
  const equipped={...(look?.equipped??costumes[hero.form]??hero.equipped)}
  if(!look)for(const slot of hero.inactive||[])delete equipped[slot]
  const art=equippedArt(equipped,true)
  const root=new Group()
  root.name='Alderwatch'
  root.userData.ruby=!!art?.rubyParts
  let pace=0,gait=0,body,regular,built
  function release(){
    body?.root.removeFromParent()
    body?.dispose()
    regular?.releaseCopies()
  }
  function fit(){
    release()
    built=revision
    regular=Object.values(equipped).some(Boolean)?copyKit({equipped,armed:!!equipped.weapon,armored:!!equipped.armor,
      style:ITEMS[equipped.weapon]?.style||'melee'},null,false):null
    const kit={...regular,...art,weaponId:equipped.weapon,shieldId:equipped.shield,gloveId:equipped.gloves,helmId:equipped.helm,armorId:equipped.armor}
    if(art?.weapon&&!art.weaponSize)kit.weaponSize=equipped.weapon==='staff12'?520:equipped.weapon==='bow11'?345:330
    body=dressAlderwatch(kit,ITEMS[equipped.armor]?.tier||ITEMS[equipped.helm]?.tier||1,appearance)
    // Include the skinned body and fitted armour in the same pass as the weapon.
    body.root.traverse(node=>{
      if(node.isMesh&&!node.material?.transparent){node.castShadow=true;node.receiveShadow=false}
    })
    root.add(body.root)
  }
  fit()
  function update(pose){
    // A regular item can finish loading after its first preview frame.
    if(built!==revision)fit()
    const {dt=.016,moving,running}=pose
    pace+=((moving?1:0)-pace)*(1-Math.exp(-16*dt))
    gait+=dt*((running?10.75:6.25)+.65*pace)
    root.visible=((pose.hp??1)>0&&!pose.dead)||(pose.deathProgress??1)<1
    body.update({...pose,...look,equipped:pose.reviewEquipment??equipped,reviewPace:pose.reviewPace??pace,reviewGait:pose.reviewGait??gait})
  }
  return {root,update,humanRig:true,dispose:release}
}
