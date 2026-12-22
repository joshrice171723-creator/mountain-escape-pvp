export function terrainIndices(cols,rows){
  const indices=new Uint32Array((cols-1)*(rows-1)*6)
  let n=0
  for(let j=0;j<rows-1;j++)for(let i=0;i<cols-1;i++){
    const k=i+j*cols
    indices[n++]=k;indices[n++]=k+1;indices[n++]=k+cols
    indices[n++]=k+1;indices[n++]=k+cols+1;indices[n++]=k+cols
  }
  return indices
}

export function terrainCache(xs,zs,vertex){
  const cols=xs.length,rows=zs.length
  let mesh,indices,pending,cancel
  function prepare(job){
    if(indices||typeof Worker==='undefined')return Promise.resolve()
    if(pending)return pending
    pending=new Promise(resolve=>{
      let url,worker,timer
      function finish(result){
        clearTimeout(timer)
        worker?.terminate()
        if(url)URL.revokeObjectURL(url)
        if(job&&result?.positions instanceof Float32Array&&result.positions.length===cols*rows*3&&
          result.indices instanceof Uint32Array&&result.indices.length===(cols-1)*(rows-1)*6&&!mesh){
          // A shelf can be graded before or during preparation. Local samples take precedence.
          const {positions}=result
          for(let k=0;k<job.heights.length;k++){
            if(Number.isNaN(job.heights[k]))job.heights[k]=positions[k*3+1]
            else positions[k*3+1]=job.heights[k]
          }
          indices=result.indices
          mesh={positions,indices}
        }
        if(result instanceof Uint32Array&&result.length===(cols-1)*(rows-1)*6)indices??=result
        cancel=null
        resolve()
      }
      try{
        // Self-contained function keeps the offline build independent of worker files.
        const code=job?.code??'const a=('+terrainIndices.toString()+')('+cols+','+rows+');postMessage(a,[a.buffer])'
        url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}))
        worker=new Worker(url)
        worker.onmessage=e=>finish(e.data)
        worker.onerror=e=>{e.preventDefault();finish()}
        worker.onmessageerror=()=>finish()
        timer=setTimeout(finish,job?15000:2000)
        if(job)worker.postMessage(job.surveys)
        cancel=finish
      }catch{finish()}
    })
    return pending
  }
  function get(){
    if(mesh)return mesh
    cancel?.()
    indices??=terrainIndices(cols,rows)
    const positions=new Float32Array(cols*rows*3)
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const offset=(i+j*cols)*3
      positions[offset]=xs[i];positions[offset+1]=vertex(i,j);positions[offset+2]=zs[j]
    }
    return mesh={positions,indices}
  }
  return {prepare,get,invalidate(){mesh=null}}
}
