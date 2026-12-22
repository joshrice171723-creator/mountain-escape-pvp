import {actions,approach,resourceHit} from './skill-actions.js'
import {visitForge} from './forge-book.js'

export function clickMining(view,{site},p,choose=rows=>actions(view,p,rows)){
  const g=view.game,m=g.mining
  const use=(action,id)=>()=>approach(view,site,3.2,()=>g.mine(action,id))
  if(site.ore){
    const row=m.active===site.id?['Stop mining',()=>g.mine('stop','')]:
      site.seconds?[site.name+' · Regrows in '+site.seconds+'s',null]:
      ['Mine '+site.name+' · Mining '+site.level,m.mining>=site.level?use('mine',site.id):null]
    return choose([row])
  }
  choose([['Use '+site.name,()=>visitForge(view,site)],
    ['Smelt ore ›',()=>visitForge(view,site,'smelt')],
    ['Smith equipment ›',()=>visitForge(view,site,'smith')],
    ['Buy pickaxe ›',()=>visitForge(view,site,'pick')]])
}
export function updateMining(view,active,hits){
  const g=view.game,h=g.hero,m=g.mining
  if(!m?.forges||view.scope||h.hp<=0||g.inDuel()||h.galleryY)return
  for(const site of [...m.nodes,...m.forges]){
    if(Math.hypot(h.x-site.x,h.z-site.z)>29)continue
    if(site.id?.startsWith('shaftD-'))resourceHit(view,hits,site,'mining',1.72,.95)
    else resourceHit(view,hits,site,'mining',site.ore?1.45:3,site.ore?.88:.7)
  }
}
