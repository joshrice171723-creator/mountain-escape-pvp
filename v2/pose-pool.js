// Keep a small ring of released interpolation endpoints. If the roster changes,
// rebuild the index immediately so departed actors never retain a visible pose.
export function posePool(limit=2048){
  const free=[]
  function capture(state){
    const poses=free.pop()??new Map()
    const rows=poses.rows??=[]
    let n=0,changed=false
    function add(a){
      if(a.yaw==null)return
      const v=rows[n]??(rows[n]=new Array(10))
      if(v.actorId!==a.id||!poses.size)changed=true
      v.actorId=a.id
      const m=a.gridMotion
      v[0]=m?m.fromX+(m.x-m.fromX)*m.progress:a.x
      v[1]=m?m.fromZ+(m.z-m.fromZ)*m.progress:a.z
      v[2]=a.yaw;v[3]=a.attack;v[4]=a.hurt
      v[5]=a.towerY;v[6]=a.shortcutY;v[7]=a.glider;v[8]=a.galleryY;v[9]=a.obstaclePhase
      v.distance=v.rotation=undefined
      n++
    }
    add(state.hero)
    if(state.travelers)for(const a of state.travelers)add(a)
    else add(state.traveler)
    if(state.adventurers)for(const a of state.adventurers)add(a)
    for(const a of state.rivals)add(a)
    if(changed||poses.size!==n){
      poses.clear()
      for(let i=0;i<n;i++)poses.set(rows[i].actorId,rows[i])
    }
    return poses
  }
  function release(frame){
    if(free.length<6&&frame.poses.rows.length<=limit)free.push(frame.poses)
  }
  return {capture,release}
}
