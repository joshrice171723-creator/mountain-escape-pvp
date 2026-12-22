import assert from 'node:assert/strict'
import {Group,Vector3} from 'three'
import {makeAlderwatch} from './alderwatch-body.js'
import {poseV2Gait,strideLength,thighLength,shinLength} from './v2-gait.js'

const human=makeAlderwatch()
const ankle=human.root.children[0].skeleton.getBoneByName('Left foot')
const body=new Group(),leg=new Group(),shin=new Group(),foot=new Group()
body.add(leg)
leg.add(shin)
shin.add(foot)
shin.position.y=-thighLength
foot.position.y=-shinLength
const limbs=[{i:1,leg,shin,foot}]
for(const rig of ['Human','Dwarf','Fitted'])for(const running of [false,true]){
  const fitted=rig==='Fitted',tall=rig==='Human'
  leg.position.set(fitted?.19:.174,-.045,0)
  leg.scale.set(fitted?1.07:1,fitted?.88:1,fitted?1.07:1)
  const stride=strideLength(tall,+running),contacts=[]
  for(let j=0;j<=240;j++){
    const f=j/240,gait=(f-.27)*Math.PI*2,dt=j?1/240:2
    if(tall)human.update({moving:true,running,reviewPace:1,reviewGait:gait,dt})
    else{
      body.position.y=.92+.049*Math.abs(Math.sin(gait))
      body.rotation.set(running?.21:.09,.083*Math.sin(gait),0)
      poseV2Gait(body,limbs,gait,1,running,0,dt)
    }
    const p=(tall?ankle:foot).getWorldPosition(new Vector3())
    assert.ok(Number.isFinite(p.length()))
    // Flat sole interval between initial heel roll and toe-off.
    if(f>=.08&&f<=(running?.19:.38))contacts.push(p.z+stride*f)
  }
  const slip=Math.max(...contacts)-Math.min(...contacts)
  console.log(rig,running?'run':'walk',stride,slip)
  assert.ok(slip<.005)
}
