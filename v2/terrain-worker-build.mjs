import {build} from 'esbuild'

// Reuse the two surveys already in the page instead of embedding a second copy.
export async function terrainWorkerDefine(){
  const result=await build({
    stdin:{resolveDir:process.cwd(),contents:`
      import {pilotMesh} from './pilot-ground.js'
      const {positions,indices}=pilotMesh()
      postMessage({positions,indices},[positions.buffer,indices.buffer])
    `},
    bundle:true,write:false,minify:true,format:'iife',target:'es2020',
    banner:{js:'self.onmessage=({data:surveys})=>{'},footer:{js:'}'},
    plugins:[{name:'shared-surveys',setup(builder){
      builder.onLoad({filter:/[\\/](pilot|district)-data\.json$/},args=>({
        loader:'js',contents:'export default surveys.'+(args.path.endsWith('pilot-data.json')?'pilot':'district')
      }))
    }}]
  })
  return {__TERRAIN_WORKER__:JSON.stringify(result.outputFiles[0].text)}
}
