// Keep a per-session baseline. A lost response forces the next full frame.
export function encodeMarkers(session,packet,ack){
  if(!packet.distant)return
  const full=!session.markerRows||ack!==session.markerVersion
  const rows=new Map(),changed=[]
  for(const row of packet.distant){
    rows.set(row[0],row)
    if(full)continue
    const old=session.markerRows.get(row[0])
    if(!old||row.some((v,i)=>v!==old[i]))changed.push(row)
  }
  if(!full){
    const removed=[]
    for(const id of session.markerRows.keys())if(!rows.has(id))removed.push(id)
    delete packet.distant
    packet.markerDelta={changed,removed}
  }
  session.markerRows=rows
  packet.markerVersion=session.markerVersion=(session.markerVersion||0)+1
}
export function updateMarkers(cache,full,patch){
  if(full)cache.clear()
  if(patch)for(const id of patch.removed)cache.delete(id)
  for(const [id,species,x,z,hp,level,boss,dragonType] of full||patch.changed)
    cache.set(id,{id,species,x,z,hp,level,boss,dragonType})
  return Array.from(cache.values())
}
