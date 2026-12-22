// The wire encoder retains serialized values, even when realm objects mutate in place.
const periodicFields=new Set(['huntLock','exchange','party','renown'])
globalThis.SyncDelta={
  encoder(wire=false){
    let prior,market,marketText
    return state=>{
      const next=new Map(),changed=wire?[]:{},removed=[]
      for(const key of Object.keys(state)){
        const field=state[key]
        let value
        if(wire&&key==='market'&&field&&Object.isFrozen(field)){
          if(field!==market){market=field;marketText=JSON.stringify(field)}
          value=marketText
        }else value=JSON.stringify(field)
        if(value===undefined)continue
        next.set(key,value)
        if(prior?.get(key)===value)continue
        if(wire)changed.push(JSON.stringify(key)+':'+value)
        else changed[key]=field
      }
      if(prior)for(const [key,value] of prior)if(!next.has(key)){
        // The regular realm omits these fields between scheduled updates.
        if(wire&&periodicFields.has(key)&&!Object.hasOwn(state,key)&&Object.hasOwn(state,'market'))next.set(key,value)
        else removed.push(key)
      }
      let packet
      if(wire){
        const body='{'+changed.join(',')+'}'
        packet=prior?'['+body+','+JSON.stringify(removed)+']':body
      }else packet=prior?[changed,removed]:state
      prior=next
      return packet
    }
  },
  decoder(playback=false){
    let prior
    return packet=>{
      if(!Array.isArray(packet))prior=packet
      else{
        if(!prior)throw Error('Missing initial snapshot')
        for(const key of packet[1])delete prior[key]
        Object.assign(prior,packet[0])
      }
      if(!playback)return structuredClone(prior)
      // Playback writes actor poses. Keep private copies of all mutable game data.
      // Marker updates and market rows are read-only inputs to the client.
      const {distant,markerDelta,market,rivals,adventurers,travelers,...mutable}=prior
      const result=structuredClone(mutable)
      for(const key of ['distant','markerDelta','market'])if(Object.hasOwn(prior,key))result[key]=prior[key]
      for(const key of ['rivals','adventurers','travelers'])if(prior[key])result[key]=prior[key].map(actor=>({...actor}))
      return result
    }
  }
}
