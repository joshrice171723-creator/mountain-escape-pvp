import * as T from 'three'
export function combatPaint(color){
  return new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
}
export class CombatPaintPool {
  free=[]
  take(color){
    const m=this.free.pop()
    if(!m)return combatPaint(color)
    m.color.set(color)
    m.opacity=1
    return m
  }
  release(m){
    if(this.free.length<64)this.free.push(m)
    else m.dispose()
  }
  warm(renderer,camera,scene,geometry){
    if(!renderer.compileAsync)return
    const start=()=>{
      if(this.free.length||renderer.getContext().isContextLost())return
      const m=this.take(0xffffff)
      const sample=new T.Mesh(geometry,m)
      renderer.compileAsync(sample,camera,scene).then(()=>this.release(m),()=>m.dispose())
    }
    if(globalThis.requestIdleCallback)requestIdleCallback(start,{timeout:3000})
    else setTimeout(start,800)
  }
}
