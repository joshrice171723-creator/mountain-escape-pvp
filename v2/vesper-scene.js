import {Group} from 'three'
import {PRISON_CENTER} from './prison-site.js'
import {makeVesperGate} from './vesper-gate.js'
import {makeVesperPlatform} from './vesper-platform.js'
import {makeVesperGrove} from './vesper-grove.js'

const scenes=new WeakMap()
export function updateVesperScene(view,g,time){
  const focus=view.scope?.focus??g.hero
  let art=scenes.get(view)
  if(Math.hypot(focus.x-PRISON_CENTER.x,focus.z-PRISON_CENTER.z)>116){
    if(art)art.group.visible=false
    return
  }
  if(!art){
    const group=new Group()
    group.name='Vesper • Crown of the pass'
    const updates=[makeVesperGate,makeVesperPlatform,makeVesperGrove]
      .map(make=>make(group)).filter(update=>typeof update==='function')
    view.scene.add(group)
    art={group,updates}
    scenes.set(view,art)
  }
  art.group.visible=true
  for(const update of art.updates)update(time,g.prisonPhase)
}
