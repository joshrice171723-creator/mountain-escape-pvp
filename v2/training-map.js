import {isMineX} from './mines.js'
import {circuits} from './circuits.js'
import {fishingSpots} from './fishing-spots.js'
import {miningNodes,miningForges} from './mining.js'

// Local 20-unit silhouettes. Use the same art for the map, minimap and key.
const glyphs={
  Agility:['#87f6bf','M-6 8V-8H6L3 -4L6 0H-4V8Z','M-4 -7H3L1 -5H-4Z'],
  Fishing:['#73e5ff','M-9 -5L-4 -2Q0 -7 6 -4L9 0Q4 6 -2 4L-5 2L-9 5L-8 0Z','M-2 -4L0 -7L3 -4Z'],
  Mining:['#ffda7c','M-8 6L2 -4L5 -1L-5 9Z','M-7 -7Q5 -10 9 6L3 0L0 -3Z'],
  Forge:['#ffa47b','M-9 -5H9V-2L5 1H2L3 4L6 5V7H-5V5L-2 4V1L-6 0Z','M-2 -7H9V-5H-2Z']
}
const sites=[
  ...circuits.map(c=>({...c.points[0],type:'Agility',name:c.name,level:c.id==='yard'?10:c.level})),
  ...fishingSpots.map(p=>({...p,type:'Fishing'})),
  ...miningNodes.map(p=>({...p,type:'Mining'})),
  ...miningForges.map(p=>({...p,type:'Forge'}))
]
const paths=new Map(),painted=new WeakMap()
function badge(c,type,x,y,r){
  const [color,shape,trim]=glyphs[type]
  if(!paths.has(type))paths.set(type,[new Path2D(shape),new Path2D(trim)])
  const [symbol,detail]=paths.get(type)
  c.save();c.translate(x,y);c.scale(r/11,r/11)
  c.beginPath();c.arc(0,0,10.5,0,2*Math.PI)
  c.fillStyle='#101323';c.fill();c.strokeStyle=color;c.lineWidth=1.3;c.stroke()
  c.fillStyle=color;c.fill(symbol)
  c.fillStyle='#fff5dc';c.fill(detail)
  if(type==='Fishing'){c.fillStyle='#092743';c.beginPath();c.arc(4,-1,1.4,0,2*Math.PI);c.fill()}
  c.restore()
}
export function trainingKey(legend){
  for(const type of Object.keys(glyphs)){
    const el=document.createElement('span'),icon=document.createElement('canvas')
    icon.width=icon.height=44
    icon.style.cssText='display:inline-block;width:18px;height:18px;vertical-align:middle;margin:0 3px 0 0;cursor:default'
    badge(icon.getContext('2d'),type,22,22,21)
    el.append(icon,type);legend.append(el)
  }
}
export function trainingAt(canvas,x,y){
  return painted.get(canvas)?.find(m=>Math.hypot(x-m.x,y-m.y)<=m.r+1)?.site
}
export function trainingInfo(site){
  if(site.cluster)return 'Mining · '+site.name+'\nX '+site.x+' · Z '+site.z
  return site.name+' · '+(site.type==='Forge'?'Smelt ore and smith gear':site.type+' '+site.level)+'\nX '+site.x+' · Z '+site.z
}
export function drawTraining(canvas,c,f,hero,full,blocked){
  const {X,Y,w}=f,r=full?9:7,out=[]
  painted.set(canvas,out)
  const hx=X(hero.x),hy=Y(hero.z)
  const placed=[]
  for(const site of sites){
    // The surface chart spans beyond the Wilderness. Never project the
    // underground ore coordinates into its decorative side margins.
    if(full&&isMineX(site.x))continue
    const ax=X(site.x),ay=Y(site.z)
    if(full?ax<0||ax>w||ay<0||ay>w:Math.hypot(ax-82,ay-82)>70)continue
    if(site.type==='Mining'){
      const nearby=placed.find(m=>Math.hypot(m.x-ax,m.y-ay)<r*1.9)
      if(nearby){
        nearby.types.add(site.name+' '+site.level)
        nearby.site.name=[...nearby.types].join(' / ')
        nearby.site.cluster=true
        continue
      }
    }
    let best=null,score=Infinity
    for(let ring=0;ring<=5;ring++){
      const n=ring?16:1
      for(let i=0;i<n;i++){
        const a=i*2*Math.PI/n,d=ring*r
        const x=ax+Math.cos(a)*d,y=ay+Math.sin(a)*d
        if(full?x<r||x>w-r||y<r||y>w-r:Math.hypot(x-82,y-82)>69-r||y>119&&Math.abs(x-82)<37)continue
        if(Math.hypot(hx-x,hy-y)<r+10||out.some(m=>Math.hypot(m.x-x,m.y-y)<2*r+1))continue
        const cost=d+(blocked.some(b=>Math.abs(b.x-x)<b.w+r&&Math.abs(b.y-y)<b.h+r)?4*r:0)
        if(cost<score){score=cost;best={site,x,y,r,ax,ay}}
      }
      if(score<=(ring+1)*r)break
    }
    if(best){
      if(site.type==='Mining'){
        best.site={...site}
        placed.push({site:best.site,x:ax,y:ay,types:new Set([site.name+' '+site.level])})
      }
      out.push(best)
    }
  }
  c.save()
  for(const m of out)if(Math.hypot(m.x-m.ax,m.y-m.ay)>r){
    c.beginPath();c.moveTo(m.ax,m.ay);c.lineTo(m.x,m.y)
    c.strokeStyle='#160e0a';c.lineWidth=2.6;c.stroke()
    c.strokeStyle=glyphs[m.site.type][0];c.lineWidth=1.1;c.stroke()
  }
  for(const m of out)badge(c,m.site.type,m.x,m.y,r)
  c.restore()
}
