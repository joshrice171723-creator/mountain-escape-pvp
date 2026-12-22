import {Quaternion,Vector3} from 'three';

// Standing height in one-unit tiles, measured without equipment.
// Keep world and collision coordinates independent of presentation scale.
export const playerHeight=202/128
export const playerScale=human=>playerHeight/(human?2.419962170885385:2.364373241168427)
export const thighLength=.362,shinLength=.326,soleHeight=.174;
const {sin,cos,acos,atan2,PI,min,max}=Math;
const forwardPitch=new Vector3(1,0,0),hip=new Vector3();
const pelvisInverse=new Quaternion(),thighPose=new Quaternion();
const cycle=2*PI;
// Full left-to-left stride in model space. The renderer applies playerScale.
export function strideLength(human,sprint,factor=1){
  return (human?(560+312*sprint)/280:1.68+1.26*sprint)*factor;
}

function smooth(t){
  t=min(1,max(0,t));
  return t*t*(3-2*t);
}

// Both rigs face +Z. A longer diagonal stride spends less time on the
// ground, keeping heel strike and toe-off within the same physical reach.
export function footPath(f,human,sprint,factor,pace,sy=1,sz=1){
  const stance=(.55-(human?.22:.25)*sprint)/factor;
  const u=max(0,(f-stance)/(1-stance));
  const stride=strideLength(human,sprint,factor)*(human?280:1);
  const lead=human?131-20*sprint:.382-.054*sprint;
  const heel=(.17-.08*sprint)*(1-smooth(f*factor/.075)+smooth((u-.76)/.20));
  const toe=smooth(1+(f-stance)*factor/(.165-(human?.025:.055)*sprint));
  const push=(human?.46+.23*sprint:.39+.15*sprint)*toe;
  const fold=(human?.21+.21*sprint:.14+.11*sprint)*smooth(u/.30);
  const pitch=pace*((push+fold)*(1-smooth((u-.31)/.45))-heel);
  // Keep the recovering toe and approaching heel clear during flight.
  const flight=f%.5>stance?sin(PI*(f%.5-stance)/(.5-stance))**2:0;
  // The Dwarf's long sole rolls the ankle forward. Lift it earlier and
  // draw it farther back so the heel clears the other boot before passing.
  const recovery=human?0:sprint;
  const lift=human
    ? (18+71*sprint)*smooth(u/(.33-.045*sprint))*(1-smooth((u-.36+.04*sprint)/.63))+14*sprint*flight
    : (.04+.121*sprint)*smooth(u/(.355-.095*recovery))*(1-smooth((u-.42+.15*recovery)/(.56-.03*recovery)))+.06*sprint*flight;
  const pivot=human?(pitch<0?-19:56):sz*(pitch<0?-.170:.332);
  const sole=human?42:soleHeight*sy;
  // Match the velocity of the moving ground at both ends of swing. Dampen
  // the tangents near mid-swing so the knee can drive past the planted leg.
  const tangent=u*(1-u)*(1-2*u)/(1+(10+15*sprint)*factor*u*(1-u));
  const travel=u?stance*(smooth(u)-1)-(1-stance)*tangent:-f;
  const peak=human?.197:.235;
  const tuck=(human?70:.23)*sprint*smooth(u/peak)*(1-smooth((u-peak)/(human?.41:.37)));
  // Let the shin unfold in front before the heel descends. This term
  // vanishes with zero velocity at both ends of the free swing.
  const reach=human?51*sprint*smooth((u-.39)/.36)*(1-smooth((u-.75)/.25)):0;
  return {
    pitch,
    ankleY:sole*cos(pitch)+pivot*sin(pitch)+pace*lift,
    ankleZ:pace*(lead+stride*travel-tuck+reach)+pivot*(1-cos(pitch))+sole*sin(pitch)
  };
}

// The travel phase changes speed immediately. Keep the planted sole at
// its old world position while the torso blends into the next stride.
export function plantedZ(state,z,f,human,sprint,running,factor,pace){
  const delta=f-state.contactPhase;
  const stance=(.55-(human?.22:.25)*sprint)/factor;
  const scale=human?280:1;
  let offset=0;
  if((Math.abs(sprint-Number(!!running))>.001||state.contactBlend)&&pace>.995&&state.contactPace>.995&&delta>=0&&delta<.12&&state.contactFactor===factor){
    if(f<=stance&&f*factor>=.075&&state.contactPhase*factor>=.075){
      const distance=delta*strideLength(human,Number(!!running),factor)*scale;
      const error=state.contactZ-distance-z;
      // Release as the toe rolls, before the leg starts its recovery.
      const release=smooth((stance-f)*factor/.14);
      offset=max(-.13*scale,min(.13*scale,error))*release;
    }
  }
  state.contactBlend=Math.abs(offset)>.00001*scale;
  state.contactPhase=f;
  state.contactPace=pace;
  state.contactFactor=factor;
  state.contactZ=z+offset;
  return state.contactZ;
}

export function poseV2Gait(body,limbs,gait,run,running,dead,dt=.016,factor=1){
  const state=body.userData;
  state.sprint??=0;
  state.sprint+=((running?1:0)-state.sprint)*(1-Math.exp(-dt*12));
  const sprint=state.sprint,weight=1-dead;
  const phase=gait/cycle+.27;
  const rest=.898+.35*(body.position.y-.92+.633*dead-.049*Math.abs(sin(gait)*run));
  const bounce=cos(2*cycle*(phase-(.027+.132*sprint)/factor));
  const height=.831-.045*sprint-(.040+.005*sprint)*bounce;
  // Lower the pelvis slightly on a hit so the uphill hip can still reach.
  const pelvisY=rest+(height-rest)*run-.19*Math.abs(body.rotation.z)
    -(1-limbs[0].leg.scale.y)*(.633+.242*run);
  body.position.y+=weight*(pelvisY-.633*dead-body.position.y);
  pelvisInverse.copy(body.quaternion).invert();
  for(const {i,leg,shin,foot} of limbs){
    const f=(phase+(i<0?.5:0))%1;
    const sy=leg.scale.y,sz=leg.scale.z;
    const {pitch,ankleY,ankleZ}=footPath(f,false,sprint,factor,run,sy,sz);
    hip.copy(leg.position).applyQuaternion(body.quaternion);
    const down=pelvisY+hip.y-ankleY,reach=plantedZ(foot.userData,ankleZ,f,false,sprint,running,factor,run)-hip.z;
    // Solve the two-link chain in actor space. Remove the torso lean and
    // twist so the boot stays level even as the shoulders counter-rotate.
    // Fitted legs have a shorter vertical axis. Solve the scaled chain
    // before rotating the thigh, so extending the knee still reaches ground.
    const a=(sy*sy-sz*sz)*shinLength**2,b=2*sy*sy*thighLength*shinLength;
    const d=down*down+reach*reach-(sy*thighLength)**2-(sz*shinLength)**2;
    const bend=acos(min(1,max(-1,2*d/(b+Math.sqrt(max(0,b*b+4*a*d))))));
    const thigh=-atan2(reach,down)-atan2(sz*shinLength*sin(bend),sy*(thighLength+shinLength*cos(bend)));
    thighPose.setFromAxisAngle(forwardPitch,thigh).premultiply(pelvisInverse);
    if(dead)leg.rotation.set(leg.rotation.x,0,0);
    leg.quaternion.slerp(thighPose,weight);
    shin.rotation.x+=(bend-shin.rotation.x)*weight;
    const local=pitch-thigh;
    foot.rotation.x=(atan2(sz*sin(local),sy*cos(local))-bend)*weight;
  }
}
