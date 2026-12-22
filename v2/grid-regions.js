import {BRIDGES, riverHalf, riverX} from './geography.js'

// Profile identifies the instance, floor, permissions, footprint and terrain revision.
// Occupants belong to the short-lived movement check, never to these shared costs.
const profiles = new Map()
const width = 32
const sides = [[1,0],[-1,0],[0,1],[0,-1]]
const moves = [...sides,[1,1],[-1,1],[1,-1],[-1,-1]]
const key = p => p.x + ',' + p.z
const region = p => ({x:Math.floor(p.x/width),z:Math.floor(p.z/width)})
function distance(a,b){
  const x=Math.abs(a.x-b.x), z=Math.abs(a.z-b.z)
  return Math.max(x,z)
}
function remember(map,k,value,limit){
  if(map.size>=limit) map.delete(map.keys().next().value)
  map.set(k,value)
  return value
}
function least(queue){
  let i=0
  for(let j=1;j<queue.length;j++)
    if(queue[j].f<queue[i].f || (queue[j].f===queue[i].f && queue[j].g>queue[i].g)) i=j
  const node=queue[i], tail=queue.pop()
  if(i<queue.length) queue[i]=tail
  return node
}

// Each row is a separate directed candidate. Reprice both approaches on every request.
function crossing(start,goal,cache,step,stats,offset,size){
  if(Math.max(start.z,goal.z)>=14 || (start.x-riverX(start.z))*(goal.x-riverX(goal.z))>=0) return null
  const sign=Math.sign(goal.x-riverX(goal.z))
  const choices=[]
  for(const deck of BRIDGES){
    for(let z=Math.ceil(deck-1.1-offset)+offset;z<=deck+1.1;z++){
      const reach=riverHalf(z)+(size-1)/2
      const left=Math.floor(riverX(z)-reach-offset)+offset
      const right=Math.ceil(riverX(z)+reach-offset)+offset
      const a={x:sign>0?left:right,z}, b={x:sign>0?right:left,z}
      choices.push({a,b,cost:distance(start,a)+right-left+distance(b,goal)})
    }
  }
  choices.sort((a,b)=>a.cost-b.cost)
  for(const {a,b} of choices.slice(0,8)){
    const k=key(a)+'>'+key(b)
    if(cache.decks.has(k)){
      stats.regionHits++
      if(!cache.decks.get(k)) continue
    }else{
      stats.regionNodes++
      let open=true
      for(let x=a.x;x!==b.x;x+=sign){
        if(!step(x,a.z,x+sign,a.z)){open=false;break}
      }
      cache.decks.set(k,open)
      if(!open) continue
    }
    return [a,b].filter(p=>key(p)!==key(start)&&key(p)!==key(goal))
  }
  return null
}

// Discover contiguous exit spans only when expanding this chunk. Keep direction
// separate because a legal outward crossing need not admit an inward step.
function exits(c,cache,step,stats,offset){
  const id=key(c)
  if(cache.edges.has(id)){stats.regionHits++;return cache.edges.get(id)}
  const spans=[]
  for(const [dx,dz] of sides){
    let run=[]
    for(let i=0;i<=width;i++){
      const x=c.x*width+offset+(dx ? (dx>0?width-1:0) : i)
      const z=c.z*width+offset+(dz ? (dz>0?width-1:0) : i)
      if(i<width && step(x,z,x+dx,z+dz)) run.push({x,z})
      else if(run.length){
        spans.push({run,dx,dz})
        run=[]
      }
    }
  }
  return remember(cache.edges,id,spans,256)
}

// Resolve connectivity lazily. Only candidate legs on the cheapest estimated
// corridor need a local search. A failed leg never joins two disconnected banks.
function localCost(a,b,step,budget,stats){
  const c=region(a), minX=c.x*width, minZ=c.z*width
  const open=[{...a,g:0,f:distance(a,b)}], best=new Map([[key(a),0]])
  while(open.length){
    const p=least(open)
    if(best.get(key(p))!==p.g) continue
    if(p.x===b.x && p.z===b.z) return p.g
    if(--budget.left<0) return null
    stats.regionNodes++
    for(const [dx,dz] of moves){
      const x=p.x+dx,z=p.z+dz
      if(x<minX || z<minZ || x>=minX+width || z>=minZ+width) continue
      const g=p.g+1, id=x+','+z
      if((best.get(id)??Infinity)<=g || !step(p.x,p.z,x,z)) continue
      best.set(id,g)
      open.push({x,z,g,f:g+distance({x,z},b)})
    }
  }
  return Infinity
}

export function corridor(start,goal,profile,canStep,stats){
  const offset=start.x-Math.floor(start.x)
  if(!Number.isInteger(goal.x-start.x)||!Number.isInteger(goal.z-start.z)) return null
  const cache=profiles.get(profile)??remember(profiles,profile,{
    decks:new Map(), edges:new Map(), costs:new Map()
  },20)
  if(profile.startsWith('surface:')){
    const via=crossing(start,goal,cache,canStep,stats,offset,Number(profile.split(':')[1])||1)
    if(via?.length) return via
  }
  const target=key(region(goal))
  if(key(region(start))===target) return null
  const budget={left:2048}
  for(let attempt=0;attempt<12;attempt++){
    const queue=[{x:start.x,z:start.z,g:0,f:distance(start,goal)}]
    const best=new Map([[key(start),0]])
    let end
    while(queue.length && --budget.left>=0){
      const p=least(queue)
      if(best.get(key(p))!==p.g) continue
      if(p.done){end=p;break}
      stats.regionNodes++
      const c=region(p)
      function offer(a,b,done){
        const id=key(p)+'>'+key(a)
        const cost=cache.costs.get(id)
        if(cost!==undefined) stats.regionHits++
        const g=p.g+(cost??distance(p,a))+(done?0:1)
        const k=key(b)
        if(g>=(best.get(k)??Infinity)) return
        best.set(k,g)
        queue.push({...b,g,f:g+distance(b,goal),parent:p,a,id,done})
      }
      if(key(c)===target){
        if(key(p)===key(goal)){end=p;break}
        offer(goal,goal,true)
      }
      for(const {run,dx,dz} of exits(c,cache,canStep,stats,offset)){
        let a=run[run.length>>1], score=distance(p,a)+distance(a,goal)
        for(const tile of run){
          const s=distance(p,tile)+distance(tile,goal)
          if(s<score){score=s;a=tile}
        }
        offer(a,{x:a.x+dx,z:a.z+dz},false)
      }
    }
    if(!end) return null
    const legs=[]
    for(let p=end;p.parent;p=p.parent) legs.push(p)
    let retry=false
    const result=[]
    for(const leg of legs.reverse()){
      if(!cache.costs.has(leg.id)){
        const cost=localCost(leg.parent,leg.a,canStep,budget,stats)
        if(cost===null) return null
        remember(cache.costs,leg.id,cost,8192)
        if(cost>distance(leg.parent,leg.a)+1e-8) retry=true
        if(!Number.isFinite(cost)) break
      }
      if(!leg.done){
        if(key(leg.parent)!==key(leg.a)) result.push(leg.a)
        if(key(leg)!==key(goal)) result.push({x:leg.x,z:leg.z})
      }
    }
    if(!retry) return result.length?result:null
  }
  return null
}
