import {vaultRooms} from './layout.js'

// Sweep exact room and passage extents. Never draw an internal wall where two runs meet.
export function survey(tiles){
  const rects=[...tiles.filter(t=>t.vault),...vaultRooms]
  // The sliding panel has its own two-sided frame. Avoid building two
  // full arcade walls across the one-tile interaction threshold.
  if(tiles.some(t=>t.vault&&t.z===-364))rects.push({x:7990.5,z:-346.5,w:3,d:1})
  const edges=[],panels=[]
  // Collapse floating-point slivers left by cutting several adjacent props.
  const ticks=(key,size)=>[...new Set(rects.flatMap(t=>[t[key]-t[size]/2,t[key]+t[size]/2]).map(v=>Math.round(v*1e6)/1e6))].sort((a,b)=>a-b)
  const xs=ticks('x','w'),zs=ticks('z','d')
  const cells=zs.slice(1).map((v,j)=>xs.slice(1).map((u,i)=>rects.some(t=>
    Math.abs((xs[i]+u)/2-t.x)<t.w/2&&Math.abs((zs[j]+v)/2-t.z)<t.d/2)))
  for(const [j,row] of cells.entries()){
    for(let i=0;i<row.length;i++){
      if(!row[i])continue
      const l=xs[i],r=xs[i+1],n=zs[j],s=zs[j+1]
      panels.push([l,n,r,s])
    }
  }
  // Axial coordinates run along the edge. Normal points away from the room.
  for(const vertical of [false,true]){
    const [a,b]=vertical?[zs,xs]:[xs,zs]
    const full=(i,j)=>vertical?cells[i]?.[j]:cells[j]?.[i]
    for(let j=0;j<b.length;j++)for(const sign of [-1,1]){
      let start=null
      for(let i=0;i<a.length;i++){
        const exposed=full(i,sign===1?j-1:j)&&!full(i,sign===1?j:j-1)
        if(exposed&&start==null)start=a[i]
        if(!exposed&&start!=null){
          const end=a[i],cross=b[j]
          const door=vertical&&(cross===8076||cross===8152)&&[-129.5,-101.5].includes((start+end)/2)
          if(!door)edges.push({vertical,sign,start,end,cross})
          start=null
        }
      }
    }
  }
  return {edges,panels}
}
