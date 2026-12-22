import {Box3,Raycaster,Vector3} from 'three'
import {stairTransfers,stairDirection} from './district-stair-transfer.js'

// Both lanes, the return landings and the handrails form one click target.
// The adjacent open deck must remain available to ordinary walking clicks.
const shafts=stairTransfers.map(({s,index,foot,top})=>({
  index,foot,top,s,
  box:new Box3(new Vector3(s.xMin-.16,s.padY,s.zNorth-.16),
    new Vector3(s.xMax+.16,s.deckY+.85,s.zSouth+.16))
}))

export function mountStairs(game,view,blocked){
  const ray=new Raycaster(),point=new Vector3(),canvas=view.renderer.domElement
  const button=document.createElement('button')
  button.className='stair-entry'
  button.type='button'
  button.hidden=true
  button.style.cssText='position:fixed;z-index:8;transform:translate(-50%,-100%);min-height:36px;padding:6px 12px;background:#162536f5;color:#ffe2a5;border:1px solid #e7bb6e;border-radius:7px;box-shadow:0 2px 7px #0009;white-space:nowrap;font:700 16px/1.1 "Barlow Condensed",sans-serif;text-transform:none;touch-action:manipulation;cursor:pointer'
  document.body.append(button)
  function nearby(){
    const h=game.hero
    if(!h?.hp||h.dead||h.upper||game.shortcutId||game.shortcut||game.ownerReview?.active||
      game.online&&!game.connected||game.staleTab||game.inDuel()||view.outfitCamera||blocked())return
    return shafts.find(t=>Math.abs(t.foot.x-h.x)<=24&&Math.hypot(t.foot.x-h.x,t.foot.z-h.z)<=24&&
      stairDirection(h,t.index))
  }
  function intersects(p,t){
    if(!p||!t)return false
    ray.setFromCamera({x:p.x*2/view.w-1,y:1-p.y*2/view.h},view.camera)
    // Avoid capturing the whole viewport when orbit puts the eye in the shaft.
    if(t.box.containsPoint(ray.ray.origin))return false
    if(!ray.ray.intersectBox(t.box,point))return false
    if(ray.ray.origin.y>t.s.deckY&&point.y<t.s.deckY){
      const d=(t.s.deckY-ray.ray.origin.y)/ray.ray.direction.y
      ray.ray.at(d,point)
      if(point.x>t.s.xMax+.16||point.z>t.s.zSouth+.16)return false
    }
    return true
  }
  const pending=()=>game.online?game.stairTarget:game.goal?.stairIndex
  function request(t){
    if(pending()===t.index)return
    view.goal=null
    if(game.towerStairs(t.index)===false&&game.online)game.log('Connection busy. Try the stairs again.')
  }
  button.onclick=()=>{
    const t=nearby()
    if(!t||t.index!==Number(button.dataset.tower))return
    if(pending()===t.index)game.target(null)
    else if(button.dataset.direction===stairDirection(game.hero,t.index))request(t)
  }
  function click(p){
    const t=nearby()
    if(!intersects(p,t))return false
    request(t)
    return true
  }
  function label(t){
    if(!t)return false
    const direction=stairDirection(game.hero,t.index),landing=direction==='up'?t.foot:t.top
    const y=landing.towerY??t.s.padY
    point.set((t.s.xMin+t.s.xMax)/2,y+1.65,landing.z).project(view.camera)
    if(point.z< -1||point.z>1||Math.abs(point.x)>1||Math.abs(point.y)>1)return false
    const x=(1+point.x)*view.w/2,yScreen=(1-point.y)*view.h/2
    const waiting=pending()===t.index
    const text=waiting?'Walking · Cancel':direction==='up'?'↑ Stairs up':'↓ Stairs down'
    if(button.textContent!==text)button.textContent=text
    button.dataset.direction=direction
    button.dataset.tower=t.index
    const rect=canvas.getBoundingClientRect()
    const left=Math.min(view.w-65,Math.max(65,x))
    // Never lay the button over a player, creature, loot or another action.
    for(const top of [yScreen,yScreen-48,yScreen+48]){
      if(top<38||top>view.h-8)continue
      if(view.hits.some(h=>h.r>left-65&&h.l<left+65&&h.b>top-38&&h.t<top))continue
      button.style.left=Math.round(rect.left+left)+'px'
      button.style.top=Math.round(rect.top+top)+'px'
      return true
    }
    return false
  }
  function update(){
    const t=nearby()
    const data=view.container.dataset
    const hovered=t&&view.hover&&data.shortcutHover==null&&!view.pick(view.hover)&&intersects(view.hover,t)
    if(hovered){
      data.stairHover=t.index
      canvas.style.cursor='pointer'
    }else if(data.stairHover!=null){
      delete data.stairHover
      if(data.shortcutHover==null)canvas.style.cursor=view.lastCursor||'default'
    }
    button.hidden=!label(t)
  }
  return {click,update}
}
