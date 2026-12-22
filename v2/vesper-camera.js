// Adjust only the ordinary chase camera. Leave yaw, zoom and input state alone.
function ramp(t){
  t=Math.max(0,Math.min(1,t))
  return t*t*(3-2*t)
}

export function frameVesper(view,h,y,dt){
  if(view.scope||view.outfitCamera||view.firstPerson||h.glider||
    Math.hypot(h.x+13,h.z+865)>48){
    view.vesperFrame=null
    return
  }
  const dragon=view.game.rivals.find(a=>a.boss==='dragon'&&a.hp>0)
  const shot=view.vesperFrame
  if(!dragon&&!shot)return
  const focus=shot||(view.vesperFrame={x:dragon.x,z:dragon.z,mix:0})
  const step=1-Math.exp(-dt*4)
  if(dragon){
    focus.x+=(dragon.x-focus.x)*step
    focus.z+=(dragon.z-focus.z)*step
  }
  const dx=focus.x-h.x,dz=focus.z-h.z
  focus.mix+=((dragon?ramp((37-Math.hypot(dx,dz))/16):0)-focus.mix)*step
  if(!dragon&&focus.mix<.001){view.vesperFrame=null;return}
  const mix=focus.mix*ramp((2.15-view.zoom)/.9)*ramp(view.pitch/.35)
  if(!mix)return
  const cam=view.camera,p=cam.position
  // Ease toward a three-quarter view. Keep the player above the bottom HUD
  // when approaching from the near rim. Portrait needs extra horizontal room.
  const pitch=view.pitch+.135*ramp((1.2-view.pitch)/.7)
  const bound=['bound','binding','break'].includes(view.game.prisonPhase)
  const radius=(bound?10.5:9.15)*view.framing/view.zoom*Math.max(1,1.3/cam.aspect)
  const run=radius*Math.cos(pitch)
  const lead=(bound?.62:.52)*Math.min(1,18/Math.max(1,Math.hypot(dx,dz)))
  p.x+=(h.x+lead*dx+Math.sin(view.yaw)*run-p.x)*mix
  p.z+=(h.z+lead*dz+Math.cos(view.yaw)*run-p.z)*mix
  p.y+=(y+3.2+radius*Math.sin(pitch)-p.y)*mix
  cam.rotation.x+=(-pitch-cam.rotation.x)*mix
}
