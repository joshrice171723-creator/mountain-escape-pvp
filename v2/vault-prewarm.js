import {DUNGEONS} from './dungeons.js'
const gate=DUNGEONS[7].gates[0]

// Keep the hall detached until entry. Three gathers both sets of lights
// synchronously, then waits for parallel shader compilation.
export function prepareVault(view,hero,createHall){
  if(view.vaultHall||view.preparedVault||view.vaultPending||!view.renderer.compileAsync)return
  if(Math.hypot(hero.x-gate.x,hero.z-gate.z)>64)return
  view.vaultPending=true
  const prepare=()=>{
    view.vaultPending=false
    if(view.vaultHall||Math.hypot(hero.x-gate.x,hero.z-gate.z)>64)return
    const {scene,renderer,camera}=view
    const fog=scene.fog
    try{
      const hall=view.preparedVault=createHall()
      scene.fog=null
      renderer.compileAsync(hall.root,camera,scene).catch(warn)
    }catch(error){
      view.vaultPending=true // Skip further attempts. Entry can still build normally.
      warn(error)
    }finally{
      scene.fog=fog
    }
  }
  if(globalThis.requestIdleCallback)globalThis.requestIdleCallback(prepare,{timeout:1200})
  else setTimeout(prepare,0)
}
function warn(error){console.warn('Ashen Vault shader preparation failed',error)}
