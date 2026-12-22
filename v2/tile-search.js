// Each node is a tile center. A job owns its heap so budgeted actors can
// resume on their next turn without a long synchronous catch-up.
export const directions=[[1,0],[0,1],[-1,0],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]
const id=(x,z)=>x*32768+z
export const tileDistance=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.z-b.z))
const before=(a,b)=>a.f<b.f||a.f===b.f&&a.g>b.g
function push(q,n){
  let i=q.length
  while(i){
    const p=(i-1)>>1
    if(!before(n,q[p]))break
    q[i]=q[p];i=p
  }
  q[i]=n
}
function pop(q){
  const first=q[0],end=q.pop()
  if(q.length){
    let i=0
    while(2*i+1<q.length){
      let j=2*i+1
      if(j+1<q.length&&before(q[j+1],q[j]))j++
      if(!before(q[j],end))break
      q[i]=q[j];i=j
    }
    q[i]=end
  }
  return first
}
export function directTiles(a,b,step){
  let {x,z}=a
  const out=[]
  while(x!==b.x||z!==b.z){
    const u=x+Math.sign(b.x-x),v=z+Math.sign(b.z-z)
    if(!step(x,z,u,v))return null
    out.push({x:u,z:v});x=u;z=v
  }
  return out
}
export function tileSearch(a,b,step,budget,stats,job={}){
  const queue=job.queue??=[{...a,g:0,f:0}]
  const costs=job.costs??=new Map([[id(a.x,a.z),0]])
  while(queue.length){
    if(budget.left<=0)return undefined
    const n=pop(queue)
    if(n.g!==costs.get(id(n.x,n.z)))continue
    budget.left--;stats.tileNodes++
    if(n.x===b.x&&n.z===b.z){
      const out=[]
      for(let p=n;p.prev;p=p.prev)out.push({x:p.x,z:p.z})
      return out.reverse()
    }
    for(const [dx,dz] of directions){
      const x=n.x+dx,z=n.z+dz,key=id(x,z)
      const g=n.g+1
      if((costs.get(key)??Infinity)<=g+1e-8||!step(n.x,n.z,x,z))continue
      costs.set(key,g)
      push(queue,{x,z,g,f:g+tileDistance({x,z},b),prev:n})
    }
  }
  return null
}
